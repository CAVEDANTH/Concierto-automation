import { chromium, Page } from 'playwright';
import fs from 'fs';
import path from 'path';

const OUTPUT_FILE = path.resolve('recordings/multi_recording.ts');

const injectedScript = `
    document.addEventListener('click', (event) => {
        const target = event.target;
        if (!target) return;

        function getSelectors(el) {
            const selectors = [];
            
            // 1. ID
            if (el.id) selectors.push('#' + el.id);
            
            // 2. Name
            if (el.name) selectors.push('[name="' + el.name + '"]');

            // 3. Text (if short)
            if (el.innerText && el.innerText.length < 20) {
                 selectors.push('text=' + el.innerText.trim());
            }
            
            // 4. Placeholder
            if (el.placeholder) selectors.push('[placeholder="' + el.placeholder + '"]');
            
            // 5. Class (Only if specific enough)
            if (el.className && typeof el.className === 'string' && el.className.trim() !== '') {
                const classes = el.className.split(' ').filter(c => c).map(c => '.' + c).join('');
                selectors.push(classes);
            }
             
            // 6. Generic Tag + Type
            selectors.push(el.tagName.toLowerCase() + (el.type ? '[type="' + el.type + '"]' : ''));

            return [...new Set(selectors)]; // Unique only
        }

        const list = getSelectors(target);
        
        // Send to Node.js context
        if (window.recordAction) {
             window.recordAction({
                tagName: target.tagName,
                text: target.innerText?.slice(0, 15),
                selectors: list
            });
        }

    }, true); // Capture phase
`;

async function run() {
    console.log('[Recorder] Launching Browser...');
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    // Prepare Output File
    const dir = path.dirname(OUTPUT_FILE);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(OUTPUT_FILE, `// Multi-Selector Recording started at ${new Date().toISOString()}\n\n`);

    // Expose binding to receive data from browser
    await page.exposeFunction('recordAction', (data: any) => {
        const variableName = `${data.tagName.toLowerCase()}_element`;

        const codeBlock = [
            `// Clicked: ${data.text || data.tagName} `,
            `private readonly ${variableName} = [`,
            ...data.selectors.map((s: string, i: number) =>
                `    '${s}', // ${i + 1}`
            ),
            `];`,
            ``,
            `async click${data.tagName}() {`,
            `    await this.click(this.${variableName}, "Clicked ${data.text || data.tagName}");`,
            `}`,
            `\n`
        ].join('\n');

        console.log(`[Recorded] ${data.tagName} (${data.selectors.length} selectors)`);
        fs.appendFileSync(OUTPUT_FILE, codeBlock);
    });

    // Inject script on every new page load
    await page.addInitScript(injectedScript);

    await page.goto('https://the-internet.herokuapp.com/login'); // Default start
    console.log('[Recorder] Ready! Click around. Close browser to stop.');

    // Keep alive until browser closed
    await page.waitForEvent('close', { timeout: 0 });
    console.log(`[Recorder] Saved to: ${OUTPUT_FILE}`);
}

run();

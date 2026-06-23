import { AIClientFactory } from '../core/ai/AIClientFactory';
import dotenv from 'dotenv';
dotenv.config();

const input = process.argv[2];
const description = process.argv[3] || "Element";

if (!input) {
    console.log(`
    Usage: npm run expand "<selector>" "[optional description]"
    
    Example: 
    npm run expand "#submit-btn" "Submit Login Button"
    `);
    process.exit(1);
}

async function run() {
    console.log(`[Expander] Analyzing: "${input}"...`);

    try {
        const ai = AIClientFactory.getClient();
        if (!ai) {
            console.error("AI client unavailable. Set GEMINI_API_KEY (or AI_PROVIDER=claude + CLAUDE_API_KEY) in a .env file.");
            process.exit(1);
        }
        const prompt = `
        You are a Playwright Selector Expert.
        Input Selector: "${input}"
        Context/Description: "${description}"

        Generate a "Priority List" of 3-5 robust Playwright selectors for this element.
        - Priority 1: ID or Data-TestID (Most precise)
        - Priority 2: Unique Attributes (name, type, etc.)
        - Priority 3: Text Content or Aria Role
        - Priority 4: Resilient XPath or CSS path

        Output ONLY a raw JSON string array. No markdown, no explanations. 
        Example: ["#submit", "button[name='submit']", "text=Submit"]
        `;

        const response = await ai.generateResponse(prompt);
        // Clean up markdown if AI adds it
        const jsonStr = response.replace(/^```json/, '').replace(/```$/, '').trim();

        let selectors: string[];
        try {
            selectors = JSON.parse(jsonStr);
        } catch (e) {
            console.error("Failed to parse AI response as JSON:", response);
            return;
        }

        console.log("\n✅ Generated Priority List (Copy to your Page Object):\n");
        console.log(`private readonly ${camelCase(description)} = [`);
        selectors.forEach((sel, index) => {
            const comment = index === 0 ? " // 1. Primary" : ` // ${index + 1}. Fallback`;
            console.log(`    '${sel}',${comment}`);
        });
        console.log(`];\n`);

    } catch (err: any) {
        console.error("Error expanding selector:", err.message);
    }
}

function camelCase(str: string) {
    return str.replace(/(?:^\w|[A-Z]|\b\w)/g, function (word, index) {
        return index === 0 ? word.toLowerCase() : word.toUpperCase();
    }).replace(/\s+/g, '');
}

run();

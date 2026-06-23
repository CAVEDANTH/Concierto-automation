import { GenerativeModel, GoogleGenerativeAI } from "@google/generative-ai";
import Anthropic from "@anthropic-ai/sdk";
import { EnvLoader } from '../../lib/env/EnvLoader';

// Load environment variables (root .env is auto-loaded by EnvLoader)
// Vertical .env files are loaded per-project in playwright.config.ts

export interface AIClient {
    /**
     * Generates a text response based on a prompt.
     */
    generateResponse(prompt: string, context?: string): Promise<string>;

    /**
     * Analyzes the page state and returns a list of actions to perform.
     * This is for the "Prompt-Based Testing" feature.
     */
    planActions(pageState: any, instruction: string): Promise<any[]>;

    /**
     * Analyzes the DOM/Accessibility tree and suggests a new selector.
     * Optionally uses a semantic description ("The Log Out button") to aid finding the element.
     */
    healSelector(pageState: any, failedSelector: string, errorMsg: string, description?: string): Promise<string | null>;
}

export class AIClientFactory {
    static getClient(): AIClient | null {
        const provider = EnvLoader.get('AI_PROVIDER', 'google');
        const enableAI = EnvLoader.get('ENABLE_AI', 'true') !== 'false'; // Default to true, set to 'false' to disable

        // If AI is disabled, return null
        if (!enableAI) {
            console.warn("AI features explicitly disabled via ENABLE_AI=false in .env.");
            return null;
        }

        try {
            if (provider === 'google') {
                return new GeminiClient();
            } else if (provider === 'claude') {
                return new ClaudeClient();
            } else {
                console.warn(`Unsupported AI Provider: ${provider}. AI features will be disabled.`);
                return null;
            }
        } catch (error: any) {
            // If API key is missing, return null instead of throwing
            if (error.message?.includes('missing in .env') || error.message?.includes('your_Gemini_key_here') || error.message?.includes('your_claude_key_here')) {
                console.warn(`AI features disabled: ${error.message}. Tests will run without AI self-healing.`);
                return null;
            }
            throw error;
        }
    }
}

// --- Implementations ---

class GeminiClient implements AIClient {
    private genAI: GoogleGenerativeAI;
    private model: GenerativeModel;

    constructor() {
        const apiKey = EnvLoader.get('GEMINI_API_KEY');
        if (!apiKey || apiKey === 'your_Gemini_key_here') {
            throw new Error("GEMINI_API_KEY is missing in .env or is a placeholder.");
        }
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ model: "gemini-pro" }); // Or gemini-1.5-flash
    }

    async generateResponse(prompt: string, context?: string): Promise<string> {
        const result = await this.model.generateContent([context || '', prompt]);
        return result.response.text();
    }

    async planActions(pageState: any, instruction: string): Promise<any[]> {
        // Implementation for converting prompt -> Playwright actions
        // simplified for demo
        const prompt = `
        You are a Playwright Automation Agent.
        User Instruction: "${instruction}"
        Current Page Context (Accessibility Tree):
        ${JSON.stringify(pageState, null, 2)}

        Return a valid JSON array of actions to execute. Example:
        [{"action": "click", "selector": "button#submit"}, {"action": "fill", "selector": "#name", "value": "John"}]
        `;
        const result = await this.generateResponse(prompt);
        // Basic cleanup to ensure JSON
        const jsonStr = result.replace(/```json|```/g, '').trim();
        return JSON.parse(jsonStr);
    }

    async healSelector(pageState: any, failedSelector: string, errorMsg: string, description?: string): Promise<string | null> {
        const prompt = `
        I am a Test Automation script. A selector failed.
        Failed Selector: "${failedSelector}"
        Error: "${errorMsg}"
        ${description ? `User Description of Element: "${description}"` : ''}

        Current Page Context (Accessibility Tree):
        ${JSON.stringify(pageState, null, 2)}

        Analyze the tree and find the most likely intended element. 
        If a description is provided, prioritize matching that semantic purpose over the old selector.
        Return ONLY the new CSS selector string. If not found, return "null".
        `;
        const result = await this.generateResponse(prompt);
        return result.trim() === 'null' ? null : result.trim();
    }
}

class ClaudeClient implements AIClient {
    private anthropic: Anthropic;

    constructor() {
        const apiKey = EnvLoader.get('CLAUDE_API_KEY');
        if (!apiKey || apiKey === 'your_claude_key_here') {
            throw new Error("CLAUDE_API_KEY is missing in .env or is a placeholder.");
        }
        this.anthropic = new Anthropic({ apiKey });
    }

    async generateResponse(prompt: string, context?: string): Promise<string> {
        const msg = await this.anthropic.messages.create({
            model: "claude-3-5-sonnet-20240620",
            max_tokens: 1000,
            messages: [{ role: "user", content: `${context || ''}\n\n${prompt}` }],
        });
        // Accessing content safely for TypeScript
        const content = msg.content[0];
        if (content.type === 'text') {
            return content.text;
        }
        return "";
    }

    async planActions(pageState: any, instruction: string): Promise<any[]> {
        // Similar implementation to Gemini, just using Claude
        const prompt = `User Instruction: "${instruction}"\nPage Context: ${JSON.stringify(pageState)}`;
        const response = await this.generateResponse(`Return JSON array of Playwright actions.`, prompt);
        try {
            return JSON.parse(response);
        } catch {
            return [];
        }
    }

    async healSelector(pageState: any, failedSelector: string, errorMsg: string, description?: string): Promise<string | null> {
        const prompt = `Fix this selector: ${failedSelector}. Error: ${errorMsg}. ${description ? `Description: ${description}` : ''}. Context: ${JSON.stringify(pageState)}`;
        const response = await this.generateResponse(`Return ONLY the CSS selector.`, prompt);
        return response;
    }
}

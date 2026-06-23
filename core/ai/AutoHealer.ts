import { Page, Locator } from "@playwright/test";
import { AIClientFactory } from "./AIClientFactory";

export class AutoHealer {
    private page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    /**
     * Smart Locator Wrapper
     * Wraps a Standard Playwright Locator action with Multi-Selector Fallback & AI Auto-healing.
     * 
     * Usage: 
     * await autoHealer.smartClick(["#id", ".class", "text=Submit"], "The main Submit button");
     */
    /** Returns true if the error indicates page/context/browser was closed (e.g. test timeout). */
    private isClosedError(error: any): boolean {
        const msg = error?.message ?? String(error);
        return /closed|Target page|browser has been closed/i.test(msg);
    }

    async smartClick(selectors: string | string[], description?: string) {
        const selectorList = Array.isArray(selectors) ? selectors : [selectors];
        let lastError: any;

        // 1. Phase 1: Deterministic Fallbacks (use config default timeout; no local override)
        for (const selector of selectorList) {
            try {
                await this.page.click(selector);
                return; // Success!
            } catch (error: any) {
                if (this.isClosedError(error)) {
                    throw new Error(`Browser or page was closed (e.g. test timeout). ${error?.message ?? error}`);
                }
                console.warn(`[AutoHealer] Selector '${selector}' failed.`);
                lastError = error;
            }
        }

        // 2. Phase 2: AI Autonomous Healing (skip if page closed)
        if (this.isClosedError(lastError)) {
            throw lastError;
        }
        console.warn(`[AutoHealer] All ${selectorList.length} selectors failed. Engaging AI Healing...`);
        if (description) console.log(`[AutoHealer] Context: "${description}"`);

        const newSelector = await this.heal(selectorList[0], lastError?.message || "Unknown error", description);

        if (newSelector) {
            console.log(`[AutoHealer] Healed! New selector: '${newSelector}'. Retrying...`);
            await this.page.click(newSelector);
        } else {
            throw lastError;
        }
    }

    async smartFill(selectors: string | string[], value: string, description?: string) {
        const selectorList = Array.isArray(selectors) ? selectors : [selectors];
        let lastError: any;

        // 1. Phase 1: Deterministic Fallbacks
        for (const selector of selectorList) {
            try {
                await this.page.fill(selector, value);
                return;
            } catch (error: any) {
                if (this.isClosedError(error)) {
                    throw new Error(`Browser or page was closed (e.g. test timeout). ${error?.message ?? error}`);
                }
                console.warn(`[AutoHealer] Fill selector '${selector}' failed.`);
                lastError = error;
            }
        }

        if (this.isClosedError(lastError)) {
            throw lastError;
        }
        // 2. Phase 2: AI Healing
        console.warn(`[AutoHealer] All fill selectors failed. Engaging AI...`);
        const newSelector = await this.heal(selectorList[0], lastError?.message, description);

        if (newSelector) {
            console.log(`[AutoHealer] Healed! New selector: '${newSelector}'. Retrying...`);
            await this.page.fill(newSelector, value);
        } else {
            throw lastError;
        }
    }

    /**
     * The Core Healing Logic
     */
    private async heal(failedSelector: string, errorMsg: string, description?: string): Promise<string | null> {
        // 1. Capture State (guard: Playwright page may not expose accessibility.snapshot)
        let snapshot: any;
        try {
            const accessibility = (this.page as any).accessibility;
            snapshot = accessibility ? await accessibility.snapshot?.() : undefined;
        } catch (_) {
            snapshot = undefined;
        }
        if (snapshot == null) {
            console.warn("[AutoHealer] Accessibility snapshot unavailable. Skipping AI healing.");
            return null;
        }

        // 2. Consult AI
        const aiClient = AIClientFactory.getClient();
        if (!aiClient) {
            console.warn("[AutoHealer] AI client not available. Skipping AI healing.");
            return null;
        }
        
        try {
            // Pass description to AI Client
            const healedSelector = await aiClient.healSelector(snapshot, failedSelector, errorMsg, description);
            return healedSelector;
        } catch (aiError) {
            console.error("AI Healing Service Failed:", aiError);
            return null;
        }
    }
}

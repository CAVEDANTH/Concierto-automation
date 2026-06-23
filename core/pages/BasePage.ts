/**
 * ============================================================================
 * BASE PAGE OBJECT
 * ============================================================================
 * 
 * This is the base class for all page objects. It provides:
 * - Common page interaction methods (click, fill, etc.)
 * - AI-enhanced AutoHealer integration for self-healing
 * - Stateless design for parallel execution
 * 
 * All page objects should extend this class to inherit common functionality.
 * 
 * @module core/pages/BasePage
 */

import { Page, expect } from '@playwright/test';
import { AutoHealer } from '../ai/AutoHealer';

export class BasePage {
    protected page: Page;
    protected autoHealer: AutoHealer;

    constructor(page: Page) {
        this.page = page;
        this.autoHealer = new AutoHealer(page);
    }

    /**
     * Smart click with multi-selector fallback and AI healing
     * 
     * @param selectors - Single selector string or array of fallback selectors
     * @param description - Optional description for AI healing context
     */
    async click(selectors: string | string[], description?: string): Promise<void> {
        await this.autoHealer.smartClick(selectors, description);
    }

    /**
     * Smart fill with multi-selector fallback and AI healing
     * 
     * @param selectors - Single selector string or array of fallback selectors
     * @param value - Value to fill
     * @param description - Optional description for AI healing context
     */
    async fill(selectors: string | string[], value: string, description?: string): Promise<void> {
        await this.autoHealer.smartFill(selectors, value, description);
    }

    /**
     * Navigate to a URL (uses baseURL from config if relative).
     * Uses domcontentloaded per Playwright best practice (networkidle is flaky and slow).
     *
     * @param url - URL to navigate to (relative or absolute)
     */
    async navigateTo(url: string): Promise<void> {
        await this.page.goto(url, { waitUntil: 'domcontentloaded' });
        await this.page.waitForLoadState('domcontentloaded');
    }

    /**
     * Wait until the network is idle (no in-flight requests for ~500ms), e.g. after clicks
     * or navigation. SPAs with long-polling may never reach true idle — then we apply a short
     * settle delay instead of failing the step.
     */
    protected async waitForNetworkIdle(timeoutMs = 60000): Promise<void> {
        try {
            await this.page.waitForLoadState('networkidle', { timeout: timeoutMs });
        } catch {
            await this.page.waitForTimeout(800);
        }
    }

    /**
     * Universal toast assertion — works in both headed and headless modes.
     *
     * Immediately waits for the toast to become visible, then snapshots the text
     * while it is still visible. Asserting on the snapshotted string avoids the
     * flakiness of polling-based assertions (expect.toBeVisible) which can miss
     * a fast-disappearing toast in headed mode with animations enabled.
     *
     * @param expectedText - Substring or RegExp expected to be present in the toast body
     * @param timeout      - Max ms to wait for the toast to appear (default 15000)
     * @param optional     - When true, a toast that never becomes visible (it may have
     *                       auto-dismissed before we could catch it) is NOT a failure:
     *                       we log a warning and return ''. Use this for transient
     *                       success confirmations whose effect is verified downstream
     *                       (e.g. "Status Updated Successfully"). Leave false when the
     *                       toast itself is the assertion (errors, must-confirm saves).
     * @returns            - Full text content of the toast, or '' if optional and missed
     */
    async waitForToast(expectedText: string | RegExp, timeout = 15000, optional = false): Promise<string> {
        // li.toast-root is the app's standard toast host element.
        // Use .last() — the toast library appends each new toast at the end of the container,
        // so .last() always resolves to the newest toast. .first() would pick a stale,
        // already-dismissed toast from a prior step (e.g. Windows credential toast still
        // present in DOM when the Linux credential toast appears).
        const toast = this.page.locator('li.toast-root').filter({ hasText: expectedText });

        try {
            await toast.last().waitFor({ state: 'visible', timeout });
        } catch (err) {
            if (optional) {
                console.warn(`[BasePage] Toast ${expectedText} not observed within ${timeout}ms — continuing (transient confirmation; it may have auto-dismissed).`);
                return '';
            }
            throw err;
        }

        const message = await toast.last().innerText();

        if (typeof expectedText === 'string') {
            expect(message).toContain(expectedText);
        } else {
            expect(message).toMatch(expectedText);
        }

        return message;
    }
}


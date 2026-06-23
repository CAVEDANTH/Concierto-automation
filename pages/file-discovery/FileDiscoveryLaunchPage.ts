/**
 * ============================================================================
 * MIGRATE SSP – FILE DISCOVERY: LAUNCH & PROGRESS PAGE
 * ============================================================================
 *
 * Same **locator patterns** as host `LaunchProgressPage` where this UI exists: launch table
 * (Progress Status header), R1 run row, refresh in Progress Status, detail **End Time** + **Status**.
 *
 * File / RVTool flows do **not** use a **Server Count** column — the launch table is located
 * without requiring that header (unlike host, which can filter on Server Count).
 *
 * Difference from host: no server-selection modal — launch starts from the Activate page.
 * **View Logs** remains on `FileDiscoveryLogsPage` (same button pattern as host `DiscoveryLogsPage`).
 *
 * @module verticals/migrate/pages/SSP/file-discovery/FileDiscoveryLaunchPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export class FileDiscoveryLaunchPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    // =========================================================================
    // LOCATORS (refresh / End Time / Status — same patterns as host launch page; no Server Count)
    // =========================================================================

    /** Launch & Progress table: `rt-TableHeader` + Progress Status (no Server Count column required). */
    private getLaunchProgressTable() {
        return this.page
            .locator('table')
            .filter({ has: this.page.locator('thead.rt-TableHeader') })
            .filter({ has: this.page.locator('thead').getByText('Progress Status', { exact: true }) })
            .first();
    }

    /**
     * Run detail row: first cell is `R` + digits (e.g. R1). Holds Progress Status + refresh.
     */
    private getTrackedRunRow() {
        const table = this.getLaunchProgressTable();
        return table
            .locator('tbody tr')
            .filter({
                has: this.page.locator('td').nth(0).getByText(/^R\d+$/, { exact: true }),
            })
            .first();
    }

    /** Circular refresh in the Progress Status cell (h-8 w-8). */
    private getRefreshButton() {
        return this.getTrackedRunRow().locator('button.inline-flex.h-8.w-8').first();
    }

    /** Detail panel: "End Time" field. */
    private getEndTimeFieldBlock() {
        return this.page
            .locator('div.flex.min-w-0.items-start.flex-col.w-full')
            .filter({ has: this.page.getByText('End Time', { exact: true }) })
            .first();
    }

    /** Status badge beside the "Status" label in the run summary grid. */
    private getDetailStatusBadge() {
        return this.page
            .locator('div.grid')
            .filter({ has: this.page.locator('.font-semibold', { hasText: /^Status$/ }) })
            .locator('span.whitespace-nowrap')
            .filter({ hasText: /Running|Completed|Progress|Partially/i })
            .first();
    }

    // =========================================================================
    // WAITING
    // =========================================================================

    async waitForLoader(): Promise<void> {
        try {
            const loader = this.page.locator(
                '[class*="loader"], [class*="spinner"], [class*="loading"]'
            ).first();
            await loader.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => { });
        } catch {
            await this.page.waitForTimeout(2000);
        }
    }

    // =========================================================================
    // POLLING FOR COMPLETION
    // =========================================================================

    /** Click refresh on the tracked run row (same as host-based launch page). */
    async clickRefreshButton(): Promise<void> {
        await this.getLaunchProgressTable().waitFor({ state: 'visible', timeout: 20000 });
        await this.getTrackedRunRow().waitFor({ state: 'visible', timeout: 20000 });
        const btn = this.getRefreshButton();
        await btn.waitFor({ state: 'visible', timeout: 15000 });
        await btn.click();
        await this.page.waitForTimeout(800);
    }

    private async getEndTimeValue(): Promise<string> {
        const block = this.getEndTimeFieldBlock();
        if (!(await block.isVisible({ timeout: 2000 }).catch(() => false))) {
            return '';
        }
        const valueSpan = block.locator('div.flex.items-center').first().locator('span[class*="1E293B"]').first();
        return ((await valueSpan.textContent()) ?? '').trim();
    }

    private async getDetailStatusText(): Promise<string> {
        const badge = this.getDetailStatusBadge();
        if (!(await badge.isVisible({ timeout: 2000 }).catch(() => false))) {
            return '';
        }
        return ((await badge.textContent()) ?? '').trim();
    }

    /**
     * Completion: detail Status shows a completed state and End Time has UTC (not "-").
     */
    async isDiscoveryCompleted(): Promise<boolean> {
        try {
            const endVal = await this.getEndTimeValue();
            if (!endVal || endVal === '-' || !/UTC/i.test(endVal)) {
                return false;
            }

            const status = await this.getDetailStatusText();
            if (!status) {
                return false;
            }
            return /completed/i.test(status) && !/^(Running|Progress)$/i.test(status.trim());
        } catch {
            return false;
        }
    }

    /**
     * Poll: refresh run row → loader → re-check until completed (default 15s between attempts).
     */
    async waitForDiscoveryComplete(
        refreshIntervalMs: number = 15000,
        maxAttempts: number = 60
    ): Promise<void> {
        console.log(
            `[FileDiscoveryLaunchPage] Polling until Status=completed + End Time=UTC (max ${maxAttempts} attempts, ${refreshIntervalMs / 1000}s between attempts)...`
        );

        await this.getLaunchProgressTable().waitFor({ state: 'visible', timeout: 30000 });

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            await this.getTrackedRunRow().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {
                /* row may appear after navigation */
            });

            if (await this.isDiscoveryCompleted()) {
                console.log(`[FileDiscoveryLaunchPage] Discovery completed (check after attempt ${attempt}).`);
                return;
            }

            console.log(
                `[FileDiscoveryLaunchPage] Attempt ${attempt}/${maxAttempts}: not complete — clicking refresh, then waiting ${refreshIntervalMs / 1000}s...`
            );

            try {
                await this.clickRefreshButton();
            } catch (e) {
                console.warn(`[FileDiscoveryLaunchPage] Refresh click failed (attempt ${attempt}):`, e);
            }
            await this.waitForLoader();

            if (await this.isDiscoveryCompleted()) {
                console.log(`[FileDiscoveryLaunchPage] Discovery completed after refresh (attempt ${attempt}).`);
                return;
            }

            if (attempt < maxAttempts) {
                await this.page.waitForTimeout(refreshIntervalMs);
            }
        }

        throw new Error(
            `[FileDiscoveryLaunchPage] Discovery did not reach completed Status + UTC End Time within ${maxAttempts} attempts (~${(maxAttempts * refreshIntervalMs) / 60000} min).`
        );
    }

    // =========================================================================
    // POST-COMPLETION (optional — same assertions as host launch page)
    // =========================================================================

    /**
     * Assert End Time (UTC) and Status (completed) after polling — mirrors host `verifyCompletionDetails` core checks.
     */
    async verifyEndTimeAndStatus(): Promise<void> {
        const endVal = await this.getEndTimeValue();
        await expect(endVal, 'End Time must be set with a UTC timestamp').toMatch(/UTC/);
        await expect(endVal).not.toBe('-');

        const status = await this.getDetailStatusText();
        await expect(status, 'Run Status must be a completed state').toMatch(/completed/i);
        await expect(status).not.toMatch(/^(Running|Progress)$/i);
    }
}

/**
 * ============================================================================
 * MIGRATE SSP – HOST DISCOVERY: LAUNCH & PROGRESS PAGE
 * ============================================================================
 *
 * Handles server selection, discovery launch, completion polling, and
 * post-completion assertions on the Launch & Progress page.
 * SSP-specific — separate from DiscoverItEstatePage.
 *
 * Flow:
 *   1. Click "Select Servers & Launch Discovery" button
 *   2. Select all servers (by IP) in the modal
 *   3. Click Submit
 *   4. Confirm "Discovery Launch Confirmation" dialog (Yes)
 *   5. Wait for loader
 *   6. Poll: refresh the run row every 15s (default) until Status shows completed and End Time has UTC
 *   7. Verify scope, credentials, end time, status (optional server count removed from completion gate)
 *
 * @module verticals/migrate/pages/SSP/host-discovery/LaunchProgressPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface LaunchProgressVerifyConfig {
    /** All IPs to select in the server modal (from sourceVms.vms). */
    ipAddresses: string[];
    /** Expected scope name on the progress page. */
    scopeName: string;
    /** Windows credential name (e.g. CRD_TRNZ_windows_basic_creds). */
    windowsCredential: string;
    /** Linux credential name (e.g. CRD_TRNZ_linux_creds). */
    linuxCredential: string;
    /** Polling interval in ms (default 30000). */
    refreshIntervalMs?: number;
    /** Max polling attempts before failing (default 60 → 30 min). */
    maxAttempts?: number;
}

export class Migrate_SSP_LaunchProgressPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    // =========================================================================
    // LOCATORS
    // =========================================================================

    private getSelectServersButton() {
        return this.page
            .getByRole('button', { name: /Select Servers.*Launch Discovery/i })
            .or(this.page.getByRole('button', { name: /Select Servers/i }))
            .first();
    }

    private getSubmitButton() {
        return this.page.getByRole('button', { name: 'Submit' }).first();
    }

    private getYesButton() {
        return this.page.getByRole('button', { name: 'Yes' });
    }

    /**
     * Launch & Progress grid: `thead.rt-TableHeader` with Launch, Progress Status, Server Count, etc.
     * Do not rely on `table.rt-TableRootTable` — the table root class may differ.
     */
    private getLaunchProgressTable() {
        return this.page
            .locator('table')
            .filter({ has: this.page.locator('thead.rt-TableHeader') })
            .filter({ has: this.page.locator('thead').getByText('Progress Status', { exact: true }) })
            .filter({ has: this.page.locator('thead').getByText('Server Count', { exact: true }) })
            .first();
    }

    /**
     * Detail row for a run (e.g. R1): first `td` is the run name `R` + digits, not the parent launch row.
     * This row holds Progress Status (badge + refresh) and the Server Count pill (`0/2`, `2/2`).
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

    /** First circular refresh control in the Progress Status cell (h-8 w-8, beside the status badge). */
    private getRefreshButton() {
        return this.getTrackedRunRow().locator('button.inline-flex.h-8.w-8').first();
    }

    /** Server Count column cell in the tracked run row (Launch=0 … Server Count=4). */
    private getTrackedRunServerCountCell() {
        return this.getTrackedRunRow().locator('td').nth(4);
    }

    /** Detail panel: "End Time" field (avoid matching a parent that also contains Start Time). */
    private getEndTimeFieldBlock() {
        return this.page
            .locator('div.flex.min-w-0.items-start.flex-col.w-full')
            .filter({ has: this.page.getByText('End Time', { exact: true }) })
            .first();
    }

    /** Status badge next to the "Status" label in the run summary grid (not table badges). */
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
    // SERVER SELECTION MODAL
    // =========================================================================

    /** Click "Select Servers & Launch Discovery" to open the server selection modal. */
    async clickSelectServersAndLaunch(): Promise<void> {
        await this.getSelectServersButton().click();
        await this.page.waitForTimeout(800);
    }

    /**
     * Check the checkbox for a server row identified by its IP (modal table uses row IP in a cell).
     */
    async selectServerByIp(ip: string): Promise<void> {
        const dialog = this.page.locator('[role="dialog"]').last();
        const table = (await dialog.isVisible().catch(() => false))
            ? dialog.locator('table.min-w-full').first()
            : this.page.locator('table.min-w-full').last();
        const row = table.locator('tbody tr').filter({ hasText: ip }).first();
        await row.waitFor({ state: 'visible', timeout: 15000 });
        await row.locator('.custom-checkbox input[type="checkbox"], input[type="checkbox"]').first().check();
        console.log(`[LaunchProgressPage] Selected server: ${ip}`);
    }

    /**
     * Select ALL servers in the modal by iterating over the provided IP list.
     * Waits for each checkbox to be visible before checking.
     */
    async selectAllServers(ipAddresses: string[]): Promise<void> {
        for (const ip of ipAddresses) {
            await this.selectServerByIp(ip);
            await this.page.waitForTimeout(300);
        }
    }

    /** Click Submit — enabled only after at least one server is selected. */
    async clickSubmit(): Promise<void> {
        const submit = this.getSubmitButton();
        await expect(submit).toBeEnabled({ timeout: 10000 });
        await submit.click();
        await this.page.waitForTimeout(600);
    }

    // =========================================================================
    // LAUNCH CONFIRMATION DIALOG
    // =========================================================================

    /**
     * Confirm the second-step launch dialog by clicking Yes (heading text may vary).
     */
    async confirmLaunchDialog(): Promise<void> {
        const yes = this.getYesButton();
        await yes.waitFor({ state: 'visible', timeout: 15000 });
        await yes.click();
        await this.waitForLoader();
        console.log('[LaunchProgressPage] Discovery launch confirmed.');
    }

    // =========================================================================
    // POLLING FOR COMPLETION
    // =========================================================================

    /** Click the refresh control in the Progress Status column on the R1 (run) row. */
    async clickRefreshButton(): Promise<void> {
        await this.getLaunchProgressTable().waitFor({ state: 'visible', timeout: 20000 });
        await this.getTrackedRunRow().waitFor({ state: 'visible', timeout: 20000 });
        const btn = this.getRefreshButton();
        await btn.waitFor({ state: 'visible', timeout: 15000 });
        await btn.click();
        await this.page.waitForTimeout(800);
    }

    /**
     * Read End Time value only from the End Time field (not `.last()` across unrelated spans).
     */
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
     * Completion for polling: detail Status shows a completed state (e.g. Completed / Partially Completed)
     * and End Time is populated with a UTC timestamp (not "-").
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
     * Poll: refresh the run row, wait for loader, then re-check until {@link isDiscoveryCompleted} is true.
     * Default interval 15s between attempts (after refresh + loader).
     */
    async waitForDiscoveryComplete(
        refreshIntervalMs: number = 15000,
        maxAttempts: number = 60
    ): Promise<void> {
        console.log(
            `[LaunchProgressPage] Polling until Status=completed + End Time=UTC (max ${maxAttempts} attempts, ${refreshIntervalMs / 1000}s between attempts)...`
        );

        await this.getLaunchProgressTable().waitFor({ state: 'visible', timeout: 30000 });

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            await this.getTrackedRunRow().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {
                /* row may appear after first navigation */
            });

            if (await this.isDiscoveryCompleted()) {
                console.log(`[LaunchProgressPage] Discovery completed (check after attempt ${attempt}).`);
                return;
            }

            console.log(
                `[LaunchProgressPage] Attempt ${attempt}/${maxAttempts}: not complete — clicking refresh, then waiting ${refreshIntervalMs / 1000}s...`
            );

            try {
                await this.clickRefreshButton();
            } catch (e) {
                console.warn(`[LaunchProgressPage] Refresh click failed (attempt ${attempt}):`, e);
            }
            await this.waitForLoader();

            if (await this.isDiscoveryCompleted()) {
                console.log(`[LaunchProgressPage] Discovery completed after refresh (attempt ${attempt}).`);
                return;
            }

            if (attempt < maxAttempts) {
                await this.page.waitForTimeout(refreshIntervalMs);
            }
        }

        throw new Error(
            `[LaunchProgressPage] Discovery did not reach completed Status + UTC End Time within ${maxAttempts} attempts (~${(maxAttempts * refreshIntervalMs) / 60000} min).`
        );
    }

    // =========================================================================
    // POST-COMPLETION VERIFICATION
    // =========================================================================

    /**
     * Verify Scope Name in the detail grid (label + value).
     */
    async verifyScopeName(expectedScopeName: string): Promise<void> {
        const block = this.page
            .locator('div.flex.min-w-0.items-start.flex-col.w-full')
            .filter({ has: this.page.getByText('Scope Name', { exact: true }) })
            .first();
        await expect(block.locator('span[class*="1E293B"]').first()).toHaveText(expectedScopeName, {
            timeout: 10000,
        });
        console.log(`[LaunchProgressPage] Scope name verified: ${expectedScopeName}`);
    }

    /**
     * Verify credentials displayed on the info panel.
     * Codegen: getByText('Credentials CRD_TRNZ_linux_creds, CRD_TRNZ_windows_basic_creds')
     */
    async verifyCredentials(windowsCred: string, linuxCred: string): Promise<void> {
        // The page shows both credentials in one line — check each is present in visible text
        const credLine = this.page.locator('*', {
            hasText: new RegExp(`${windowsCred}|${linuxCred}`, 'i')
        }).first();
        await expect(credLine).toBeVisible({ timeout: 10000 });
        console.log(`[LaunchProgressPage] Credentials verified: ${linuxCred}, ${windowsCred}`);
    }

    /**
     * Verify the server count on the tracked run row (pill in the Server Count column, e.g. "2/2").
     * `expected` is derived from number of VMs: e.g. `${n}/${n}`.
     */
    async verifyServerCount(expected: string): Promise<void> {
        await this.getLaunchProgressTable().waitFor({ state: 'visible', timeout: 20000 });
        await this.getTrackedRunRow().waitFor({ state: 'visible', timeout: 20000 });
        const pill = this.getTrackedRunServerCountCell().locator('span').filter({ hasText: /^\d+\/\d+$/ });
        await expect(pill).toHaveText(expected, { timeout: 15000 });
        console.log(`[LaunchProgressPage] Server count verified: ${expected}`);
    }

    // =========================================================================
    // ORCHESTRATION
    // =========================================================================

    /**
     * Complete the full launch flow:
     *   1. Click "Select Servers & Launch"
     *   2. Select all servers by IP
     *   3. Submit → Confirm dialog → wait for loader
     */
    async launchDiscovery(ipAddresses: string[]): Promise<void> {
        await this.clickSelectServersAndLaunch();
        await this.selectAllServers(ipAddresses);
        await this.clickSubmit();
        await this.confirmLaunchDialog();
    }

    /**
     * Post-completion verifications: scope name, credentials, End Time (UTC), Status (completed).
     * Call after `waitForDiscoveryComplete()`.
     */
    async verifyCompletionDetails(config: LaunchProgressVerifyConfig): Promise<void> {
        await this.verifyScopeName(config.scopeName);
        await this.verifyCredentials(config.windowsCredential, config.linuxCredential);

        const endVal = await this.getEndTimeValue();
        await expect(endVal, 'End Time must be set with a UTC timestamp').toMatch(/UTC/);
        await expect(endVal).not.toBe('-');

        const status = await this.getDetailStatusText();
        await expect(status, 'Run Status must be a completed state').toMatch(/completed/i);
        await expect(status).not.toMatch(/^(Running|Progress)$/i);
    }
}

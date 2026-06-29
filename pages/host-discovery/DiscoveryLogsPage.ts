/**
 * ============================================================================
 * MIGRATE SSP – HOST DISCOVERY: DISCOVERY LOGS PAGE
 * ============================================================================
 *
 * Handles the Discovery Logs modal and Component Details tab from the
 * Launch & Progress page.  SSP-specific — separate from DiscoverItEstateDiscoveryLogsPage.
 *
 * Discovery Logs flow (IP-based discovery):
 *   1. Click "View Logs" button (nth(1))
 *   2. Click refresh inside the modal (button.first())
 *   3. For each log section (Discovery Engine, L1, Windows, Linux):
 *      a. Expand section (click its header)
 *      b. Scroll frame-by-frame collecting all log entries
 *      c. Verify no [Error]/[ERROR] entries exist
 *      d. Collapse section (close SVG button)
 *   4. Close the logs modal
 *
 * Component Details flow:
 *   Click "Component Details" tab → read all rows (CI name, type, IP, OS)
 *   → store in sharedData.componentDetails[]
 *
 * @module verticals/migrate/pages/SSP/host-discovery/DiscoveryLogsPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface ComponentDetail {
    ciName: string;
    ciType: string;
    ipAddress: string;
    osType: string;
}

export class Migrate_SSP_DiscoveryLogsPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    // =========================================================================
    // LOCATORS
    // =========================================================================

    /** Second "View Logs" button on the Launch & Progress row. Codegen: nth(1). */
    private getViewLogsButton() {
        return this.page.getByRole('button', { name: 'View Logs' }).nth(1);
    }

    /**
     * Refresh button inside the logs modal.
     * Codegen: page.getByRole('button').first()
     */
    private getLogsRefreshButton() {
        return this.page.getByRole('button').first();
    }

    /**
     * Collapse/close SVG button for an expanded log section.
     * Codegen: .w-full.flex.justify-between.items-center.px-5.py-2.bg-white > div > .flex > svg
     */
    private getSectionCollapseButton() {
        return this.page.locator(
            '.w-full.flex.justify-between.items-center.px-5.py-2.bg-white > div > .flex > svg'
        ).first();
    }

    /** Close button for the modal (second button — first is refresh). */
    private getModalCloseButton() {
        return this.page.getByRole('button').nth(1);
    }

    /** Component Details tab button (SSP renders this as a div.common-tab, not a real button). */
    private getComponentDetailsButton() {
        return this.page
            .locator('div.common-tab')
            .filter({ has: this.page.locator('span', { hasText: 'Component Details' }) })
            .first();
    }

    // =========================================================================
    // MODAL OPEN / REFRESH
    // =========================================================================

    /** Open the Discovery Logs modal. */
    async clickViewLogs(): Promise<void> {
        await this.getViewLogsButton().click();
        await this.page.waitForTimeout(1200);
    }

    /** Click the refresh button inside the logs modal to load latest logs. */
    async refreshLogs(): Promise<void> {
        await this.getLogsRefreshButton().click();
        await this.page.waitForTimeout(1500);
    }

    // =========================================================================
    // LOG SECTION EXPANSION & SCROLLING
    // =========================================================================

    /**
     * Expand a log section by clicking its header text.
     * The section header contains the section name (e.g. "Discovery Engine Logs").
     */
    async expandLogSection(sectionName: string): Promise<void> {
        const header = this.page
            .getByText(sectionName, { exact: false })
            .or(this.page.locator('button, div[role="button"]', { hasText: sectionName }))
            .first();
        await header.waitFor({ state: 'visible', timeout: 10000 });
        await header.click();
        await this.page.waitForTimeout(800);
        console.log(`[DiscoveryLogsPage] Expanded section: "${sectionName}"`);
    }

    /** Collapse the currently expanded log section using the close SVG. */
    async collapseLogSection(): Promise<void> {
        const closeBtn = this.getSectionCollapseButton();
        const visible = await closeBtn.isVisible().catch(() => false);
        if (visible) {
            await closeBtn.click();
            await this.page.waitForTimeout(500);
        }
    }

    /**
     * Scroll through a log section frame-by-frame, verifying no error logs at each position.
     *
     * Strategy (selector-agnostic):
     *   1. Find the actual scrollable log container at runtime by evaluating the DOM —
     *      picks the visible element whose scrollHeight > clientHeight and is not the body/html.
     *   2. Scroll it in increments via page.evaluate until scrollTop stops changing (end reached).
     *   3. Verify no [Error]/[ERROR] entries at each frame.
     *   4. Falls back to mouse.wheel() on the visible log text if no scrollable element is found.
     */
    private async scrollAndVerifySection(sectionName: string): Promise<void> {
        const scrollStep = 300; // pixels per frame

        // ── Step 1: find the scrollable container at runtime ──────────────────
        // Assign a temporary data attribute to the deepest scrollable element
        // so Playwright can re-locate it without fragile CSS paths.
        const foundScrollable = await this.page.evaluate((step) => {
            // Walk all elements; pick the deepest one that is scrollable and visible
            const all = Array.from(document.querySelectorAll('*'));
            for (let i = all.length - 1; i >= 0; i--) {
                const el = all[i] as HTMLElement;
                const tag = el.tagName.toLowerCase();
                if (tag === 'html' || tag === 'body') continue;
                if (el.scrollHeight > el.clientHeight + 5) {
                    const style = window.getComputedStyle(el);
                    const overflow = style.overflow + style.overflowY;
                    if (/auto|scroll/.test(overflow)) {
                        el.setAttribute('data-pw-log-scroll', 'true');
                        return true;
                    }
                }
            }
            return false;
        }, scrollStep);

        if (foundScrollable) {
            // ── Step 2: scroll the discovered container frame-by-frame ────────
            const container = this.page.locator('[data-pw-log-scroll="true"]').last();
            let previousScrollTop = -1;
            let attempts = 0;
            const maxAttempts = 200;

            while (attempts < maxAttempts) {
                await this.verifyNoErrorsInCurrentView(sectionName);

                const currentScrollTop: number = await container.evaluate((el, step) => {
                    el.scrollTop = el.scrollTop + step;
                    return el.scrollTop;
                }, scrollStep);

                await this.page.waitForTimeout(350);

                if (currentScrollTop === previousScrollTop) {
                    // Reached the end — one final check
                    await this.verifyNoErrorsInCurrentView(sectionName);
                    break;
                }
                previousScrollTop = currentScrollTop;
                attempts++;
            }

            // Clean up the temp attribute
            await this.page.evaluate(() => {
                document.querySelectorAll('[data-pw-log-scroll]').forEach(el => {
                    el.removeAttribute('data-pw-log-scroll');
                });
            });

            console.log(`[DiscoveryLogsPage] Section "${sectionName}" scrolled (${attempts} frames, runtime container).`);
        } else {
            // ── Fallback: mouse wheel on the visible log text area ────────────
            console.warn(`[DiscoveryLogsPage] No scrollable container found for "${sectionName}" — using mouse.wheel fallback.`);

            // Click a visible log entry to focus the area
            const visibleLog = this.page.locator('*', { hasText: /\[Info\]|\[DEBUG\]|\[WARN\]/i }).first();
            const logVisible = await visibleLog.isVisible().catch(() => false);

            if (logVisible) {
                const box = await visibleLog.boundingBox();
                if (box) {
                    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                }
            }

            // Wheel-scroll until no movement for 3 consecutive attempts
            let stillScrolls = true;
            let noChangeCount = 0;
            let attempts = 0;

            while (stillScrolls && attempts < 200) {
                await this.verifyNoErrorsInCurrentView(sectionName);
                await this.page.mouse.wheel(0, scrollStep);
                await this.page.waitForTimeout(350);
                noChangeCount++;
                if (noChangeCount >= 3) stillScrolls = false;
                attempts++;
            }

            await this.verifyNoErrorsInCurrentView(sectionName);
            console.log(`[DiscoveryLogsPage] Section "${sectionName}" scrolled via mouse.wheel (${attempts} frames).`);
        }
    }

    /**
     * Check all currently visible log entries for [Error]/[ERROR] markers.
     * Throws if any errors are found.
     */
    private async verifyNoErrorsInCurrentView(sectionName: string): Promise<void> {
        const errorLogs = this.page.locator(
            '*',
            { hasText: /\[Error\]|\[ERROR\]/i }
        );
        const count = await errorLogs.count().catch(() => 0);
        if (count > 0) {
            const sample = await errorLogs.first().textContent().catch(() => '');
            throw new Error(
                `Error log found in "${sectionName}". Sample: ${sample?.trim().substring(0, 200)}`
            );
        }
    }

    // =========================================================================
    // PER-SECTION VERIFICATION HELPERS
    // =========================================================================

    private async verifySection(sectionName: string): Promise<void> {
        await this.expandLogSection(sectionName);
        await this.scrollAndVerifySection(sectionName);
        await this.collapseLogSection();
    }

    private async hasSectionVisible(sectionName: string): Promise<boolean> {
        return this.page
            .getByText(sectionName, { exact: false })
            .first()
            .isVisible({ timeout: 2000 })
            .catch(() => false);
    }

    // =========================================================================
    // FULL LOGS VERIFICATION ORCHESTRATION
    // =========================================================================

    /**
     * Open the logs modal, refresh, then verify all discovery log sections.
     * Sections for IP-based host discovery:
     *   - Discovery Engine Logs (always present)
     *   - L1 Logs (always present)
     *   - Windows Discovery Logs (if Windows VM was in scope)
     *   - Linux Discovery Logs (if Linux VM was in scope)
     *
     * @param hasWindows  Whether to expect + verify Windows Discovery Logs
     * @param hasLinux    Whether to expect + verify Linux Discovery Logs
     */
    async verifyDiscoveryLogs(hasWindows: boolean = true, hasLinux: boolean = true): Promise<void> {
        await this.clickViewLogs();
        await this.refreshLogs();

        // Discovery Engine Logs
        await this.verifySection('Discovery Engine Logs');

        // L1 Logs
        const hasL1 = await this.hasSectionVisible('L1 Logs');
        if (hasL1) {
            await this.verifySection('L1 Logs');
        }

        // Windows Discovery Logs
        if (hasWindows) {
            const hasWin = await this.hasSectionVisible('Windows Discovery Logs');
            if (hasWin) {
                await this.verifySection('Windows Discovery Logs');
            }
        }

        // Linux Discovery Logs
        if (hasLinux) {
            const hasLin = await this.hasSectionVisible('Linux Discovery Logs');
            if (hasLin) {
                await this.verifySection('Linux Discovery Logs');
            }
        }

        console.log('[DiscoveryLogsPage] All discovery log sections verified with no errors.');

        // Close the modal
        await this.closeLogsModal();
    }

    /** Close the logs modal. */
    async closeLogsModal(): Promise<void> {
        // Try a dedicated close/X button first
        const closeBtn = this.page
            .getByRole('button', { name: /close|×|✕/i })
            .or(this.getModalCloseButton());
        const visible = await closeBtn.first().isVisible().catch(() => false);
        if (visible) {
            await closeBtn.first().click();
        } else {
            // Fallback: press Escape
            await this.page.keyboard.press('Escape');
        }
        await this.page.waitForTimeout(600);
    }

    // =========================================================================
    // COMPONENT DETAILS
    // =========================================================================

    /** Click the "Component Details" tab/button. */
    async clickComponentDetails(): Promise<void> {
        await this.getComponentDetailsButton().click();
        await this.page.waitForTimeout(800);
    }

    /** True when at least one table row exposes a valid IPv4 address (i.e. real data has rendered). */
    private async hasComponentDetailRow(): Promise<boolean> {
        const ipRe = /^\d{1,3}(\.\d{1,3}){3}$/;
        const rows = this.page.getByRole('row');
        const rowCount = await rows.count().catch(() => 0);
        for (let i = 1; i < rowCount; i++) {
            const cells = rows.nth(i).getByRole('cell');
            if ((await cells.count().catch(() => 0)) < 4) continue;
            const ip = (await cells.nth(3).textContent().catch(() => ''))?.trim() ?? '';
            if (ipRe.test(ip)) return true;
        }
        return false;
    }

    /**
     * The Component Details table loads lazily and renders below the fold, so a fixed
     * wait extracts zero rows (rows aren't in the DOM yet). Wait for the network to settle,
     * then scroll the table's scrollable container down in steps until data rows appear.
     */
    private async waitForComponentDetailsRows(timeoutMs = 30000): Promise<void> {
        await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
            if (await this.hasComponentDetailRow()) return;
            // Nudge the deepest scrollable container (and the window) so lazy rows render.
            await this.page.evaluate(() => {
                const all = Array.from(document.querySelectorAll('*')) as HTMLElement[];
                for (let i = all.length - 1; i >= 0; i--) {
                    const el = all[i];
                    const tag = el.tagName.toLowerCase();
                    if (tag === 'html' || tag === 'body') continue;
                    if (el.scrollHeight > el.clientHeight + 5) { el.scrollBy(0, 400); }
                }
                window.scrollBy(0, 400);
            }).catch(() => {});
            await this.page.waitForTimeout(800);
        }
    }

    /**
     * Extract component details from the table rows.
     * Each row contains: CI Name | CI Type | IP Address | OS Type
     *
     * Codegen examples:
     *   getByRole('cell', { name: 'odleapp' })          → CI Name
     *   getByRole('cell', { name: 'VMWareVMInstance' }) → CI Type
     *   getByRole('cell', { name: '10.20.16.140' })     → IP Address
     *   locator('span').filter({ hasText: 'Linux' })    → OS Type
     *
     * Returns an array for all rows found and stores in sharedData.
     */
    async extractComponentDetails(): Promise<ComponentDetail[]> {
        await this.clickComponentDetails();
        // Wait for the lazily-loaded table to render its data rows (scrolls to trigger render).
        await this.waitForComponentDetailsRows();

        const rows = this.page.getByRole('row');
        const rowCount = await rows.count().catch(() => 0);
        const details: ComponentDetail[] = [];

        // Start at index 1 to skip header row.
        // Current SSP table columns (per rt-TableRootTable markup):
        //   [0] Checkbox
        //   [1] Host Name
        //   [2] Type (CI Type)
        //   [3] IP Address
        //   [4] FQDN
        //   [5] OS Type (e.g. "Windows" / "Linux")
        //   [6] OS Version
        //   [7] View CMDB / actions
        for (let i = 1; i < rowCount; i++) {
            const row = rows.nth(i);
            const cells = row.getByRole('cell');
            const cellCount = await cells.count().catch(() => 0);
            if (cellCount < 6) continue;

            const ciName = (await cells.nth(1).textContent().catch(() => ''))?.trim() ?? '';
            const ciType = (await cells.nth(2).textContent().catch(() => ''))?.trim() ?? '';
            const ipAddress = (await cells.nth(3).textContent().catch(() => ''))?.trim() ?? '';
            const osType = (await cells.nth(5).textContent().catch(() => ''))?.trim() ?? '';

            // Skip group-header / scope-name rows — they don't contain a valid IP address
            const isValidRow = ciName && /^\d{1,3}(\.\d{1,3}){3}$/.test(ipAddress);
            if (!isValidRow) continue;

            details.push({ ciName, ciType, ipAddress, osType });
            console.log(`[DiscoveryLogsPage] CI: ${ciName} | Type: ${ciType} | IP: ${ipAddress} | OS: ${osType}`);
        }

        console.log(`[DiscoveryLogsPage] Extracted ${details.length} component detail(s).`);
        return details;
    }

    /**
     * Verify that expected IPs appear in the Component Details table.
     */
    async verifyComponentIPs(expectedIps: string[]): Promise<void> {
        for (const ip of expectedIps) {
            const cell = this.page
                .getByRole('cell', { name: ip })
                .or(this.page.locator('td', { hasText: ip }).first());
            await expect(cell.first()).toBeVisible({ timeout: 8000 });
            console.log(`[DiscoveryLogsPage] Component IP verified: ${ip}`);
        }
    }
}

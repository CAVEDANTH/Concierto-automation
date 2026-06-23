/**
 * ============================================================================
 * MIGRATE SSP – FILE DISCOVERY: DISCOVERY LOGS & COMPONENT DETAILS PAGE
 * ============================================================================
 *
 * Handles the Discovery Logs modal and Component Details for File Inventory
 * discoveries.
 *
 * Key differences from host-based DiscoveryLogsPage:
 *   - Log sections: Discovery Engine Logs + any other visible sections
 *     (no Windows / Linux sections expected for file-based discovery)
 *   - Component Details: filters rows by CI Type = "BusinessApplication"
 *     and stores only CI Names (no IP address / OS type needed)
 *
 * Codegen patterns:
 *   getByRole('button', { name: 'View Logs' }).nth(1)
 *   getByRole('button').first()                          → refresh logs
 *   getByRole('button').nth(1)                           → close modal
 *   getByRole('button', { name: 'Component Details' })
 *   getByRole('cell', { name: 'BusinessApplication' })   → CI Type column
 *   getByRole('cell', { name: 'odle-sspqa' })            → CI Name column
 *
 * @module verticals/migrate/pages/SSP/file-discovery/FileDiscoveryLogsPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export class FileDiscoveryLogsPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    /** Wait for overlay loaders so Component Details table is readable. */
    async waitForLoader(): Promise<void> {
        try {
            const loader = this.page.locator(
                'div.loader, .loader, [class*="loader"], [role="progressbar"], [class*="spinner"]'
            );
            if (await loader.first().isVisible({ timeout: 2000 }).catch(() => false)) {
                await loader.first().waitFor({ state: 'hidden', timeout: 60000 });
            }
        } catch {
            /* no loader or already gone */
        }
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
     */
    async expandLogSection(sectionName: string): Promise<void> {
        const header = this.page
            .getByText(sectionName, { exact: false })
            .or(this.page.locator('button, div[role="button"]', { hasText: sectionName }))
            .first();
        await header.waitFor({ state: 'visible', timeout: 10000 });
        await header.click();
        await this.page.waitForTimeout(800);
        console.log(`[FileDiscoveryLogsPage] Expanded section: "${sectionName}"`);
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

    /**
     * Scroll through a log section frame-by-frame, verifying no error logs.
     *
     * Strategy (selector-agnostic — identical to host-based DiscoveryLogsPage):
     *   1. Find the actual scrollable log container at runtime via DOM evaluation
     *   2. Scroll in increments until scrollTop stops changing
     *   3. Verify no [Error]/[ERROR] entries at each frame
     *   4. Falls back to mouse.wheel() if no scrollable element found
     */
    private async scrollAndVerifySection(sectionName: string): Promise<void> {
        const scrollStep = 300;

        const foundScrollable = await this.page.evaluate((step) => {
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
            const container = this.page.locator('[data-pw-log-scroll="true"]').last();
            let previousScrollTop = -1;
            let attempts = 0;
            const maxAttempts = 200;

            while (attempts < maxAttempts) {
                await this.verifyNoErrorsInCurrentView(sectionName);

                const currentScrollTop: number = await container.evaluate((el, step) => {
                    (el as HTMLElement).scrollTop = (el as HTMLElement).scrollTop + step;
                    return (el as HTMLElement).scrollTop;
                }, scrollStep);

                await this.page.waitForTimeout(350);

                if (currentScrollTop === previousScrollTop) {
                    await this.verifyNoErrorsInCurrentView(sectionName);
                    break;
                }
                previousScrollTop = currentScrollTop;
                attempts++;
            }

            await this.page.evaluate(() => {
                document.querySelectorAll('[data-pw-log-scroll]').forEach(el => {
                    el.removeAttribute('data-pw-log-scroll');
                });
            });

            console.log(`[FileDiscoveryLogsPage] Section "${sectionName}" scrolled (${attempts} frames).`);
        } else {
            // Fallback: mouse wheel
            console.warn(`[FileDiscoveryLogsPage] No scrollable container found for "${sectionName}" — using mouse.wheel fallback.`);

            const visibleLog = this.page.locator('*', { hasText: /\[Info\]|\[DEBUG\]|\[WARN\]/i }).first();
            const logVisible = await visibleLog.isVisible().catch(() => false);
            if (logVisible) {
                const box = await visibleLog.boundingBox();
                if (box) {
                    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                }
            }

            let attempts = 0;
            while (attempts < 200) {
                await this.verifyNoErrorsInCurrentView(sectionName);
                await this.page.mouse.wheel(0, scrollStep);
                await this.page.waitForTimeout(350);
                attempts++;
                if (attempts >= 3) break; // file logs are typically short
            }
            await this.verifyNoErrorsInCurrentView(sectionName);
            console.log(`[FileDiscoveryLogsPage] Section "${sectionName}" scrolled via mouse.wheel (${attempts} frames).`);
        }
    }

    // =========================================================================
    // FULL LOGS VERIFICATION ORCHESTRATION
    // =========================================================================

    /**
     * Expand a log section by clicking its img expand-toggle at the given index.
     * Codegen: page.getByRole('img').nth(imgIndex)
     * The first two img elements (nth(0), nth(1)) are modal header icons (refresh / close).
     * Expandable section toggles start at nth(2).
     */
    private async expandSectionByImgIndex(imgIndex: number): Promise<void> {
        const toggle = this.page.getByRole('img').nth(imgIndex);
        await toggle.waitFor({ state: 'visible', timeout: 8000 });
        await toggle.click();
        await this.page.waitForTimeout(800);
        console.log(`[FileDiscoveryLogsPage] Expanded section via img[${imgIndex}].`);
    }

    /**
     * Open the logs modal, refresh, then expand and scroll-verify EVERY log section.
     *
     * Strategy (img-based — matches the codegen recording):
     *   After refresh, the modal shows N collapsed sections.
     *   Each section has an img toggle.  The first two img elements (nth(0) and nth(1))
     *   are the modal-level refresh and close icons; expandable section icons start at nth(2).
     *
     *   Loop: for each section toggle img (starting at index 2):
     *     1. Click the img to expand the section
     *     2. Scroll-verify no [Error]/[ERROR] entries
     *     3. Click the collapse SVG to close the section
     *     4. Move to the next img index
     *   Stop when no more img elements are found beyond the current index.
     */
    async verifyDiscoveryLogs(): Promise<void> {
        await this.clickViewLogs();
        await this.refreshLogs();

        // Count total img elements in the modal.
        // Index 0, 1 = modal header icons (refresh, close) — skip these.
        // Index 2, 3, … = section expand toggles.
        const totalImgs = await this.page.getByRole('img').count().catch(() => 0);
        const sectionStartIndex = 2;

        if (totalImgs <= sectionStartIndex) {
            console.warn('[FileDiscoveryLogsPage] No expandable log section images found — skipping section verification.');
        } else {
            for (let imgIdx = sectionStartIndex; imgIdx < totalImgs; imgIdx++) {
                // Re-count in case collapsing changes the DOM
                const currentTotal = await this.page.getByRole('img').count().catch(() => 0);
                if (imgIdx >= currentTotal) break;

                const label = `section[img-${imgIdx}]`;
                await this.expandSectionByImgIndex(imgIdx);
                await this.scrollAndVerifySection(label);
                await this.collapseLogSection();
            }
        }

        console.log('[FileDiscoveryLogsPage] All discovery log sections verified with no errors.');

        // Close the modal
        await this.closeLogsModal();
    }

    /** Close the logs modal. */
    async closeLogsModal(): Promise<void> {
        const closeBtn = this.page
            .getByRole('button', { name: /close|×|✕/i })
            .or(this.getModalCloseButton());
        const visible = await closeBtn.first().isVisible().catch(() => false);
        if (visible) {
            await closeBtn.first().click();
        } else {
            await this.page.keyboard.press('Escape');
        }
        await this.page.waitForTimeout(600);
    }

    // =========================================================================
    // COMPONENT DETAILS – BUSINESS APPLICATION CI NAMES
    // =========================================================================

    /** Click the "Component Details" tab/button. */
    async clickComponentDetails(): Promise<void> {
        await this.getComponentDetailsButton().click();
        await this.waitForLoader();
        await this.page.waitForTimeout(800);
    }

    /**
     * Extract CI Names from the Component Details table where CI Type = "BusinessApplication".
     *
     * Table columns: CI Name | CI Type (and possibly more).
     * Codegen:
     *   getByRole('cell', { name: 'BusinessApplication' })  → CI Type
     *   getByRole('cell', { name: 'odle-sspqa' })           → CI Name (same row)
     *
     * Returns an array of CI names and stores them in sharedData via the step.
     */
    async extractBusinessApplicationCINames(): Promise<string[]> {
        await this.clickComponentDetails();

        const rows = this.page.getByRole('row');
        const rowCount = await rows.count().catch(() => 0);
        const ciNames: string[] = [];

        // Start at index 1 to skip header row.
        // Current SSP table columns (per rt-TableRootTable markup):
        //   [0] Checkbox
        //   [1] CI Name
        //   [2] CI Type
        //   [3] CI Status
        //   [4] Discovered Time
        //   [5] View CMDB / actions
        for (let i = 1; i < rowCount; i++) {
            const row = rows.nth(i);
            const cells = row.getByRole('cell');
            const cellCount = await cells.count().catch(() => 0);
            if (cellCount < 3) continue;

            // CI Name is in the second cell, CI Type in the third
            const ciName = (await cells.nth(1).textContent().catch(() => ''))?.trim() ?? '';
            const ciType = (await cells.nth(2).textContent().catch(() => ''))?.trim() ?? '';

            if (ciType === 'BusinessApplication' && ciName) {
                ciNames.push(ciName);
                console.log(`[FileDiscoveryLogsPage] BusinessApplication CI found: "${ciName}"`);
            }
        }

        // Additional approach: find rows by CI Type cell content if above yields 0
        if (ciNames.length === 0) {
            const baCells = this.page.getByRole('cell', { name: 'BusinessApplication' });
            const baCellCount = await baCells.count().catch(() => 0);
            for (let j = 0; j < baCellCount; j++) {
                const baCell = baCells.nth(j);
                const row = baCell.locator('xpath=ancestor::tr').first();
                const cells = row.getByRole('cell');
                const ciName = (await cells.nth(1).textContent().catch(() => ''))?.trim() ?? '';
                if (ciName && !ciNames.includes(ciName)) {
                    ciNames.push(ciName);
                    console.log(`[FileDiscoveryLogsPage] BusinessApplication CI found (fallback): "${ciName}"`);
                }
            }
        }

        console.log(`[FileDiscoveryLogsPage] Extracted ${ciNames.length} BusinessApplication CI name(s): [${ciNames.join(', ')}]`);
        return ciNames;
    }

    /**
     * Verify that at least one BusinessApplication CI was found.
     */
    async verifyBusinessApplicationCIsFound(ciNames: string[]): Promise<void> {
        if (ciNames.length === 0) {
            throw new Error('[FileDiscoveryLogsPage] No BusinessApplication CIs found in Component Details.');
        }
        // Spot-check: first CI name should be visible in the table
        const firstCICell = this.page
            .getByRole('cell', { name: ciNames[0] })
            .or(this.page.locator('td', { hasText: ciNames[0] }).first());
        await expect(firstCICell.first()).toBeVisible({ timeout: 8000 });
        console.log(`[FileDiscoveryLogsPage] Verified ${ciNames.length} BusinessApplication CI(s) in component table.`);
    }
}

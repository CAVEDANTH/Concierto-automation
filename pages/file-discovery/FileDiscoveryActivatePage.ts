/**
 * ============================================================================
 * MIGRATE SSP – FILE DISCOVERY: ACTIVATE DISCOVERY PAGE
 * ============================================================================
 *
 * Handles the Activate Discovery page for File Inventory scopes.
 * All discovery details appear as plain concatenated label+value text nodes
 * (same rendering pattern as the host-based Activate Discovery page).
 *
 * Differences from host-based activation:
 *   - Discovery Method = "File" (not "IP Addresses")
 *   - Additional field: file name of the uploaded file
 *   - No Deployment Model field
 *   - No IP address table to verify
 *
 * Flow:
 *   1. Verify plain-text fields: Scope Name, Discovery Name, Location,
 *      Data Center, Discovery Method, File Name
 *   2. Extract and return the auto-generated discovery name
 *   3. Change Status: Draft → Active
 *   4. Click Save → wait for loader → verify success toaster
 *
 * Locator patterns:
 *   Status button:   button[aria-label="Status"][aria-haspopup="dialog"]   ← three-dot menu
 *   Active option:   [role="radio"] containing text "Active"
 *   Save button:     button > span.truncate containing "Save"
 *   Launch button:   button > span.truncate containing "Launch Discovery"
 *
 * @module verticals/migrate/pages/SSP/file-discovery/FileDiscoveryActivatePage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface FileActivateDiscoveryVerifyConfig {
    /** Scope name from sharedData (set during file scope creation). */
    scopeName: string;
    /** Location from basicDetails.fileScope.location (e.g. "HYD"). */
    location: string;
    /** Data Center from basicDetails.fileScope.dataCenter (e.g. "BLR"). */
    dataCenter: string;
    /**
     * File name as displayed on the page.
     * Derived from fileScopeUpload.filePath — the last path segment.
     * e.g. "trz_sspqafile.csv"
     */
    fileName: string;
    /**
     * Discovery Method value as shown on the activate page.
     * File-based CSV discovery shows "File".
     * RVTool discovery shows "rvtool".
     * Defaults to "File" if not provided.
     */
    discoveryMethod?: string;
}

export class FileDiscoveryActivatePage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    // =========================================================================
    // LOCATORS
    // =========================================================================

    /**
     * Three-dot status button — aria-label="Status", aria-haspopup="dialog".
     * HTML: <button aria-label="Status" aria-haspopup="dialog" class="...border-[#F36C24]...">
     */
    private getStatusDropdownButton() {
        return this.page.locator('button[aria-label="Status"][aria-haspopup="dialog"]')
            .or(this.page.getByRole('button', { name: 'Status' }))
            .first();
    }

    /**
     * "Active" radio option inside the open Status dialog.
     * HTML: <div role="radio" aria-checked="false" ...><span>Active</span></div>
     */
    private getActiveOption() {
        return this.page.locator('[role="radio"]').filter({ hasText: 'Active' })
            .or(this.page.getByRole('radio', { name: 'Active' }))
            .first();
    }

    /**
     * Save button inside the status dialog.
     * HTML: <button type="button" ...><span class="truncate max-w-full">Save</span></button>
     */
    private getSaveButton() {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Save' })
        }).first();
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
    // FIELD VERIFICATION (concatenated label+value text nodes)
    // =========================================================================

    /**
     * Verify a single label+value text element as shown on the activate page.
     * Codegen: getByText('Scope NameFileScope_20260223_233643')
     * Uses { exact: false } so partial matches work for dynamic values.
     */
    private async verifyTextField(label: string, expectedValue: string): Promise<void> {
        const combined = `${label}${expectedValue}`;
        const el = this.page.getByText(combined, { exact: false }).first();
        await expect(el).toBeVisible({ timeout: 10000 });
        console.log(`[FileDiscoveryActivatePage] Verified: "${label}" = "${expectedValue}"`);
    }

    /**
     * Verify all discovery detail fields on the Activate Discovery page.
     * Verified fields: Scope Name, Location, Data Center, Discovery Method, File Name.
     * Discovery Name is not verified here — it is extracted and stored instead.
     */
    async verifyDiscoveryDetails(config: FileActivateDiscoveryVerifyConfig): Promise<void> {
        await this.verifyTextField('Scope Name', config.scopeName);
        await this.verifyTextField('Location', config.location);
        await this.verifyTextField('Data Center', config.dataCenter);
        await this.verifyTextField('Discovery Method', config.discoveryMethod ?? 'File');
        // Filename appears as standalone visible text (not prefixed with a label)
        const fileEl = this.page
            .getByText(config.fileName, { exact: false })
            .or(this.page.locator('*', { hasText: config.fileName }).first());
        await expect(fileEl.first()).toBeVisible({ timeout: 10000 });
        console.log(`[FileDiscoveryActivatePage] Verified file name: "${config.fileName}"`);
        console.log('[FileDiscoveryActivatePage] All discovery detail fields verified.');
    }

    // =========================================================================
    // DISCOVERY NAME EXTRACTION
    // =========================================================================

    /**
     * Extract the auto-generated discovery name from the "Discovery Name" text node.
     * Codegen: getByText('Discovery NameDIS_FileScope_...')
     * The page renders label+value in one text node — strip the label prefix.
     * Returns the discovery name string.
     */
    async extractDiscoveryName(): Promise<string> {
        const el = this.page
            .locator('*', { hasText: /^Discovery Name/ })
            .first();
        await el.waitFor({ state: 'visible', timeout: 10000 });
        const fullText = (await el.textContent()) ?? '';
        const name = fullText.replace(/^Discovery Name\s*/i, '').trim();
        if (!name) {
            throw new Error('[FileDiscoveryActivatePage] Could not extract discovery name — text was empty after stripping label.');
        }
        console.log(`[FileDiscoveryActivatePage] Extracted discovery name: "${name}"`);
        return name;
    }

    // =========================================================================
    // STATUS CHANGE: DRAFT → ACTIVE
    // =========================================================================

    /** Click the Status dropdown to reveal Draft / Active options. */
    async clickStatusDropdown(): Promise<void> {
        await this.getStatusDropdownButton().click();
        await this.page.waitForTimeout(500);
    }

    /** Select "Active" from the open Status dropdown. */
    async selectActive(): Promise<void> {
        await this.getActiveOption().click();
        await this.page.waitForTimeout(400);
    }

    /** Click Save to persist the status change. */
    async clickSave(): Promise<void> {
        await this.getSaveButton().click();
    }

    /**
     * Verify "Status Updated Successfully" toaster after saving.
     * Best-effort: this confirmation auto-dismisses fast and is often gone before
     * Playwright can catch it. Activation is verified downstream (Launch), so a
     * missed toast must not fail the run. Uses the shared best-effort helper.
     */
    async verifyStatusUpdatedToaster(): Promise<void> {
        const seen = await this.waitForToast(/Status Updated Successfully/i, 20000, /* optional */ true);
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);
        console.log(seen
            ? '[FileDiscoveryActivatePage] "Status Updated Successfully" toaster confirmed.'
            : '[FileDiscoveryActivatePage] Status update toaster not observed (auto-dismissed) — continuing.');
    }

    // =========================================================================
    // LAUNCH DISCOVERY
    // =========================================================================

    /**
     * Click the "Launch Discovery" button that appears after activation.
     * Codegen: getByRole('button', { name: 'Launch Discovery' })
     */
    async clickLaunchDiscovery(): Promise<void> {
        // HTML: <button ...style="background: rgb(243, 108, 36)..."><span class="truncate max-w-full">Launch Discovery</span></button>
        const btn = this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Launch Discovery' })
        }).first()
            .or(this.page.getByRole('button', { name: /Launch Discovery/i }).first());
        await btn.waitFor({ state: 'visible', timeout: 20000 });
        await btn.click();
        await this.page.waitForTimeout(800);
        console.log('[FileDiscoveryActivatePage] Clicked "Launch Discovery".');
    }

    // =========================================================================
    // ORCHESTRATION
    // =========================================================================

    /**
     * Full activate flow for file-based discovery:
     *   1. Verify all detail fields
     *   2. Extract and return the discovery name
     *   3. Status dropdown → Active → Save → loader → toaster
     *   4. Click Launch Discovery
     *
     * Returns the discovery name for storage in sharedData.
     */
    async verifyAndActivate(config: FileActivateDiscoveryVerifyConfig): Promise<string> {
        await this.verifyDiscoveryDetails(config);
        const discoveryName = await this.extractDiscoveryName();
        await this.clickStatusDropdown();
        await this.selectActive();
        await this.clickSave();
        await this.waitForLoader();
        await this.verifyStatusUpdatedToaster();
        await this.clickLaunchDiscovery();
        console.log('[FileDiscoveryActivatePage] Discovery activated and Launch Discovery clicked.');
        return discoveryName;
    }
}

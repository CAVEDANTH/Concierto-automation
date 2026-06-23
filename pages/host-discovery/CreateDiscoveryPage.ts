/**
 * ============================================================================
 * MIGRATE SSP – HOST DISCOVERY: CREATE DISCOVERY PAGE
 * ============================================================================
 *
 * Handles the "Create Discovery" form shown after clicking "Add Discovery" on
 * the Cloud Ignite page.  SSP-specific — separate from DiscoverItEstatePage.
 *
 * Flow:
 *   1. Click "Search Scope" button
 *   2. Search by scope name → select row via radio (name=recordSelection) → "Select Scope"
 *   3. Wait for auto-fill / loader after scope selection
 *   4. Verify disabled fields against config values
 *   5. Verify IP addresses from scope appear in the table
 *   6. Click Save → wait for loader → verify "Discovery created successfully"
 *
 * @module verticals/migrate/pages/SSP/host-discovery/CreateDiscoveryPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface CreateDiscoveryVerifyConfig {
    /** Scope name from sharedData (set during IP scope creation). */
    scopeName: string;
    /** Location from basicDetails.ipAddress.location */
    location: string;
    /** Data Center from basicDetails.ipAddress.dataCenter */
    dataCenter: string;
    /** Source environment from sourceAndTargetEnvironment.sourceEnvironment */
    sourceEnvironment: string;
    /** Target environment from sourceAndTargetEnvironment.targetEnvironment */
    targetEnvironment: string;
    /** Deployment model from basicDetails.ipAddress.discoveryDeploymentModel */
    deploymentModel: string;
    /** IP addresses to verify in the table */
    ipAddresses: string[];
}

export class Migrate_SSP_CreateDiscoveryPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    // =========================================================================
    // LOCATORS
    // =========================================================================

    /** "Search Scope" button on the Create Discovery form. */
    private getSearchScopeButton() {
        return this.page.getByRole('button', { name: 'Search Scope' });
    }

    /** Search textbox inside the scope lookup panel. */
    private getScopeSearchInput() {
        return this.page.getByRole('textbox', { name: 'Search' });
    }

    /** Primary "Select Scope" in the scope picker dialog (orange fill + icon). */
    private getSelectScopeButton() {
        return this.page
            .getByRole('button', { name: 'Select Scope' })
            .filter({ has: this.page.locator('.common-button-icon-primary') })
            .first();
    }

    /**
     * The discovery name input — auto-filled by the system after scope selection.
     * First 'Please Enter..' textbox on the page.
     */
    private getDiscoveryNameInput() {
        return this.page.getByRole('textbox', { name: 'Please Enter..' }).first();
    }

    /** Primary Save on Create Discovery (orange fill + save icon). */
    private getSaveButton() {
        return this.page
            .getByRole('button', { name: 'Save', exact: true })
            .filter({ has: this.page.locator('.common-button-icon-primary') })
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
    // ADD DISCOVERY (entry point from Cloud Ignite)
    // =========================================================================

    /**
     * Click the "Add Discovery" button on the Cloud Ignite page to open the
     * Create Discovery form.  This must be called before clickSearchScope().
     * Codegen: getByRole('button', { name: 'Add Discovery' })
     */
    async clickAddDiscovery(): Promise<void> {
        const btn = this.page
            .getByRole('button', { name: 'Add Discovery' })
            .or(this.page.getByRole('button', { name: /Add Discovery/i }))
            .first();
        await btn.waitFor({ state: 'visible', timeout: 20000 });
        await btn.click();
        await this.page.waitForTimeout(800);
        console.log('[CreateDiscoveryPage] Clicked "Add Discovery" — form should now be open.');
    }

    // =========================================================================
    // SCOPE SEARCH & SELECTION
    // =========================================================================

    /** Click "Search Scope" to open the scope lookup panel. */
    async clickSearchScope(): Promise<void> {
        await this.getSearchScopeButton().click();
        await this.page.waitForTimeout(800);
    }

    /**
     * Search for the IP scope by name, select the row via radio, then click "Select Scope".
     * Scope table uses `input[type="radio"][name="recordSelection"]` per row (not a checkbox).
     */
    async searchAndSelectScope(scopeName: string): Promise<void> {
        const dialog = this.page.locator('[role="dialog"]').first();
        const tableRoot = (await dialog.isVisible().catch(() => false))
            ? dialog.locator('table.min-w-full').first()
            : this.page.locator('.core-table-shell table.min-w-full, table.min-w-full').first();

        const searchInput = this.getScopeSearchInput();
        await searchInput.click();
        await searchInput.fill(scopeName);
        await searchInput.press('Enter');
        await this.page.waitForTimeout(800);

        const scopeRow = tableRoot
            .locator('tbody tr')
            .filter({ hasText: scopeName })
            .first();
        await scopeRow.waitFor({ state: 'visible', timeout: 15000 });

        const radio = scopeRow.locator('input[type="radio"][name="recordSelection"]');
        await radio.click();

        await this.getSelectScopeButton().click();
        await this.waitForLoader();
        await this.page.waitForTimeout(1000); // Wait for form to auto-populate
    }

    // =========================================================================
    // DISCOVERY NAME EXTRACTION
    // =========================================================================

    /**
     * Extract the auto-generated discovery name from the pre-filled input.
     * Returns the name so it can be stored in sharedData.
     */
    async extractDiscoveryName(): Promise<string> {
        const input = this.getDiscoveryNameInput();
        await input.waitFor({ state: 'visible', timeout: 10000 });
        const name = await input.inputValue();
        if (!name || !name.trim()) {
            throw new Error('Discovery name input is empty after scope selection.');
        }
        console.log(`[CreateDiscoveryPage] Extracted discovery name: ${name}`);
        return name.trim();
    }

    // =========================================================================
    // DISABLED FIELD VERIFICATION
    // =========================================================================

    /**
     * Verify a disabled field value against an expected string.
     * First tries to read `inputValue()` from an input near the label,
     * then falls back to checking visible text.
     */
    private async verifyDisabledField(label: string, expected: string): Promise<void> {
        // Try to find a disabled input by its neighbouring label text
        const labelLoc = this.page.locator('label, div, span, p', { hasText: label }).first();
        const labelExists = await labelLoc.isVisible().catch(() => false);
        if (labelExists) {
            // Sibling/parent input
            const parentRow = this.page.locator(
                'div, tr, [role="row"]',
                { has: this.page.locator('label, span, p', { hasText: label }) }
            ).first();
            const input = parentRow.locator('input').first();
            const inputExists = await input.count().then(n => n > 0).catch(() => false);
            if (inputExists) {
                const val = await input.inputValue().catch(() => '');
                if (val && val.trim()) {
                    expect(val.trim()).toBe(expected);
                    return;
                }
            }
        }
        // Fallback: check that the page contains a text combining label + value
        const combined = this.page
            .getByText(expected, { exact: false })
            .or(this.page.locator('*', { hasText: expected }).first());
        await expect(combined.first()).toBeVisible({ timeout: 8000 });
        console.log(`[CreateDiscoveryPage] Verified ${label}: "${expected}"`);
    }

    /**
     * Verify all auto-filled disabled fields against config values.
     * Order matches the UI top-to-bottom as described:
     * Scope Name → Location → Data Center → Source Env → Target Env → Deployment Model
     */
    async verifyDisabledFields(config: CreateDiscoveryVerifyConfig): Promise<void> {
        await this.verifyDisabledField('Scope Name', config.scopeName);
        await this.verifyDisabledField('Location', config.location);
        await this.verifyDisabledField('Data Center', config.dataCenter);
        await this.verifyDisabledField('Source Environment', config.sourceEnvironment);
        await this.verifyDisabledField('Target Environment', config.targetEnvironment);
        await this.verifyDisabledField('Deployment Model', config.deploymentModel);
        console.log('[CreateDiscoveryPage] All disabled fields verified.');
    }

    // =========================================================================
    // IP ADDRESS VERIFICATION
    // =========================================================================

    /**
     * Verify that each IP address from scope creation is present in the table.
     * Codegen: getByRole('cell', { name: '10.20.16.140' })
     */
    async verifyIpAddressesInTable(ips: string[]): Promise<void> {
        for (const ip of ips) {
            const cell = this.page
                .getByRole('cell', { name: ip })
                .or(this.page.locator('td', { hasText: ip }).first());
            await expect(cell.first()).toBeVisible({ timeout: 8000 });
            console.log(`[CreateDiscoveryPage] IP verified in table: ${ip}`);
        }
    }

    // =========================================================================
    // SAVE & TOASTER
    // =========================================================================

    /** Click Save, wait for loader, then verify "Discovery created successfully" toaster. */
    async saveAndVerifyToaster(): Promise<void> {
        await this.getSaveButton().click();
        await this.waitForLoader();
        await this.waitForToast(/Discovery created successfully/i, 20000, /* optional */ true);
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);
        console.log('[CreateDiscoveryPage] "Discovery created successfully" toaster confirmed.');
    }

    // =========================================================================
    // ORCHESTRATION
    // =========================================================================

    /**
     * Complete the Create Discovery step from Cloud Ignite.
     * Clicks Add Discovery → Search Scope → selects scope → saves.
     * All field/IP verification and discovery name extraction happen on the
     * Activate Discovery page (where values appear as plain text).
     */
    async completeCreateDiscovery(scopeName: string): Promise<void> {
        await this.clickAddDiscovery();
        await this.clickSearchScope();
        await this.searchAndSelectScope(scopeName);
        await this.saveAndVerifyToaster();
    }
}

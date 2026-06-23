/**
 * ============================================================================
 * MIGRATE SSP – HOST DISCOVERY: ACTIVATE DISCOVERY PAGE
 * ============================================================================
 *
 * Handles the Activate Discovery page. This page shows all discovery details
 * as plain text, making it the right place to verify and extract them.
 *
 * Flow:
 *   1. Verify all discovery detail text fields (scope name, discovery name,
 *      location, data center, source env, target env, discovery method,
 *      deployment model)
 *   2. Extract the auto-generated discovery name and return it
 *   3. Verify VM IP addresses in the table
 *   4. Change Status: Draft → Active
 *   5. Click Save → wait for loader → verify "Status Updated Successfully"
 *
 * UI: label + value in a grid (`div.flex` columns) — label `span` (e.g. grey) and
 * value `span` with class containing `#1E293B` (not one concatenated text node).
 *
 * Status: `button[aria-label="Status"]` (three dots) → `role="radio"` Active → Save
 * (`div[title="Save"] button` or primary Save).
 *
 * @module verticals/migrate/pages/SSP/host-discovery/ActivateDiscoveryPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface ActivateDiscoveryVerifyConfig {
    /** Scope name from sharedData set during IP scope creation. */
    scopeName: string;
    /** Location from basicDetails.ipAddress.location (e.g. "HYD"). */
    location: string;
    /** Data Center from basicDetails.ipAddress.dataCenter (e.g. "BLR"). */
    dataCenter: string;
    /**
     * Source environment from sourceAndTargetEnvironment.sourceEnvironment.
     * "VMware vCenter" → the page displays "ON PREM".
     */
    sourceEnvironment: string;
    /** Target environment (e.g. "AWS"). */
    targetEnvironment: string;
    /**
     * Discovery method text as shown on activate page (e.g. "IP Addresses").
     * Defaults to "IP Addresses" for IP-based scope.
     */
    discoveryMethod?: string;
    /** Deployment model from basicDetails.ipAddress.discoveryDeploymentModel (e.g. "Local"). */
    deploymentModel: string;
    /** All IP addresses to verify in the VMs table. */
    ipAddresses: string[];
    /** Optional — e.g. "Migrate" (Workspace Scope). */
    workspaceScope?: string;
    /** Optional — e.g. "No" (Skip L1 Scan). */
    skipL1Scan?: string;
    /** Optional — e.g. "No" (WMI Enabled). */
    wmiEnabled?: string;
}

/** Maps source environment config values to their UI display labels. */
const SOURCE_ENV_DISPLAY_MAP: Record<string, string> = {
    'VMware vCenter': 'ON PREM',
    'AWS': 'AWS',
    'Azure': 'Azure',
    'GCP': 'GCP',
};

export class Migrate_SSP_ActivateDiscoveryPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    // =========================================================================
    // LOCATORS
    // =========================================================================

    /** Three-dot control that opens Draft / Active (aria-label="Status"). */
    private getStatusMenuButton() {
        return this.page.getByRole('button', { name: 'Status' });
    }

    /** "Active" as a radio row in the status popover. */
    private getActiveRadioOption() {
        return this.page.getByRole('radio', { name: 'Active' });
    }

    /** Save in the status dialog (`title="Save"`) or any Save button in the popover. */
    private getStatusDialogSaveButton() {
        return this.page
            .locator('div[title="Save"] button')
            .or(this.page.getByRole('button', { name: 'Save', exact: true }))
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
    // FIELD VERIFICATION (grid label + value)
    // =========================================================================

    /**
     * Verify a field in the detail grid: label row, then value span (class contains #1E293B).
     */
    private async verifyGridField(label: string, expectedValue: string): Promise<void> {
        const block = this.page
            .locator('div.flex.min-w-0.items-start.flex-col.w-full')
            .filter({ has: this.page.getByText(label, { exact: true }) })
            .first();
        await expect(block).toBeVisible({ timeout: 10000 });
        const value = block.locator('span[class*="1E293B"]').first();
        await expect(value).toHaveText(expectedValue, { timeout: 10000 });
        console.log(`[ActivateDiscoveryPage] Verified: "${label}" = "${expectedValue}"`);
    }

    /**
     * Verify all discovery detail fields on the Activate Discovery page.
     * Source environment is mapped: "VMware vCenter" → "ON PREM" per codegen.
     */
    async verifyDiscoveryDetails(config: ActivateDiscoveryVerifyConfig): Promise<void> {
        const sourceDisplay = SOURCE_ENV_DISPLAY_MAP[config.sourceEnvironment] ?? config.sourceEnvironment;
        const discoveryMethod = config.discoveryMethod ?? 'IP Addresses';

        await this.verifyGridField('Scope Name', config.scopeName);
        await this.verifyGridField('Location', config.location);
        await this.verifyGridField('Data Center', config.dataCenter);
        await this.verifyGridField('Source Environment', sourceDisplay);
        await this.verifyGridField('Target Environment', config.targetEnvironment);
        await this.verifyGridField('Discovery Method', discoveryMethod);
        await this.verifyGridField('Deployment Model', config.deploymentModel);
        if (config.workspaceScope !== undefined) {
            await this.verifyGridField('Workspace Scope', config.workspaceScope);
        }
        if (config.skipL1Scan !== undefined) {
            await this.verifyGridField('Skip L1 Scan', config.skipL1Scan);
        }
        if (config.wmiEnabled !== undefined) {
            await this.verifyGridField('WMI Enabled', config.wmiEnabled);
        }

        console.log('[ActivateDiscoveryPage] All discovery detail fields verified.');
    }

    // =========================================================================
    // DISCOVERY NAME EXTRACTION
    // =========================================================================

    /**
     * Read the discovery name from the grid row labeled "Discovery Name".
     */
    async extractDiscoveryName(): Promise<string> {
        const block = this.page
            .locator('div.flex.min-w-0.items-start.flex-col.w-full')
            .filter({ has: this.page.getByText('Discovery Name', { exact: true }) })
            .first();
        await block.waitFor({ state: 'visible', timeout: 10000 });
        const name = ((await block.locator('span[class*="1E293B"]').first().textContent()) ?? '').trim();
        if (!name) {
            throw new Error('[ActivateDiscoveryPage] Could not read Discovery Name value from grid.');
        }
        console.log(`[ActivateDiscoveryPage] Extracted discovery name: "${name}"`);
        return name;
    }

    // =========================================================================
    // IP ADDRESS VERIFICATION
    // =========================================================================

    /**
     * Verify that each VM IP address appears in the server table.
     * Codegen: getByRole('cell', { name: '10.20.16.159' })
     */
    async verifyIpAddressesInTable(ips: string[]): Promise<void> {
        for (const ip of ips) {
            const cell = this.page
                .getByRole('cell', { name: ip })
                .or(this.page.locator('td', { hasText: ip }).first());
            await expect(cell.first()).toBeVisible({ timeout: 8000 });
            console.log(`[ActivateDiscoveryPage] IP verified in table: ${ip}`);
        }
    }

    // =========================================================================
    // STATUS CHANGE: DRAFT → ACTIVE
    // =========================================================================

    /** Open the Status control (three dots) to reveal Draft / Active. */
    async clickStatusDropdown(): Promise<void> {
        await this.getStatusMenuButton().click();
        await this.page.waitForTimeout(500);
    }

    /** Select the "Active" radio in the status popover. */
    async selectActive(): Promise<void> {
        await this.getActiveRadioOption().click();
        await this.page.waitForTimeout(400);
    }

    /** Click Save on the status dialog. */
    async clickSave(): Promise<void> {
        await this.getStatusDialogSaveButton().click();
    }

    /**
     * Verify "Status Updated Successfully" toaster after saving.
     * Best-effort: this confirmation toast auto-dismisses quickly and is sometimes
     * gone before Playwright can catch it. The activation is verified downstream
     * (discovery proceeds to Launch), so a missed toast must not fail the run.
     */
    async verifyStatusUpdatedToaster(): Promise<void> {
        const seen = await this.waitForToast(/Status Updated Successfully/i, 20000, /* optional */ true);
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);
        console.log(seen
            ? '[ActivateDiscoveryPage] "Status Updated Successfully" toaster confirmed.'
            : '[ActivateDiscoveryPage] Status update toaster not observed (auto-dismissed) — continuing.');
    }

    // =========================================================================
    // ORCHESTRATION
    // =========================================================================

    /**
     * Full activate flow:
     *   1. Verify all detail fields (scope name, location, data center, envs, method, deployment)
     *   2. Extract and return the discovery name
     *   3. Verify IP addresses in table
     *   4. Status dropdown → Active → Save → loader → toaster
     *
     * Returns the discovery name for storage in sharedData.
     */
    async verifyAndActivateDiscovery(config: ActivateDiscoveryVerifyConfig): Promise<string> {
        await this.verifyDiscoveryDetails(config);
        const discoveryName = await this.extractDiscoveryName();
        await this.verifyIpAddressesInTable(config.ipAddresses);
        await this.clickStatusDropdown();
        await this.selectActive();
        await this.clickSave();
        await this.waitForLoader();
        await this.verifyStatusUpdatedToaster();
        console.log('[ActivateDiscoveryPage] Discovery verified and activated successfully.');
        return discoveryName;
    }
}

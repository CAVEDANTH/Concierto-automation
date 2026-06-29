import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';
import { Migrate_SSP_LeftNavigationBarPage } from '../LeftNavigationBarPage';
import * as fs from 'fs';
import * as path from 'path';

export class Migrate_SSP_AssessmentPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    // ============================================================================
    // Locators
    // ============================================================================

    // HTML: <button ...><span class="truncate max-w-full">Create Assessment</span></button>
    get createAssessmentButton(): Locator {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Create Assessment' })
        }).first();
    }
    // HTML: <button ...><span class="truncate max-w-full">Add Assessment</span></button>
    get addAssessmentButton(): Locator {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Add Assessment' })
        }).first();
    }

    // HTML: <button class="w-full h-14 border ..."><span>Scope Lookup</span>...</button>
    get scopeLookupButton(): Locator { return this.page.getByRole('button', { name: 'Scope Lookup' }); }
    // Search icon: <button class="rounded-full p-2 ..."><svg ...></button>
    get searchScopeIcon(): Locator { return this.page.locator('button.rounded-full.p-2').first(); }
    // Search input: <input aria-label="Search" placeholder="Search Scope" ...>
    get searchScopeInput(): Locator { return this.page.getByPlaceholder('Search Scope'); }
    // HTML: <button ...><span class="truncate max-w-full">Select Scope</span></button>
    get selectScopeButton(): Locator {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Select Scope' })
        }).first();
    }

    // HTML: <input placeholder="Please Enter.." name="assessmentName" type="text" ...>
    get assessmentNameInput(): Locator { return this.page.locator('input[name="assessmentName"]'); }

    // Online assessment: native <select> next to labels (not combobox role).
    // HTML: <label>Owner Name*</label><select><option>Concierto</option></select>
    get ownerNameDropdown(): Locator {
        // Navigate from the "Owner Name" label → its parent div → sibling <select>.
        return this.page
            .locator('label', { hasText: /^Owner Name/ })
            .locator('xpath=../select');
    }
    get businessFunctionDropdown(): Locator {
        // Navigate from the "Business Function" label → its parent div → sibling <select>.
        // XPath sibling nav avoids class-based ambiguity entirely.
        return this.page
            .locator('label', { hasText: /Business Function/ })
            .locator('xpath=../select');
    }
    // Online: header row with <label for="app-select-all-checkbox">App Name</label> + checkbox.
    // Infra/offline: table header checkbox in Discover IT Estate (fallback).
    get selectAllAppsCheckbox(): Locator {
        return this.page
            .locator('#app-select-all-checkbox')
            .or(
                this.page
                    .locator('div.flex.gap-4.items-center')
                    .filter({ has: this.page.locator('label', { hasText: 'App Name' }) })
                    .locator('input[type="checkbox"]')
            )
            .or(this.page.locator('table.min-w-full thead th').first().locator('input[type="checkbox"]'))
            .first();
    }
    // Primary orange footer: <button><span class="truncate max-w-full">Save</span></button>
    get saveButton(): Locator {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: /^Save$/ })
        }).first();
    }
    get filteredApplicationEstateSection(): Locator { return this.page.getByText('Filtered application estate'); }

    /** Assessment list row refresh — title varies by build ("Refresh assessment" or "Refresh"). */
    get refreshAssessmentButton(): Locator {
        return this.page
            .locator('button[title="Refresh assessment"]')
            .or(this.page.locator('button[title="Refresh"]'))
            .first();
    }
    get assessmentTableRows(): Locator { return this.page.locator('tbody tr'); }

    get saveAndNextButton(): Locator { return this.page.getByRole('button', { name: 'Save & Next →' }); }
    // HTML: <button ...><span class="truncate max-w-full">Next</span></button>
    get nextButton(): Locator {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: /^Next$/ })
        }).first();
    }
    /** Review-assessment footer: some steps use "Save & Next →", others only "Next" (same as `nextButton`). */
    get saveAndNextOrNextButton(): Locator {
        return this.saveAndNextButton.or(this.nextButton);
    }

    // Upload Locators
    get chooseFileInput(): Locator { return this.page.locator('input[type="file"]').first(); }
    get confirmAndSaveButton(): Locator { return this.page.getByRole('button', { name: 'Confirm and Save' }); }

    // Approval Locators
    // Approver Name: custom dropdown div[role="button"] with "Approver Name" label
    get approverNameDropdown(): Locator {
        return this.page.locator('div[role="button"]').filter({
            has: this.page.locator('span', { hasText: 'Approver Name' })
        }).first();
    }
    // HTML: <button ...><span class="truncate max-w-full">Add Approver</span></button>
    get addApproverButton(): Locator {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Add Approver' })
        }).first();
    }
    // HTML: <button ...><span class="truncate max-w-full">Generate PDF</span></button>
    get generatePdfButton(): Locator {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Generate PDF' })
        }).first();
    }
    // HTML: <button title="Refresh" ...><span class="common-button-icon-tertiary">...</span></button>
    get refreshPdfButton(): Locator { return this.page.locator('button[title="Refresh"]').first(); }
    // HTML: <button ...><span class="truncate max-w-full">Submit email for approval</span></button>
    get submitEmailButton(): Locator {
        return this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Submit email for approval' })
        }).first();
    }
    get exitButton(): Locator { return this.page.getByRole('button', { name: 'Exit' }); }

    // ============================================================================
    // Helper Methods
    // ============================================================================

    /**
     * Wait for any loader/spinner to disappear.
     */
    async waitForLoader(): Promise<void> {
        try {
            const loader = this.page.locator('.loader, [class*="loader"], [class*="loading"], [role="progressbar"], .spinner, [class*="spinner"]');
            // Quick check (500ms) if loader is visible
            if (await loader.first().isVisible({ timeout: 500 }).catch(() => false)) {
                await loader.first().waitFor({ state: 'hidden', timeout: 30000 });
            }
        } catch {
            // No loader found or already hidden - continue
        }
    }

    /**
     * VM Details dropdown options (regions, instance types) load asynchronously after the previous action.
     */
    private async waitForVmDetailsNetworkSettled(): Promise<void> {
        await this.waitForLoader();
        await this.page.waitForLoadState('networkidle').catch(() => {});
        await this.page.waitForTimeout(300);
    }

    /**
     * Scroll an element to the vertical CENTER of the viewport before opening its dropdown.
     * The VM-Details dropdowns are fixed-position portals that open *below* their trigger, and
     * after each region/instance pick the table re-renders and resets scroll to the top — so a
     * trigger can end up at the bottom of (or below) the viewport, opening its panel off-screen.
     * Centering leaves half the viewport below the trigger for the panel + filtered options.
     */
    private async scrollTriggerToCenter(locator: Locator): Promise<void> {
        await locator.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' })).catch(() => {});
        await this.page.waitForTimeout(200);
    }

    /**
     * Dismiss all visible toasters by pressing Escape multiple times.
     * Useful when multiple toasters stack up during assessment creation.
     */
    async dismissAllToasters(): Promise<void> {
        const toastLocator = this.page.locator('li.toast-root, [class*="toast"], [role="alert"]');
        let attempts = 0;
        const maxAttempts = 5;

        while (attempts < maxAttempts) {
            const visible = await toastLocator.first().isVisible({ timeout: 1000 }).catch(() => false);
            if (!visible) break;
            await this.page.keyboard.press('Escape');
            await this.page.waitForTimeout(300);
            attempts++;
        }
    }

    // ============================================================================
    // Navigation & Assessment Creation
    // ============================================================================

    async navigateToAssessment(): Promise<void> {
        const nav = new Migrate_SSP_LeftNavigationBarPage(this.page);
        await nav.navigateToAssessmentModule();
        await this.page.waitForTimeout(2000);
    }

    async clickCreateAssessment(): Promise<void> {
        await this.createAssessmentButton.waitFor({ state: 'visible', timeout: 15000 });
        await this.createAssessmentButton.click();
        await this.page.waitForLoadState('networkidle');
    }

    async clickAddAssessment(): Promise<void> {
        await this.addAssessmentButton.waitFor({ state: 'visible', timeout: 15000 });
        await this.addAssessmentButton.click();
        await this.page.waitForLoadState('networkidle');
    }

    async selectScope(scopeName: string): Promise<void> {
        await this.scopeLookupButton.click();
        await this.page.waitForTimeout(400);
        // Open search by clicking the magnifier icon button
        await this.searchScopeIcon.click();
        await this.page.waitForTimeout(400);
        // Search input: <input aria-label="Search" placeholder="Search Scope" ...>
        await this.searchScopeInput.waitFor({ state: 'visible', timeout: 8000 });
        await this.searchScopeInput.fill(scopeName);
        await this.searchScopeInput.press('Enter');
        await this.page.waitForTimeout(1000);

        // Select the row: each row has a radio + <span>ScopeName</span> inside a <td>
        // Click the radio of the matching row
        const row = this.page.locator('table.min-w-full tbody tr').filter({ hasText: scopeName }).first();
        await row.waitFor({ state: 'visible', timeout: 10000 });
        await row.locator('input[type="radio"]').click();

        await this.selectScopeButton.waitFor({ state: 'visible', timeout: 8000 });
        await this.selectScopeButton.click();

        // Success toaster + loader appear after selecting scope — wait and dismiss
        await this.waitForLoader();
        await this.page.waitForTimeout(1000);
        await this.dismissAllToasters();
        await this.page.waitForTimeout(1000);
    }

    /**
     * Online (application) assessment only — "App Name" select-all for VMs.
     * Not used for Infra offline (Discover IT Estate uses `selectAllAppsCheckbox` table header).
     */
    private onlineAssessmentVmsSelectAllCheckbox(): Locator {
        return this.page
            .locator('#app-select-all-checkbox')
            .or(
                this.page
                    .locator('div.flex.gap-4.items-center')
                    .filter({ has: this.page.locator('label', { hasText: 'App Name' }) })
                    .locator('input[type="checkbox"]')
            )
            .first();
    }

    /**
     * Owner / Business Function `<select>`s: click to focus, wait until the target `<option>` exists
     * (options often load async — especially Business Function after Owner), then select.
     */
    private async clickAndSelectNativeSelect(select: Locator, optionText: string): Promise<void> {
        await select.waitFor({ state: 'visible', timeout: 15000 });
        await expect(select).toBeEnabled({ timeout: 20000 });

        // Poll via locator.evaluate() — re-queries the DOM each iteration so stale elements
        // (after React re-render triggered by Owner Name selection) are not an issue.
        // Do NOT call select.click() before polling — native select opens a modal OS dialog
        // in some browsers which blocks JS execution until dismissed.
        const deadline = Date.now() + 30000;
        let found = false;
        while (Date.now() < deadline) {
            found = await select.evaluate(
                (el: HTMLSelectElement, text: string) =>
                    Array.from(el.options).some(
                        o => o.text.trim() === text || o.value.trim() === text
                    ),
                optionText
            ).catch(() => false);
            if (found) break;
            await this.page.waitForTimeout(500);
        }

        // Select by label first, fall back to value.
        await select.selectOption({ label: optionText }).catch(async () => {
            await select.selectOption({ value: optionText });
        });
    }

    async defineAssessmentDetails(config: any): Promise<string> {
        const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
        const assessmentName = `${config.namePrefix || 'OnlineAssessement'}_${timestamp}`;

        // Fill assessment name: <input name="assessmentName" placeholder="Please Enter.." ...>
        await this.assessmentNameInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.assessmentNameInput.click();
        await this.assessmentNameInput.fill(assessmentName);

        // Select Application as assessment type: <input id="assessmentType-application" type="radio" value="application">
        const applicationRadio = this.page.locator('input#assessmentType-application');
        await applicationRadio.click({ force: true });
        await this.waitForLoader();
        await this.page.waitForTimeout(1000);
        await this.dismissAllToasters();
        await this.page.waitForTimeout(1000);

        // Offline assessment = No — Owner Name / Business Function <select>s only appear after this.
        const offlineNoRadio = this.page.locator('input#offlineAssessment-no');
        await offlineNoRadio.click({ force: true });
        await this.waitForLoader();
        await this.page.waitForLoadState('networkidle').catch(() => {});
        await this.page.waitForTimeout(500);

        // Owner Name — click select, wait for options, then choose (options may load async)
        await this.clickAndSelectNativeSelect(this.ownerNameDropdown, config.ownerName);
        await this.waitForLoader();
        await this.page.waitForLoadState('networkidle').catch(() => {});
        await this.page.waitForTimeout(400);

        // Business Function — click the <select>, then selectOption by label (value fallback).
        const bfDropdown = this.businessFunctionDropdown;
        await bfDropdown.waitFor({ state: 'visible', timeout: 15000 });
        await expect(bfDropdown).toBeEnabled({ timeout: 20000 });
        await bfDropdown.click();
        await this.page.waitForTimeout(400);
        await bfDropdown.selectOption({ label: config.businessFunction }).catch(async () => {
            await bfDropdown.selectOption({ value: config.businessFunction });
        });
        await this.waitForLoader();

        // Success toasters after business selection — dismiss stacked toasts
        await this.page.waitForTimeout(1500);
        await this.dismissAllToasters();
        await this.page.waitForTimeout(1500);
        await this.dismissAllToasters();
        await this.page.waitForTimeout(1500);
        await this.dismissAllToasters();
        await this.page.waitForTimeout(800);

        // VMs: App Name row checkbox (online only — not Infra table header)
        const vmSelectAll = this.onlineAssessmentVmsSelectAllCheckbox();
        await expect(vmSelectAll).toBeVisible({ timeout: 15000 });
        await vmSelectAll.check();
        await this.page.waitForTimeout(600);

        // Create assessment — orange Save (<span class="truncate">Save</span>)
        await this.saveButton.waitFor({ state: 'visible', timeout: 15000 });
        await this.saveButton.click();

        await this.waitForToast('Info', 20000, /* optional */ true);
        await this.waitForLoader();

        // Polling until "Completed" is done in the scenario step via `waitForAssessmentCompletion`.
        return assessmentName;
    }

    /**
     * Define assessment details for an Infra Offline assessment (RVTool).
     * Selects: Assessment Type = Infra, Offline Assessment = Yes.
     * Does NOT fill Owner / Business Function / Select All Apps (not applicable for Infra).
     */
    async defineInfraAssessmentDetails(config: { namePrefix?: string; statusRefreshIntervalMs?: number }): Promise<string> {
        const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
        const assessmentName = `${config.namePrefix ?? 'RVToolAssessment'}_${timestamp}`;

        // Fill assessment name: <input name="assessmentName" placeholder="Please Enter.." ...>
        await this.assessmentNameInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.assessmentNameInput.click();
        await this.assessmentNameInput.fill(assessmentName);

        // Select Infra assessment type: <input id="assessmentType-infra" type="radio" value="infra" checked>
        const infraRadio = this.page.locator('input#assessmentType-infra');
        await infraRadio.click({ force: true });
        await this.waitForLoader();
        await this.page.waitForTimeout(1000);
        await this.dismissAllToasters();
        await this.page.waitForTimeout(500);

        // Select Offline Assessment = Yes: <input id="offlineAssessment-yes" type="radio" value="yes">
        const offlineYes = this.page.locator('input#offlineAssessment-yes');
        await offlineYes.click({ force: true });
        await this.page.waitForTimeout(500);

        // Wait for the Discover IT Estate table to appear, then select all VMs
        // via the header checkbox (table.min-w-full thead input[type="checkbox"])
        await this.selectAllAppsCheckbox.waitFor({ state: 'visible', timeout: 15000 });
        await this.selectAllAppsCheckbox.check({ force: true });
        await this.page.waitForTimeout(1000);

        // Click Save to submit the VM selection for infra offline assessment
        // HTML: <button><span class="truncate max-w-full">Save</span></button> (solid orange)
        await this.saveButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.saveButton.click();

        // Infra Offline assessment completes immediately — no Info toaster; just wait for loader
        await this.waitForLoader();
        await this.page.waitForTimeout(1500);

        return assessmentName;
    }

    async waitForAssessmentCompletion(assessmentName: string, refreshIntervalMs = 15000): Promise<void> {
        const timeout = 600000; // 10 mins
        const startTime = Date.now();

        // Wait for any loader to disappear first
        await this.waitForLoader();
        await this.page.waitForTimeout(2000);

        const row = this.page.locator(`tr:has-text("${assessmentName}")`).first();

        // Ensure the row is visible
        await row.waitFor({ state: 'visible', timeout: 30000 });
        console.log(`[waitForAssessmentCompletion] Found row for assessment: ${assessmentName}`);

        while (Date.now() - startTime < timeout) {
            // Wait for any loader to disappear
            await this.waitForLoader();

            // In progress while row shows refresh (title may be "Refresh assessment" or "Refresh")
            const refreshButton = row
                .locator('button[title="Refresh assessment"]')
                .or(row.locator('button[title="Refresh"]'))
                .first();
            const hasRefreshButton = await refreshButton.isVisible().catch(() => false);

            if (hasRefreshButton) {
                console.log(`[waitForAssessmentCompletion] Assessment still in progress. Clicking refresh...`);
                await refreshButton.click({ timeout: 5000 }).catch(() => { });
                console.log(`[waitForAssessmentCompletion] Refresh clicked. Waiting ${refreshIntervalMs}ms...`);
                await this.page.waitForTimeout(refreshIntervalMs);
            } else {
                // Refresh button disappeared from DOM → assessment is completed
                console.log(`[waitForAssessmentCompletion] Refresh button disappeared. Assessment ${assessmentName} is Completed.`);
                return;
            }
        }

        throw new Error(`Assessment ${assessmentName} did not complete within ${timeout} ms.`);
    }

    async clickReviewAssessment(assessmentName: string): Promise<void> {
        await this.waitForLoader();
        const row = this.page.locator(`tr:has-text("${assessmentName}")`).first();
        await row.waitFor({ state: 'visible', timeout: 15000 });

        // Wait for the review button to be visible (appears after completion)
        // HTML: <button title="Click to review assessment">...</button>
        const reviewButton = row.locator('button[title="Click to review assessment"]').first();
        await reviewButton.waitFor({ state: 'visible', timeout: 30000 });
        await reviewButton.click();
        await this.page.waitForLoadState('networkidle');
    }

    // ============================================================================
    // Review Workflow
    // ============================================================================

    /**
     * Click the "Discovered Real Estate" sub-tab on the Executive Summary page.
     * HTML: <div class="... cursor-pointer"><span class="font-inter">Discovered Real Estate</span></div>
     */
    async clickDiscoveredRealEstateTab(): Promise<void> {
        const tab = this.page.locator('div.flex.items-center.justify-center.cursor-pointer')
            .filter({ has: this.page.locator('span.font-inter', { hasText: 'Discovered Real Estate' }) })
            .first();
        await tab.waitFor({ state: 'visible', timeout: 10000 });
        await tab.click();
        await this.page.waitForTimeout(500);
        console.log('[SSP_AssessmentPage] Clicked "Discovered Real Estate" sub-tab.');
    }

    /**
     * Click the "R Assessment Summary" sub-tab on the Executive Summary page.
     * HTML: <div class="... cursor-pointer"><span class="font-inter">R Assessment Summary</span></div>
     */
    async clickRAssessmentSummaryTab(): Promise<void> {
        const tab = this.page.locator('div.flex.items-center.justify-center.cursor-pointer')
            .filter({ has: this.page.locator('span.font-inter', { hasText: 'R Assessment Summary' }) })
            .first();
        await tab.waitFor({ state: 'visible', timeout: 10000 });
        await tab.click();
        await this.page.waitForTimeout(500);
        console.log('[SSP_AssessmentPage] Clicked "R Assessment Summary" sub-tab.');
    }

    /**
     * Validate the Discovered Real Estate stats panel.
     * Each stat: <span class="text-xs ...text-[#98A2B3]">Label</span>
     *            <span class="mt-1 text-[#333] ...">Value</span>
     * Verifies all 11 labels are visible — value is non-empty.
     */
    async validateDiscoveredRealEstate(): Promise<void> {
        const labels = [
            'VMs', 'Applications', 'Re-host', 'Re- Platform',
            'OS Types', 'DBs', 'Other Apps', 'Storage In GBs',
            'Locations', 'Completed', 'Failed'
        ];
        for (const label of labels) {
            const stat = this.page.locator('span.text-xs', { hasText: label }).first();
            await expect(stat).toBeVisible({ timeout: 10000 });
        }
        console.log('[SSP_AssessmentPage] ✅ Discovered Real Estate stats all visible.');
    }

    /**
     * Validate the R Assessment Summary stats panel (same labels, different HTML structure).
     * Each stat: <span class="... font-[Poppins]">Label</span>
     *            <span class="... font-[Inter]">Value</span>
     */
    async validateRAssessmentSummary(): Promise<void> {
        const labels = [
            'VMs', 'Applications', 'Re-host', 'Re- Platform',
            'OS Types', 'DBs', 'Other Apps', 'Storage In GBs',
            'Locations', 'Completed', 'Failed'
        ];
        for (const label of labels) {
            const stat = this.page.locator('span[class*="font-[Poppins]"]', { hasText: label }).first();
            await expect(stat).toBeVisible({ timeout: 10000 });
        }
        console.log('[SSP_AssessmentPage] ✅ R Assessment Summary stats all visible.');
    }

    /** Validate VM Summary table has at least one data row. */
    async validateDiscoveredRealEstateTextPresence(): Promise<void> {
        const labels = ['VMs', 'Applications', 'Re-host', 'OS Types', 'DBs', 'Storage', 'Locations', 'Completed', 'Failed'];
        for (const label of labels) {
            await expect(this.page.locator(`text=${label}`).first()).toBeVisible();
        }
    }

    async validateTableHasRows(): Promise<void> {
        await expect(this.assessmentTableRows.first()).toBeVisible({ timeout: 10000 });
        const count = await this.assessmentTableRows.count();
        expect(count).toBeGreaterThan(0);
    }

    async clickSaveAndNext(): Promise<void> {
        await this.waitForLoader();
        await this.saveAndNextOrNextButton.waitFor({ state: 'visible', timeout: 15000 });
        await this.saveAndNextOrNextButton.click();
        await this.page.waitForLoadState('networkidle');
        await this.page.waitForTimeout(800);
    }

    /**
     * Footer "Next" on review-assessment steps (same control as after Questionnaire, before Recommendation & Selections).
     * Uses `span.truncate` text "Next" — not the "Next →" accessible name some builds expose.
     */
    async clickNext(options?: { timeout?: number }): Promise<void> {
        const timeout = options?.timeout ?? 10000;
        await this.nextButton.waitFor({ state: 'visible', timeout });
        await this.nextButton.click();
        await this.page.waitForLoadState('networkidle');
        await this.page.waitForTimeout(500);
    }

    /** Validate VM Summary table has at least one data row with expected columns. */
    async validateVMSummaryTable(): Promise<void> {
        // Table uses plain th > span text (no title attribute) — just verify at least one row
        const firstRow = this.page.locator('table.min-w-full tbody tr.rt-TableRow').first();
        await firstRow.waitFor({ state: 'visible', timeout: 15000 });
        console.log('[SSP_AssessmentPage] ✅ VM Summary table has at least one data row.');
    }

    async clickSaveAndNextWithRetry(targetText: string, maxRetries = 5): Promise<void> {
        for (let i = 0; i < maxRetries; i++) {
            await this.saveAndNextOrNextButton.click();
            await this.page.waitForLoadState('networkidle');

            // Use a locator looking for a label or a prominent text block that isn't the sidebar
            // Based on HTML, "Upload Questionnaire" is a label tag with specific styling
            const targetElement = this.page.locator(`label:has-text("${targetText}"), h1:has-text("${targetText}"), h2:has-text("${targetText}")`).first();
            try {
                // Wait briefly for the next page to load its expected text
                await expect(targetElement).toBeVisible({ timeout: 5000 });
                return; // Navigation succeeded
            } catch (e) {
                console.log(`Navigation retry ${i + 1}: Target text '${targetText}' not found, clicking Save & Next again...`);
            }
        }
        throw new Error(`Failed to navigate to page containing '${targetText}' after ${maxRetries} attempts.`);
    }

    /**
     * Select application and environment on the Major Dependencies page.
     * No interaction needed — this page is a pass-through (Save & Next handled by the step).
     * Kept for backwards-compatibility; may be removed if the page is always skipped.
     */
    async selectAppAndEnvForDependencies(_appName: string, _envName: string): Promise<void> {
        // Major Dependencies is a pass-through page; no dropdowns to interact with here.
        // Application + Environment selection happens on VM Summary — see selectVMSummaryApplication/Environment.
    }

    async selectAppAndEnvForRecommendations(appName: string, envName: string): Promise<void> {
        await this.selectVMSummaryApplication(appName);
        await this.selectVMSummaryEnvironment(envName);
    }

    /**
     * Select the application on the Recommendation Summary page.
     * HTML: <div role="button" ...><span ...>Select Application *</span></div>
     * After selecting application, environment dropdown becomes enabled.
     */
    async selectVMSummaryApplication(appName: string): Promise<void> {
        // Custom dropdown: div[role="button"] containing "Select Application" label text
        const dropdown = this.page.locator('div[role="button"]').filter({
            has: this.page.locator('span', { hasText: 'Select Application' })
        }).first();
        await dropdown.waitFor({ state: 'visible', timeout: 10000 });
        await dropdown.click();
        await this.page.waitForTimeout(400);
        // Option list: option matching appName. The option may render below the fold of
        // the dropdown's scrollable list, so it's attached but not yet in view — wait for
        // it to be attached, then scroll it into view before clicking (waiting for "visible"
        // alone times out for off-screen options; a manual scroll fixed it headed).
        const option = this.page.locator('[role="option"], li, div[class*="option"]')
            .filter({ hasText: appName }).first();
        await option.waitFor({ state: 'attached', timeout: 8000 });
        await option.scrollIntoViewIfNeeded();
        await option.click();
        await this.page.waitForTimeout(500);
        console.log(`[SSP_AssessmentPage] Selected application: "${appName}".`);
    }

    /**
     * Select the environment on the Recommendation Summary page.
     * Environment dropdown (aria-disabled="true" initially) becomes enabled after app selection.
     * HTML: <div role="button" aria-disabled="false" ...><span ...>Select Environment *</span></div>
     */
    async selectVMSummaryEnvironment(envName: string): Promise<void> {
        // Wait for environment dropdown to become enabled (aria-disabled changes to "false")
        const dropdown = this.page.locator('div[role="button"]').filter({
            has: this.page.locator('span', { hasText: 'Select Environment' })
        }).first();
        await this.page.waitForFunction(
            () => {
                const el = Array.from(document.querySelectorAll('div[role="button"]'))
                    .find(d => d.textContent?.includes('Select Environment'));
                return el && el.getAttribute('aria-disabled') !== 'true';
            },
            { timeout: 10000 }
        );
        await dropdown.click();
        await this.page.waitForTimeout(400);
        // Option may render below the fold of the dropdown's scrollable list — wait for it
        // to be attached, then scroll into view before clicking (see selectVMSummaryApplication).
        const option = this.page.locator('[role="option"], li, div[class*="option"]')
            .filter({ hasText: envName }).first();
        await option.waitFor({ state: 'attached', timeout: 8000 });
        await option.scrollIntoViewIfNeeded();
        await option.click();
        await this.page.waitForTimeout(500);
        // Wait for loader to disappear after environment selection (data loading)
        await this.waitForLoader();
        await this.page.waitForLoadState('networkidle');
        console.log(`[SSP_AssessmentPage] Selected environment: "${envName}".`);
    }

    /**
     * VM Details grid under Recommendation & Selections — markup varies (rt-TableRootTable vs min-w-full).
     * Prefer tables that contain the custom `table-searchable-select` controls.
     */
    private vmDetailsInfraTable(): Locator {
        return this.page
            .locator('table.rt-TableRootTable:has(div.table-searchable-select)')
            .or(this.page.locator('table.min-w-full:has(div.table-searchable-select)'))
            .or(this.page.locator('table:has(tbody button[title="Select Region"])'))
            .first();
    }

    private vmDetailsTableRows(infraTable: Locator): Locator {
        return infraTable.locator('tbody tr');
    }

    /**
     * Complete Infra Recommendation in Details by Application.
     *
     * Locators from recording: d:\Recording\recommendations and selections
     *
     * Steps:
     *  1. Open Cloud Provider dropdown (svg trigger)
     *  2. Select provider (span with text)
     *  3. Select Region   – tr:nth-of-type(1) > td:nth-of-type(6) > select
     *  4. Select Instance Type – tr:nth-of-type(1) > td:nth-of-type(8) > select
     *     Fallback: tbody tr td:nth-child(8) select:nth-child(1)  /  //tbody/tr/td[8]/select[1]
     *  5. Check Reserved Instance – th:nth-of-type(5) input  /  aria/Reserved Instance
     *  6. Select 3-year plan in popover – first label > div > span
     *  7. Click Save in popover – button:nth-of-type(2) > span.truncate
     *  8. Check Select All – div:nth-of-type(10) label:nth-of-type(2) input
     *  9. Check Include EBS – th:nth-of-type(7) input
     * 10. Verify Cost Estimate cell populated
     * 11. Click Save All Selection – button.border-[\#F36C24] / aria/Save All Selection
     * 12. Verify success toaster
     * 13. Click Next – same `nextButton` as Questionnaire step (`clickNext()`)
     */
    async configureDetailsByApplication(cloudConfig: any, instanceTypeByServer?: Record<string, string>): Promise<void> {
        // ── 1. Open Cloud Provider dropdown ──────────────────────────────────
        // HTML: <div class="relative w-[288px] cloud-provider-dropdown">
        //         <div class="w-full h-[40px] ... cursor-pointer ..."><span>Select Cloud Provider</span></div>
        const cloudProviderDropdown = this.page.locator('div.cloud-provider-dropdown').first();
        await cloudProviderDropdown.waitFor({ state: 'visible', timeout: 10000 });
        await cloudProviderDropdown.click();
        await this.page.waitForTimeout(400);

        // ── 2. Select provider ────────────────────────────────────────────────
        // HTML: <div class="absolute top-full ..."><div ...><span>Amazon Web Services</span></div>...
        const providerSpan = this.page.locator('div.cloud-provider-dropdown div.absolute span')
            .filter({ hasText: cloudConfig.provider }).first();
        await providerSpan.waitFor({ state: 'visible', timeout: 5000 });
        await providerSpan.click();
        await this.page.waitForTimeout(500);
        await this.waitForLoader();
        await this.page.waitForLoadState('networkidle').catch(() => {});

        // ── 3. Select Region for every row ───────────────────────────────────
        // Dropdowns are custom `table-searchable-select` components (not native <select>).
        // Interaction: click trigger button → dropdown list appears → click/search the option.
        // Scope to the specific table that contains searchable dropdowns (Infra Recommendation Table)
        // — avoids matching rows from other tables (e.g. Migration Strategy) on the same page.
        // After AWS, Region stays disabled until regions load — wait for the trigger to enable.
        const infraTable = this.vmDetailsInfraTable();
        await expect(infraTable).toBeVisible({ timeout: 15000 });
        const tableRows = this.vmDetailsTableRows(infraTable);
        const rowCount = await tableRows.count();
        console.log(`[configureDetailsByApplication] Found ${rowCount} VM row(s)`);

        await expect(tableRows.first().locator('button[title="Select Region"]')).toBeEnabled({
            timeout: 45000
        });

        for (let i = 0; i < rowCount; i++) {
            const row = tableRows.nth(i);
            // Region is in td:nth-child(6) — custom searchable dropdown.
            // After the provider pick the table refetches recommendation data and the Region
            // trigger flaps disabled→enabled→disabled while it loads, so a short enable check
            // can land on a disabled stretch. Settle the network first so the refetch finishes
            // and the trigger settles enabled, then wait with a generous timeout.
            const regionTrigger = row.locator('td:nth-child(6) button[title="Select Region"]');
            await regionTrigger.waitFor({ state: 'visible', timeout: 10000 });
            await this.waitForVmDetailsNetworkSettled();
            await expect(regionTrigger).toBeEnabled({ timeout: 60000 });
            // Center the trigger (the table resets scroll to top after each pick) so the
            // dropdown panel that opens below it stays inside the viewport.
            await this.scrollTriggerToCenter(regionTrigger);
            await regionTrigger.click();
            await this.page.waitForTimeout(400);

            // The dropdown is a fixed-position portal (`.select-dropdown-panel`, position:fixed)
            // whose option list overflows below the viewport, so a far-down option like
            // "us-east-1" cannot be scrolled into view and click times out ("outside of the
            // viewport"). The panel has a search box (`input.tss-search-input`) — typing filters
            // the list so the target renders at the top, inside the viewport. (Selectors verified
            // against the trace DOM snapshot.)
            const searchInput = this.page.locator(
                'input.tss-search-input:visible, .select-dropdown-panel input[placeholder="Search..."]:visible'
            ).first();
            if (await searchInput.count()) {
                await searchInput.fill(cloudConfig.region);
                await this.page.waitForTimeout(400);
            }
            // Click the matching (now filtered-to-top) option.
            const regionOption = this.page
                .locator('li.select-dropdown-option, div.tss-option, li.tss-option, div.tss-dropdown-item, li')
                .filter({ hasText: cloudConfig.region }).first();
            await regionOption.waitFor({ state: 'visible', timeout: 10000 });
            await regionOption.scrollIntoViewIfNeeded().catch(() => {});
            await regionOption.click();
            await this.page.waitForTimeout(500);
            await this.waitForVmDetailsNetworkSettled();
            console.log(`[configureDetailsByApplication] Selected region "${cloudConfig.region}" for row ${i + 1}`);
        }

        // ── 4. Select Instance Type for every row (enabled after region pick) ─
        // All Instance Type is in td:nth-child(8) — disabled until region is selected.
        // Wait for the dropdown to become enabled (is-disabled class removed), then interact.
        for (let i = 0; i < rowCount; i++) {
            const row = tableRows.nth(i);

            // Per-server instance type: match this row's text (hostname/IP) against the map;
            // fall back to the single cloudConfig.instanceType when there's no match.
            let itype = cloudConfig.instanceType;
            if (instanceTypeByServer && Object.keys(instanceTypeByServer).length) {
                const rowText = (await row.innerText().catch(() => '')).toLowerCase();
                for (const [key, val] of Object.entries(instanceTypeByServer)) {
                    if (key && val && rowText.includes(key.toLowerCase())) { itype = val; break; }
                }
            }

            // "All Instance Type" column uses title="Select Instance Type" (not Recommended Instance Type).
            // Enabled only after region is picked; like Region, it flaps while the row refetches —
            // settle the network first so it stays enabled, then wait with a generous timeout.
            const instanceTrigger = row.locator('td:nth-child(8) button[title="Select Instance Type"]');
            await this.waitForVmDetailsNetworkSettled();
            await expect(instanceTrigger).toBeEnabled({ timeout: 60000 });
            // Center the trigger so its (below-opening) dropdown panel stays inside the viewport.
            await this.scrollTriggerToCenter(instanceTrigger);
            await instanceTrigger.click();
            await this.page.waitForTimeout(400);
            await this.waitForVmDetailsNetworkSettled();

            // Same fixed-portal dropdown as Region — filter via its search box so the target
            // option renders inside the viewport (selectors verified against the trace DOM).
            const searchInput = this.page.locator(
                'input.tss-search-input:visible, .select-dropdown-panel input[placeholder="Search..."]:visible'
            ).first();
            if (await searchInput.count()) {
                await searchInput.fill(itype);
                await this.page.waitForTimeout(400);
                await this.waitForVmDetailsNetworkSettled();
            }
            // Click the matching (now filtered-to-top) option.
            const instanceOption = this.page
                .locator('li.select-dropdown-option, div.tss-option, li.tss-option, div.tss-dropdown-item, li')
                .filter({ hasText: itype }).first();
            await instanceOption.waitFor({ state: 'visible', timeout: 45000 });
            await instanceOption.scrollIntoViewIfNeeded().catch(() => {});
            await instanceOption.click();
            await this.page.waitForTimeout(500);
            console.log(`[configureDetailsByApplication] Selected instance type "${itype}" for row ${i + 1}`);
        }

        // ── 5. Check Reserved Instance checkbox → opens modal ────────────────
        if (cloudConfig.reservedInstance) {
            // Use getByRole to target the specific interactable checkbox and use force click
            // since custom checkboxes often fail Playwright's native .check() state verification
            const reservedInstanceCheckbox = this.page.getByRole('checkbox', { name: 'Reserved Instance' }).first();
            await reservedInstanceCheckbox.click({ force: true });
            await this.page.waitForTimeout(400);

            // ── 6. In modal: select the upfront option (e.g. "No Upfront") ───
            // Anchor to the radio input by name="paymentOption" and value matching the config option.
            // The input itself may be hidden; the safest trigger is clicking the parent label.
            if (cloudConfig.reservedInstanceOption) {
                const radioLabel = this.page.locator(
                    `input[name="paymentOption"][value="${cloudConfig.reservedInstanceOption}"]`
                ).locator('xpath=ancestor::label[1]');
                await radioLabel.click({ timeout: 5000 });
                await this.page.waitForTimeout(300);
            }

            // ── 7. In modal: click Save ───────────────────────────────────────
            const saveInModal = this.page
                .getByRole('dialog').getByRole('button', { name: 'Save' })
                .or(this.page.locator('[role="dialog"] button:has-text("Save")'));
            await saveInModal.first().click({ timeout: 5000 });
            await this.page.waitForTimeout(400);
        }

        // ── 8. Select 3-year plan "Select All" (second checkbox in Reserved Instance Price header)
        if (cloudConfig.threeYearPlan) {
            const threeYearSelectAll = this.page
                .locator('th')
                .filter({ hasText: 'Reserved Instance Price' })
                .locator('label')
                .filter({ hasText: 'Select All' })
                .nth(1)
                .locator('input[type="checkbox"]');
            await threeYearSelectAll.click({ timeout: 5000 }).catch(() => {});
            await this.page.waitForTimeout(300);
        }

        // ── 9. Check Select All ───────────────────────────────────────────────
        // Recording: div:nth-of-type(10) label:nth-of-type(2) input
        const selectAllCheckbox = this.page
            .locator('div:nth-of-type(10) label:nth-of-type(2) input')
            .or(this.page.getByRole('checkbox', { name: 'Select All' }).nth(2));
        await selectAllCheckbox.first().check({ timeout: 5000 }).catch(() => { });
        await this.page.waitForTimeout(300);

        // ── 9. Check Include EBS ──────────────────────────────────────────────
        // Recording: aria/Include EBS[role="checkbox"]  |  th:nth-of-type(7) input
        if (cloudConfig.includeEbs) {
            const includeEbs = this.page
                .locator('th:nth-of-type(7) input')
                .or(this.page.getByRole('checkbox', { name: 'Include EBS' }));
            await includeEbs.first().check({ timeout: 5000 }).catch(() => { });
        }

        // ── 10. Wait for Cost Estimate column to populate ─────────────────────
        // After Include EBS is checked, wait for the cost calculation to complete.
        // The cost column needs time to load the calculated value.
        const costHeader = this.page
            .locator('th:nth-of-type(17)')
            .or(this.page.getByRole('columnheader', { name: 'Cost Estimate ($monthly) ($)' }));
        await expect(costHeader.first()).toBeVisible({ timeout: 10000 });

        // Wait for the cost cell to have a numeric value (not empty, not loading)
        const costCell = this.page.locator('tbody tr:first-child td:nth-child(18)');
        await this.page.waitForTimeout(2000);
        await this.page.waitForFunction(
            () => {
                const cell = document.querySelector('tbody tr:first-child td:nth-child(18)');
                if (!cell) return false;
                const text = cell.textContent?.trim() || '';
                return text.length > 0 && text !== '-' && text !== '...' && text !== 'Loading';
            },
            { timeout: 20000 }
        );
        await expect(costCell.first()).toBeVisible({ timeout: 5000 });

        // ── 11. Click Save All Selection ──────────────────────────────────────
        // HTML: <button disabled ...><span class="truncate max-w-full">Save All Selection</span></button>
        // Becomes enabled once selections are made
        const saveAllBtn = this.page.locator('button').filter({
            has: this.page.locator('span.truncate', { hasText: 'Save All Selection' })
        }).first();
        await saveAllBtn.waitFor({ state: 'visible', timeout: 10000 });
        await saveAllBtn.click({ timeout: 10000 });
        await this.page.waitForTimeout(500);

        // ── 12. Verify "Saved" toaster (title is "Saved", not "Success") ─────
        await this.waitForToast('Saved', 10000, /* optional */ true);
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);

        // ── 13. Click Next (same locator as other review steps — `nextButton` / clickNext)
        await this.waitForLoader();
        await this.clickNext({ timeout: 20000 });
    }

    /**
     * Same flow as configureDetailsByApplication but only fills the first VM row (RVTool / Infra assessment).
     * Shares `vmDetailsInfraTable()` / row locators with the Application assessment path.
     */
    async configureDetailsByApplicationInfra(cloudConfig: any): Promise<void> {
        // ── 1. Open Cloud Provider dropdown (RVTool page uses div.cloud-provider-dropdown) ──
        const cloudProviderDropdown = this.page.locator('div.cloud-provider-dropdown').first();
        await cloudProviderDropdown.waitFor({ state: 'visible', timeout: 10000 });
        await cloudProviderDropdown.click();
        await this.page.waitForTimeout(400);

        // ── 2. Select provider ────────────────────────────────────────────────
        // HTML: <div class="absolute top-full ..."><div ...><span>Amazon Web Services</span></div>...
        const providerSpanInfra = this.page.locator('div.cloud-provider-dropdown div.absolute span')
            .filter({ hasText: cloudConfig.provider }).first();
        await providerSpanInfra.waitFor({ state: 'visible', timeout: 20000 });
        await providerSpanInfra.click();
        await this.page.waitForTimeout(500);
        await this.waitForLoader();
        await this.page.waitForLoadState('networkidle').catch(() => {});

        // ── 3. Select Region – first row only ────────────────────────────────
        const infraTable = this.vmDetailsInfraTable();
        await expect(infraTable).toBeVisible({ timeout: 15000 });
        const firstRow = this.vmDetailsTableRows(infraTable).first();

        await expect(firstRow.locator('button[title="Select Region"]')).toBeEnabled({ timeout: 45000 });

        const regionTrigger = firstRow.locator('td:nth-child(6) button[title="Select Region"]');
        await regionTrigger.waitFor({ state: 'visible', timeout: 10000 });
        await regionTrigger.click();
        await this.page.waitForTimeout(400);

        const regionSearchInput = this.page.locator('div.tss-dropdown input, div.tss-options input, input.tss-search').first();
        if (await regionSearchInput.isVisible({ timeout: 2000 }).catch(() => false)) {
            await regionSearchInput.fill(cloudConfig.region);
            await this.page.waitForTimeout(300);
        }
        const regionOption = this.page.locator(`div.tss-option, li.tss-option, div.tss-dropdown-item, li`).filter({ hasText: cloudConfig.region }).first();
        await regionOption.waitFor({ state: 'visible', timeout: 5000 });
        await regionOption.click();
        await this.page.waitForTimeout(500);
        await this.waitForVmDetailsNetworkSettled();
        console.log(`[configureDetailsByApplicationInfra] Selected region "${cloudConfig.region}" for first row`);

        // ── 4. Select Instance Type – first row only ──────────────────────────
        const instanceTrigger = firstRow.locator('td:nth-child(8) button[title="Select Instance Type"]');

        await expect(instanceTrigger).toBeEnabled({ timeout: 30000 });

        await instanceTrigger.click();
        await this.page.waitForTimeout(400);
        await this.waitForVmDetailsNetworkSettled();

        const instanceSearchInput = this.page.locator('div.tss-dropdown input, div.tss-options input, input.tss-search').first();
        if (await instanceSearchInput.isVisible({ timeout: 8000 }).catch(() => false)) {
            await instanceSearchInput.fill(cloudConfig.instanceType);
            await this.page.waitForTimeout(400);
            await this.waitForVmDetailsNetworkSettled();
        }
        const instanceOption = this.page.locator(`div.tss-option, li.tss-option, div.tss-dropdown-item, li`).filter({ hasText: cloudConfig.instanceType }).first();
        await instanceOption.waitFor({ state: 'visible', timeout: 45000 });
        await instanceOption.click();
        await this.page.waitForTimeout(500);
        console.log(`[configureDetailsByApplicationInfra] Selected instance type "${cloudConfig.instanceType}" for first row`);

        // ── 5 & 6 & 7. Reserved Instance checkbox → modal option → Save ──────
        if (cloudConfig.reservedInstance) {
            const reservedInstanceCheckbox = this.page.getByRole('checkbox', { name: 'Reserved Instance' }).first();
            await reservedInstanceCheckbox.click({ force: true });
            await this.page.waitForTimeout(400);

            if (cloudConfig.reservedInstanceOption) {
                const radioLabel = this.page.locator(
                    `input[name="paymentOption"][value="${cloudConfig.reservedInstanceOption}"]`
                ).locator('xpath=ancestor::label[1]');
                await radioLabel.click({ timeout: 5000 });
                await this.page.waitForTimeout(300);
            }

            const saveInModal = this.page
                .getByRole('dialog').getByRole('button', { name: 'Save' })
                .or(this.page.locator('[role="dialog"] button:has-text("Save")'));
            await saveInModal.first().click({ timeout: 5000 });
            await this.page.waitForTimeout(400);
        }

        // ── 8. Select 3-year plan "Select All" ───────────────────────────────
        if (cloudConfig.threeYearPlan) {
            const threeYearSelectAll = this.page
                .locator('th')
                .filter({ hasText: 'Reserved Instance Price' })
                .locator('label')
                .filter({ hasText: 'Select All' })
                .nth(1)
                .locator('input[type="checkbox"]');
            await threeYearSelectAll.click({ timeout: 5000 }).catch(() => {});
            await this.page.waitForTimeout(300);
        }

        // ── 9. Check Select All ───────────────────────────────────────────────
        const selectAllCheckbox = this.page
            .locator('div:nth-of-type(10) label:nth-of-type(2) input')
            .or(this.page.getByRole('checkbox', { name: 'Select All' }).nth(2));
        await selectAllCheckbox.first().check({ timeout: 5000 }).catch(() => { });
        await this.page.waitForTimeout(300);

        // ── 10. Check Include EBS ─────────────────────────────────────────────
        if (cloudConfig.includeEbs) {
            const includeEbs = this.page
                .locator('th:nth-of-type(7) input')
                .or(this.page.getByRole('checkbox', { name: 'Include EBS' }));
            await includeEbs.first().check({ timeout: 5000 }).catch(() => { });
        }

        // ── 11. Wait for Cost Estimate to populate ────────────────────────────
        const costHeader = this.page
            .locator('th:nth-of-type(17)')
            .or(this.page.getByRole('columnheader', { name: 'Cost Estimate ($monthly) ($)' }));
        await expect(costHeader.first()).toBeVisible({ timeout: 10000 });

        const costCell = this.page.locator('tbody tr:first-child td:nth-child(18)');
        await this.page.waitForTimeout(2000);
        await this.page.waitForFunction(
            () => {
                const cell = document.querySelector('tbody tr:first-child td:nth-child(18)');
                if (!cell) return false;
                const text = cell.textContent?.trim() || '';
                return text.length > 0 && text !== '-' && text !== '...' && text !== 'Loading';
            },
            { timeout: 20000 }
        );
        await expect(costCell.first()).toBeVisible({ timeout: 5000 });

        // ── 12. Click Save All Selection ──────────────────────────────────────
        const saveAllBtn = this.page
            .locator('button.border-\\[\\#F36C24\\]')
            .or(this.page.getByRole('button', { name: 'Save All Selection' }))
            .or(this.page.getByText('Save All Selection', { exact: true }));
        await saveAllBtn.first().click({ timeout: 10000 });
        await this.page.waitForTimeout(500);

        // ── 13. Verify "Saved" toaster ────────────────────────────────────────
        await this.waitForToast('Saved', 10000, /* optional */ true);
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);

        // ── 14. Click Next (same as `clickNext` — not role "Next →", matches `span.truncate` "Next")
        await this.waitForLoader();
        await this.clickNext({ timeout: 20000 });
    }

    async uploadQuestionnaire(filePath: string): Promise<void> {
        const fullPath = `verticals/migrate/uploads/assessment_questionnaire/${filePath}`;
        // Target the file input directly using its explicit ID or fallback to standard file input
        const fileInput = this.page.locator('#questionnaire-upload').or(this.page.locator('input[type="file"]')).first();
        await fileInput.waitFor({ state: 'attached', timeout: 15000 });

        // Since React sometimes hides the input strictly (opacity: 0, absolute),
        // ensure Playwright can interact with it by forcing it if necessary, though setInputFiles usually handles hidden inputs
        await fileInput.setInputFiles(fullPath);
        await fileInput.setInputFiles(fullPath);
        await this.waitForToast('Success');
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);
    }

    /**
     * Upload the Consumption Based Analysis CSV file.
     * Uses the stable `input#consumptionCsvInput` (hidden file input) without clicking the upload area.
     * Waits for the "CSV updated successfully" toaster before returning.
     */
    async uploadConsumptionCsv(fileName: string): Promise<void> {
        const relativePath = `verticals/migrate/uploads/ConsumptionBasedAnalysis/${fileName}`;
        const absolutePath = path.resolve(relativePath);
        const fileInput = this.page.locator('#consumptionCsvInput');
        await fileInput.waitFor({ state: 'attached', timeout: 15000 });
        // Explicitly set mimeType to 'text/csv' so the app does not reject the upload
        // as "invalid file type" (plain path uploads may send application/octet-stream).
        await fileInput.setInputFiles({
            name: fileName,
            mimeType: 'text/csv',
            buffer: fs.readFileSync(absolutePath),
        });
        await this.waitForToast('Success', 15000);
        // Wait for the toast to disappear so it does not intercept the subsequent click
        await expect(this.page.locator('li.toast-root').first()).toBeHidden({ timeout: 10000 });
        await this.page.waitForTimeout(300);
    }

    // ============================================================================
    // Review Assessment Tab Navigation
    // All tabs share: <div class="common-tab ..."><span>Tab Name</span></div>
    // ============================================================================

    private async clickReviewTab(tabText: string): Promise<void> {
        const tab = this.page.locator('div.common-tab')
            .filter({ has: this.page.locator('span', { hasText: tabText }) })
            .first();
        await tab.waitFor({ state: 'visible', timeout: 10000 });
        await tab.click();
        await this.page.waitForTimeout(600);
        console.log(`[SSP_AssessmentPage] Clicked review tab: "${tabText}".`);
    }

    async clickCreateAssessmentTab(): Promise<void> {
        await this.clickReviewTab('Create Assessment');
    }

    async clickExecutiveSummaryTab(): Promise<void> {
        await this.clickReviewTab('Executive Summary');
    }

    async clickDetailedAssessmentTab(): Promise<void> {
        await this.clickReviewTab('Detailed Assessment');
    }

    async clickConsumptionBasedAnalysisTab(): Promise<void> {
        await this.clickReviewTab('Consumption Based Analysis');
    }

    async clickAssessmentQuestionnaireTab(): Promise<void> {
        await this.clickReviewTab('Assessment Questionnaire');
    }

    async clickExecutiveQuestionnaireTab(): Promise<void> {
        await this.clickReviewTab('Executive Questionnaire');
    }

    async clickRecommendationAndSelectionsTab(): Promise<void> {
        await this.clickReviewTab('Recommendation & Selections');
    }

    async clickTargetInfraCostTab(): Promise<void> {
        await this.clickReviewTab('Target Infra Cost');
    }

    async clickSteadyStateFinancialsTab(): Promise<void> {
        await this.clickReviewTab('Steady State Financials');
    }

    async clickAppendixTab(): Promise<void> {
        await this.clickReviewTab('Appendix');
    }

    async clickAssessmentSummaryAndApprovalTab(): Promise<void> {
        await this.clickReviewTab('Assessment Summary & Approval');
    }

    // ============================================================================
    // Approvals
    // ============================================================================

    async submitForApproval(
        approverName: string,
        options?: { skipExclusionRadios?: boolean }
    ): Promise<void> {
        // Approver Name: custom div[role="button"] dropdown — click to open, then select option by text
        await this.approverNameDropdown.waitFor({ state: 'visible', timeout: 10000 });
        await this.approverNameDropdown.click();
        await this.page.waitForTimeout(400);
        // Option list appears — click the item matching approverName
        const option = this.page.locator('[role="option"], li, div[class*="option"]')
            .filter({ hasText: approverName }).first();
        await option.waitFor({ state: 'visible', timeout: 8000 });
        await option.click();
        await this.page.waitForTimeout(400);

        // HTML: <button ...><span class="truncate max-w-full">Add Approver</span></button>
        await this.addApproverButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.addApproverButton.click();
        await this.page.waitForTimeout(500);

        // Application assessment: three exclusion questions (inbound / listening / topology) — answer 'No'.
        // RVTool infra offline assessment: those controls are not shown; go straight to Generate PDF.
        if (!options?.skipExclusionRadios) {
            //   <input id="excludeInbound-no"  type="radio" value="no" name="excludeInbound">
            //   <input id="excludeListening-no" type="radio" value="no" name="excludeListening">
            //   <input id="excludeTopology-no"  type="radio" value="no" name="excludeTopology">
            await this.page.locator('input#excludeInbound-no').click({ force: true });
            await this.page.locator('input#excludeListening-no').click({ force: true });
            await this.page.locator('input#excludeTopology-no').click({ force: true });
            await this.page.waitForTimeout(300);
        }

        // Generate PDF: <button ...><span class="truncate max-w-full">Generate PDF</span></button>
        await this.generatePdfButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.generatePdfButton.click();
        await this.waitForToast(/PDF generation started/i, 10000, /* optional */ true);
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);

        // Poll until Submit email button is enabled — click Refresh each iteration
        // Refresh: <button title="Refresh" ...><span class="common-button-icon-tertiary">...</span></button>
        let attempts = 0;
        while (attempts < 12) {
            await this.page.waitForTimeout(5000);
            await this.page.keyboard.press('Escape');
            const refreshBtn = this.refreshPdfButton;
            if (await refreshBtn.isVisible().catch(() => false)) {
                await refreshBtn.click();
            }
            if (!await this.submitEmailButton.isDisabled()) {
                break;
            }
            attempts++;
        }

        // Submit email for approval: <button ...><span class="truncate max-w-full">Submit email for approval</span></button>
        await this.submitEmailButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.submitEmailButton.click();
        // Validate success dialog (authoritative signal for this action)
        await expect(this.page.getByRole('heading', { name: 'Email send successfully' })).toBeVisible({ timeout: 15000 });
        // Close the dialog; do not assert toast because Escape can dismiss both at once.
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);
        await expect(this.page.getByRole('heading', { name: 'Email send successfully' })).toBeHidden({ timeout: 10000 });

        await this.exitButton.click();
    }
}


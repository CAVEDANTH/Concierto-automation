/**
 * ============================================================================
 * MIGRATE SSP – MIGRATION WAVE PLAN PAGE OBJECT (Mobilize)
 * ============================================================================
 *
 * Covers the Migration Wave Plan creation flow under Cloud Ignite → Mobilize:
 *   1. clickCloudIgnite()               – open Cloud Ignite flyout (LeftNavigationBarPage)
 *   2. clickMobilize()                  – Mobilize sub-menu item
 *   3. clickCreateMigrationPlan()       – click "Create Migration Plan" button
 *   4. fillMigrationWavePlanDetails()   – fill description, select scope, select assessment
 *   5. saveAndGoToWorkloadLandingZone() – click save button, wait for loader + toast
 *
 * @module verticals/migrate/pages/SSP/mobilize/Migrate_SSPMigrationWavePlanPage
 */

import { Page } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';
import { Migrate_SSP_LeftNavigationBarPage } from '../LeftNavigationBarPage';

export class Migrate_SSPMigrationWavePlanPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    async waitForLoader(): Promise<void> {
        try {
            const loader = this.page.locator('.loader, [class*="loader"], [class*="loading"], [role="progressbar"], .spinner, [class*="spinner"]');
            if (await loader.first().isVisible({ timeout: 500 }).catch(() => false)) {
                await loader.first().waitFor({ state: 'hidden', timeout: 30000 });
            }
        } catch {
            // No loader found or already hidden — continue
        }
    }

    // =========================================================================
    // NAVIGATION
    // =========================================================================

    /** Open the Cloud Ignite sidebar flyout. */
    async clickCloudIgnite(): Promise<void> {
        const nav = new Migrate_SSP_LeftNavigationBarPage(this.page);
        await nav.openCloudIgniteMenu();
    }

    /** Click Mobilize under Cloud Ignite. */
    async clickMobilize(): Promise<void> {
        const nav = new Migrate_SSP_LeftNavigationBarPage(this.page);
        await nav.clickCloudIgniteMobilize();
    }

    /** Click the "Create Migration Plan" button (outline orange + plus icon). */
    async clickCreateMigrationPlan(): Promise<void> {
        const btn = this.page
            .locator('button')
            .filter({ has: this.page.locator('span.truncate', { hasText: 'Create Migration Plan' }) })
            .first();
        await btn.waitFor({ state: 'visible', timeout: 15000 });
        await btn.click();
        await this.waitForLoader();
    }

    // =========================================================================
    // FORM FILLING
    // =========================================================================

    /**
     * Fill in the Description field (click the card first — input may be collapsed until focused).
     * @param description – e.g. "Creating the migrate wave"
     */
    async fillDescription(description: string): Promise<void> {
        const input = this.page.locator('input[name="description"]');
        await input.waitFor({ state: 'attached', timeout: 10000 });
        await input.click({ force: true });
        await input.fill(description);
    }

    /**
     * Open the "Select Scope Name" dropdown, search for the scope, and select it.
     * @param scopeName – exact scope name to search and select
     */
    async selectScopeName(scopeName: string): Promise<void> {
        const scopeDropdown = this.page
            .locator('div[role="button"]')
            .filter({ has: this.page.locator('span', { hasText: 'Select Scope Name' }) });
        await scopeDropdown.first().click();
        await this.page.waitForTimeout(500);

        await this.page.keyboard.type(scopeName, { delay: 60 });
        await this.page.waitForTimeout(800);

        const option = this.page
            .locator('[role="option"], li, div[class*="option"]')
            .filter({ hasText: scopeName })
            .first();
        await option.waitFor({ state: 'visible', timeout: 15000 });
        await option.click();
        await this.page.waitForTimeout(400);
    }

    /**
     * Open the "Select Assessment Name" dropdown, search, and select.
     * @param assessmentName – WITHOUT the ASSMNT_ prefix (prefix is added automatically)
     */
    async selectAssessmentName(assessmentName: string): Promise<void> {
        const fullName = `ASSMNT_${assessmentName}`;

        const assessmentDropdown = this.page
            .locator('div[role="button"]')
            .filter({ has: this.page.locator('span', { hasText: 'Select Assessment Name' }) });
        await assessmentDropdown.first().click();
        await this.page.waitForTimeout(500);

        await this.page.keyboard.type(fullName, { delay: 60 });
        await this.page.waitForTimeout(800);

        const option = this.page
            .locator('[role="option"], li, div[class*="option"]')
            .filter({ hasText: fullName })
            .first();
        await option.waitFor({ state: 'visible', timeout: 15000 });
        await option.click();
        await this.page.waitForTimeout(400);
    }

    // =========================================================================
    // SAVE
    // =========================================================================

    /**
     * Read the auto-generated Wave Plan ID from the disabled input (e.g. "CM-PL-TRIA9402").
     * Must be called after the form is open (before saving).
     */
    async getWavePlanId(): Promise<string> {
        const idInput = this.page.locator('input[name="wavePlanId"]');
        await idInput.waitFor({ state: 'visible', timeout: 10000 });
        const planId = await idInput.inputValue();
        console.log(`[Migrate_SSPMigrationWavePlanPage] Wave Plan ID: ${planId}`);
        return planId;
    }

    /**
     * Click "Go to Workload Landing Zone" (solid orange), wait for loader + success toast.
     */
    async saveAndGoToWorkloadLandingZone(): Promise<void> {
        const toastPromise = this.waitForToast('Success', 15000);
        const goBtn = this.page
            .getByRole('button', { name: 'Go to Workload Landing Zone' })
            .or(this.page.locator('button').filter({ has: this.page.locator('span', { hasText: 'Go to Workload Landing Zone' }) }));
        await goBtn.first().waitFor({ state: 'visible', timeout: 15000 });
        await goBtn.first().click();
        await this.waitForLoader();
        await toastPromise;
    }

    // =========================================================================
    // COMBINED FLOW
    // =========================================================================

    /**
     * Full migration wave plan creation flow:
     *   Cloud Ignite → Mobilize → Create Migration Plan → fill form → save.
     *
     * Returns the auto-generated Wave Plan ID (e.g. "CM-PL-TRIA9402") for use in subsequent steps.
     *
     * @param description    – plan description text
     * @param scopeName      – scope name to select (from sharedData.migrationScopeName or config)
     * @param assessmentName – WITHOUT ASSMNT_ prefix (from sharedData.createdAssessmentName)
     */
    async createMigrationWavePlan(description: string, scopeName: string, assessmentName: string): Promise<string> {
        await this.clickMobilize();
        await this.clickCreateMigrationPlan();
        await this.fillDescription(description);
        const wavePlanId = await this.getWavePlanId();
        await this.selectScopeName(scopeName);
        await this.selectAssessmentName(assessmentName);
        await this.saveAndGoToWorkloadLandingZone();
        return wavePlanId;
    }
}

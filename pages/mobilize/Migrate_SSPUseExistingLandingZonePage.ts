/**
 * ============================================================================
 * MIGRATE SSP – USE EXISTING LANDING ZONE PAGE OBJECT (Mobilize)
 * ============================================================================
 *
 * Covers the "Use Existing Landing Zone" flow under Mobilize → Workload Landing Zone:
 *   1. clickUseExistingLandingZone()   – `common-tab` "Use Existing"
 *   2. selectLandingZone(name)         – `tr.group` + radio `aria-label="Select row"`
 *   3. clickNextPrimary()              – orange Next (`common-btn-icon-primary`)
 *   4. clickNextReview()               – review page Next (`common-btn-icon-tertiary`)
 *   5. selectTargetVMTemplate()        – row checkbox for template name
 *   6. clickGoToMoveGroup()
 *
 * Legacy: `clickUseExistingTargetVMTemplate()` kept if an older env still shows that control.
 *
 * @module verticals/migrate/pages/SSP/mobilize/Migrate_SSPUseExistingLandingZonePage
 */

import { Page } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export class Migrate_SSPUseExistingLandingZonePage extends BasePage {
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
    // STEP 1 – Select "Use Existing" card
    // =========================================================================

    /**
     * Click the "Use Existing" tab on the Workload Landing Zone page.
     * HTML: <div class="common-tab ..."><span>Use Existing</span></div>
     */
    async clickUseExistingLandingZone(): Promise<void> {
        const tab = this.page
            .locator('div.common-tab')
            .filter({ has: this.page.locator('span', { hasText: /^Use Existing$/ }) })
            .first();
        await tab.waitFor({ state: 'visible', timeout: 15000 });
        await tab.click();
        await this.waitForLoader();
    }

    // =========================================================================
    // STEP 2 – Select landing zone from list
    // =========================================================================

    /**
     * Select a landing zone row — radio `aria-label="Select row"` + name in first column.
     * @param landingZoneName – e.g. "LZN_TRNZ_aws_landingone"
     */
    async selectLandingZone(landingZoneName: string): Promise<void> {
        const row = this.page
            .locator('tr.group.cursor-pointer')
            .filter({ hasText: landingZoneName })
            .first();
        await row.waitFor({ state: 'visible', timeout: 15000 });
        const radio = row.locator('input[aria-label="Select row"]');
        await radio.click({ force: true });
        await this.page.waitForTimeout(400);
    }

    // =========================================================================
    // STEP 3 – Next buttons (orange primary vs white review)
    // =========================================================================

    /** Orange Next (after landing zone selection) — `common-btn-icon-primary`. */
    async clickNextPrimary(): Promise<void> {
        const btn = this.page
            .locator('button')
            .filter({ has: this.page.locator('span.common-btn-icon-primary') })
            .filter({ has: this.page.locator('span', { hasText: /^Next$/ }) });
        await btn.first().waitFor({ state: 'visible', timeout: 15000 });
        await btn.first().click();
        await this.waitForLoader();
    }

    /** White Next on "Review Workload Landing Zone Template Details" — `common-btn-icon-tertiary`. */
    async clickNextReview(): Promise<void> {
        const btn = this.page
            .locator('button')
            .filter({ has: this.page.locator('span.common-btn-icon-tertiary') })
            .filter({ has: this.page.locator('span', { hasText: /^Next$/ }) });
        await btn.first().waitFor({ state: 'visible', timeout: 15000 });
        await btn.first().click();
        await this.waitForLoader();
    }

    /** @deprecated Prefer clickNextPrimary / clickNextReview for the new Mobilize UI. */
    async clickNext(): Promise<void> {
        await this.clickNextPrimary();
    }

    // =========================================================================
    // STEP 4 – Use Existing Target VM Template checkbox
    // =========================================================================

    /**
     * Click the "Use Existing Target VM Template" checkbox to enable template selection.
     */
    async clickUseExistingTargetVMTemplate(): Promise<void> {
        // It's a radio button with id="targetTemplateType-use-existing", not a checkbox
        const radio = this.page.locator('input#targetTemplateType-use-existing');
        await radio.waitFor({ state: 'attached', timeout: 10000 });
        await radio.click({ force: true });
        await this.page.waitForTimeout(400);
    }

    // =========================================================================
    // STEP 5 – Select template from list
    // =========================================================================

    /**
     * Find the template row and tick the row checkbox (custom styled checkbox).
     * @param templateName – e.g. "TMP_TRNZ_Aws_Target_Template"
     */
    async selectTargetVMTemplate(templateName: string): Promise<void> {
        const row = this.page
            .locator('tr')
            .filter({ has: this.page.locator('td', { hasText: templateName }) })
            .first();
        await row.waitFor({ state: 'visible', timeout: 15000 });
        const checkbox = row.locator('input[type="checkbox"]');
        const isChecked = await checkbox.isChecked().catch(() => false);
        if (!isChecked) {
            await checkbox.click({ force: true });
        }
        await this.page.waitForTimeout(400);
    }

    // =========================================================================
    // STEP 6 – Go to Move Group
    // =========================================================================

    /** Click the "Go to Move Group" button (`common-btn-icon-secondary`) and wait for loader. */
    async clickGoToMoveGroup(): Promise<void> {
        const btn = this.page
            .getByRole('button', { name: 'Go to Move Group' })
            .or(
                this.page
                    .locator('button')
                    .filter({ has: this.page.locator('span', { hasText: 'Go to Move Group' }) })
            );
        await btn.first().waitFor({ state: 'visible', timeout: 15000 });
        await btn.first().click();
        await this.waitForLoader();
        // Move Group page immediately triggers APIs (template/credentials/staging server lists).
        // Wait for network to settle before subsequent steps try to open dropdowns.
        await this.page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
        await this.page.waitForTimeout(800);
    }

    // =========================================================================
    // COMBINED FLOW
    // =========================================================================

    /**
     * Complete "Use Existing Landing Zone" flow end-to-end:
     *   Use Existing tab → select landing zone (radio) → Next (orange) → Next (review, white) →
     *   template row checkbox → Go to Move Group.
     *
     * @param landingZoneName – landing zone to select (e.g. "LZN_TRNZ_aws_landingone")
     * @param templateName    – target VM template to select (e.g. "TMP_TRNZ_Aws_Target_Template")
     */
    async useExistingLandingZone(landingZoneName: string, templateName: string): Promise<void> {
        await this.clickUseExistingLandingZone();
        await this.selectLandingZone(landingZoneName);
        await this.clickNextPrimary();
        await this.clickNextReview();
        await this.selectTargetVMTemplate(templateName);
        await this.clickGoToMoveGroup();
    }
}

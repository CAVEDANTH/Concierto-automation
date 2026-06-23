/**
 * ============================================================================
 * SSP – APPLICATION ASSESSMENT REPORT PAGE (CAB APPROVER FLOW)
 * ============================================================================
 *
 * Covers the full CAB approver lifecycle for assessment approval:
 *   1. loginAsCABApprover  – navigate to login page and sign in as CAB approver
 *   2. navigateToApplicationAssessmentReport() – Reports → Assessment Reports → Application Assessment Report
 *   3. searchAssessment()  – type ASSMNT_{name}; wait for loaders + network idle; assert row visible
 *   4. approveAssessment() – click the green approve button on the matching row
 *   5. verifyAssessmentApproved() – assert Approval Status = "Approved" on the same row
 *
 * NOTE: For logout, use Migrate_SSPAuthPage.logout() instead.
 *
 * @module verticals/migrate/pages/SSP/cab-report/assessment-reports/SSP_ApplicationAssessmentReportPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../../core/pages/BasePage';
import { Migrate_SSP_LeftNavigationBarPage } from '../../LeftNavigationBarPage';

export class SSP_ApplicationAssessmentReportPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    /** Wait for table / page loaders so search or approval results are not read from a stale row. */
    private async waitForReportTableLoader(): Promise<void> {
        try {
            const loader = this.page.locator(
                '.loader, div.loader, [class*="loader"], [class*="loading"], [role="progressbar"], .spinner, [class*="spinner"]',
            );
            if (await loader.first().isVisible({ timeout: 800 }).catch(() => false)) {
                await loader.first().waitFor({ state: 'hidden', timeout: 45000 });
            }
        } catch {
            await this.page.waitForTimeout(500);
        }
    }

    private rowForAssessment(assessmentNameWithPrefix: string) {
        return this.page
            .locator('tr.rt-TableRow')
            .filter({ has: this.page.locator('td.rt-TableCell', { hasText: assessmentNameWithPrefix }) });
    }

    // =========================================================================
    // NAVIGATION
    // =========================================================================

    /**
     * Navigate to: Reports → Assessment Reports → Application Assessment Report.
     */
    async navigateToApplicationAssessmentReport(): Promise<void> {
        const nav = new Migrate_SSP_LeftNavigationBarPage(this.page);
        await nav.navigateToApplicationAssessmentReport();
        await this.page.waitForTimeout(1000);
    }

    // =========================================================================
    // SEARCH
    // =========================================================================

    /**
     * Search for an assessment by name in the Application Assessment Report table.
     * Types `ASSMNT_{assessmentName}` with a human-like keystroke delay (80ms per char).
     * After Enter: waits for loaders to finish, network idle, then asserts the matching row is visible
     * so the table reflects search results before any approve step.
     *
     * @param assessmentName – The assessment name WITHOUT the ASSMNT_ prefix.
     *                         The prefix is added automatically here.
     */
    async searchAssessment(assessmentName: string): Promise<void> {
        const searchTerm = `ASSMNT_${assessmentName}`;

        // Collapsed toolbar: click round search button (svg#g#search-lg), then pill expands with input.
        const searchToggle = this.page
            .locator('button.rounded-full.p-2')
            .filter({ has: this.page.locator('svg g#search-lg') })
            .first();
        await searchToggle.waitFor({ state: 'visible', timeout: 15000 });
        await searchToggle.click();
        await this.page.waitForTimeout(400);

        // <input aria-label="Search" placeholder="Search Name" ...>
        const searchInput = this.page.locator('input[aria-label="Search"][placeholder="Search Name"]');
        await searchInput.waitFor({ state: 'visible', timeout: 10000 });
        await searchInput.click();
        await searchInput.clear();
        await searchInput.pressSequentially(searchTerm, { delay: 80 });
        await this.page.keyboard.press('Enter');

        await this.waitForReportTableLoader();
        await this.waitForNetworkIdle(45000);

        const row = this.rowForAssessment(searchTerm);
        await expect(row.first()).toBeVisible({ timeout: 20000 });
    }

    // =========================================================================
    // APPROVE
    // =========================================================================

    /**
     * Click the green approve button on the row matching the assessment name.
     * The row is identified by the cell containing `ASSMNT_{assessmentName}`.
     *
     * @param assessmentName – The assessment name WITHOUT the ASSMNT_ prefix.
     */
    async approveAssessment(assessmentName: string): Promise<void> {
        const fullName = `ASSMNT_${assessmentName}`;

        await this.waitForReportTableLoader();
        await this.waitForNetworkIdle(45000);

        const row = this.rowForAssessment(fullName);
        await expect(row.first()).toBeVisible({ timeout: 20000 });

        // Action column (last): first control = green approve, second = red reject
        const actionCell = row.first().locator('td.rt-TableCell').last();
        await actionCell.locator('span.cursor-pointer').first().click();

        await this.waitForReportTableLoader();
        await this.waitForNetworkIdle(45000);
        try {
            await this.waitForToast(/Success|approved|successfully/i, 12000);
        } catch {
            /* toast copy varies; row assertion in verify step is authoritative */
        }
    }

    // =========================================================================
    // VERIFY APPROVAL
    // =========================================================================

    /**
     * Verify the Approval Status column of the assessment row shows "Approved".
     * Waits for loaders + network idle, then polls the status cell (avoids reading stale "Pending").
     *
     * @param assessmentName – The assessment name WITHOUT the ASSMNT_ prefix.
     */
    async verifyAssessmentApproved(assessmentName: string): Promise<void> {
        const fullName = `ASSMNT_${assessmentName}`;

        await this.waitForReportTableLoader();
        await this.waitForNetworkIdle(45000);

        const row = this.rowForAssessment(fullName);
        await expect(row.first()).toBeVisible({ timeout: 20000 });

        const approvalStatusCell = row.first().locator('td.rt-TableCell').nth(3);
        // Poll: cell can show "Pending" until approve response lands and the table re-renders
        await expect
            .poll(async () => (await approvalStatusCell.innerText()).trim(), { timeout: 60000 })
            .toMatch(/Approved/i);
        console.log(`[SSP_ApplicationAssessmentReportPage] ✅ Assessment "${fullName}" Approval Status = Approved.`);
    }
}

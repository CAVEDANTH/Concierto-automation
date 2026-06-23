/**
 * Dashboard → My Approvals tab: search by Plan ID, approve, verify Status (Approved).
 *
 * Search: round `button.rounded-full.p-2` with `svg g#search-lg` → expanded
 * `input[aria-label="Search"]` (placeholder e.g. "Search Scope").
 * Approve: Action column control; after click, success toast + loader run together.
 *
 * @module verticals/migrate/pages/SSP/dashboard/Migrate_SSPMyApprovalsPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';
import { Migrate_SSPDashboardPage } from './Migrate_SSPDashboardPage';

/** Typing delay (ms) per character for Plan ID in search field. */
const PLAN_ID_SEARCH_TYPING_DELAY_MS = 100;

export class Migrate_SSPMyApprovalsPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    async waitForLoader(): Promise<void> {
        try {
            const loader = this.page.locator(
                '.loader, [class*="loader"], [class*="loading"], [role="progressbar"], .spinner, [class*="spinner"]'
            );
            if (await loader.first().isVisible({ timeout: 500 }).catch(() => false)) {
                await loader.first().waitFor({ state: 'hidden', timeout: 30000 });
            }
        } catch {
            /* ignore */
        }
    }

    /** Ensure My Approvals tab is active (table with Plan ID column). */
    async openMyApprovalsTab(): Promise<void> {
        const dash = new Migrate_SSPDashboardPage(this.page);
        await dash.clickMyApprovals();
        await expect(this.page.getByRole('columnheader', { name: 'Plan ID' })).toBeVisible({ timeout: 15000 });
    }

    /**
     * Collapsed search: `button.rounded-full.p-2` + `svg g#search-lg`, then type Plan ID in
     * `input[aria-label="Search"]` (e.g. placeholder "Search Scope").
     */
    async searchByPlanId(planId: string): Promise<void> {
        const input = this.page.locator('input[aria-label="Search"]').first();

        if (!(await input.isVisible({ timeout: 2500 }).catch(() => false))) {
            const searchToggle = this.page
                .locator('button.rounded-full.p-2')
                .filter({ has: this.page.locator('svg g#search-lg') })
                .first();

            await searchToggle.waitFor({ state: 'visible', timeout: 15000 });
            await searchToggle.click();
            await this.page.waitForTimeout(450);
        }

        await input.waitFor({ state: 'visible', timeout: 10000 });
        await input.click();
        await input.clear();
        await input.pressSequentially(planId, { delay: PLAN_ID_SEARCH_TYPING_DELAY_MS });
        await this.page.keyboard.press('Enter');
        await this.page.waitForTimeout(1200);
        await this.waitForLoader();
    }

    /** Action column: Approve control (green pill and/or Approve button). */
    async approvePlanRow(planId: string): Promise<void> {
        const row = this.page
            .locator('tr.rt-TableRow')
            .filter({ has: this.page.locator('td.rt-TableCell', { hasText: planId }) })
            .first();
        await expect(row).toBeVisible({ timeout: 20000 });

        const actionCell = row.locator('td.rt-TableCell').last();
        const approve = actionCell
            .getByRole('button', { name: /approve/i })
            .or(actionCell.locator('span.bg-\\[\\#099250\\]'))
            .first();

        await approve.waitFor({ state: 'visible', timeout: 10000 });
        await approve.click();
    }

    /**
     * Status column index 4: Plan ID, Description, Requested Date, Requested By, Status, Action.
     * Match is case-insensitive (e.g. "Approved" / "approved").
     */
    async verifyPlanStatusContains(planId: string, statusText: string): Promise<void> {
        const row = this.page
            .locator('tr.rt-TableRow')
            .filter({ has: this.page.locator('td.rt-TableCell', { hasText: planId }) })
            .first();
        await expect(row).toBeVisible({ timeout: 15000 });
        const statusCell = row.locator('td.rt-TableCell').nth(4);
        await expect(statusCell).toContainText(new RegExp(statusText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), {
            timeout: 20000,
        });
    }

    /**
     * My Approvals → search by Plan ID → approve → wait for success toast **and** loader together →
     * search again → assert Status is approved.
     */
    async approveMigrationPlanAndVerify(planId: string): Promise<void> {
        await this.openMyApprovalsTab();
        await this.searchByPlanId(planId);

        await this.approvePlanRow(planId);

        // Toast is best-effort — the real assertion is the status check below
        try {
            await this.waitForToast(/Success/i, 10000);
        } catch {
            console.log('[MyApprovals] Success toast not detected — continuing to status verification.');
        }
        await this.waitForLoader();

        await this.page.waitForTimeout(1000);
        await this.searchByPlanId(planId);
        await this.verifyPlanStatusContains(planId, 'Approved');
    }
}

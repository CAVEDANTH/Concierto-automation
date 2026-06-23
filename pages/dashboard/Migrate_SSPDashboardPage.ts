/**
 * ============================================================================
 * MIGRATE SSP DASHBOARD PAGE OBJECT
 * ============================================================================
 *
 * Page object for the SSP dashboard after login. Validates two main sections:
 * Plan Migration (stat cards) and Execute Migration (stat cards).
 *
 * Navigation tabs HTML:
 *   <div class="flex gap-6 relative">
 *     <button type="button"><span class="...font-bold">Plan Migrations</span>...</button>
 *     <button type="button"><span class="...font-medium">Execute Migrations</span></button>
 *   </div>
 *
 * Stat card HTML (Plan/Execute sections):
 *   <div class="flex flex-col gap-4 px-6 py-4 ...rounded-[14px]...">
 *     <h1 class="flex text-[#1F242F] text-[18px] font-medium...">Total Plans</h1>
 *     <h1 class="font-semibold text-[48px]...font-poppins">9</h1>
 *   </div>
 *
 * @module verticals/migrate/pages/SSP/dashboard/Migrate_SSPDashboardPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

/** Plan Migration stat card titles shown in the UI. */
const PLAN_MIGRATION_STAT_CARDS = [
  'Total Plans',
  'Approved Plans',
  'Pending Approval',
  'Rejected Plans',
] as const;

/** Execute Migration stat card titles shown in the UI. */
const EXECUTE_MIGRATION_STAT_CARDS = [
  'Approved Migrations',
  'Completed Migrations',
  'In-Progress Migrations',
  'Failed Migrations',
] as const;

export class Migrate_SSPDashboardPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // ============================================================================
  // DASHBOARD TAB BUTTONS
  // HTML: <button type="button"><span class="...">Plan Migrations</span>...</button>
  // ============================================================================

  /** Plan Migrations tab button. */
  getPlanMigrationsButton() {
    return this.page.locator('button[type="button"]')
      .filter({ has: this.page.locator('span', { hasText: /^Plan Migrations$/ }) })
      .first();
  }

  /** Execute Migrations tab button. */
  getExecuteMigrationsButton() {
    return this.page.locator('button[type="button"]')
      .filter({ has: this.page.locator('span', { hasText: /^Execute Migrations$/ }) })
      .first();
  }

  /** Verify dashboard tab buttons are visible. */
  async verifyDashboardButtonsVisible(): Promise<void> {
    await expect(this.getPlanMigrationsButton()).toBeVisible({ timeout: 10000 });
    await expect(this.getExecuteMigrationsButton()).toBeVisible({ timeout: 5000 });
  }

  async clickPlanMigrations(): Promise<void> {
    await this.getPlanMigrationsButton().waitFor({ state: 'visible', timeout: 10000 });
    await this.getPlanMigrationsButton().click();
    await this.page.waitForTimeout(500);
  }

  async clickExecuteMigrations(): Promise<void> {
    await this.getExecuteMigrationsButton().waitFor({ state: 'visible', timeout: 10000 });
    await this.getExecuteMigrationsButton().click();
    await this.page.waitForTimeout(500);
  }

  /** My Approvals tab button (used by CAB approver flow, not part of dashboard validation). */
  getMyApprovalsButton() {
    return this.page.locator('button[type="button"]')
      .filter({ has: this.page.locator('span', { hasText: /^My Approvals$/ }) })
      .first();
  }

  async clickMyApprovals(): Promise<void> {
    await this.getMyApprovalsButton().waitFor({ state: 'visible', timeout: 10000 });
    await this.getMyApprovalsButton().click();
    await this.page.waitForTimeout(500);
  }

  // ============================================================================
  // PLAN MIGRATION SECTION
  // Stat card titles are <h1 class="flex text-[#1F242F] text-[18px] font-medium...">
  // ============================================================================

  /**
   * Verify Plan Migration stat cards are visible.
   * Each card: <div class="flex flex-col gap-4 px-6 py-4 ...rounded-[14px]...">
   *              <h1>Total Plans</h1>
   *            </div>
   */
  async verifyPlanMigrationSection(): Promise<void> {
    for (const title of PLAN_MIGRATION_STAT_CARDS) {
      // h1 inside rounded stat cards — getByRole('heading') matches <h1> natively
      await expect(
        this.page.locator('div.rounded-\\[14px\\]').filter({
          has: this.page.locator('h1', { hasText: title })
        }).first()
      ).toBeVisible({ timeout: 8000 });
    }
    console.log('[SSPDashboard] ✅ Plan Migration stat cards validated.');
  }

  // ============================================================================
  // EXECUTE MIGRATION SECTION
  // Same stat card structure as Plan Migration
  // ============================================================================

  /** Verify Execute Migration stat cards are visible. */
  async verifyExecuteMigrationSection(): Promise<void> {
    for (const title of EXECUTE_MIGRATION_STAT_CARDS) {
      await expect(
        this.page.locator('div.rounded-\\[14px\\]').filter({
          has: this.page.locator('h1', { hasText: title })
        }).first()
      ).toBeVisible({ timeout: 8000 });
    }
    console.log('[SSPDashboard] ✅ Execute Migration stat cards validated.');
  }

  // ============================================================================
  // FULL DASHBOARD VALIDATION FLOW
  // ============================================================================

  /**
   * Full dashboard validation:
   *   1. Verify tab buttons are visible
   *   2. Click Plan Migrations → validate stat cards
   *   3. Click Execute Migrations → validate stat cards
   */
  async verifyFullDashboard(): Promise<void> {
    await this.verifyDashboardButtonsVisible();
    await this.clickPlanMigrations();
    await this.verifyPlanMigrationSection();
    await this.clickExecuteMigrations();
    await this.verifyExecuteMigrationSection();
  }
}

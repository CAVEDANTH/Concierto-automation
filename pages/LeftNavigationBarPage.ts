/**
 * ============================================================================
 * MIGRATE SSP – LEFT NAVIGATION BAR PAGE
 * ============================================================================
 *
 * Single place for **sidebar navigation clicks** after login.
 *
 * **Top-level rail** (minimized and maximized share the same wrapper):
 *   `div.px-1.overflow-visible` → `div.relative.my-3` → `div.mx-3.flex…cursor-pointer`
 *
 * - **Minimized:** row has `title="Dashboard" | "Migration Preparation" | …` and icon
 *   only (`img` under `/assets/…`).
 * - **Maximized:** same `img`, plus `span.truncate.text-[16px]` label; `title` on the
 *   row is empty.
 *
 * Clicks use one locator built with `.or()` so the same action works in either state:
 *   `[title="…"]` **or** row located by **icon `img[src*="/assets/<id>-…"]`** **or**
 *   row containing the **visible label** `span.truncate`.
 *
 * Flyouts: `div.absolute.left-full` and submenu `span.truncate` (15px).
 *
 * @module verticals/migrate/pages/SSP/LeftNavigationBarPage
 */

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from '../core/pages/BasePage';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Eight navigation item labels in display order. */
export const LEFT_NAV_ITEMS = [
  'Dashboard',
  'Migration Preparation',
  'Cloud Ignite',
  'Cloud Mach',
  'CMDB',
  'Reports',
  'Admin',
  'Concierto Support',
] as const;

export type LeftNavItem = (typeof LEFT_NAV_ITEMS)[number];

/** Matches `/assets/dashboard-HQpRZQ_q.svg`, `/assets/migration-preparation-BB-iOtFj.svg`, etc. */
const TOP_NAV_IMG_SRC_FRAGMENT: Record<string, string> = {
  Dashboard: 'dashboard',
  'Migration Preparation': 'migration-preparation',
  'Cloud Ignite': 'cloud-ignite',
  'Cloud Mach': 'cloud-mach',
  CMDB: 'cmdb',
  Reports: 'reports',
  Admin: 'admin',
  'Concierto Support': 'concierto-support',
};

// ---------------------------------------------------------------------------
// Page Object
// ---------------------------------------------------------------------------

export class Migrate_SSP_LeftNavigationBarPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // -------------------------------------------------------------------------
  // Primary navigation (minimized + maximized)
  // -------------------------------------------------------------------------

  /** Scrollable rail wrapper for all top-level items. */
  private sidebarNavRoot(): Locator {
    return this.page.locator('div.px-1.overflow-visible').first();
  }

  /**
   * Minimized: `div.cursor-pointer[title="<Label>"]` (title is set on the row).
   */
  private topLevelRowMinimizedTitle(label: string): Locator {
    return this.sidebarNavRoot()
      .locator('div.relative.my-3')
      .locator(`div.cursor-pointer[title="${label}"]`)
      .first();
  }

  /**
   * Both states: row is identified by the branded icon `img[src*="/assets/<fragment>-…svg"]`.
   */
  private topLevelRowByIconAsset(label: string): Locator | null {
    const asset = TOP_NAV_IMG_SRC_FRAGMENT[label];
    if (!asset) return null;
    return this.sidebarNavRoot()
      .locator('div.relative.my-3')
      .filter({ has: this.page.locator(`img[src*="${asset}"]`) })
      .locator('div.cursor-pointer')
      .first();
  }

  /**
   * Maximized: visible `span.truncate` label (16px) next to the icon; row `title` is empty.
   */
  private topLevelRowByVisibleLabel(label: string): Locator {
    return this.sidebarNavRoot()
      .locator('div.relative.my-3')
      .filter({
        has: this.page.locator('span.truncate').filter({
          hasText: new RegExp(`^${escapeRegExp(label)}$`),
        }),
      })
      .locator('div.cursor-pointer')
      .first();
  }

  /** Clickable row: union of minimized title, icon row, and maximized label row. */
  private topLevelSidebarTrigger(label: string): Locator {
    const byTitle = this.topLevelRowMinimizedTitle(label);
    const byLabel = this.topLevelRowByVisibleLabel(label);
    const byIcon = this.topLevelRowByIconAsset(label);
    if (byIcon) {
      return byTitle.or(byIcon).or(byLabel);
    }
    return byTitle.or(byLabel);
  }

  private async clickTopLevelItem(label: string): Promise<void> {
    const trigger = this.topLevelSidebarTrigger(label);
    await trigger.waitFor({ state: 'visible', timeout: 15000 });
    await trigger.click();
    await this.page.waitForTimeout(350);
  }

  /** First matching label in any open flyout (left pop-out panels). */
  private flyoutItemFirst(label: string): Locator {
    return this.page
      .locator('div.absolute.left-full')
      .locator('span.truncate')
      .filter({ hasText: new RegExp(`^${escapeRegExp(label)}$`) })
      .first();
  }

  private async clickFirstFlyoutItem(label: string): Promise<void> {
    const el = this.flyoutItemFirst(label);
    await el.waitFor({ state: 'visible', timeout: 12000 });
    await el.click();
    await this.page.waitForTimeout(350);
  }

  /** Nested flyouts: use the last matching item (deepest / rightmost open panel). */
  private async clickDeepestFlyoutItem(label: string): Promise<void> {
    const items = this.page
      .locator('div.absolute.left-full')
      .locator('span.truncate')
      .filter({ hasText: new RegExp(`^${escapeRegExp(label)}$`) });
    const n = await items.count();
    if (n === 0) {
      throw new Error(`[LeftNavigationBarPage] Flyout item not found: "${label}"`);
    }
    await items.last().waitFor({ state: 'visible', timeout: 12000 });
    await items.last().click();
    await this.page.waitForTimeout(350);
  }

  private async afterNavIdle(): Promise<void> {
    await this.page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
  }

  async clickDashboard(): Promise<void> {
    await this.clickTopLevelItem('Dashboard');
    await this.afterNavIdle();
  }

  async clickMigrationPreparation(): Promise<void> {
    await this.clickTopLevelItem('Migration Preparation');
    await this.afterNavIdle();
  }

  /** Opens the Cloud Ignite flyout (Discovery, Assess, Mobilize). */
  async openCloudIgniteMenu(): Promise<void> {
    await this.clickTopLevelItem('Cloud Ignite');
  }

  async clickCloudIgniteDiscovery(): Promise<void> {
    await this.openCloudIgniteMenu();
    await this.clickFirstFlyoutItem('Discovery');
    await this.afterNavIdle();
  }

  async clickCloudIgniteMobilize(): Promise<void> {
    await this.openCloudIgniteMenu();
    await this.clickFirstFlyoutItem('Mobilize');
    await this.afterNavIdle();
  }

  /** Cloud Ignite → Assess → Assessment (online assessment module). */
  async navigateToAssessmentModule(): Promise<void> {
    await this.openCloudIgniteMenu();
    await this.clickFirstFlyoutItem('Assess');
    await this.clickDeepestFlyoutItem('Assessment');
    await this.afterNavIdle();
  }

  async openCmdbMenu(): Promise<void> {
    await this.clickTopLevelItem('CMDB');
  }

  async clickCmdbConfigurationItems(): Promise<void> {
    await this.clickFirstFlyoutItem('Configuration Items');
    await this.page.waitForTimeout(500);
  }

  /** CMDB → Configuration Items (full navigation). */
  async navigateToCmdbConfigurationItems(): Promise<void> {
    await this.openCmdbMenu();
    await this.clickCmdbConfigurationItems();
    await this.afterNavIdle();
  }

  /** Cloud Mach → Execute Migration (sidebar flyout label may be singular or plural). */
  async navigateToCloudMachExecuteMigration(): Promise<void> {
    await this.clickTopLevelItem('Cloud Mach');
    const flyoutItem = this.page
      .locator('div.absolute.left-full')
      .locator('span.truncate')
      .filter({ hasText: /Execute Migration/i });
    await flyoutItem.first().waitFor({ state: 'visible', timeout: 12000 });
    await flyoutItem.first().click();
    await this.page.waitForTimeout(350);
    await this.page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
  }

  async openReportsMenu(): Promise<void> {
    await this.clickTopLevelItem('Reports');
  }

  /** Reports → Assessment Reports → Application Assessment Report (CAB flow). */
  async navigateToApplicationAssessmentReport(): Promise<void> {
    await this.openReportsMenu();
    await this.clickFirstFlyoutItem('Assessment Reports');
    await this.clickDeepestFlyoutItem('Application Assessment Report');
    await this.afterNavIdle();
  }

  async clickAdmin(): Promise<void> {
    await this.clickTopLevelItem('Admin');
    await this.afterNavIdle();
  }

  async clickConciertoSupport(): Promise<void> {
    await this.clickTopLevelItem('Concierto Support');
    await this.afterNavIdle();
  }

  // -------------------------------------------------------------------------
  // Locators – minimized state (icons)
  // -------------------------------------------------------------------------

  /**
   * `<img src="/assets/…">` for each top-level item (same assets when minimized or maximized).
   */
  getNavIconLocators(): Locator[] {
    const root = this.sidebarNavRoot();
    return LEFT_NAV_ITEMS.map((label) => {
      const frag = TOP_NAV_IMG_SRC_FRAGMENT[label];
      return root
        .locator('div.relative.my-3')
        .filter({ has: this.page.locator(`img[src*="${frag}"]`) })
        .locator('img')
        .first();
    });
  }

  // -------------------------------------------------------------------------
  // Locators – expand toggle
  // -------------------------------------------------------------------------

  /**
   * The sidebar expand/collapse toggle button.
   * Target the parent div (.rt-Box.w-6) — the click handler lives there,
   * not on the inner <svg>.
   */
  getExpandToggle(): Locator {
    return this.page.locator('.rt-Box.w-6').first();
  }

  // -------------------------------------------------------------------------
  // Locators – expanded state (text labels)
  // -------------------------------------------------------------------------

  /** Visible label `span.truncate` in the maximized rail (scoped to `sidebarNavRoot`). */
  getNavLabelLocator(label: LeftNavItem): Locator {
    return this.sidebarNavRoot().getByText(label, { exact: true });
  }

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------

  /**
   * Hover over every nav icon in the minimized/collapsed sidebar
   * to verify that all 8 elements are present.
   *
   * Hover (not click) is used so we don't navigate away.
   */
  async hoverAllNavIcons(): Promise<void> {
    const icons = this.getNavIconLocators();
    for (let i = 0; i < icons.length; i++) {
      const icon = icons[i];
      await expect(icon).toBeVisible({ timeout: 10000 });
      await icon.hover();
      console.log(`[LeftNavigationBarPage] Hovered nav icon ${i + 1} of ${icons.length}`);
    }
  }

  /**
   * Click the expand toggle button to open the sidebar.
   *
   * The header overlay blocks native pointer events even with force:true,
   * so we use dispatchEvent('click') which bypasses hit-testing entirely
   * and fires directly on the element's event listener.
   * We then wait for any nav label to become visible to confirm expansion.
   */
  async clickExpandToggle(): Promise<void> {
    const toggle = this.getExpandToggle();
    await expect(toggle).toBeVisible({ timeout: 10000 });
    // Hover with force so the tooltip/highlight fires even under the overlay
    await toggle.hover({ force: true });
    // dispatchEvent bypasses the overlay hit-test and fires the click handler directly
    await toggle.dispatchEvent('click');
    // Wait for the sidebar to actually expand — label in rail confirms it
    await this.sidebarNavRoot().getByText('Migration Preparation', { exact: true }).waitFor({ state: 'visible', timeout: 5000 });
    // Brief pause so the expanded state is visible in headed mode
    await this.page.waitForTimeout(1000);
  }

  // -------------------------------------------------------------------------
  // Assertions
  // -------------------------------------------------------------------------

  /**
   * Verify all 8 nav icons are visible in the minimized/collapsed sidebar.
   * Each icon is hovered to confirm presence.
   */
  async verifyAllNavIconsVisible(): Promise<void> {
    const icons = this.getNavIconLocators();
    for (let i = 0; i < icons.length; i++) {
      await expect(icons[i]).toBeVisible({ timeout: 10000 });
    }
  }

  /**
   * Hover over all 8 nav icons (minimized state check).
   * Alias kept for semantic clarity in steps.
   */
  async verifyMinimizedStateByHovering(): Promise<void> {
    await this.hoverAllNavIcons();
  }

  /**
   * Verify all 8 nav item text labels are visible in the expanded sidebar.
   * Codegen reference: getByText('<label>', { exact: true }).
   */
  async verifyExpandedStateHasAllLabels(): Promise<void> {
    for (const label of LEFT_NAV_ITEMS) {
      const locator = this.getNavLabelLocator(label);
      await expect(locator).toBeVisible({ timeout: 8000 });
      console.log(`[LeftNavigationBarPage] ✓ "${label}" visible in expanded sidebar`);
    }
  }

  // -------------------------------------------------------------------------
  // Orchestration
  // -------------------------------------------------------------------------

  /**
   * Full left navigation bar verification flow:
   *   1. Hover over all 8 icons in the minimized/collapsed sidebar.
   *   2. Click the expand toggle to open the sidebar.
   *   3. Verify all 8 text labels visible in expanded sidebar.
   */
  async verifyLeftNavigationBar(): Promise<void> {
    console.log('[LeftNavigationBarPage] Step 1 – Hovering all 8 nav icons (minimized state)');
    await this.verifyMinimizedStateByHovering();

    console.log('[LeftNavigationBarPage] Step 2 – Clicking expand toggle');
    await this.clickExpandToggle();

    console.log('[LeftNavigationBarPage] Step 3 – Verifying all 8 labels in expanded state');
    await this.verifyExpandedStateHasAllLabels();
  }
}

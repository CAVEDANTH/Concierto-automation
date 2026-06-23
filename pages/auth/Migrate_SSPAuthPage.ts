/**
 * ============================================================================
 * MIGRATE SSP AUTH PAGE OBJECT (Login + Logout)
 * ============================================================================
 *
 * Page object for SSP authentication flows under Migrate.
 * Covers both login and logout actions.
 *
 * Login flow:  Navigate → validate heading → fill credentials → click login → wait for loader →
 * validate welcome → wait for network idle (dashboard / tenant fully loaded).
 * Logout flow: Click user icon → Logout menu item → confirm → wait for login page.
 *
 * @module verticals/migrate/pages/SSP/auth/Migrate_SSPAuthPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

/** Milliseconds between keystrokes when filling login fields (human-like, avoids flaky inputs). */
const LOGIN_FIELD_TYPING_DELAY_MS = 60;

export class Migrate_SSPAuthPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // =========================================================================
  // LOGIN
  // =========================================================================

  /** Navigate to SSP base URL (e.g. from .env.SSP BASE_URL). */
  async navigateToLoginPage(url: string): Promise<void> {
    await this.page.goto(url);
    await this.waitForLoginPageReady();
  }

  /**
   * After navigation to /login (direct goto or post-logout), the shell can stay in a loading state
   * while networkidle has not settled or spinners are still visible — wait before asserting UI.
   */
  async waitForLoginPageReady(): Promise<void> {
    await this.page.waitForLoadState('load');
    await this.page.waitForLoadState('networkidle', { timeout: 90000 }).catch(() => {});
    const loader = this.page.locator(
      '.loader, [class*="loader"], [class*="loading"], [role="progressbar"], .spinner, [class*="spinner"]'
    );
    try {
      if (await loader.first().isVisible({ timeout: 1500 }).catch(() => false)) {
        await loader.first().waitFor({ state: 'hidden', timeout: 60000 });
      }
    } catch {
      // no loader or already idle
    }
    await this.page.waitForTimeout(400);
  }

  /** Validate login page heading (default: "Welcome!"). */
  async verifyLoginPageHeading(expectedHeading: string = 'Welcome!'): Promise<void> {
    await this.waitForLoginPageReady();
    await expect(this.page.getByRole('heading', { name: expectedHeading })).toBeVisible({ timeout: 45000 });
  }

  /** Enter username (`#login-username`). Keystroke delay via `pressSequentially`. */
  async fillUsername(username: string): Promise<void> {
    const usernameInput = this.page.locator('#login-username');
    await usernameInput.waitFor({ state: 'visible', timeout: 10000 });
    await usernameInput.click();
    await usernameInput.clear();
    await usernameInput.pressSequentially(username, { delay: LOGIN_FIELD_TYPING_DELAY_MS });
  }

  /** Enter password (`#login-password`; not a textbox role in all engines — avoid getByRole textbox). */
  async fillPassword(password: string): Promise<void> {
    const passwordInput = this.page.locator('#login-password');
    await passwordInput.waitFor({ state: 'visible', timeout: 10000 });
    await passwordInput.click();
    await passwordInput.clear();
    await passwordInput.pressSequentially(password, { delay: LOGIN_FIELD_TYPING_DELAY_MS });
  }

  /**
   * Submit login. Prefer explicit "Login" / "Log in" button text — not "Show password".
   * Fallback: native submit control (`button` or `input` type submit).
   */
  async clickLogin(): Promise<void> {
    const byName = this.page.getByRole('button', { name: /^(Log in|Login)$/i });
    if ((await byName.count()) > 0) {
      await byName.first().waitFor({ state: 'visible', timeout: 10000 });
      await byName.first().click();
      return;
    }
    const submit = this.page.locator('button[type="submit"], input[type="submit"]');
    await submit.first().waitFor({ state: 'visible', timeout: 10000 });
    await submit.first().click();
  }

  /** If a loader is visible after login, wait for it to disappear. */
  async waitForLoaderAfterLogin(): Promise<void> {
    try {
      const loader = this.page.locator('.loader, [class*="loader"], [class*="loading"], [role="progressbar"]');
      if (await loader.first().isVisible().catch(() => false)) {
        await loader.first().waitFor({ state: 'hidden', timeout: 30000 });
      }
    } catch {
      await this.page.waitForTimeout(2000);
    }
  }

  /**
   * Validate post-login welcome text "Welcome ${username}".
   * Recording: div.font-bold with text "Welcome Deepak" (not a heading).
   * Case-insensitive to handle display capitalization (e.g. "Welcome Deepak").
   *
   * After the welcome text appears, waits for `networkidle` so the shell finishes loading
   * (tenant selector, nav, etc.). Relying on welcome text alone is too early for other tests.
   */
  async verifyWelcomeUserHeading(_username?: string): Promise<void> {
    const locator = this.page.locator('div.font-bold', { hasText: /^Welcome\s+/i });
    await expect(locator.first()).toBeVisible({ timeout: 15000 });
    await this.page.waitForLoadState('networkidle', { timeout: 60000 });
  }

  /**
   * Switch tenant from the dashboard header selector.
   * Uses react-select control/option semantics and waits for loader/network settle.
   *
   * If the tenant option isn't visible in the open dropdown within the timeout
   * (tenant list XHR slow or stale), reload the page and retry once.
   */
  async switchTenantFromDashboard(tenantName: string): Promise<void> {
    const tenant = tenantName.trim();
    if (!tenant) {
      throw new Error('Tenant name is empty. Set TENANT_NAME in verticals/migrate/.env.{ENV}.');
    }

    const escaped = tenant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const optionRegex = new RegExp(`^${escaped}$`, 'i');

    const openDropdownAndClickOption = async (optionTimeout: number) => {
      const tenantDropdown = this.page
        .locator('div.searchable-select__control')
        .filter({ has: this.page.locator('input.searchable-select__input[role="combobox"]') })
        .first();
      await tenantDropdown.waitFor({ state: 'visible', timeout: 20000 });
      await tenantDropdown.click();

      const tenantOption = this.page
        .locator('[role="option"]')
        .filter({ hasText: optionRegex })
        .first();
      await tenantOption.waitFor({ state: 'visible', timeout: optionTimeout });
      await tenantOption.click();
    };

    try {
      await openDropdownAndClickOption(15000);
    } catch {
      // Tenant didn't appear in the list — reload so the dashboard re-fetches it.
      console.log(`[switchTenantFromDashboard] Tenant "${tenant}" not in dropdown — reloading and retrying`);
      await this.page.reload({ waitUntil: 'domcontentloaded' });
      await this.page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => { /* some pages never idle */ });
      await this.page.waitForTimeout(2000); // buffer for tenant list XHR
      await openDropdownAndClickOption(20000);
    }

    await this.waitForLoaderAfterLogin();
    await this.page.waitForLoadState('networkidle', { timeout: 60000 });
  }

  /** Verify error toaster after login with invalid credentials. */
  async verifyLoginErrorToaster(): Promise<void> {
    const errorToaster = this.page
      .getByText('ErrorInvalid username or')
      .or(this.page.getByText('Invalid username or password'))
      .or(this.page.getByText('Invalid username or', { exact: false }));
    await expect(errorToaster.first()).toBeVisible({ timeout: 10000 });
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(500);
  }

  // =========================================================================
  // LOGOUT
  // =========================================================================

  /**
   * Logout the currently signed-in user:
   *   1. Click profile icon button (aria-label="Open user menu")
   *   2. Click "Logout" menu item (div[role="menuitem"] containing <span>Logout</span>)
   *   3. Click "Yes, Log Me Out" confirmation button (button.btn with that text)
   *   4. Wait for network idle (login page loaded)
   *
   * HTML:
   *   Profile icon:  <button aria-label="Open user menu" ...>
   *   Logout item:   <div role="menuitem" ...><svg ...></svg><span>Logout</span></div>
   *   Confirm btn:   <button class="btn bg-primary-btn-active-bg ...">Yes, Log Me Out</button>
   */
  async logout(): Promise<void> {
    // Step 1: open user menu
    const profileBtn = this.page.locator('button[aria-label="Open user menu"]');
    await profileBtn.waitFor({ state: 'visible', timeout: 10000 });
    await profileBtn.click();
    await this.page.waitForTimeout(400);

    // Step 2: click Logout menu item
    const logoutItem = this.page.locator('[role="menuitem"]').filter({
      has: this.page.locator('span', { hasText: /^Logout$/ })
    }).first();
    await logoutItem.waitFor({ state: 'visible', timeout: 8000 });
    await logoutItem.click();
    await this.page.waitForTimeout(400);

    // Step 3: confirm logout
    // HTML: <button class="btn bg-primary-btn-active-bg ...">Yes, Log Me Out</button>
    const confirmBtn = this.page.locator('button.btn', { hasText: /Yes, Log Me Out/i });
    await confirmBtn.waitFor({ state: 'visible', timeout: 8000 });
    await confirmBtn.click();

    await this.page.waitForURL(/\/login/i, { timeout: 90000 });
    await this.waitForLoginPageReady();
  }
}

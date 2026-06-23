/**
 * ============================================================================
 * MIGRATE SSP – CREDENTIALS PAGE (MIGRATION PREPARATION)
 * ============================================================================
 *
 * Select Existing Credentials → Windows / Linux tabs → search → row checkbox →
 * Save → Success toaster + loader → Next.
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/CredentialsPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface CredentialsConfig {
  windowsCredentialName: string;
  linuxCredentialName: string;
}

export class Migrate_SSP_CredentialsPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async waitForLoader(): Promise<void> {
    try {
      const loader = this.page.locator('div.loader');
      if (await loader.first().isVisible().catch(() => false)) {
        await loader.first().waitFor({ state: 'hidden', timeout: 30000 });
      }
    } catch {
      await this.page.waitForTimeout(2000);
    }
    await this.waitForNetworkIdle();
  }

  async verifyMigrationPreparationHeading(): Promise<void> {
    await expect(
      this.page.locator('div.mainheader-page-title').filter({ hasText: /^Migration Preparation$/ }),
    ).toBeVisible({ timeout: 15000 });
    await this.waitForNetworkIdle();
  }

  async clickSelectExistingCredentials(): Promise<void> {
    await this.page.getByRole('button', { name: 'Select Existing Credentials' }).click();
    await this.waitForNetworkIdle();
  }

  async clickWindowsCredentials(): Promise<void> {
    await this.page.getByText('Windows Credentials', { exact: true }).click();
    await this.waitForNetworkIdle();
  }

  async clickLinuxCredentials(): Promise<void> {
    await this.page.getByText('Linux Credentials', { exact: true }).click();
    await this.waitForNetworkIdle();
  }

  /** Search in credentials modal — `aria-label="Search"`, placeholder "Search Credential". */
  async searchCredential(credentialName: string): Promise<void> {
    const searchBox = this.page
      .getByRole('textbox', { name: 'Search' })
      .or(this.page.getByPlaceholder('Search Credential'));
    await searchBox.first().click();
    await searchBox.first().fill(credentialName);
    await searchBox.first().press('Enter');
    await this.page.waitForTimeout(500);
    await this.waitForNetworkIdle();
  }

  async selectCredentialByExactName(credentialName: string): Promise<void> {
    const row = this.page
      .locator('table.min-w-full tbody tr, tbody tr.rt-TableRow')
      .filter({ hasText: credentialName })
      .first();
    await row.getByRole('checkbox').first().check();
    await this.waitForNetworkIdle();
  }

  private async clickPrimarySave(): Promise<void> {
    const btn = this.page
      .locator('button[type="button"]')
      .filter({ has: this.page.locator('span.truncate', { hasText: /^Save$/ }) })
      .filter({ has: this.page.locator('.common-button-icon-primary') })
      .first();
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await this.waitForNetworkIdle();
  }

  private async clickPrimaryNext(): Promise<void> {
    const btn = this.page
      .locator('button[type="button"]')
      .filter({ has: this.page.locator('span.truncate', { hasText: /^Next$/ }) })
      .filter({ has: this.page.locator('.common-button-icon-tertiary') })
      .first();
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await this.waitForNetworkIdle();
  }

  async verifyCredentialVisible(credentialName: string): Promise<void> {
    await expect(
      this.page.locator('tbody td.rt-TableCell, table.min-w-full tbody td').filter({ hasText: credentialName }).first(),
    ).toBeVisible({ timeout: 15000 });
  }

  async addWindowsCredential(credentialName: string): Promise<void> {
    await this.clickSelectExistingCredentials();
    await this.waitForLoader();
    await this.clickWindowsCredentials();
    await this.searchCredential(credentialName);
    await this.selectCredentialByExactName(credentialName);
    await this.clickPrimarySave();
    await Promise.all([this.waitForToast('Success', 20000, /* optional */ true), this.waitForLoader()]);
  }

  async addLinuxCredential(credentialName: string): Promise<void> {
    await this.clickSelectExistingCredentials();
    await this.waitForLoader();
    await this.clickLinuxCredentials();
    await this.searchCredential(credentialName);
    await this.selectCredentialByExactName(credentialName);
    await this.clickPrimarySave();
    await Promise.all([this.waitForToast('Success', 20000, /* optional */ true), this.waitForLoader()]);
  }

  async fillAndSaveCredentials(config: CredentialsConfig): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.addWindowsCredential(config.windowsCredentialName);
    await this.addLinuxCredential(config.linuxCredentialName);
    await this.verifyCredentialVisible(config.windowsCredentialName);
    await this.verifyCredentialVisible(config.linuxCredentialName);
    await this.clickPrimaryNext();
  }
}

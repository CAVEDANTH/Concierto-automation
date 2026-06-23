/**
 * ============================================================================
 * MIGRATE SSP – MIGRATION PREPARATION BASIC DETAILS PAGE
 * ============================================================================
 *
 * Basic Details form for creating a migration scope (IP Address, FQDN, Cloud, File based).
 * Recording: Migration Prepration _ Basic Details.
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/BasicDetailsPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';
import { Migrate_SSP_LeftNavigationBarPage } from '../LeftNavigationBarPage';

/** Basic Details for IP Address scope — only fields we automate (see current SSP Basic Details grid). */
export interface BasicDetailsConfig {
  discoverySourceType: string;
  scopeName: string;
  migrationLeadName: string;
  migrationLeadEmail: string;
  description: string;
  location: string;
  dataCenter: string;
}

export class Migrate_SSP_BasicDetailsPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Click Migration Preparation in the left sidebar (locators: LeftNavigationBarPage). */
  async clickMigrationPreparation(): Promise<void> {
    const nav = new Migrate_SSP_LeftNavigationBarPage(this.page);
    await nav.clickMigrationPreparation();
  }

  /** Wait for loader to disappear if present, then for network to settle. */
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

  /** Click Create Migration Scope (codegen: button name; fallback: span truncate). */
  async clickCreateMigrationScope(): Promise<void> {
    const codegen = this.page.getByRole('button', { name: 'Create Migration Scope' });
    if (await codegen.isVisible().catch(() => false)) {
      await codegen.click();
    } else {
      await this.page.getByRole('button', { name: /Create Migration/i }).or(
        this.page.locator('div.rt-r-fd-column span.truncate', { hasText: /Create Migration/i })
      ).first().click();
    }
    await this.waitForNetworkIdle();
  }

  /** Verify main header title "Migration Preparation" (`div.mainheader-page-title`). */
  async verifyMigrationPreparationHeading(): Promise<void> {
    await expect(
      this.page.locator('div.mainheader-page-title').filter({ hasText: /^Migration Preparation$/ }),
    ).toBeVisible({ timeout: 15000 });
    await this.waitForNetworkIdle();
  }

  /**
   * Discovery Source Type: custom field — `div[role="button"]` in `div.rt-Grid` (label "Discovery Source Type"),
   * not the react-select dummy input (off-viewport). Opens listbox, then picks option by label.
   */
  async selectDiscoverySourceType(value: string): Promise<void> {
    const trigger = this.page
      .locator('div.rt-Grid')
      .first()
      .locator('div[role="button"]')
      .filter({ hasText: /Discovery Source Type/ })
      .first();
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    await this.page.waitForTimeout(400);
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const option = this.page
      .getByRole('option', { name: value })
      .or(this.page.getByRole('menuitem', { name: value }))
      .or(this.page.getByRole('listbox').getByText(value, { exact: true }))
      .or(this.page.getByRole('listbox').getByRole('option', { name: value }))
      .or(this.page.locator('li').filter({ hasText: new RegExp(`^${escaped}$`) }));
    await option.first().waitFor({ state: 'visible', timeout: 10000 });
    await option.first().click();
    await this.waitForNetworkIdle();
  }

  /**
   * Basic Details text inputs sit in collapsible cards; click the bordered cell first so the input expands and accepts focus.
   * Grid: `div.rt-Grid` → cells `div.rounded-lg.border` containing `input[name="..."]`.
   */
  private async clickInputFieldCard(inputName: string): Promise<void> {
    const card = this.page
      .locator('div.rt-Grid')
      .locator('div.rounded-lg.border')
      .filter({ has: this.page.locator(`input[name="${inputName}"]`) })
      .first();
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await this.page.waitForTimeout(150);
  }

  /** Fill a named text/number input after expanding its card (SSP Basic Details grid). */
  private async fillNamedGridInput(inputName: string, value: string): Promise<void> {
    await this.clickInputFieldCard(inputName);
    const input = this.page.locator(`input[name="${inputName}"]`);
    await input.waitFor({ state: 'attached', timeout: 8000 });
    await input.fill(value);
    await this.waitForNetworkIdle();
  }

  /** Fill scope name (`input[name="scopeName"]`). */
  async fillScopeName(name: string): Promise<void> {
    await this.fillNamedGridInput('scopeName', name);
  }

  /** Fill migration lead (`input[name="migration_lead"]`). */
  async fillMigrationLeadName(name: string): Promise<void> {
    await this.fillNamedGridInput('migration_lead', name);
  }

  /** Fill migration lead email (`input[name="migration_lead_email"]`). */
  async fillMigrationLeadEmail(email: string): Promise<void> {
    await this.fillNamedGridInput('migration_lead_email', email);
  }

  /** Fill description (`input[name="description"]`). */
  async fillDescription(description: string): Promise<void> {
    await this.fillNamedGridInput('description', description);
  }

  /** Fill location (`input[name="location"]`). */
  async fillLocation(location: string): Promise<void> {
    await this.fillNamedGridInput('location', location);
  }

  /** Fill data center (`input[name="dataCenter"]`). */
  async fillDataCenter(dataCenter: string): Promise<void> {
    await this.fillNamedGridInput('dataCenter', dataCenter);
  }

  /** Primary Save — orange CTA with `span.truncate` "Save" + `.common-button-icon-primary`. */
  async clickSave(): Promise<void> {
    const btn = this.page
      .locator('button[type="button"]')
      .filter({ has: this.page.locator('span.truncate', { hasText: /^Save$/ }) })
      .filter({ has: this.page.locator('.common-button-icon-primary') })
      .first();
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await this.waitForNetworkIdle();
  }

  /** Wait for success toast and loader hidden in parallel (either may finish first). */
  async waitForLoaderAndValidateToaster(): Promise<void> {
    const toastPromise = this.waitForToast('Success', 30000);
    const loaderPromise = (async () => {
      try {
        const loader = this.page.locator('div.loader');
        if (await loader.first().isVisible().catch(() => false)) {
          await loader.first().waitFor({ state: 'hidden', timeout: 30000 });
        }
      } catch {
        await this.page.waitForTimeout(2000);
      }
    })();
    await Promise.all([toastPromise, loaderPromise]);
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(500);
    await this.waitForNetworkIdle();
  }

  /**
   * Next — waits for enabled state before clicking.
   * The disabled button uses class `common-button-icon-tertiary-disabled`; enabled uses `common-button-icon-tertiary`.
   * Filtering on :not([disabled]) avoids clicking the disabled state after save.
   */
  async clickNext(): Promise<void> {
    const btn = this.page
      .locator('button[type="button"]:not([disabled])')
      .filter({ has: this.page.locator('span.truncate', { hasText: /^Next$/ }) })
      .first();
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await this.waitForNetworkIdle();
  }

  /**
   * Fill and submit Basic Details for IP Address scope from config.
   * Only: Discovery Source Type, Scope Name, Migration Lead, Migration Lead Email, Description, Location, Data Center.
   * WMI / SSH / WinRM use server defaults (not set by this flow).
   */
  async fillAndSaveBasicDetailsIPAddress(config: BasicDetailsConfig): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.selectDiscoverySourceType(config.discoverySourceType);
    await this.fillScopeName(config.scopeName);
    await this.fillMigrationLeadName(config.migrationLeadName);
    await this.fillMigrationLeadEmail(config.migrationLeadEmail);
    await this.fillDescription(config.description);
    await this.fillLocation(config.location);
    await this.fillDataCenter(config.dataCenter);
    await this.clickSave();
    await this.waitForLoaderAndValidateToaster();
    await this.clickNext();
  }

  /**
   * Fill and submit Basic Details for Cloud scope from config.
   * Cloud scopes skip: discovery deployment model, WMI, SSH port, WinRM port.
   */
  async fillAndSaveBasicDetailsCloud(config: BasicDetailsCloudConfig): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.selectDiscoverySourceType(config.discoverySourceType);
    await this.fillScopeName(config.scopeName);
    await this.fillMigrationLeadName(config.migrationLeadName);
    await this.fillMigrationLeadEmail(config.migrationLeadEmail);
    await this.fillDescription(config.description);
    await this.fillLocation(config.location);
    await this.fillDataCenter(config.dataCenter);
    await this.clickSave();
    await this.waitForLoaderAndValidateToaster();
    await this.clickNext();
  }

  /**
   * Fill and submit Basic Details for File Inventory scope from config.
   * File Inventory scopes skip: deployment model, WMI, SSH port, WinRM port.
   * Uses same field set as Cloud scope — config discoverySourceType = "File Inventory".
   */
  async fillAndSaveBasicDetailsFileInventory(config: BasicDetailsCloudConfig): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.selectDiscoverySourceType(config.discoverySourceType);
    await this.fillScopeName(config.scopeName);
    await this.fillMigrationLeadName(config.migrationLeadName);
    await this.fillMigrationLeadEmail(config.migrationLeadEmail);
    await this.fillDescription(config.description);
    await this.fillLocation(config.location);
    await this.fillDataCenter(config.dataCenter);
    await this.clickSave();
    await this.waitForLoaderAndValidateToaster();
    await this.clickNext();
  }
}



/** Config interface for Cloud scope Basic Details (no IP-specific fields). */
export interface BasicDetailsCloudConfig {
  discoverySourceType: string;
  scopeName: string;
  migrationLeadName: string;
  migrationLeadEmail: string;
  description: string;
  location: string;
  dataCenter: string;
}


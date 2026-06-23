/**
 * ============================================================================
 * MIGRATE SSP – SOURCE AND TARGET ENVIRONMENT PAGE
 * ============================================================================
 *
 * Page shown after Basic Details Next: select source env, host, target env, account, region;
 * validate headings; save; toaster; next.
 * Config from data/ssp/migrationPreparation.json → sourceAndTargetEnvironment.
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/SourceAndTargetEnvironmentPage
 */

import { Page, expect, Locator } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface SourceAndTargetConfig {
  sourceEnvironment: string;
  hostName: string;
  targetEnvironment: string;
  accountName: string;
  targetAwsRegion: string;
  /** Optional: validate target account ID from .env (e.g. CLOUD_TARGET_ACCOUNT_ID) on the Target Environment card. */
  expectedTargetAccountId?: string;
}

export class Migrate_SSP_SourceAndTargetEnvironmentPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Verify page heading "Migration Preparation". */
  async verifyMigrationPreparationHeading(): Promise<void> {
    await expect(
      this.page.locator('div.mainheader-page-title').filter({ hasText: /^Migration Preparation$/ }),
    ).toBeVisible({ timeout: 15000 });
    await this.waitForNetworkIdle();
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

  // ---------------------------------------------------------------------------
  // Section cards — walk UP from the unique heading span to nearest card div
  // ---------------------------------------------------------------------------

  /** Card whose title is "Source Environment" — nearest ancestor with flex-col. */
  sourceEnvironmentCard(): Locator {
    return this.page
      .locator('span.content-center', { hasText: /^Source Environment$/ })
      .locator('xpath=ancestor::div[contains(@class,"flex-col")][1]');
  }

  /** Card whose title is "Target Environment" — nearest ancestor with flex-col. */
  targetEnvironmentCard(): Locator {
    return this.page
      .locator('span.content-center', { hasText: /^Target Environment$/ })
      .locator('xpath=ancestor::div[contains(@class,"flex-col")][1]');
  }

  /** Click `div[role="button"]` row whose label matches (floating-field dropdown). */
  private async clickDropdownRowInCard(card: Locator, labelPattern: RegExp): Promise<void> {
    const trigger = card.locator('div[role="button"]').filter({ hasText: labelPattern }).first();
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    await this.page.waitForTimeout(400);
  }

  private async pickDropdownOption(value: string): Promise<void> {
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const option = this.page
      .getByRole('option', { name: value })
      .or(this.page.getByRole('menuitem', { name: value }))
      .or(this.page.getByRole('listbox').getByText(value, { exact: true }))
      .or(this.page.getByRole('listitem', { name: value }))
      .or(this.page.locator('li').filter({ hasText: new RegExp(`^${escaped}$`) }));
    await option.first().waitFor({ state: 'visible', timeout: 10000 });
    await option.first().click();
    await this.waitForNetworkIdle();
  }

  /** Select source environment — "Select Source Environment" `role="button"` in source card. */
  async selectSourceEnvironment(value: string): Promise<void> {
    await this.clickDropdownRowInCard(this.sourceEnvironmentCard(), /Select Source Environment/);
    await this.pickDropdownOption(value);
    await this.waitForLoader();
  }

  /** Select host name — "Select Host Name" in source card. */
  async selectHostName(value: string): Promise<void> {
    await this.clickDropdownRowInCard(this.sourceEnvironmentCard(), /Select Host Name/);
    await this.pickDropdownOption(value);
    await this.waitForLoader();
  }

  /** Select target environment — "Select Target Environment" in target card. */
  async selectTargetEnvironment(value: string): Promise<void> {
    await this.clickDropdownRowInCard(this.targetEnvironmentCard(), /Select Target Environment/);
    await this.pickDropdownOption(value);
    await this.waitForLoader();
  }

  /** Select account name (IP scope) — delegates to universal helper. */
  async selectAccountName(value: string): Promise<void> {
    await this.selectAccountByInputName('targetAccountName', value);
  }

  /** Select target AWS region (IP scope) — delegates to universal helper. */
  async selectTargetAwsRegion(value: string): Promise<void> {
    await this.selectRegionDropdown(value, 'last');
  }

  /** Close region dropdown (IP scope). */
  async closeRegionDropdownIfOpen(): Promise<void> {
    await this.closeRegionDropdown();
  }

  // ===========================================================================
  // UNIVERSAL HELPERS (used by all scope types)
  // ===========================================================================

  /**
   * Universal account dropdown selector.
   * Anchors to the hidden input with the given `name` attribute to reliably find
   * the correct react-select dropdown regardless of dynamic CSS class names.
   *
   * @param inputName - The `name` attribute of the hidden `<input>` inside the react-select container
   *                    (e.g. 'sourceAccountName' | 'targetAccountName')
   * @param value     - The option text to select from the dropdown
   */
  protected async selectAccountByInputName(inputName: string, value: string): Promise<void> {
    const legacy = this.page
      .locator('div')
      .filter({ has: this.page.locator(`input[name="${inputName}"]`) })
      .filter({ has: this.page.locator('.searchable-select__control') })
      .last();
    if ((await legacy.count()) > 0 && (await legacy.first().isVisible().catch(() => false))) {
      await legacy.locator('.searchable-select__indicator').first().click();
      await this.page.waitForTimeout(400);
      await this.page.getByRole('option', { name: value }).or(this.page.getByRole('listitem', { name: value })).first().click();
      await this.waitForNetworkIdle();
      return;
    }
    const card = inputName.includes('source') ? this.sourceEnvironmentCard() : this.targetEnvironmentCard();
    await this.clickDropdownRowInCard(card, /Select Account Name/);
    await this.pickDropdownOption(value);
    await this.waitForLoader();
  }

  /**
   * Universal region dropdown selector.
   * Uses the stable `div.select-dropdown-custom` wrapper class to find the dropdown indicator.
   * Pass 'first' for source region, 'last' for target region (when both exist on the same page).
   *
   * @param value    - The region text to select (e.g. 'ap-south-1')
   * @param position - 'first' or 'last' indicator container (default: 'first')
   */
  protected async selectRegionDropdown(value: string, position: 'first' | 'last' = 'first'): Promise<void> {
    const legacy = this.page.locator('div.select-dropdown-custom .css-1xc3v61-indicatorContainer');
    if ((await legacy.first().isVisible().catch(() => false))) {
      const trigger = position === 'last' ? legacy.last() : legacy.first();
      await trigger.click();
      await this.page.waitForTimeout(300);
      const option = this.page.getByRole('option', { name: value });
      const checkbox = option.getByRole('checkbox');
      if (await checkbox.isVisible().catch(() => false)) {
        await checkbox.check();
      } else {
        await this.page.getByText(value).first().click();
      }
      await this.page.waitForTimeout(200);
      await this.waitForNetworkIdle();
      return;
    }
    const card = position === 'last' ? this.targetEnvironmentCard() : this.sourceEnvironmentCard();
    await this.clickDropdownRowInCard(card, /Select.*AWS Region/);
    const option = this.page.getByRole('option', { name: value });
    const checkbox = option.getByRole('checkbox');
    if (await checkbox.isVisible().catch(() => false)) {
      await checkbox.check();
    } else {
      await this.pickDropdownOption(value);
    }
    await this.page.waitForTimeout(200);
    await this.waitForNetworkIdle();
  }

  /** Close any open region dropdown by pressing Escape. */
  protected async closeRegionDropdown(): Promise<void> {
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(200);
  }


  /** Section title `span.content-center` — "Source Environment". */
  async verifySourceEnvironmentHeading(): Promise<void> {
    await expect(this.page.locator('span.content-center', { hasText: /^Source Environment$/ })).toBeVisible({
      timeout: 10000,
    });
  }

  /** Section title — "Target Environment". */
  async verifyTargetEnvironmentHeading(): Promise<void> {
    await expect(this.page.locator('span.content-center', { hasText: /^Target Environment$/ })).toBeVisible({
      timeout: 10000,
    });
  }

  /** Primary Save — same CTA pattern as Basic Details. */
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

  /** Toast + loader in parallel after save. */
  async waitForLoaderAndValidateToaster(_scopeName?: string): Promise<void> {
    const toastPromise = this.waitForToast('Migration Scope updated successfully', 20000, /* optional */ true);
    const loaderPromise = this.waitForLoader();
    await Promise.all([toastPromise, loaderPromise]);
    await this.waitForNetworkIdle();
  }

  /**
   * Next — waits for the button to be enabled (aria-disabled="false") then clicks.
   * Note: disabled state has class `common-button-icon-tertiary-disabled`; enabled has `common-button-icon-tertiary`.
   * We filter only on span.truncate "Next" to avoid matching the disabled state.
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
   * Fill and save Source and Target Environment from config (IP scope).
   */
  async fillAndSaveSourceAndTarget(config: SourceAndTargetConfig, scopeName?: string): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.selectSourceEnvironment(config.sourceEnvironment);
    await this.selectHostName(config.hostName);
    await this.selectTargetEnvironment(config.targetEnvironment);
    await this.selectAccountName(config.accountName);
    await this.selectTargetAwsRegion(config.targetAwsRegion);
    await this.closeRegionDropdownIfOpen();
    await this.verifySourceEnvironmentHeading();
    await this.verifyTargetEnvironmentHeading();
    if (config.expectedTargetAccountId) {
      await this.verifyAccountId(config.expectedTargetAccountId);
    }
    await this.clickSave();
    await this.waitForLoaderAndValidateToaster(scopeName);
    await this.clickNext();
  }

  // ===========================================================================
  // CLOUD SCOPE – OS MODERNIZATION RADIO
  // ===========================================================================

  /**
   * Select "Yes" for OS modernization question.
   * HTML: <input id="isModernization-yes" type="radio" value="yes" name="isModernization">
   */
  async selectOsModernizationYes(): Promise<void> {
    await this.page.locator('input#isModernization-yes').click({ force: true });
    await this.waitForNetworkIdle();
  }

  /**
   * Select "No" for OS modernization question.
   * HTML: <input id="isModernization-no" type="radio" value="no" name="isModernization">
   */
  async selectOsModernizationNo(): Promise<void> {
    await this.page.locator('input#isModernization-no').click({ force: true });
    await this.waitForNetworkIdle();
  }

  // ===========================================================================
  // CLOUD SCOPE – TARGET ENVIRONMENT (USED IN BOTH YES AND NO FLOWS)
  // ===========================================================================

  /**
   * Select target environment for cloud scope.
   * Codegen: getByRole('textbox', { name: 'Select' }) → listitem AWS
   * Yes flow: only dropdown present; No flow: use first() for source, this for target.
   */
  async selectCloudTargetEnvironment(value: string): Promise<void> {
    await this.clickDropdownRowInCard(this.targetEnvironmentCard(), /Select Target Environment/);
    await this.pickDropdownOption(value);
    await this.waitForLoader();
  }

  /** Select target account name (Cloud scope) — uses Add New Account button proximity. */
  async selectCloudTargetAccountName(value: string): Promise<void> {
    await this.selectCloudAccountName(value, 'target');
  }

  /**
   * Select target AWS region — "Select Target AWS Regions" label distinguishes it from source.
   * HTML: <span class="...text-[12px]">Select Target AWS Regions *</span>
   */
  async selectCloudTargetRegion(value: string): Promise<void> {
    const dropdown = this.page.locator('div[role="button"]')
      .filter({ has: this.page.locator('span', { hasText: /Select Target AWS Region/ }) })
      .first();
    await dropdown.waitFor({ state: 'visible', timeout: 10000 });
    await dropdown.click();
    await this.page.waitForTimeout(400);
    await this.pickCloudRegionOption(value);
    await this.page.waitForTimeout(200);
    await this.waitForNetworkIdle();
  }

  /** Close cloud target region dropdown. */
  async closeCloudTargetRegionDropdown(): Promise<void> {
    await this.closeRegionDropdown();
  }

  /**
   * Pick a region option — multi-select dropdowns use a checkbox per option.
   * Falls back to plain click if checkbox is not present.
   */
  private async pickCloudRegionOption(value: string): Promise<void> {
    const option = this.page.getByRole('option', { name: value });
    if (await option.first().isVisible({ timeout: 3000 }).catch(() => false)) {
      const checkbox = option.first().getByRole('checkbox');
      if (await checkbox.isVisible().catch(() => false)) {
        await checkbox.check();
      } else {
        await option.first().click();
      }
    } else {
      // Fallback: plain text click
      await this.page.getByText(value).first().click();
    }
  }

  // ===========================================================================
  // CLOUD SCOPE – SOURCE ENVIRONMENT (NO FLOW ONLY)
  // ===========================================================================

  /**
   * Select source environment for cloud scope No flow.
   * Codegen: getByRole('textbox', { name: 'Select' }).first() → listitem AWS
   */
  async selectCloudSourceEnvironment(value: string): Promise<void> {
    await this.clickDropdownRowInCard(this.sourceEnvironmentCard(), /Select Source Environment/);
    await this.pickDropdownOption(value);
    await this.waitForLoader();
  }

  /**
   * Open the Cloud scope account name dropdown by proximity to "Add New Account" button.
   * Both source and target cards have identical "Select Account Name" labels — the only
   * reliable anchor is the orange "+" button that lives in the same row as each account dropdown.
   *
   * HTML:
   *   <div class="flex w-full min-w-0 items-stretch gap-2">
   *     <div class="min-w-0 flex-1"><div role="button">Select Account Name</div></div>
   *     <button aria-label="Add New Account">+</button>
   *   </div>
   *
   * In YES flow there is 1 such container (target only) → idx=0.
   * In NO flow there are 2 such containers → source=idx(0), target=idx(1).
   */
  private async selectCloudAccountName(value: string, position: 'source' | 'target'): Promise<void> {
    const containers = this.page
      .locator('div.flex.w-full.min-w-0.items-stretch.gap-2')
      .filter({ has: this.page.locator('button[aria-label="Add New Account"]') });
    const count = await containers.count();
    const idx = position === 'source' ? 0 : (count > 1 ? 1 : 0);
    const dropdown = containers.nth(idx).locator('div[role="button"]').first();
    await dropdown.waitFor({ state: 'visible', timeout: 10000 });
    await dropdown.scrollIntoViewIfNeeded();
    await dropdown.click();
    await this.page.waitForTimeout(400);
    await this.pickDropdownOption(value);
    await this.waitForLoader();
  }

  /** Select source account name (Cloud scope No flow). */
  async selectCloudSourceAccountName(value: string): Promise<void> {
    await this.selectCloudAccountName(value, 'source');
  }

  /**
   * Select source AWS region — "Select Source AWS Regions" label distinguishes it from target.
   * HTML: <span class="...text-[12px]">Select Source AWS Regions *</span>
   */
  async selectCloudSourceRegion(value: string): Promise<void> {
    const dropdown = this.page.locator('div[role="button"]')
      .filter({ has: this.page.locator('span', { hasText: /Select Source AWS Region/ }) })
      .first();
    await dropdown.waitFor({ state: 'visible', timeout: 10000 });
    await dropdown.click();
    await this.page.waitForTimeout(400);
    await this.pickCloudRegionOption(value);
    await this.page.waitForTimeout(200);
    await this.waitForNetworkIdle();
  }

  /** Close cloud source region dropdown. */
  async closeCloudSourceRegionDropdown(): Promise<void> {
    await this.closeRegionDropdown();
  }

  // ===========================================================================
  // CLOUD SCOPE – ACCOUNT ID CARD ASSERTION
  // ===========================================================================

  /**
   * Verify an account ID is displayed on the environment card.
   * Looks for the exact ID text anywhere inside the card that also contains "Account ID" label.
   */
  async verifyAccountId(expectedId: string, card: 'source' | 'target' = 'target'): Promise<void> {
    const root = card === 'source' ? this.sourceEnvironmentCard() : this.targetEnvironmentCard();
    await expect(root.getByText('Account ID')).toBeVisible({ timeout: 10000 });
    await expect(root.getByText(expectedId, { exact: true })).toBeVisible({ timeout: 10000 });
  }

  // ===========================================================================
  // CLOUD SCOPE – ORCHESTRATION
  // ===========================================================================

  /**
   * YES flow: OS modernization = Yes → target env only → save → next.
   * Steps: radio Yes → select target env → account → region → close dropdown →
   *        verify Target Environment heading → verify target account ID → save → toaster → next.
   */
  async fillAndSaveCloudScopeYes(config: CloudScopeSourceTargetConfig, scopeName?: string): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.selectOsModernizationYes();
    await this.selectCloudTargetEnvironment(config.targetEnvironment);
    await this.waitForLoader();
    await this.selectCloudTargetAccountName(config.targetAccountName);
    await this.selectCloudTargetRegion(config.targetRegion);
    await this.closeCloudTargetRegionDropdown();
    await this.verifyTargetEnvironmentHeading();
    if (config.expectedTargetAccountId) {
      await this.verifyAccountId(config.expectedTargetAccountId);
    }
    await this.clickSave();
    await this.waitForLoaderAndValidateToaster(scopeName);
    await this.clickNext();
  }

  /**
   * NO flow: OS modernization = No → source + target env → save → next.
   * Steps: radio No → source env → source account → source region → close source dropdown →
   *        verify Source Environment heading → verify source account ID →
   *        target env → target account → target region → close target dropdown →
   *        verify Target Environment heading → verify target account ID → save → toaster → next.
   */
  async fillAndSaveCloudScopeNo(config: CloudScopeSourceTargetConfig, scopeName?: string): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.selectOsModernizationNo();
    // Source
    await this.selectCloudSourceEnvironment(config.sourceEnvironment!);
    await this.selectCloudSourceAccountName(config.sourceAccountName!);
    await this.selectCloudSourceRegion(config.sourceRegion!);
    await this.closeCloudSourceRegionDropdown();
    await this.verifySourceEnvironmentHeading();
    if (config.expectedSourceAccountId) {
      await this.verifyAccountId(config.expectedSourceAccountId, 'source');
    }
    // Target
    await this.selectCloudTargetEnvironment(config.targetEnvironment);
    await this.waitForLoader();
    await this.selectCloudTargetAccountName(config.targetAccountName);
    await this.selectCloudTargetRegion(config.targetRegion);
    await this.closeCloudTargetRegionDropdown();
    await this.verifyTargetEnvironmentHeading();
    if (config.expectedTargetAccountId) {
      await this.verifyAccountId(config.expectedTargetAccountId);
    }
    await this.clickSave();
    await this.waitForLoaderAndValidateToaster(scopeName);
    await this.clickNext();
  }
}

// ===========================================================================
// CLOUD SCOPE CONFIG INTERFACE
// ===========================================================================

export interface CloudScopeSourceTargetConfig {
  targetEnvironment: string;
  targetAccountName: string;
  targetRegion: string;
  sourceEnvironment?: string;
  sourceAccountName?: string;
  sourceRegion?: string;
  expectedSourceAccountId?: string;
  expectedTargetAccountId?: string;
}

// ===========================================================================
// FILE SCOPE SOURCE & TARGET – SPECIFIC METHODS
// (Different codegen locators from Cloud scope, especially for target account/region)
// ===========================================================================

export class Migrate_SSP_FileScopeSourceAndTargetPage extends Migrate_SSP_SourceAndTargetEnvironmentPage {
  // -------------------------------------------------------------------------
  // SOURCE ENVIRONMENT (File scope) — same flow as cloud No source
  // -------------------------------------------------------------------------

  /** Same as IP flow — `Select Source Environment` in source card. */
  async selectFileScopeSourceEnvironment(value: string): Promise<void> {
    await this.selectSourceEnvironment(value);
  }

  /** Select source account name (File scope) — delegates to universal helper. */
  async selectFileScopeSourceAccountName(value: string): Promise<void> {
    await this.selectAccountByInputName('sourceAccountName', value);
  }

  /** Select source region (File scope) — delegates to universal helper. */
  async selectFileScopeSourceRegion(value: string): Promise<void> {
    await this.selectRegionDropdown(value, 'first');
  }

  /** Close source region dropdown (File scope). */
  async closeFileScopeSourceRegionDropdown(): Promise<void> {
    await this.closeRegionDropdown();
  }

  // -------------------------------------------------------------------------
  // TARGET ENVIRONMENT (File scope) — DIFFERENT locators from cloud scope
  // -------------------------------------------------------------------------

  /** Same as IP flow — `Select Target Environment` in target card. */
  async selectFileScopeTargetEnvironment(value: string): Promise<void> {
    await this.selectTargetEnvironment(value);
  }

  /** Select target account name (File scope) — delegates to universal helper. */
  async selectFileScopeTargetAccountName(value: string): Promise<void> {
    await this.selectAccountByInputName('targetAccountName', value);
  }

  /** Select target region (File scope) — uses last() since target comes after source. */
  async selectFileScopeTargetRegion(value: string): Promise<void> {
    await this.selectRegionDropdown(value, 'last');
  }

  /** Close target region dropdown (File scope). */
  async closeFileScopeTargetRegionDropdown(): Promise<void> {
    await this.closeRegionDropdown();
  }

  // -------------------------------------------------------------------------
  // ORCHESTRATION
  // -------------------------------------------------------------------------

  /**
   * Complete the Source & Target Environment step for File Inventory scope.
   *
   * Source branch:
   *   - VMware vCenter: select env → select host (selectHostName) → verify heading
   *   - AWS / other:    select env → select account → select region → close dropdown → verify heading
   *
   * Target: select env → select account → select region → close dropdown → verify heading → verify account ID
   * Then: save → toaster → next.
   */
  async fillAndSaveFileScopeSourceAndTarget(
    config: FileScopeSourceTargetConfig,
    scopeName?: string
  ): Promise<void> {
    await this.verifyMigrationPreparationHeading();

    // Source Environment
    await this.selectFileScopeSourceEnvironment(config.sourceEnvironment);
    if (config.sourceHostName) {
      // VMware vCenter flow – host dropdown instead of account + region
      await this.selectHostName(config.sourceHostName);
    } else {
      // AWS / other – account + region
      await this.selectFileScopeSourceAccountName(config.sourceAccountName!);
      await this.selectFileScopeSourceRegion(config.sourceRegion!);
      await this.closeFileScopeSourceRegionDropdown();
    }
    await this.verifySourceEnvironmentHeading();
    if (config.expectedSourceAccountId) {
      await this.verifyAccountId(config.expectedSourceAccountId, 'source');
    }

    // Target Environment
    await this.selectFileScopeTargetEnvironment(config.targetEnvironment);
    await this.waitForLoader();
    await this.selectFileScopeTargetAccountName(config.targetAccountName);
    await this.selectFileScopeTargetRegion(config.targetRegion);
    await this.closeFileScopeTargetRegionDropdown();
    await this.verifyTargetEnvironmentHeading();
    if (config.expectedTargetAccountId) {
      await this.verifyAccountId(config.expectedTargetAccountId);
    }
    await this.clickSave();
    await this.waitForLoaderAndValidateToaster(scopeName);
    await this.clickNext();
  }
}

// ===========================================================================
// FILE SCOPE CONFIG INTERFACE
// ===========================================================================

export interface FileScopeSourceTargetConfig {
  sourceEnvironment: string;
  /** VMware vCenter flow: provide host name instead of sourceAccountName + sourceRegion. */
  sourceHostName?: string;
  /** AWS / other source flow: provide account name (required when sourceHostName is absent). */
  sourceAccountName?: string;
  /** AWS / other source flow: provide region (required when sourceHostName is absent). */
  sourceRegion?: string;
  targetEnvironment: string;
  targetAccountName: string;
  targetRegion: string;
  expectedSourceAccountId?: string;
  expectedTargetAccountId?: string;
}



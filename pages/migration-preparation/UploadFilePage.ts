/**
 * ============================================================================
 * MIGRATE SSP – UPLOAD FILE PAGE
 * ============================================================================
 *
 * File Inventory scope — after Source & Target:
 *   1. Select upload option (`role="button"` “Select upload option”, e.g. Other Files)
 *   2. Transformation mapping: Add → Search → radio row → primary Save → loader + Success toast
 *   3. Upload file (dashed drop zone, `input[type="file"]`) → loader + Success toast
 *   4. Primary Next
 *
 * Config: data/ssp/migrationPreparation.json → fileScopeUpload
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/UploadFilePage
 */

import { Page } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';
import * as path from 'path';
import * as fs from 'fs';

export class Migrate_SSP_UploadFilePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // ===========================================================================
  // LOCATORS
  // ===========================================================================

  /**
   * “Select upload option” floating field — `div[role="button"]` with label + selected value
   * (replaces legacy `getByRole('textbox', { name: 'Select' })`).
   */
  getUploadOptionTrigger() {
    return this.page
      .locator('div[role="button"]')
      .filter({ has: this.page.getByText('Select upload option', { exact: false }) })
      .first();
  }

  /** Hidden file input in the dashed drop zone (`border-dashed` + `accept` includes csv/xlsx). */
  getFileInput() {
    return this.page.locator('[class*="border-dashed"] input[type="file"]').first();
  }

  getAddTransformationMappingButton() {
    return this.page.getByRole('button', { name: 'Add transformation mapping' });
  }

  /** Modal search — `input.rt-TextFieldInput` placeholder "Search". */
  getTransformationMappingSearchInput() {
    return this.page.locator('input.rt-TextFieldInput[placeholder="Search"]').or(this.page.getByPlaceholder('Search'));
  }

  /** Primary Save — orange, `span.truncate` "Save" + `.common-button-icon-primary`. */
  getPrimarySaveButton() {
    return this.page
      .locator('button[type="button"]')
      .filter({ has: this.page.locator('span.truncate', { hasText: /^Save$/ }) })
      .filter({ has: this.page.locator('.common-button-icon-primary') })
      .first();
  }

  /** Primary Next — outline + `.common-button-icon-tertiary`. */
  getPrimaryNextButton() {
    return this.page
      .locator('button[type="button"]')
      .filter({ has: this.page.locator('span.truncate', { hasText: /^Next$/ }) })
      .filter({ has: this.page.locator('.common-button-icon-tertiary') })
      .first();
  }

  // ===========================================================================
  // ACTIONS
  // ===========================================================================

  /**
   * Open “Select upload option” and pick value (e.g. "Other Files").
   */
  async selectUploadOption(value: string): Promise<void> {
    await this.getUploadOptionTrigger().click();
    await this.page.waitForTimeout(400);
    await this.page
      .getByRole('listitem', { name: value })
      .or(this.page.getByRole('option', { name: value }))
      .or(this.page.locator('li').filter({ hasText: new RegExp(`^${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }))
      .first()
      .click();
    await this.page.waitForTimeout(300);
    await this.waitForNetworkIdle();
  }

  async uploadFile(relativeFilePath: string): Promise<void> {
    const absolutePath = path.resolve(process.cwd(), relativeFilePath);
    if (!fs.existsSync(absolutePath)) {
      throw new Error(`Upload file not found: ${absolutePath}`);
    }
    const fileInput = this.getFileInput();
    await fileInput.waitFor({ state: 'attached', timeout: 15000 });
    const isVisible = await fileInput.isVisible().catch(() => false);
    if (!isVisible) {
      await fileInput.evaluate((el: HTMLInputElement) => {
        el.style.visibility = 'visible';
        el.style.display = 'block';
        el.style.opacity = '1';
      });
    }
    await fileInput.setInputFiles(absolutePath);
    await this.page.waitForTimeout(500);
    await this.waitForNetworkIdle();
  }

  async waitForLoader(): Promise<void> {
    try {
      const loader = this.page.locator('div.loader');
      if (await loader.first().isVisible().catch(() => false)) {
        await loader.first().waitFor({ state: 'hidden', timeout: 60000 });
      }
    } catch {
      await this.page.locator('[class*="loader"], [class*="spinner"]').first().waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
    }
    await this.waitForNetworkIdle();
  }

  async waitForUploadSuccessToaster(): Promise<void> {
    await this.waitForToast('Success', 60000, /* optional */ true);
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(400);
  }

  async clickAddTransformationMapping(): Promise<void> {
    await this.getAddTransformationMappingButton().click();
    await this.page.waitForTimeout(500);
    await this.waitForNetworkIdle();
  }

  async searchTransformationMapping(term: string): Promise<void> {
    const searchInput = this.getTransformationMappingSearchInput().first();
    await searchInput.click();
    await searchInput.fill(term);
    await searchInput.press('Enter');
    await this.page.waitForTimeout(500);
    await this.waitForNetworkIdle();
  }

  /**
   * Select the mapping row radio (`name="mapping_name"`) — exact label text in row.
   */
  async selectTransformationMappingRadio(name: string): Promise<void> {
    const row = this.page
      .locator('table.min-w-full tbody tr, tbody tr.rt-TableRow')
      .filter({ has: this.page.getByText(name, { exact: true }) })
      .first();
    await row.getByRole('radio').check();
    await this.page.waitForTimeout(300);
    await this.waitForNetworkIdle();
  }

  async clickPrimarySave(): Promise<void> {
    const btn = this.getPrimarySaveButton();
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await this.waitForNetworkIdle();
  }

  async clickPrimaryNext(): Promise<void> {
    const btn = this.getPrimaryNextButton();
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await this.waitForNetworkIdle();
  }

  // ===========================================================================
  // ORCHESTRATION
  // ===========================================================================

  /**
   * File scope with transformation mapping:
   * Upload option → Add mapping → search → radio → Save + toast → upload file + toast → Next.
   */
  async completeUploadFileStep(config: UploadFileConfig): Promise<void> {
    await this.selectUploadOption(config.uploadOption);
    await this.clickAddTransformationMapping();
    await this.searchTransformationMapping(config.transformationMappingSearchTerm);
    await this.selectTransformationMappingRadio(config.transformationMappingName);
    await this.clickPrimarySave();
    await Promise.all([this.waitForUploadSuccessToaster(), this.waitForLoader()]);

    await this.uploadFile(config.filePath);
    await Promise.all([this.waitForUploadSuccessToaster(), this.waitForLoader()]);

    await this.clickPrimaryNext();
    await this.waitForLoader();
  }

  /**
   * RVTool: no transformation mapping — option → file → toast → Next.
   */
  async completeRVToolUploadStep(config: RVToolUploadConfig): Promise<void> {
    await this.selectUploadOption(config.uploadOption);
    await this.uploadFile(config.filePath);
    await Promise.all([this.waitForUploadSuccessToaster(), this.waitForLoader()]);
    await this.clickPrimaryNext();
    await this.waitForLoader();
  }
}

// ===========================================================================
// CONFIG INTERFACES
// ===========================================================================

export interface UploadFileConfig {
  uploadOption: string;
  filePath: string;
  transformationMappingSearchTerm: string;
  transformationMappingName: string;
}

export interface RVToolUploadConfig {
  uploadOption: string;
  filePath: string;
}

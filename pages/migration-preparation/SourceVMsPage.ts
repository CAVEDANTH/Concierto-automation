/**
 * ============================================================================
 * MIGRATE SSP – SOURCE VMs PAGE (MIGRATION PREPARATION)
 * ============================================================================
 *
 * Yes approval → **Add New** for each VM (each OS/IP is a new entry) → OS Type →
 * Replication Server + Private IP → Save → toaster + loader; Next.
 * (Do not use Add Row for a second OS—the UI uses Add New again.)
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/SourceVMsPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface SourceVmEntry {
  osType: string;
  privateIpAddress: string;
}

export interface SourceVmsConfig {
  replicationServerName: string;
  vms: SourceVmEntry[];
}

export class Migrate_SSP_SourceVMsPage extends BasePage {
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

  async checkInventoryApproved(): Promise<void> {
    const byId = this.page.locator('#approvalFromCustomer-yes');
    if (await byId.isVisible({ timeout: 3000 }).catch(() => false)) {
      await byId.click();
    } else {
      await this.page.locator('label.common-radio-option').filter({ hasText: 'Yes' }).first().locator('.custom-radio-btn').click();
    }
    await this.waitForNetworkIdle();
  }

  async clickAddNew(): Promise<void> {
    await this.page.getByRole('button', { name: 'Add New' }).click();
    await this.waitForNetworkIdle();
  }

  /** OS Type — dropdown labeled "OS Type" above the VM table. */
  async selectOsType(osType: string): Promise<void> {
    const osBlock = this.page
      .locator('div.flex.items-start.flex-col.text-form-field-label')
      .filter({ has: this.page.getByText(/^OS Type/, { exact: false }) })
      .last();
    await osBlock.locator('.search-input').first().click();
    await this.page.waitForTimeout(300);
    await this.page
      .getByRole('listitem', { name: osType })
      .or(this.page.getByRole('option', { name: osType }))
      .first()
      .click();
    await this.waitForNetworkIdle();
  }

  /** Replication server dropdown in the active VM block (last row after Add New if multiple sections exist). */
  async selectReplicationServerInRow(serverName: string): Promise<void> {
    const row = this.page
      .locator('table.rt-TableRootTable tbody tr, .source-vm-table-no-borders tbody tr, tbody tr.rt-TableRow')
      .last();
    await row.locator('.search-input').first().click();
    await this.page.waitForTimeout(300);
    await this.page
      .getByRole('listitem', { name: serverName })
      .or(this.page.getByRole('option', { name: serverName }))
      .first()
      .click();
    await this.waitForNetworkIdle();
  }

  /** Each Add New uses `row-0-ip`; prefer last when several blocks exist on the page. */
  async fillPrivateIpForCurrentRow(ipAddress: string): Promise<void> {
    const input = this.page.locator('input[name="row-0-ip"]').last();
    await input.fill(ipAddress);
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

  async waitForSuccessToaster(): Promise<void> {
    await this.waitForToast('Success', 30000, /* optional */ true);
  }

  async verifyIpVisibleOnPage(ipAddress: string): Promise<void> {
    await expect(this.page.getByRole('cell', { name: ipAddress })).toBeVisible({ timeout: 10000 });
  }

  async addVm(entry: SourceVmEntry, replicationServerName: string): Promise<void> {
    await this.clickAddNew();
    await this.selectOsType(entry.osType);
    await this.selectReplicationServerInRow(replicationServerName);
    await this.fillPrivateIpForCurrentRow(entry.privateIpAddress);
    await this.clickPrimarySave();
    await Promise.all([this.waitForSuccessToaster(), this.waitForLoader()]);
  }

  async fillAndSaveSourceVms(config: SourceVmsConfig): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.checkInventoryApproved();
    for (const vm of config.vms) {
      await this.addVm(vm, config.replicationServerName);
    }
    for (const vm of config.vms) {
      await this.verifyIpVisibleOnPage(vm.privateIpAddress);
    }
    await this.clickPrimaryNext();
  }
}

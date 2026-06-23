/**
 * ============================================================================
 * MIGRATE SSP – REPLICATION SERVER VALIDATION PAGE
 * ============================================================================
 *
 * Flow:
 *   1. Check the checkbox for the replication server row
 *   2. Click "Test connectivity & Check Prerequisite Status" (merged button)
 *   3. Wait for loader + success toaster simultaneously
 *   4. Refresh and poll until:
 *        - Action Status       = "No Automation is running"
 *        - Connection Status   = "Success"
 *        - Prerequisite Package Installation = "Success"
 *   5. Click Next
 *
 * Table columns: Replication Server Name | IP Address | OS Type |
 *   Connection Status | Prerequisite Package Installation | Action Status | Logs
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/ReplicationServerValidationPage
 */

import { Page, Locator } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface ReplicationServerValidationConfig {
  replicationServerName: string;
  refreshIntervalMs?: number;
  maxRefreshAttempts?: number;
}

const CONNECTION_STATUS_SUCCESS = 'Success';
const PREREQUISITE_SUCCESS = 'Success';
const ACTION_STATUS_IDLE = 'No Automation is running';

export class Migrate_SSP_ReplicationServerValidationPage extends BasePage {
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

  /** Next — primary outline with chevron. */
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

  /** Check the data row checkbox for this replication server (first column). */
  async checkReplicationServerCheckbox(serverName: string): Promise<void> {
    const row = this.page
      .locator('table.min-w-full tbody tr, tbody tr.rt-TableRow')
      .filter({ hasText: serverName })
      .first();
    await row.getByRole('checkbox').first().check();
    await this.waitForNetworkIdle();
  }

  /**
   * Click the combined "Test connectivity & Check Prerequisite Status" button.
   * HTML: <button ...><span class="truncate max-w-full">Test connectivity &amp; Check Prerequisite Status</span></button>
   */
  async clickTestConnectivityAndCheckPrerequisites(): Promise<void> {
    const btn = this.page.locator('button').filter({
      has: this.page.locator('span.truncate', { hasText: 'Test connectivity & Check Prerequisite Status' })
    }).first();
    await btn.waitFor({ state: 'visible', timeout: 15000 });
    await btn.click();
    console.log('[ReplicationServerValidationPage] Clicked "Test connectivity & Check Prerequisite Status".');
  }

  async waitForCombinedActionToaster(): Promise<void> {
    await this.waitForToast('Success', 60000).catch(() => {});
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(400);
  }

  async clickRefresh(): Promise<void> {
    await this.page.getByRole('button', { name: 'Refresh' }).click();
    await this.waitForNetworkIdle();
  }

  private getRowForServer(serverName: string): Locator {
    return this.page
      .locator('table.min-w-full tbody tr, tbody tr.rt-TableRow')
      .filter({ hasText: serverName })
      .first();
  }

  private async getColumnIndex(headerLabel: string): Promise<number> {
    const headers = this.page.getByRole('columnheader');
    const count = await headers.count();
    for (let i = 0; i < count; i++) {
      const text = (await headers.nth(i).textContent())?.replace(/\s+/g, ' ').trim() ?? '';
      if (text === headerLabel || text.includes(headerLabel)) return i;
    }
    return -1;
  }

  async getCellValueForServerRow(serverName: string, columnHeaderLabel: string): Promise<string> {
    const row = this.getRowForServer(serverName);
    const colIndex = await this.getColumnIndex(columnHeaderLabel);
    if (colIndex < 0) return '';
    const cell = row.getByRole('cell').nth(colIndex);
    return (await cell.textContent())?.replace(/\s+/g, ' ').trim() ?? '';
  }

  async waitUntilValidationSuccess(config: ReplicationServerValidationConfig): Promise<void> {
    const {
      replicationServerName,
      refreshIntervalMs = 5000,
      maxRefreshAttempts = 60,
    } = config;

    const connectionHeader = 'Connection Status';
    const prerequisiteHeader = 'Prerequisite Package';
    const actionHeader = 'Action Status';

    for (let attempt = 0; attempt < maxRefreshAttempts; attempt++) {
      await this.clickRefresh();
      await this.waitForLoader();
      await this.page.waitForTimeout(refreshIntervalMs);

      const connectionStatus = await this.getCellValueForServerRow(replicationServerName, connectionHeader);
      const prerequisiteStatus = await this.getCellValueForServerRow(replicationServerName, prerequisiteHeader);
      const actionStatus = await this.getCellValueForServerRow(replicationServerName, actionHeader);

      const connectionOk = connectionStatus.includes(CONNECTION_STATUS_SUCCESS);
      const prerequisiteOk = prerequisiteStatus.includes(PREREQUISITE_SUCCESS);
      const actionOk = actionStatus.includes(ACTION_STATUS_IDLE);

      if (connectionOk && prerequisiteOk && actionOk) {
        return;
      }
    }

    throw new Error(
      `Replication server validation did not succeed for "${replicationServerName}" within ${maxRefreshAttempts} refresh attempts (Connection / Prerequisite / Action Status).`,
    );
  }

  /**
   * Full flow: checkbox → combined button → loader + toaster → poll until success → Next.
   */
  async completeReplicationServerValidation(config: ReplicationServerValidationConfig): Promise<void> {
    await this.checkReplicationServerCheckbox(config.replicationServerName);
    await this.clickTestConnectivityAndCheckPrerequisites();
    await Promise.all([this.waitForCombinedActionToaster(), this.waitForLoader()]);
    await this.waitUntilValidationSuccess(config);
    await this.clickPrimaryNext();
  }
}

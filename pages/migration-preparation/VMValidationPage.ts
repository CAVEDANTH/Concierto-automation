/**
 * ============================================================================
 * MIGRATE SSP – VM VALIDATION PAGE (MIGRATION PREPARATION)
 * ============================================================================
 *
 * Flow:
 *   1. Check all VM row checkboxes
 *   2. Click "Check Prerequisite Status" (formerly "Test connectivity & Check Prerequisite Status")
 *   3. Wait for loader + success toaster simultaneously
 *   4. Refresh and poll until every VM row shows:
 *        - Prerequisite Package Installation = "Success"
 *        - Action Status                     = "No Automation is running"
 *      (Connection Status column removed from this table.)
 *   5. Click Next
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/VMValidationPage
 */

import { Page, expect, Locator } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export interface VMValidationConfig {
  privateIpAddresses: string[];
  refreshIntervalMs?: number;
  maxRefreshAttempts?: number;
}

const PREREQUISITE_SUCCESS = 'Success';
const ACTION_STATUS_IDLE = 'No Automation is running';

/** Source VM table column order when dynamic header match fails (with Connection Status):
 *  IP | Replication Server | OS | Connection Status | Prerequisite | Action | Logs */
const VM_TABLE_FALLBACK = {
  connectionCol: 3,
  prerequisiteCol: 4,
  actionCol: 5,
} as const;

export interface VMValidationResult {
  ip: string;
  status: 'passed' | 'failed';
  connection: string;
}

export class Migrate_SSP_VMValidationPage extends BasePage {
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

  /** Data row containing this private IP (IP text lives in first body cell with checkbox). */
  private getRowForIp(privateIp: string): Locator {
    return this.page.locator('tbody tr.rt-TableRow, table.min-w-full tbody tr').filter({ hasText: privateIp }).first();
  }

  async checkVmRowCheckbox(privateIp: string): Promise<void> {
    const row = this.getRowForIp(privateIp);
    await row.getByRole('checkbox').first().check();
    await this.waitForNetworkIdle();
  }

  async checkAllVmRowCheckboxes(privateIpAddresses: string[]): Promise<void> {
    for (const ip of privateIpAddresses) {
      await this.checkVmRowCheckbox(ip);
    }
  }

  /**
   * Click the prerequisite check button (label shortened in UI).
   * Matches "Check Prerequisite Status" or legacy "Test connectivity & Check Prerequisite Status".
   */
  async clickTestConnectivityAndCheckPrerequisites(): Promise<void> {
    const btn = this.page.locator('button[type="button"]').filter({
      has: this.page.locator('span.truncate', { hasText: /Check Prerequisite Status/ }),
    }).first();
    await btn.waitFor({ state: 'visible', timeout: 15000 });
    await btn.click();
    console.log('[Pre-Req Checks] Checking Prerequisite Status.');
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

  /** Resolve column index from thead of the table that contains `row`. */
  private async getColumnIndex(headerLabel: string, row: Locator): Promise<number> {
    const table = row.locator('xpath=ancestor::table[1]');
    if ((await table.count()) === 0) return -1;
    const headers = table.locator('thead th');
    const count = await headers.count();
    for (let i = 0; i < count; i++) {
      const text = (await headers.nth(i).textContent())?.replace(/\s+/g, ' ').trim() ?? '';
      if (text === headerLabel || text.includes(headerLabel)) return i;
    }
    return -1;
  }

  private async getCellValueForRow(row: Locator, columnHeaderLabel: string): Promise<string> {
    let colIndex = await this.getColumnIndex(columnHeaderLabel, row);
    if (colIndex < 0 && columnHeaderLabel.includes('Connection')) {
      colIndex = VM_TABLE_FALLBACK.connectionCol;
    } else if (colIndex < 0 && columnHeaderLabel.includes('Prerequisite')) {
      colIndex = VM_TABLE_FALLBACK.prerequisiteCol;
    } else if (colIndex < 0 && columnHeaderLabel === 'Action Status') {
      colIndex = VM_TABLE_FALLBACK.actionCol;
    }
    if (colIndex < 0) return '';
    const cell = row.locator('td').nth(colIndex);
    return (await cell.textContent())?.replace(/\s+/g, ' ').trim() ?? '';
  }

  /**
   * Classify a VM row into a terminal state or 'pending'. A row is terminal when no
   * automation is running on it AND its Connection Status is known:
   *   - failed : Connection/Prerequisite shows a failure (e.g. "Failure: Source VM Connectivity")
   *   - passed : Prerequisite Package Installation = "Success"
   *   - pending: still being processed (automation running, or no terminal signal yet)
   */
  private async classifyVmRow(privateIp: string): Promise<{ ip: string; status: 'passed' | 'failed' | 'pending'; connection: string }> {
    const row = this.getRowForIp(privateIp);
    const connection = await this.getCellValueForRow(row, 'Connection Status');
    const prerequisite = await this.getCellValueForRow(row, 'Prerequisite Package Installation');
    const action = await this.getCellValueForRow(row, 'Action Status');

    const running = action.length > 0 && !action.includes(ACTION_STATUS_IDLE);
    let status: 'passed' | 'failed' | 'pending';
    if (running) status = 'pending';
    else if (/fail/i.test(connection) || /fail/i.test(prerequisite)) status = 'failed';
    else if (prerequisite.includes(PREREQUISITE_SUCCESS)) status = 'passed';
    else status = 'pending'; // idle but no terminal signal yet — keep waiting

    console.log(`[VM Validation] ${privateIp} → ${status} | Connection: "${connection}" | PreReq: "${prerequisite}" | Action: "${action}"`);
    return { ip: privateIp, status, connection };
  }

  /** Poll (refresh) until every VM row reaches a terminal state; returns per-server pass/fail. */
  async waitUntilAllVmsTerminal(config: VMValidationConfig): Promise<VMValidationResult[]> {
    const { privateIpAddresses, refreshIntervalMs = 5000, maxRefreshAttempts = 60 } = config;
    if (!privateIpAddresses.length) return [];

    let results: Array<{ ip: string; status: 'passed' | 'failed' | 'pending'; connection: string }> =
      privateIpAddresses.map((ip) => ({ ip, status: 'pending', connection: '' }));
    for (let attempt = 0; attempt < maxRefreshAttempts; attempt++) {
      await this.clickRefresh();
      await this.waitForLoader();
      await this.page.waitForTimeout(refreshIntervalMs);

      results = await Promise.all(privateIpAddresses.map((ip) => this.classifyVmRow(ip)));
      const pending = results.filter((r) => r.status === 'pending');
      if (!pending.length) {
        const passed = results.filter((r) => r.status === 'passed').length;
        console.log(`[VM Validation] All ${results.length} VM(s) terminal — passed: ${passed}, failed: ${results.length - passed}`);
        return results.map((r) => ({ ip: r.ip, status: r.status === 'passed' ? 'passed' : 'failed', connection: r.connection }));
      }
      console.log(`[VM Validation] attempt ${attempt + 1}/${maxRefreshAttempts} — ${pending.length} VM(s) still pending`);
    }

    // Timed out: anything still pending is treated as failed (couldn't validate in time)
    return results.map((r) => ({ ip: r.ip, status: r.status === 'passed' ? 'passed' : 'failed', connection: r.connection || 'timeout' }));
  }

  /**
   * Run VM validation and return per-server results. Proceeds to the next step when at
   * least one VM passed; the caller decides whether an all-failed run should hard-fail.
   */
  async completeVMValidation(config: VMValidationConfig): Promise<VMValidationResult[]> {
    await this.verifyMigrationPreparationHeading();
    await this.checkAllVmRowCheckboxes(config.privateIpAddresses);
    await this.clickTestConnectivityAndCheckPrerequisites();
    await Promise.all([this.waitForCombinedActionToaster(), this.waitForLoader()]);

    const results = await this.waitUntilAllVmsTerminal(config);
    const failed = results.filter((r) => r.status === 'failed');
    const passed = results.filter((r) => r.status === 'passed');
    if (failed.length) {
      console.warn(`[VM Validation] ${failed.length} VM(s) FAILED: ${failed.map((f) => `${f.ip} (${f.connection})`).join('; ')}`);
    }
    if (passed.length) {
      await this.clickPrimaryNext();
    }
    return results;
  }
}

/**
 * ============================================================================
 * MIGRATE SSP – REPLICATION SERVER PAGE
 * ============================================================================
 *
 * After Source and Target Next: customer approval Yes → Add New → fill Linux proxy
 * (type, name suffix, IP, user, privilege escalation, socks port, SSH key upload,
 * passphrase) → Save → loader + toaster → Next.
 * Config: data/ssp/migrationPreparation.json → newReplicationServer.
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/ReplicationServerPage
 */

import { Page, expect } from '@playwright/test';
import * as path from 'path';
import { BasePage } from '../../core/pages/BasePage';
import { getTenantScopedPrefix } from '../../utils/envUtils';

export interface ReplicationServerConfig {
  replicationServerName: string;
}

export interface NewReplicationServerConfig {
  /** Suffix after UI prefix `PS_<TENANT4>_` (e.g. "ProxyServer"). */
  serverNamePrefix: string;
  ipAddress: string;
  username: string;
  sshKeyFilePath: string;
  /** Required by UI when uploading key; store in env or config, not hardcoded secrets in repo. */
  passphraseSshKey: string;
  /** Defaults: Linux / sudo */
  replicationServerType?: string;
  privilegeEscalation?: string;
  /** If omitted, a random 4-digit port is used. */
  socksPort?: string;
}

export class Migrate_SSP_ReplicationServerPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /** Primary Save — `span.truncate` "Save" + `.common-button-icon-primary`. */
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

  /** Next — `span.truncate` "Next" + `.common-button-icon-tertiary`. */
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

  /** Wait for loader to disappear if present. */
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

  /** Verify page heading "Migration Preparation". */
  async verifyMigrationPreparationHeading(): Promise<void> {
    await expect(
      this.page.locator('div.mainheader-page-title').filter({ hasText: /^Migration Preparation$/ }),
    ).toBeVisible({ timeout: 15000 });
    await this.waitForNetworkIdle();
  }

  /** Check "Inventory approved" — Yes (`#approvalFromCustomer-yes` or `.custom-radio-btn`). */
  async checkInventoryApproved(): Promise<void> {
    const byId = this.page.locator('#approvalFromCustomer-yes');
    if (await byId.isVisible({ timeout: 3000 }).catch(() => false)) {
      await byId.click();
    } else {
      await this.page.locator('.custom-radio-btn').first().click();
    }
    await this.waitForNetworkIdle();
  }

  /** Click "Select Existing Servers" (legacy flow). */
  async clickSelectExistingServers(): Promise<void> {
    await this.page.getByRole('button', { name: 'Select Existing Servers' }).click();
    await this.waitForNetworkIdle();
  }

  async searchReplicationServer(serverName: string): Promise<void> {
    const searchBox = this.page.getByRole('textbox', { name: 'Search' });
    await searchBox.click();
    await searchBox.fill(serverName);
    await searchBox.press('Enter');
    await this.page.waitForTimeout(500);
  }

  async selectReplicationServerCheckbox(): Promise<void> {
    await this.page.getByRole('checkbox').first().check();
  }

  async clickSave(): Promise<void> {
    await this.clickPrimarySave();
  }

  async waitForSuccessToaster(): Promise<void> {
    await this.waitForToast('Success', 15000, /* optional */ true);
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(500);
  }

  async verifyReplicationServerNameOnPage(serverName: string): Promise<void> {
    await expect(this.page.getByRole('cell', { name: serverName })).toBeVisible({ timeout: 10000 });
  }

  async clickNext(): Promise<void> {
    await this.clickPrimaryNext();
  }

  async fillAndSaveReplicationServer(config: ReplicationServerConfig): Promise<void> {
    await this.verifyMigrationPreparationHeading();
    await this.checkInventoryApproved();
    await this.clickSelectExistingServers();
    await this.page.waitForTimeout(500);
    await this.searchReplicationServer(config.replicationServerName);
    await this.selectReplicationServerCheckbox();
    await this.clickSave();
    await this.waitForSuccessToaster();
    await this.verifyReplicationServerNameOnPage(config.replicationServerName);
    await this.clickNext();
  }

  // ---------------------------------------------------------------------------
  // CREATE NEW REPLICATION SERVER (current SSP UI)
  // ---------------------------------------------------------------------------

  async clickCustomerApprovalYes(): Promise<void> {
    const byId = this.page.locator('#approvalFromCustomer-yes');
    const byLabel = this.page.locator('label.common-radio-option').filter({ hasText: 'Yes' }).first();
    if (await byId.isVisible({ timeout: 3000 }).catch(() => false)) {
      await byId.click();
    } else {
      await byLabel.locator('.custom-radio-btn').first().click();
    }
    await this.waitForNetworkIdle();
  }

  async clickAddNew(): Promise<void> {
    await this.page.getByRole('button', { name: 'Add New' }).click();
    await this.page.waitForTimeout(500);
    await this.waitForNetworkIdle();
  }

  /** `select-dropdown-custom` near a field label. */
  private async selectDropdownByFieldLabel(labelPattern: RegExp, option: string): Promise<void> {
    const fieldRoot = this.page
      .locator('div.flex.items-start.flex-col.text-form-field-label')
      .filter({ has: this.page.getByText(labelPattern) })
      .first();
    await fieldRoot.locator('.search-input').first().click();
    await this.page.waitForTimeout(300);
    await this.page
      .getByRole('listitem', { name: option })
      .or(this.page.getByRole('option', { name: option }))
      .or(this.page.locator('li').filter({ hasText: new RegExp(`^${option}$`) }))
      .first()
      .click();
    await this.waitForNetworkIdle();
  }

  async selectReplicationServerType(type: string): Promise<void> {
    await this.selectDropdownByFieldLabel(/Replication Server Type/, type);
  }

  async selectPrivilegeEscalation(method: string): Promise<void> {
    await this.selectDropdownByFieldLabel(/Privilege escalation method/, method);
  }

  /** Suffix only; UI shows prefix `PS_<TENANT4>_` in the left segment. */
  async fillServerName(suffix: string): Promise<void> {
    await this.page.getByPlaceholder('Enter Server Name').fill(suffix);
    await this.waitForNetworkIdle();
  }

  /**
   * Read the fixed server-name prefix the UI renders to the left of the "Enter Server Name"
   * input (e.g. "PS_TRNZ_"). The tenant code in that prefix is the APP's — it can differ from
   * the one derived locally from TENANT_NAME (e.g. "Trianz" → "TRIA" while the app uses "TRNZ"),
   * which would make the stored full name not match the created server. Read the real prefix so
   * downstream validation/source-VM steps search for the correct name.
   * DOM: <div class="flex border ..."><div ...>PS_TRNZ_</div><input placeholder="Enter Server Name"></div>
   */
  async readServerNamePrefix(): Promise<string> {
    const prefixEl = this.page.locator(
      'xpath=//input[@placeholder="Enter Server Name"]/preceding-sibling::div[1]',
    );
    const text = (await prefixEl.textContent().catch(() => ''))?.trim() ?? '';
    if (text) return text;
    // Fallback to the locally-derived prefix if the UI segment can't be read.
    return getTenantScopedPrefix('PS');
  }

  async fillProxyIpAddress(ip: string): Promise<void> {
    await this.page.locator('input[name="proxy_ipaddress"]').fill(ip);
    await this.waitForNetworkIdle();
  }

  async fillUserName(username: string): Promise<void> {
    await this.page.locator('input[name="user_name"]').fill(username);
    await this.waitForNetworkIdle();
  }

  async fillSocksPort(port: string): Promise<void> {
    await this.page.locator('input[name="socket_port"]').fill(port);
    await this.waitForNetworkIdle();
  }

  async fillPassphraseSshKey(passphrase: string): Promise<void> {
    await this.page.locator('input[name="passphrase_ssh_key"]').fill(passphrase);
    await this.waitForNetworkIdle();
  }

  /**
   * Upload SSH key: hidden `input[type="file"][accept*=".pem"]` or after "Upload Key File".
   */
  async uploadSshKey(relativeFilePath: string): Promise<void> {
    const absolutePath = path.resolve(process.cwd(), relativeFilePath);
    let fileInput = this.page.locator('input[type="file"][accept*="pem"]');
    if ((await fileInput.count()) === 0) {
      await this.page.getByRole('button', { name: 'Upload Key File' }).click();
      await this.page.waitForTimeout(200);
      fileInput = this.page.locator('input[type="file"]');
    }
    await fileInput.first().setInputFiles(absolutePath);
    await this.page.waitForTimeout(400);
    await this.waitForNetworkIdle();
  }

  async waitForCreateSuccessToaster(): Promise<void> {
    await this.waitForToast('Success', 30000, /* optional */ true);
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(500);
  }

  /**
   * Create a new replication server and go Next.
   * @returns full server name `PS_<TENANT4>_<suffix>`
   */
  async createAndSaveNewReplicationServer(
    config: NewReplicationServerConfig,
    nameSuffix: string,
  ): Promise<string> {
    const serverType = config.replicationServerType ?? 'Linux';
    const privilege = config.privilegeEscalation ?? 'sudo';
    const socksPort =
      config.socksPort ?? String(1000 + (Date.now() % 9000));

    await this.verifyMigrationPreparationHeading();
    await this.clickCustomerApprovalYes();
    await this.clickAddNew();
    await this.selectReplicationServerType(serverType);
    await this.fillServerName(nameSuffix);
    // Capture the app's real prefix from the form (e.g. "PS_TRNZ_") while it's still open, so
    // the returned full name matches the server the app actually creates (not a locally-derived
    // "PS_<TENANT4>_" which can use a different tenant code).
    const uiPrefix = await this.readServerNamePrefix();
    await this.fillProxyIpAddress(config.ipAddress);
    await this.fillUserName(config.username);
    await this.selectPrivilegeEscalation(privilege);
    await this.fillSocksPort(socksPort);
    await this.uploadSshKey(config.sshKeyFilePath);
    await this.fillPassphraseSshKey(config.passphraseSshKey);

    await this.clickPrimarySave();
    await Promise.all([this.waitForCreateSuccessToaster(), this.waitForLoader()]);
    await this.clickPrimaryNext();
    return `${uiPrefix}${nameSuffix}`;
  }
}

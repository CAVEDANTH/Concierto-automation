/**
 * ============================================================================
 * MIGRATE SSP – NOTIFY TEAM PAGE (MIGRATION PREPARATION)
 * ============================================================================
 *
 * Add Member → Name dropdown → pick member → Save row (floppy) →
 * Send Email & Finish → loader + Success toast → Go to Cloud Ignite.
 *
 * @module verticals/migrate/pages/SSP/migration-preparation/NotifyTeamPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export class Migrate_SSP_NotifyTeamPage extends BasePage {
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

  async clickAddMember(): Promise<void> {
    await this.page.getByRole('button', { name: 'Add Member' }).click();
    await this.page.waitForTimeout(500);
    await this.waitForNetworkIdle();
  }

  /**
   * New UI: floating Name field `div[role="button"]`, search/type member, pick option, Save icon row.
   */
  async selectTeamMemberAndSaveRow(teamMemberName: string): Promise<void> {
    const nameTrigger = this.page
      .locator('div[role="button"]')
      .filter({ has: this.page.getByText('Name', { exact: false }) })
      .last();
    await nameTrigger.waitFor({ state: 'visible', timeout: 15000 });
    await nameTrigger.click();
    await this.page.waitForTimeout(400);
    await this.page.keyboard.type(teamMemberName, { delay: 50 });
    await this.page.waitForTimeout(600);

    const option = this.page
      .locator('li, div[role="option"]')
      .filter({ hasText: teamMemberName })
      .first();
    if (await option.isVisible({ timeout: 6000 }).catch(() => false)) {
      await option.click();
    } else {
      await this.page.getByText(teamMemberName, { exact: false }).first().click();
    }
    await this.page.waitForTimeout(400);

    await this.page.locator('button[title="Save"], button[aria-label="Save"]').first().click();
    await this.waitForLoader();
    await this.page.waitForTimeout(400);
  }

  /** Single CTA: "Send Email & Finish" (replaces separate Send Email + Finish). */
  async clickSendEmailAndFinish(): Promise<void> {
    const combined = this.page.getByRole('button', { name: /Send Email.*Finish/i });
    await combined.first().click();
    await this.waitForNetworkIdle();
  }

  async waitForSuccessAfterSend(): Promise<void> {
    await this.waitForToast('Success', 60000, /* optional */ true);
    await this.waitForLoader();
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(400);
  }

  async clickGoToCloudIgnite(): Promise<void> {
    const btn = this.page.getByRole('button', { name: /Go to Cloud Ignite/i });
    await btn.first().click({ timeout: 30000 });
    await this.waitForNetworkIdle();
  }

  async verifyCloudIgniteVisible(): Promise<void> {
    const codegen = this.page.getByRole('heading', { name: 'Cloud Ignite' }).or(this.page.getByText('Cloud Ignite'));
    await expect(codegen.first()).toBeVisible({ timeout: 20000 });
  }

  async waitForCongratulationsDialog(): Promise<void> {
    const dialog = this.page
      .getByRole('dialog', { name: /Congratulations/i })
      .or(this.page.getByText('Congratulations!'));
    if (await dialog.first().isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(dialog.first()).toBeVisible({ timeout: 5000 });
    }
  }

  /**
   * Add Member → select & save row → Send Email & Finish → toast + loader → Go to Cloud Ignite.
   */
  async completeNotifyTeam(teamMemberName: string): Promise<void> {
    await this.clickAddMember();
    await this.selectTeamMemberAndSaveRow(teamMemberName);
    await this.clickSendEmailAndFinish();
    await this.waitForSuccessAfterSend();
    await this.waitForCongratulationsDialog();
    await this.clickGoToCloudIgnite();
    await this.verifyCloudIgniteVisible();
  }
}

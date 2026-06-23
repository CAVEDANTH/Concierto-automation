/**
 * Cloud Mach → Execute Migration: select wave plan (dropdown), verify Host table Ready for Migration = Active.
 *
 * @module verticals/migrate/pages/SSP/mobilize/Migrate_SSPExecuteMigrationPage
 */

import { Page, expect } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

export class Migrate_SSPExecuteMigrationPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    async waitForLoader(): Promise<void> {
        try {
            const loader = this.page.locator(
                '.loader, [class*="loader"], [class*="loading"], [role="progressbar"], .spinner, [class*="spinner"]'
            );
            if (await loader.first().isVisible({ timeout: 500 }).catch(() => false)) {
                await loader.first().waitFor({ state: 'hidden', timeout: 60000 });
            }
        } catch {
            /* ignore */
        }
    }

    /**
     * Open the plan dropdown (label may show "Select Scope Name *" in the UI) and choose the wave plan id.
     */
    async selectWavePlanByPlanId(planId: string): Promise<void> {
        const trigger = this.page
            .locator('div[role="button"]')
            .filter({ has: this.page.locator('span', { hasText: /Select Scope Name/ }) })
            .first();
        await trigger.waitFor({ state: 'visible', timeout: 15000 });
        await trigger.click();
        await this.page.waitForTimeout(400);

        await this.page.keyboard.type(planId, { delay: 60 });
        await this.page.waitForTimeout(800);

        const option = this.page
            .locator('[role="option"], li, div[class*="option"]')
            .filter({ hasText: planId })
            .first();
        await option.waitFor({ state: 'visible', timeout: 20000 });
        await option.click();
        await this.waitForLoader();
        await this.page.waitForTimeout(1000);
    }

    /** Every data row must show "Active" in the Ready for Migration column (last column). */
    async verifyAllRowsReadyForMigrationActive(): Promise<void> {
        const rows = this.page.locator('tbody tr.rt-TableRow');
        const count = await rows.count();
        expect(count).toBeGreaterThan(0);

        for (let i = 0; i < count; i++) {
            const row = rows.nth(i);
            await expect(row).toBeVisible();
            const readyCell = row.locator('td.rt-TableCell').last();
            await expect(readyCell).toContainText('Active', { timeout: 20000 });
        }
    }

    /** Extract the host rows (Host Name / IP / Ready-for-Migration status) for the report. */
    async extractMigrationRows(): Promise<Array<{ hostName: string; ip: string; status: string }>> {
        const rows = this.page.locator('tbody tr.rt-TableRow');
        const n = await rows.count();
        const out: Array<{ hostName: string; ip: string; status: string }> = [];
        for (let i = 0; i < n; i++) {
            const cells = rows.nth(i).locator('td.rt-TableCell');
            const c = await cells.count();
            const hostName = (await cells.first().innerText().catch(() => '')).trim();
            const status = (await cells.last().innerText().catch(() => '')).trim();
            let ip = '';
            for (let j = 0; j < c; j++) {
                const t = (await cells.nth(j).innerText().catch(() => '')).trim();
                if (/^\d{1,3}(\.\d{1,3}){3}$/.test(t)) { ip = t; break; }
            }
            out.push({ hostName, ip, status });
        }
        return out;
    }

    /**
     * Select the server(s) (first checkbox — typically the select-all header) and start the
     * migration immediately via "Start Now". Uses .first() so it is strict-mode safe when
     * the table renders multiple checkboxes.
     */
    async startMigrationNow(): Promise<void> {
        const checkbox = this.page.getByRole('checkbox').first();
        await checkbox.waitFor({ state: 'visible', timeout: 15000 });
        await checkbox.check();
        await this.page.waitForTimeout(500);

        const startNow = this.page
            .getByRole('button', { name: /Start Now/i })
            .or(this.page.getByText('Start Now', { exact: false }))
            .first();
        await startNow.waitFor({ state: 'visible', timeout: 15000 });
        await startNow.click();
        await this.waitForLoader();
        await this.page.waitForTimeout(1000);
        console.log('[Migrate_SSPExecuteMigrationPage] Selected server(s) and clicked "Start Now".');
    }
}

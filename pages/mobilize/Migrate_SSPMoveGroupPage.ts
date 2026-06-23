/**
 * ============================================================================
 * MIGRATE SSP – MOVE GROUP PAGE OBJECT (Mobilize)
 * ============================================================================
 *
 * Covers the Move Group workflow after landing on the Move Groups page:
 *   1.  clickEditMoveGroup()                – top-level pencil on the move group card
 *   2.  selectVMTemplate / Windows & Linux credentials / Staging type Source / Staging Server
 *   3.  VM table (edit): headers Host Names, IP Address, … Cloud Instance Type, License Type, Disk Type, Actions
 *       – per row: Edit → Cloud Instance Type → (Windows: 3× native License Type `<select>`s in cell) → Disk Type → Save row
 *   4.  clickSave()                         – primary orange "Save", wait for loader
 *   5.  verifyAllRowsReady()                – preview table (Source IP column) shows Status "Ready"
 *   6.  clickSaveAndNext()                  – Save & Next
 *   7.  Send Email for Approval → Email sent successfully → OK → Finish → Created group successfully → OK
 *
 * @module verticals/migrate/pages/SSP/mobilize/Migrate_SSPMoveGroupPage
 */

import { Page, Locator } from '@playwright/test';
import { BasePage } from '../../core/pages/BasePage';

/** VM entry supplied by migration prep config (OS + IP for row matching). */
export interface VMEntry {
    osType: 'Windows' | 'Linux';
    privateIpAddress: string;
    /** Optional per-server target instance type; falls back to the group default. */
    instanceType?: string;
}

/** Full config consumed by createMoveGroup(). */
export interface MoveGroupConfig {
    templateName: string;
    windowsCredentialName: string;
    linuxCredentialName: string;
    stagingServerName: string;
    cloudInstanceType: string;
    diskType?: string;
    vms: VMEntry[];
    /** Windows License Type column — level 1 (e.g. "Default"). */
    windowsLicenseTypeLevel1?: string;
    /** Windows — 2nd `<select>` in License Type cell (must match option label, e.g. SQL + BYOL row). */
    windowsLicenseTypeLevel2?: string;
    /** Windows — level 3 (e.g. "Software Assurance - Yes"). */
    windowsLicenseTypeLevel3?: string;
}

/** Path fragments for SVG icons in the Actions column (edit vs save vs cancel). */
const PENCIL_PATH_SNIPPET = 'M17.8545';
/** Document / duplicate / save-style icon in Actions (often not wrapped in `p-1`). */
const SAVE_DOC_PATH_SNIPPET = 'M5.83333';
/** Save row icon stroke (document path M5.83333…) — enabled after instance + disk (+ license) are set. */
const SAVE_ICON_PATH_STROKE = '#475467';

/** Staging Server dropdown: wait before opening so the proxy list has time to load. */
const STAGING_SERVER_PRE_OPEN_MS = 10_000;

export class Migrate_SSPMoveGroupPage extends BasePage {
    constructor(page: Page) {
        super(page);
    }

    async waitForLoader(): Promise<void> {
        try {
            const loader = this.page.locator(
                '.loader, [class*="loader"], [class*="loading"], [role="progressbar"], .spinner, [class*="spinner"]'
            );
            if (await loader.first().isVisible({ timeout: 500 }).catch(() => false)) {
                await loader.first().waitFor({ state: 'hidden', timeout: 30000 });
            }
        } catch {
            // no loader or already gone
        }
    }

    // ── Tables: edit (IP Address header) vs preview (Source IP header) ────────

    /** Table where VMs are edited (`table.min-w-full` — Host Names … Actions). */
    private vmEditTable(): Locator {
        return this.page
            .locator('table.min-w-full')
            .filter({ has: this.page.locator('thead th', { hasText: 'IP Address' }) })
            .first();
    }

    /**
     * Custom dropdown trigger in a cell (Cloud Instance Type, Disk Type, etc.):
     * `div.relative > div.flex.cursor-pointer` — no role="combobox" in SSP UI.
     */
    private cellCustomDropdownTrigger(cell: Locator): Locator {
        return cell.locator('div.relative').locator('div.flex.cursor-pointer').first();
    }

    /** Table shown after Save — preview with Source IP, Status = Ready. */
    private vmPreviewTable(): Locator {
        return this.page
            .locator('table')
            .filter({ has: this.page.locator('thead th', { hasText: 'Source IP' }) })
            .first();
    }

    private async vmEditDataRows(): Promise<Locator> {
        const table = this.vmEditTable();
        const bodyRows = table.locator('tbody tr');
        if ((await bodyRows.count()) > 0) {
            return bodyRows;
        }
        return table.locator('tr').filter({ has: table.locator('td') });
    }

    // =========================================================================
    // STEP 1 – Click edit (top-level pencil on the move group card)
    // =========================================================================

    async clickEditMoveGroup(): Promise<void> {
        const editBtn = this.page
            .locator('span.rounded-full.cursor-pointer.p-3')
            .filter({ has: this.page.locator(`svg path[d*="${PENCIL_PATH_SNIPPET}"]`) })
            .first();
        await editBtn.waitFor({ state: 'visible', timeout: 15000 });
        await editBtn.click();
        await this.waitForLoader();
        await this.page.waitForTimeout(500);
    }

    // =========================================================================
    // DROPDOWN HELPER (VM Template / Credentials / Staging Server)
    // =========================================================================

    private async selectDropdownByLabel(labelText: string, searchValue: string): Promise<void> {
        const dropdown = this.page
            .locator('div[role="button"]')
            .filter({ has: this.page.locator('span', { hasText: labelText }) })
            .first();
        await dropdown.waitFor({ state: 'visible', timeout: 10000 });
        await dropdown.click();
        await this.page.waitForTimeout(400);

        await this.page.keyboard.type(searchValue, { delay: 60 });
        await this.page.waitForTimeout(800);

        const option = this.page
            .locator('li, div[role="option"]')
            .filter({ hasText: searchValue })
            .first();
        await option.waitFor({ state: 'visible', timeout: 10000 });
        await option.click();
        await this.waitForLoader();
        await this.page.waitForTimeout(400);
    }

    async selectVMTemplate(templateName: string): Promise<void> {
        await this.selectDropdownByLabel('VM Template', templateName);
    }

    async selectWindowsCredentials(credName: string): Promise<void> {
        await this.selectDropdownByLabel('Windows Credentials', credName);
    }

    async selectLinuxCredentials(credName: string): Promise<void> {
        await this.selectDropdownByLabel('Linux Credentials', credName);
    }

    /**
     * Select a credentials dropdown only if it is rendered. The app shows the
     * "Windows Credentials" / "Linux Credentials" field only when the move group
     * contains at least one VM of that OS. A missing dropdown therefore means there
     * are no VMs of that type in this group, so we skip it instead of timing out.
     */
    private async selectCredentialsIfPresent(labelText: string, credName: string): Promise<void> {
        const dropdown = this.page
            .locator('div[role="button"]')
            .filter({ has: this.page.locator('span', { hasText: labelText }) })
            .first();
        // 6s window: long enough that a dropdown that WILL render (Windows+Linux groups
        // show both) is never skipped, short enough that a truly absent one fails fast.
        try {
            await dropdown.waitFor({ state: 'visible', timeout: 6000 });
        } catch {
            console.log(`[Migrate_SSPMoveGroupPage] "${labelText}" not present — skipping (no matching-OS VMs in this move group).`);
            return;
        }
        await this.selectDropdownByLabel(labelText, credName);
    }

    /**
     * Staging server type: **Source** (`input#StagingServerType-false`), then choose staging/proxy from dropdown.
     */
    async selectStagingServerTypeSource(): Promise<void> {
        const sourceRadio = this.page.locator('input#StagingServerType-false');
        await sourceRadio.waitFor({ state: 'attached', timeout: 10000 });
        await sourceRadio.click({ force: true });
        await this.page.waitForTimeout(2000);
    }

    /**
     * Staging / proxy / replication server — custom select-dropdown-panel component.
     * Open state: div.select-dropdown-panel with input[placeholder="Search..."] + ul > li.select-dropdown-option.
     */
    async selectStagingServer(serverName: string): Promise<void> {
        // Target the "Staging Server" dropdown specifically — NOT div[role="button"].first()
        // (that is the VM Template dropdown). Exclude the "Staging Server Type" radio control.
        const dropdown = this.page
            .locator('div[role="button"]')
            .filter({ has: this.page.locator('span', { hasText: 'Staging Server' }) })
            .filter({ hasNotText: 'Type' })
            .first();

        await dropdown.waitFor({ state: 'visible', timeout: 15000 });
        await dropdown.scrollIntoViewIfNeeded();
        await dropdown.click();

        // The open panel (div.select-dropdown-panel) has a Search box for long server lists.
        const search = this.page.locator('input[placeholder="Search..."]').first();
        if (await search.isVisible({ timeout: 2000 }).catch(() => false)) {
            await search.fill(serverName);
            await this.page.waitForTimeout(400);
        }

        // Panel renders inside the trigger div when aria-expanded="true"
        const optionsContainer = this.page.locator('div.select-dropdown-panel, [role="listbox"], ul, div[class*="options"]').first();
        await optionsContainer.waitFor({ state: 'visible', timeout: 10000 });

        // Select the option matching serverName
        const option = this.page.locator('li.select-dropdown-option, [role="option"], li, div[class*="option"]').filter({
            hasText: serverName
        }).first();

        await option.waitFor({ state: 'visible', timeout: 15000 });
        await option.click();

        // Confirm selection
        // await expect(dropdown).toContainText(serverName, { timeout: 5000 });

        console.log(`[SSP_AssessmentPage] Selected staging server: "${serverName}".`);
    }

    // =========================================================================
    // VM edit table — column index + cell helpers
    // =========================================================================

    private async getColumnIndexByHeader(table: Locator, headerText: string): Promise<number> {
        const headers = table.locator('thead th');
        const count = await headers.count();
        for (let i = 0; i < count; i++) {
            const txt = (await headers.nth(i).innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
            if (txt.toLowerCase() === headerText.toLowerCase()) {
                return i + 1;
            }
        }
        throw new Error(`[Migrate_SSPMoveGroupPage] Header not found on table: "${headerText}"`);
    }

    /**
     * Detect OS for a row by matching **IP Address** column text to migration prep VMs.
     */
    private async detectRowOsType(row: Locator, vms: VMEntry[]): Promise<'Windows' | 'Linux' | null> {
        const table = this.vmEditTable();
        const ipCol = await this.getColumnIndexByHeader(table, 'IP Address');
        const ipText = await row.locator(`td:nth-child(${ipCol})`).innerText().catch(() => '');
        const ip = ipText.replace(/\s+/g, ' ').trim();
        const match = vms.find(v => v.privateIpAddress === ip);
        return match ? match.osType : null;
    }

    /** Per-server target instance type for a row, matched by IP; null if none configured. */
    private async detectRowInstanceType(row: Locator, vms: VMEntry[]): Promise<string | null> {
        const table = this.vmEditTable();
        const ipCol = await this.getColumnIndexByHeader(table, 'IP Address');
        const ip = (await row.locator(`td:nth-child(${ipCol})`).innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
        const match = vms.find(v => v.privateIpAddress === ip);
        return match && match.instanceType ? match.instanceType : null;
    }

    /** Pick one option from an open list (portal, listbox, or typeahead). */
    private async pickListOption(value: string): Promise<void> {
        const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const portalOption = this.page
            .locator('#table-dropdown-portal div.cursor-pointer')
            .filter({
                has: this.page.locator('span', { hasText: new RegExp(`^\\s*${escaped}\\s*$`) }),
            })
            .first();
        if (await portalOption.isVisible({ timeout: 3000 }).catch(() => false)) {
            await portalOption.click({ force: true });
            await this.waitForLoader();
            await this.page.waitForTimeout(400);
            return;
        }

        const byRole = this.page.getByRole('option', { name: value, exact: true }).or(
            this.page.getByRole('option', { name: value })
        );
        if (await byRole.first().isVisible({ timeout: 2000 }).catch(() => false)) {
            await byRole.first().click({ force: true });
            await this.waitForLoader();
            await this.page.waitForTimeout(400);
            return;
        }

        const genericOption = this.page
            .locator('li, div[role="option"], div.cursor-pointer')
            .filter({ hasText: value })
            .first();
        await genericOption.waitFor({ state: 'visible', timeout: 10000 });
        await genericOption.click({ force: true });
        await this.waitForLoader();
        await this.page.waitForTimeout(400);
    }

    /**
     * Select a value in a **data** row cell by column header:
     * native `<select>`, or SSP bordered dropdown (`div.flex.cursor-pointer`), or combobox/button.
     */
    private async selectValueInCellByHeader(
        row: Locator,
        headerText: string,
        value: string,
        table: Locator
    ): Promise<void> {
        const col = await this.getColumnIndexByHeader(table, headerText);
        const cell = row.locator(`td:nth-child(${col})`);
        await cell.waitFor({ state: 'visible', timeout: 10000 });

        const selects = cell.locator('select');
        const nSel = await selects.count();
        for (let i = 0; i < nSel; i++) {
            const sel = selects.nth(i);
            if ((await sel.locator('option', { hasText: value }).count()) > 0) {
                await sel.selectOption({ label: value });
                await this.page.waitForTimeout(400);
                return;
            }
        }

        const customDd = this.cellCustomDropdownTrigger(cell);
        const ariaCombo = cell
            .locator('[role="combobox"], [role="button"]')
            .filter({ hasNot: cell.locator(`svg path[d*="${PENCIL_PATH_SNIPPET}"]`) })
            .first();

        let trigger: Locator;
        if (await customDd.isVisible({ timeout: 1500 }).catch(() => false)) {
            trigger = customDd;
        } else if (await ariaCombo.isVisible({ timeout: 800 }).catch(() => false)) {
            trigger = ariaCombo;
        } else {
            trigger = cell.locator('div.flex.cursor-pointer').first();
        }

        await trigger.waitFor({ state: 'visible', timeout: 15000 });
        await trigger.click();
        await this.page.waitForTimeout(300);

        const searchBox = this.page.getByRole('textbox', { name: 'Search' });
        if (await searchBox.isVisible({ timeout: 1000 }).catch(() => false)) {
            await searchBox.fill(value);
            await searchBox.press('Enter');
            await this.page.waitForTimeout(300);
        } else {
            await this.page.keyboard.type(value, { delay: 50 });
            await this.page.waitForTimeout(500);
        }

        await this.pickListOption(value);
    }

    /**
     * Windows: License Type column — three native `<select>` elements in the same cell, revealed in order
     * (Default/AWS/BYOL → SQL license tier → Software Assurance) before Disk Type.
     */
    private async fillWindowsLicenseTypeColumn(
        row: Locator,
        licenseCol: number,
        level1: string,
        level2: string,
        level3: string
    ): Promise<void> {
        const cell = row.locator(`td:nth-child(${licenseCol})`);
        const values = [level1, level2, level3];

        for (let i = 0; i < values.length; i++) {
            const value = values[i];
            const sel = cell.locator('select').nth(i);
            await sel.waitFor({ state: 'visible', timeout: 15000 });
            await sel.selectOption({ label: value });
            await this.waitForLoader();
            await this.page.waitForTimeout(450);
        }
    }

    private async clickRowEditIcon(row: Locator): Promise<void> {
        const actions = row.locator('td').last();
        const editBtn = actions.locator('span.p-1.cursor-pointer').filter({
            has: this.page.locator(`svg path[d*="${PENCIL_PATH_SNIPPET}"]`),
        });
        await editBtn.first().waitFor({ state: 'visible', timeout: 10000 });
        await editBtn.first().click();
        await this.waitForLoader();
        await this.page.waitForTimeout(500);
    }

    /**
     * Confirm row edits in Actions — enabled only after Cloud Instance (+ Windows license) + Disk Type.
     * DOM: `span.flex.justify-center.items-center.cursor-pointer` wrapping SVG path M5.83333 (stroke #475467).
     */
    private async clickRowSaveIcon(row: Locator): Promise<void> {
        const actions = row.locator('td').last();

        const saveByActionsMarkup = actions
            .locator('span.flex.justify-center.items-center.cursor-pointer')
            .filter({
                has: this.page.locator(
                    `svg path[d*="${SAVE_DOC_PATH_SNIPPET}"][stroke="${SAVE_ICON_PATH_STROKE}"]`
                ),
            })
            .first();

        if (await saveByActionsMarkup.isVisible({ timeout: 2500 }).catch(() => false)) {
            await saveByActionsMarkup.click();
            await this.waitForLoader();
            await this.page.waitForTimeout(500);
            return;
        }

        const saveLoose = actions
            .locator('span.flex.justify-center.items-center.cursor-pointer')
            .filter({ has: this.page.locator(`svg path[d*="${SAVE_DOC_PATH_SNIPPET}"]`) })
            .first();
        await saveLoose.waitFor({ state: 'visible', timeout: 20000 });
        await saveLoose.click();
        await this.waitForLoader();
        await this.page.waitForTimeout(500);
    }

    private async editRow(
        row: Locator,
        osType: 'Windows' | 'Linux',
        cloudInstanceType: string,
        diskType: string,
        windowsLicense: { l1: string; l2: string; l3: string }
    ): Promise<void> {
        const table = this.vmEditTable();
        await this.clickRowEditIcon(row);

        await this.selectValueInCellByHeader(row, 'Cloud Instance Type', cloudInstanceType, table);

        if (osType === 'Windows') {
            const licenseCol = await this.getColumnIndexByHeader(table, 'License Type');
            await this.fillWindowsLicenseTypeColumn(row, licenseCol, windowsLicense.l1, windowsLicense.l2, windowsLicense.l3);
        }

        await this.selectValueInCellByHeader(row, 'Disk Type', diskType, table);
        await this.clickRowSaveIcon(row);
    }

    async editIPRows(
        vms: VMEntry[],
        cloudInstanceType: string,
        diskType = 'General Purpose SSD (gp3)',
        windowsLicense?: { l1: string; l2: string; l3: string }
    ): Promise<void> {
        const wl = windowsLicense ?? {
            l1: 'Default',
            l2: 'Windows Server License Included with SQL Server (any edition) BYOL',
            l3: 'Software Assurance - Yes',
        };

        const rows = await this.vmEditDataRows();
        const rowCount = await rows.count();
        console.log(`[Migrate_SSPMoveGroupPage] Found ${rowCount} VM row(s) in edit table`);

        for (let i = 0; i < rowCount; i++) {
            const row = rows.nth(i);
            const osType = (await this.detectRowOsType(row, vms)) ?? 'Linux';
            const itype = (await this.detectRowInstanceType(row, vms)) ?? cloudInstanceType;
            console.log(`[Migrate_SSPMoveGroupPage] Row ${i + 1}: OS=${osType}, instanceType=${itype}`);
            await this.editRow(row, osType, itype, diskType, wl);
        }
    }

    // =========================================================================
    // Save (whole section) — orange Save, not Save & Next
    // =========================================================================

    async clickSave(): Promise<void> {
        const saveBtn = this.page
            .locator('button')
            .filter({ has: this.page.locator('span.truncate', { hasText: /^Save$/ }) })
            .first();
        await saveBtn.waitFor({ state: 'visible', timeout: 15000 });
        await saveBtn.click();
        await this.waitForLoader();
    }

    // =========================================================================
    // Preview table — Status "Ready" per row
    // =========================================================================

    async verifyAllRowsReady(): Promise<void> {
        const preview = this.vmPreviewTable();
        await preview.waitFor({ state: 'visible', timeout: 20000 });
        const rows = preview.locator('tbody tr');
        const rowCount = await rows.count();
        for (let i = 0; i < rowCount; i++) {
            const row = rows.nth(i);
            await row
                .locator('td')
                .filter({ hasText: 'Ready' })
                .first()
                .waitFor({ state: 'visible', timeout: 45000 });
        }
        console.log(`[Migrate_SSPMoveGroupPage] All ${rowCount} preview row(s) show "Ready"`);
    }

    // =========================================================================
    // Save & Next, Send Email, dialogs, Finish
    // =========================================================================

    async clickSaveAndNext(): Promise<void> {
        const toastPromise = this.waitForToast('Success', 15000);
        const saveNextBtn = this.page.getByRole('button', { name: 'Save & Next' });
        await saveNextBtn.waitFor({ state: 'visible', timeout: 10000 });
        await saveNextBtn.click();
        await this.waitForLoader();
        await toastPromise;
    }

    async clickSendEmailForApproval(): Promise<void> {
        const btn = this.page.getByRole('button', { name: 'Send Email for Approval' });
        await btn.waitFor({ state: 'visible', timeout: 10000 });
        await btn.click();
        await this.waitForLoader();
    }

    async confirmEmailSentDialog(): Promise<void> {
        await this.page.getByRole('heading', { name: 'Email sent successfully' }).waitFor({ state: 'visible', timeout: 20000 });
        const dialog = this.page.getByRole('dialog').filter({ has: this.page.getByRole('heading', { name: 'Email sent successfully' }) });
        await dialog.getByRole('button', { name: 'OK' }).click();
        await this.page.waitForTimeout(400);
    }

    async clickFinish(): Promise<void> {
        const finishBtn = this.page.getByRole('button', { name: 'Finish' });
        await finishBtn.waitFor({ state: 'visible', timeout: 10000 });
        await finishBtn.click();
    }

    async confirmGroupCreatedDialog(): Promise<void> {
        await this.page.getByRole('heading', { name: 'Created group successfully' }).waitFor({ state: 'visible', timeout: 20000 });
        const dialog = this.page.getByRole('dialog').filter({ has: this.page.getByRole('heading', { name: 'Created group successfully' }) });
        await dialog.getByRole('button', { name: 'OK' }).click();
        await this.waitForLoader();
    }

    // =========================================================================
    // COMBINED FLOW
    // =========================================================================

    async createMoveGroup(config: MoveGroupConfig): Promise<void> {
        const disk = config.diskType ?? 'General Purpose SSD (gp3)';
        const wl = {
            l1: config.windowsLicenseTypeLevel1 ?? 'Default',
            l2:
                config.windowsLicenseTypeLevel2 ??
                'Windows Server License Included with SQL Server (any edition) BYOL',
            l3: config.windowsLicenseTypeLevel3 ?? 'Software Assurance - Yes',
        };

        // Defensive settle: Move Group opens with multiple async calls (including staging servers).
        await this.waitForLoader();
        await this.page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
        // Extra buffer for delayed dropdown hydration in CI.
        await this.page.waitForTimeout(STAGING_SERVER_PRE_OPEN_MS);

        await this.clickEditMoveGroup();
        await this.selectVMTemplate(config.templateName);
        // Credential dropdowns render per-OS. Select every one the group shows:
        // Windows+Linux groups get both; single-OS groups skip the absent one.
        await this.selectCredentialsIfPresent('Windows Credentials', config.windowsCredentialName);
        await this.selectCredentialsIfPresent('Linux Credentials', config.linuxCredentialName);
        await this.selectStagingServerTypeSource();
        await this.selectStagingServer(config.stagingServerName);
        await this.editIPRows(config.vms, config.cloudInstanceType, disk, wl);
        await this.clickSave();
        await this.verifyAllRowsReady();
        await this.clickSaveAndNext();
        await this.clickSendEmailForApproval();
        await this.confirmEmailSentDialog();
        await this.clickFinish();
        await this.confirmGroupCreatedDialog();
    }
}

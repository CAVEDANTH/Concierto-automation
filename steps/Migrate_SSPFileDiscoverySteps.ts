/**
 * ============================================================================
 * MIGRATE SSP â€“ FILE-BASED DISCOVERY STEP DEFINITIONS
 * ============================================================================
 *
 * Steps for the complete SSP file-based discovery lifecycle:
 *   Create Discovery â†’ Activate â†’ Launch â†’ Wait for Completion â†’
 *   Verify Logs â†’ View Component Details (BusinessApplication CIs)
 *
 * Config: verticals/migrate/data/ssp/migrationPreparation.json
 *   basicDetails.fileScope        â€“ location, dataCenter
 *   fileScopeUpload.filePath      â€“ uploaded file path (filename extracted)
 *
 * sharedData keys consumed:
 *   migrationScopeName            â€“ set during file scope creation step
 *
 * sharedData keys produced:
 *   fileDiscoveryName             â€“ auto-extracted from Activate Discovery page
 *   fileDiscoveryBACINames        â€“ array of BusinessApplication CI names
 *
 * @module steps/Migrate_SSPFileDiscoverySteps
 */

import * as fs from 'fs';
import * as path from 'path';
import { When, Then } from '../core/fixtures/fixtures';
import { CustomWorld } from '../core/fixtures/world';
import { Migrate_SSP_CreateDiscoveryPage } from '../pages/host-discovery/CreateDiscoveryPage';
import { FileDiscoveryActivatePage } from '../pages/file-discovery/FileDiscoveryActivatePage';
import type { FileActivateDiscoveryVerifyConfig } from '../pages/file-discovery/FileDiscoveryActivatePage';
import { FileDiscoveryLaunchPage } from '../pages/file-discovery/FileDiscoveryLaunchPage';
import { FileDiscoveryLogsPage } from '../pages/file-discovery/FileDiscoveryLogsPage';
import { getMigrationPreparationConfig } from '../utils/envUtils';

// ============================================================================
// SHARED DATA DEBUG DUMP
// ============================================================================

function writeSharedDataDebugFile(sharedData: Record<string, unknown>, label: string): void {
    try {
        const projectRoot = path.resolve(__dirname, '..', '..', '..', '..');
        const outDir = path.join(projectRoot, 'verticals', 'migrate', 'downloads', 'shared-data');
        fs.mkdirSync(outDir, { recursive: true });
        const file = path.join(outDir, `sharedData_${label}.json`);
        fs.writeFileSync(file, JSON.stringify(sharedData, null, 2), 'utf-8');
        console.log(`[SharedData] ðŸ“ Snapshot written â†’ ${file}`);
    } catch (err) {
        console.warn(`[SharedData] âš ï¸  Could not write debug file: ${err}`);
    }
}


// ============================================================================
// HELPER â€“ extract filename from a file path string
// e.g. "verticals/migrate/uploads/FileBasedDiscovery/trz_sspqafile.csv"
//   â†’ "trz_sspqafile.csv"
// ============================================================================

function extractFileName(filePath: string): string {
    const parts = filePath.replace(/\\/g, '/').split('/');
    return parts[parts.length - 1] ?? filePath;
}

// ============================================================================
// CREATE DISCOVERY
// ============================================================================

/**
 * Navigate to Add Discovery from Cloud Ignite, search + select the file scope,
 * then save. Verification happens on the Activate Discovery page.
 */
When('I create the file-based discovery from the file scope', async function (this: CustomWorld) {
    const scopeName = this.sharedData.migrationScopeName as string | undefined;
    if (!scopeName) {
        throw new Error('sharedData.migrationScopeName not set. Run the file scope creation step first.');
    }

    // Reuse the exact same CreateDiscoveryPage â€” the flow is identical
    const createPage = new Migrate_SSP_CreateDiscoveryPage(this.page);
    await createPage.completeCreateDiscovery(scopeName);
    console.log(`[Step] File-based discovery created for scope: ${scopeName}`);
});

Then('the file-based discovery should be created successfully', async function (this: CustomWorld) {
    // "Discovery created successfully" toaster verified inside completeCreateDiscovery()
    console.log('[Step] File-based discovery created successfully (toaster confirmed in page method).');
});

// ============================================================================
// ACTIVATE DISCOVERY
// ============================================================================

/**
 * On the Activate Discovery page: verify detail fields (scope name, location,
 * data center, discovery method = File, filename), extract and store the
 * discovery name, then change Status: Draft â†’ Active â†’ Save â†’ Launch Discovery.
 */
When('I activate the file-based discovery', async function (this: CustomWorld) {
    const cfg = getMigrationPreparationConfig(this);

    const fileCfg = (cfg.basicDetails as Record<string, unknown>)?.fileScope as Record<string, string> | undefined;
    const uploadCfg = cfg.fileScopeUpload as Record<string, string> | undefined;

    if (!fileCfg || !uploadCfg) {
        throw new Error('migrationPreparation.json must have basicDetails.fileScope and fileScopeUpload.');
    }

    const scopeName = this.sharedData.migrationScopeName as string | undefined;
    if (!scopeName) {
        throw new Error('sharedData.migrationScopeName not set.');
    }

    const fileName = extractFileName(uploadCfg.filePath ?? '');

    const verifyConfig: FileActivateDiscoveryVerifyConfig = {
        scopeName,
        location: fileCfg.location ?? 'HYD',
        dataCenter: fileCfg.dataCenter ?? 'BLR',
        fileName,
    };

    const activatePage = new FileDiscoveryActivatePage(this.page);
    const discoveryName = await activatePage.verifyAndActivate(verifyConfig);
    this.sharedData.fileDiscoveryName = discoveryName;
    console.log(`[Step] File-based discovery activated. Name: ${discoveryName}`);
});

Then('the file-based discovery should be activated successfully', async function (this: CustomWorld) {
    // Verified inside verifyAndActivate() via "Status Updated Successfully" toaster
    console.log('[Step] File-based discovery activation confirmed.');
});

// ============================================================================
// WAIT FOR COMPLETION
// ============================================================================

/**
 * Poll like host-based launch: refresh run row until Status=completed and End Time=UTC (~15s between attempts).
 */
When('I wait for the file-based discovery to complete', async function (this: CustomWorld) {
    const launchPage = new FileDiscoveryLaunchPage(this.page);
    await launchPage.waitForDiscoveryComplete(15000, 60);
    await launchPage.verifyEndTimeAndStatus();
});

Then('the file-based discovery should be completed successfully', async function (this: CustomWorld) {
    console.log('[Step] File-based discovery completion confirmed (Status completed, End Time UTC).');
});

// ============================================================================
// DISCOVERY LOGS VERIFICATION
// ============================================================================

/**
 * Open the Discovery Logs modal, refresh, scroll-verify all visible log
 * sections for absence of [Error] / [ERROR] entries, then close the modal.
 */
When('I verify the file-based discovery logs', async function (this: CustomWorld) {
    const logsPage = new FileDiscoveryLogsPage(this.page);
    await logsPage.verifyDiscoveryLogs();
    console.log('[Step] File-based discovery logs verified â€” no errors found.');
});

Then('the file-based discovery logs should show no errors', async function (this: CustomWorld) {
    console.log('[Step] All file-based discovery log sections confirmed error-free.');
});

// ============================================================================
// COMPONENT DETAILS
// ============================================================================

/**
 * Click "Component Details", extract all CI rows where CI Type = "BusinessApplication",
 * and store their CI names in sharedData.fileDiscoveryBACINames.
 */
When('I view the component details for the file-based discovery', async function (this: CustomWorld) {
    const logsPage = new FileDiscoveryLogsPage(this.page);
    const ciNames = await logsPage.extractBusinessApplicationCINames();
    this.sharedData.fileDiscoveryBACINames = ciNames;
    console.log(`[Step] BusinessApplication CI names stored: [${ciNames.join(', ')}]`);
});

Then('the file-based discovery component details should be stored for future use', async function (this: CustomWorld) {
    const ciNames = this.sharedData.fileDiscoveryBACINames as string[] | undefined;
    if (!ciNames || ciNames.length === 0) {
        throw new Error('No BusinessApplication CIs found. Did the component details step run correctly?');
    }
    console.log(`[Step] ${ciNames.length} BusinessApplication CI name(s) available in sharedData: [${ciNames.join(', ')}]`);
    // Write debug snapshot
    writeSharedDataDebugFile(this.sharedData, 'fd_after-component-details');
});

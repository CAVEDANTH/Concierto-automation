/**
 * ============================================================================
 * MIGRATE SSP â€“ HOST-BASED DISCOVERY STEP DEFINITIONS
 * ============================================================================
 *
 * Steps for the complete SSP host-based discovery lifecycle:
 *   Create Discovery â†’ Activate â†’ Launch â†’ Wait for Completion â†’
 *   Verify Logs â†’ View Component Details
 *
 * Config: verticals/migrate/data/ssp/migrationPreparation.json
 *   basicDetails.ipAddress       â€“ location, dataCenter, discoveryDeploymentModel
 *   sourceAndTargetEnvironment   â€“ sourceEnvironment, targetEnvironment
 *   sourceVms.vms                â€“ IP addresses to select during launch
 *   credentials                  â€“ windowsCredentialName, linuxCredentialName
 *
 * sharedData keys consumed:
 *   migrationScopeName   â€“ set during IP scope creation step
 *
 * sharedData keys produced:
 *   hostDiscoveryName    â€“ auto-extracted from pre-filled input
 *   componentDetails     â€“ CI name/type/IP/OS array extracted from Component Details tab
 *   computerSystemDetails â€“ { ciName â†’ { cpuCount, memorySize, numberOfDisks, storageSize } }
 *   utilizationData       â€“ { ciName â†’ { cpuUtilization, memoryUtilization } }
 *   cmdbValidationResults â€“ string[] of CI names that passed CMDB validation
 *
 * @module steps/Migrate_SSPHostDiscoverySteps
 */

import * as fs from 'fs';
import * as path from 'path';
import { When, Then } from '../core/fixtures/fixtures';
import { CustomWorld } from '../core/fixtures/world';
import { Migrate_SSP_CreateDiscoveryPage } from '../pages/host-discovery/CreateDiscoveryPage';
import { Migrate_SSP_ActivateDiscoveryPage } from '../pages/host-discovery/ActivateDiscoveryPage';
import type { ActivateDiscoveryVerifyConfig } from '../pages/host-discovery/ActivateDiscoveryPage';
import { Migrate_SSP_LaunchProgressPage } from '../pages/host-discovery/LaunchProgressPage';
import type { LaunchProgressVerifyConfig } from '../pages/host-discovery/LaunchProgressPage';
import { Migrate_SSP_DiscoveryLogsPage } from '../pages/host-discovery/DiscoveryLogsPage';
import { getMigrationPreparationConfig } from '../utils/envUtils';
import { recordRunResult } from '../core/utils/runResults';

// ============================================================================
// SHARED DATA DEBUG DUMP
// ============================================================================

/**
 * Write sharedData to a JSON file for inspection.
 * Output: verticals/migrate/downloads/shared-data/sharedData_<timestamp>.json
 */
function writeSharedDataDebugFile(sharedData: Record<string, unknown>, label: string): void {
    try {
        // __dirname = .../migrate/steps/SSP  â†’  4 levels up = repo root
        const projectRoot = path.resolve(__dirname, '..', '..', '..', '..');
        const outDir = path.join(projectRoot, 'verticals', 'migrate', 'downloads', 'shared-data');
        fs.mkdirSync(outDir, { recursive: true });
        // Fixed filename â€” overwrites previous run so only the latest data is kept
        const file = path.join(outDir, `sharedData_${label}.json`);
        fs.writeFileSync(file, JSON.stringify(sharedData, null, 2), 'utf-8');
        console.log(`[SharedData] ðŸ“ Snapshot written â†’ ${file}`);
    } catch (err) {
        console.warn(`[SharedData] âš ï¸  Could not write debug file: ${err}`);
    }
}

/**
 * Regenerate uploads/FileBasedDiscovery/CA_Auto.csv from the host-discovery result so
 * the subsequent File-Based Discovery processes exactly the servers that were just found.
 *   - HostName / PrivateIP / ComputerCItype  ← component details (this run's CIs)
 *   - ProxyName                              ← the replication server created this run
 *   - all app-metadata columns (same for every row) ← data/ssp/assessment.json
 *     (create.ownerName, review.environmentName, create.applicationName,
 *      create.businessFunction, and the csvMetadata block)
 */
function writeFileBasedDiscoveryCsv(world: CustomWorld): void {
    const details = (world.sharedData.componentDetails as Array<{ ciName: string; ciType: string; ipAddress: string; osType: string }> | undefined) || [];
    if (!details.length) {
        console.warn('[CSV] componentDetails empty - skipping CA_Auto.csv regeneration.');
        return;
    }
    const root = path.resolve(__dirname, '..');
    let a: any = {};
    try { a = JSON.parse(fs.readFileSync(path.join(root, 'data', 'ssp', 'assessment.json'), 'utf8')); } catch { /* use blanks */ }
    const m = a.csvMetadata || {};
    const proxyName = (world.sharedData.replicationServerName as string | undefined) || '';

    // Columns shared by every row (from the Assessment tab / assessment.json)
    const shared = {
        Environment: a.review?.environmentName ?? '',
        Owner: a.create?.ownerName ?? '',
        Location: m.location ?? '',
        AppName: a.create?.applicationName ?? '',
        AppFunctionality: m.appFunctionality ?? '',
        AppID: m.appId ?? '',
        AppGroup: m.appGroup ?? '',
        AppCriticality: m.appCriticality ?? '',
        Datacenter: m.datacenter ?? '',
        BusinessUnit: m.businessUnit ?? '',
        BusinessService: m.businessService ?? '',
        BusinessFunction: a.create?.businessFunction ?? '',
    };
    const headers = ['HostName', 'PrivateIP', 'ComputerCItype', 'ProxyName', 'Environment', 'Owner', 'Location', 'AppName', 'AppFunctionality', 'AppID', 'AppGroup', 'AppCriticality', 'Datacenter', 'BusinessUnit', 'BusinessService', 'BusinessFunction'];
    const esc = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const rows = details.map((d) => [
        d.ciName,
        d.ipAddress,
        String(d.ciType || '').replace(/\s+/g, '') || 'ComputerSystem', // normalise "Computer System" -> "ComputerSystem"
        proxyName,
        shared.Environment, shared.Owner, shared.Location, shared.AppName, shared.AppFunctionality,
        shared.AppID, shared.AppGroup, shared.AppCriticality, shared.Datacenter, shared.BusinessUnit,
        shared.BusinessService, shared.BusinessFunction,
    ].map(esc).join(','));

    const out = path.join(root, 'uploads', 'FileBasedDiscovery', 'CA_Auto.csv');
    fs.writeFileSync(out, [headers.join(','), ...rows].join('\n') + '\n', 'utf8');
    console.log(`[CSV] Regenerated ${path.relative(root, out)} with ${details.length} server row(s) (proxy: "${proxyName}").`);
}

// ============================================================================
// CREATE DISCOVERY
// ============================================================================

/**
 * Navigate to Add Discovery from Cloud Ignite, search + select the IP scope,
 * then save. Field/IP verification happens on the Activate Discovery page.
 */
When('I create the host-based discovery from the IP scope', async function (this: CustomWorld) {
    const scopeName = this.sharedData.migrationScopeName as string | undefined;
    if (!scopeName) {
        throw new Error('sharedData.migrationScopeName not set. Run the IP scope creation step first.');
    }

    const createPage = new Migrate_SSP_CreateDiscoveryPage(this.page);
    await createPage.completeCreateDiscovery(scopeName);
    console.log(`[Step] Discovery created for scope: ${scopeName}`);
});

Then('the host-based discovery should be created successfully', async function (this: CustomWorld) {
    // "Discovery created successfully" toaster is verified inside completeCreateDiscovery().
    // Discovery name is extracted on the Activate page in the next step.
    console.log('[Step] Discovery created successfully (toaster confirmed in page method).');
});

// ============================================================================
// ACTIVATE DISCOVERY
// ============================================================================

/**
 * On the Activate Discovery page: verify all detail fields as plain text,
 * extract and store the discovery name, verify IP addresses in the table,
 * then change Status: Draft â†’ Active â†’ Save.
 */
When('I activate the host-based discovery', async function (this: CustomWorld) {
    const cfg = getMigrationPreparationConfig(this);

    const ipCfg = (cfg.basicDetails as Record<string, unknown>)?.ipAddress as Record<string, string> | undefined;
    const stCfg = cfg.sourceAndTargetEnvironment as Record<string, string> | undefined;
    const vmsCfg = cfg.sourceVms as { vms: Array<Record<string, string>> } | undefined;

    if (!ipCfg || !stCfg || !vmsCfg) {
        throw new Error('migrationPreparation.json must have basicDetails.ipAddress, sourceAndTargetEnvironment, and sourceVms.');
    }

    const scopeName = this.sharedData.migrationScopeName as string | undefined;
    if (!scopeName) {
        throw new Error('sharedData.migrationScopeName not set.');
    }

    const ipAddresses = vmsCfg.vms.map((vm) => vm.privateIpAddress ?? vm.ipAddress ?? '').filter(Boolean);

    const verifyConfig: ActivateDiscoveryVerifyConfig = {
        scopeName,
        location: ipCfg.location ?? 'HYD',
        dataCenter: ipCfg.dataCenter ?? 'BLR',
        sourceEnvironment: stCfg.sourceEnvironment ?? 'VMware vCenter',
        targetEnvironment: stCfg.targetEnvironment ?? 'AWS',
        discoveryMethod: 'IP Addresses',
        deploymentModel: ipCfg.discoveryDeploymentModel ?? 'Local',
        ipAddresses,
    };

    const activatePage = new Migrate_SSP_ActivateDiscoveryPage(this.page);
    const discoveryName = await activatePage.verifyAndActivateDiscovery(verifyConfig);
    this.sharedData.hostDiscoveryName = discoveryName;
    console.log(`[Step] Discovery activated. Name: ${discoveryName}`);
});

Then('the host-based discovery should be activated successfully', async function (this: CustomWorld) {
    // Verified inside activateDiscovery() via the "Status Updated Successfully" toaster.
    console.log('[Step] Discovery activation confirmed.');
});

// ============================================================================
// LAUNCH DISCOVERY
// ============================================================================

/**
 * Select all IPs from the scope config in the server selection modal,
 * submit, confirm the confirmation dialog, and wait for the loader.
 */
When('I launch the host-based discovery with servers from config', async function (this: CustomWorld) {
    const cfg = getMigrationPreparationConfig(this);
    const vmsCfg = cfg.sourceVms as { vms: Array<Record<string, string>> } | undefined;
    if (!vmsCfg) {
        throw new Error('migrationPreparation.json must have sourceVms.vms.');
    }
    const ipAddresses = vmsCfg.vms.map((vm) => vm.privateIpAddress ?? vm.ipAddress ?? '').filter(Boolean);

    const launchPage = new Migrate_SSP_LaunchProgressPage(this.page);
    await launchPage.launchDiscovery(ipAddresses);
    console.log(`[Step] Discovery launched with IPs: ${ipAddresses.join(', ')}`);
});

// ============================================================================
// WAIT FOR COMPLETION
// ============================================================================

/**
 * Poll by refreshing the run row until Status shows completed and End Time shows UTC (~15s between attempts).
 */
When('I wait for the host-based discovery to complete', async function (this: CustomWorld) {
    const cfg = getMigrationPreparationConfig(this);
    const vmsCfg = cfg.sourceVms as { vms: Array<Record<string, string>> } | undefined;
    const ipAddresses = vmsCfg?.vms.map((vm) => vm.privateIpAddress ?? vm.ipAddress ?? '').filter(Boolean) ?? [];

    const launchPage = new Migrate_SSP_LaunchProgressPage(this.page);
    await launchPage.waitForDiscoveryComplete(15000, 60);

    // Post-completion assertions
    const credCfg = cfg.credentials as Record<string, string> | undefined;
    const scopeName = this.sharedData.migrationScopeName as string | undefined;

    if (scopeName && credCfg) {
        const verifyConfig: LaunchProgressVerifyConfig = {
            ipAddresses,
            scopeName,
            // Use the credential names EXACTLY as written in the config (they must match the app
            // verbatim). Do NOT rewrite the tenant prefix — applyTenantScopedPrefix turned
            // "CRD_TRNZ_..." into "CRD_TRIA_..." (derived from TENANT_NAME), which never matches.
            windowsCredential: (credCfg.windowsCredentialName ?? '').trim(),
            linuxCredential: (credCfg.linuxCredentialName ?? '').trim(),
        };
        await launchPage.verifyCompletionDetails(verifyConfig);
    }
});

Then('the host-based discovery should be completed successfully', async function (this: CustomWorld) {
    console.log('[Step] Discovery completion confirmed (Status completed, End Time UTC, server count n/n).');
});

// ============================================================================
// DISCOVERY LOGS VERIFICATION
// ============================================================================

/**
 * Open the Discovery Logs modal, refresh, then scroll-verify each log section
 * (Discovery Engine â†’ L1 â†’ Windows â†’ Linux) for absence of error entries.
 */
When('I verify the host-based discovery logs', async function (this: CustomWorld) {
    const cfg = getMigrationPreparationConfig(this);
    const vmsCfg = cfg.sourceVms as { vms: Array<Record<string, string>> } | undefined;

    // Determine which OS types are present in the scope
    const vms = vmsCfg?.vms ?? [];
    const hasWindows = vms.some((vm) => (vm.osType ?? '').toLowerCase() === 'windows');
    const hasLinux = vms.some((vm) => (vm.osType ?? '').toLowerCase() === 'linux');

    const logsPage = new Migrate_SSP_DiscoveryLogsPage(this.page);
    await logsPage.verifyDiscoveryLogs(hasWindows, hasLinux);
    console.log(`[Step] Discovery logs verified. Windows: ${hasWindows}, Linux: ${hasLinux}`);
});

Then('the host-based discovery logs should show no errors', async function (this: CustomWorld) {
    console.log('[Step] All discovery log sections confirmed error-free.');
});

// ============================================================================
// COMPONENT DETAILS
// ============================================================================

/**
 * Click "Component Details", extract all CI rows (name, type, IP, OS),
 * and store them in sharedData.componentDetails for future steps.
 */
When('I view the component details for the host-based discovery', async function (this: CustomWorld) {
    const logsPage = new Migrate_SSP_DiscoveryLogsPage(this.page);
    const details = await logsPage.extractComponentDetails();
    this.sharedData.componentDetails = details;
    console.log(`[Step] Component details stored: ${details.length} CI(s).`);
    details.forEach((d, i) => {
        console.log(`   ${i + 1}. ${d.ciName} | ${d.ciType} | ${d.ipAddress} | ${d.osType}`);
    });
    // Write snapshot so you can inspect what was extracted
    writeSharedDataDebugFile(this.sharedData, 'after-component-details');
    // Regenerate the File-Based Discovery input CSV from this run's servers + assessment metadata
    writeFileBasedDiscoveryCsv(this);
    // Record for the post-run PDF report
    recordRunResult('discovery', {
        completed: true,
        count: details.length,
        servers: details.map((d) => ({ hostName: d.ciName, ip: d.ipAddress, ciType: d.ciType, osType: d.osType })),
    });
});

Then('the component details should be stored for future use', async function (this: CustomWorld) {
        //Delay for 5 seconds to allow data population
        await this.page.waitForTimeout(5000);

    const details = this.sharedData.componentDetails as unknown[] | undefined;
    if (!details || details.length === 0) {
        throw new Error('No component details found. Did the extraction step run correctly?');
    }
    console.log(`[Step] ${details.length} component detail(s) available in sharedData for future steps.`);
});

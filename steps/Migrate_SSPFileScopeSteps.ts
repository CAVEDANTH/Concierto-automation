/**
 * ============================================================================
 * MIGRATE SSP – FILE SCOPE STEP DEFINITIONS
 * ============================================================================
 *
 * Steps for creating a File Inventory migration scope (SSP).
 * Flow: Login → Basic Details → Source & Target Env → Upload File → Notify Team
 *
 * Config: verticals/migrate/data/ssp/migrationPreparation.json
 *   basicDetails.fileScope         – Basic Details form values
 *   fileScopeSourceAndTarget       – Env, account, region values
 *   fileScopeUpload                – uploadOption, filePath, transformationMapping*
 * Account IDs: verticals/migrate/.env.SSP
 *   FILE_SOURCE_ACCOUNT_ID, FILE_TARGET_ACCOUNT_ID
 *
 * @module steps/Migrate_SSPFileScopeSteps
 */

import { Given, When, Then } from '../core/fixtures/fixtures';
import { CustomWorld } from '../core/fixtures/world';
import { Migrate_SSP_BasicDetailsPage } from '../pages/migration-preparation/BasicDetailsPage';
import type { BasicDetailsCloudConfig } from '../pages/migration-preparation/BasicDetailsPage';
import { Migrate_SSP_FileScopeSourceAndTargetPage } from '../pages/migration-preparation/SourceAndTargetEnvironmentPage';
import type { FileScopeSourceTargetConfig } from '../pages/migration-preparation/SourceAndTargetEnvironmentPage';
import { Migrate_SSP_UploadFilePage } from '../pages/migration-preparation/UploadFilePage';
import type { UploadFileConfig } from '../pages/migration-preparation/UploadFilePage';
import { getMigrationPreparationConfig, generateUniqueName, getCurrentEnv } from '../utils/envUtils';
import { EnvLoader } from '../lib/env/EnvLoader';

// ============================================================================
// HELPER – load account IDs from .env.SSP
// ============================================================================

function getFileAccountIds(): { targetAccountId: string; sourceAccountId: string } {
    EnvLoader.load('migrate', getCurrentEnv());
    const targetAccountId = EnvLoader.get('FILE_TARGET_ACCOUNT_ID') ?? '';
    const sourceAccountId = EnvLoader.get('FILE_SOURCE_ACCOUNT_ID') ?? '';
    return { targetAccountId, sourceAccountId };
}

// ============================================================================
// BASIC DETAILS – FILE SCOPE
// ============================================================================

When('I fill and save file scope basic details from config', async function (this: CustomWorld) {
    const config = getMigrationPreparationConfig(this);
    const basicDetails = config?.basicDetails as Record<string, unknown> | undefined;
    const fileCfg = basicDetails?.fileScope as Record<string, string> | undefined;
    if (!fileCfg) {
        throw new Error('migrationPreparation.json must have basicDetails.fileScope');
    }

    const prefix = fileCfg.scopeNamePrefix ?? 'FileScope';
    const scopeName = generateUniqueName(prefix);

    const formConfig: BasicDetailsCloudConfig = {
        discoverySourceType: fileCfg.discoverySourceType ?? 'File Inventory',
        scopeName,
        migrationLeadName: fileCfg.migrationLeadName ?? 'deepak',
        migrationLeadEmail: fileCfg.migrationLeadEmail ?? 'deepak.nagda@trianz.com',
        description: fileCfg.description ?? 'Creating the file based scope',
        location: fileCfg.location ?? 'HYD',
        dataCenter: fileCfg.dataCenter ?? 'BLR',
    };

    const basicPage = new Migrate_SSP_BasicDetailsPage(this.page);
    await basicPage.fillAndSaveBasicDetailsFileInventory(formConfig);

    // Store scope name for subsequent steps
    this.sharedData.migrationScopeName = scopeName;
});

// ============================================================================
// SOURCE AND TARGET ENVIRONMENT – FILE SCOPE
// ============================================================================

When('I fill and save file scope source and target environment from config',
    async function (this: CustomWorld) {
        const config = getMigrationPreparationConfig(this);
        const stConfig = config?.fileScopeSourceAndTarget as Record<string, string> | undefined;
        if (!stConfig) {
            throw new Error('migrationPreparation.json must have fileScopeSourceAndTarget');
        }

        const { targetAccountId } = getFileAccountIds();
        const scopeName = this.sharedData.migrationScopeName as string | undefined;

        const formConfig: FileScopeSourceTargetConfig = {
            sourceEnvironment: stConfig.sourceEnvironment ?? 'VMware vCenter',
            sourceHostName: stConfig.sourceHostName ?? 'Host',
            targetEnvironment: stConfig.targetEnvironment ?? 'AWS',
            targetAccountName: stConfig.targetAccountName ?? 'awstarget',
            targetRegion: stConfig.targetRegion ?? 'us-east-1',
            // VMware vCenter source has no Account ID card – omit expectedSourceAccountId
            expectedTargetAccountId: targetAccountId || undefined,
        };

        const stPage = new Migrate_SSP_FileScopeSourceAndTargetPage(this.page);
        await stPage.fillAndSaveFileScopeSourceAndTarget(formConfig, scopeName);
    }
);

Then('the file scope source and target environment should be saved successfully',
    async function (this: CustomWorld) {
        const stPage = new Migrate_SSP_FileScopeSourceAndTargetPage(this.page);
        await stPage.waitForLoader();
    }
);

// ============================================================================
// UPLOAD FILE – FILE SCOPE
// ============================================================================

When('I complete the file scope upload step from config', async function (this: CustomWorld) {
    const config = getMigrationPreparationConfig(this);
    const uploadCfg = config?.fileScopeUpload as Record<string, string> | undefined;
    if (!uploadCfg) {
        throw new Error('migrationPreparation.json must have fileScopeUpload');
    }

    const formConfig: UploadFileConfig = {
        uploadOption: uploadCfg.uploadOption ?? 'Other Files',
        filePath: uploadCfg.filePath ?? 'verticals/migrate/uploads/FileBasedDiscovery/trz_sspqafile.csv',
        transformationMappingSearchTerm: uploadCfg.transformationMappingSearchTerm ?? 'business_mapping',
        transformationMappingName: uploadCfg.transformationMappingName ?? 'business_mapping',
    };

    const uploadPage = new Migrate_SSP_UploadFilePage(this.page);
    await uploadPage.completeUploadFileStep(formConfig);
});

Then('the file scope upload and transformation mapping should be completed successfully',
    async function (this: CustomWorld) {
        const uploadPage = new Migrate_SSP_UploadFilePage(this.page);
        await uploadPage.waitForLoader();
    }
);

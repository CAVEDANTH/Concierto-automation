/**
 * ============================================================================
 * MIGRATE ENV UTILS - VERTICAL-SCOPED ONLY
 * ============================================================================
 *
 * Current environment and env-specific config loading for the migrate vertical.
 * Other verticals are not affected; do not use these in manage/modernize.
 *
 * @module verticals/migrate/utils/envUtils
 */

import { CustomWorld } from '../core/fixtures/world';
import { EnvLoader } from '../lib/env/EnvLoader';

/**
 * Returns the current test environment (e.g. smbpp, amp).
 * Single source of truth for env in migrate vertical only.
 *
 * @param defaultEnv - Default when ENV and TEST_ENV are unset (default: 'ssp' — the only env)
 * @returns Lowercase environment name
 */
export function getCurrentEnv(defaultEnv: string = 'ssp'): string {
    const env = process.env.ENV || process.env.TEST_ENV || defaultEnv;
    return (typeof env === 'string' ? env : String(env)).toLowerCase();
}

/**
 * Tenant name from .env.{ENV} (TENANT_NAME). Used for tenant selection and CAB approver realm.
 */
export function getTenantNameFromEnv(): string {
    const env = getCurrentEnv();
    EnvLoader.load('migrate', env);
    const tenant = EnvLoader.get('TENANT_NAME') || process.env.TENANT_NAME;
    if (!tenant || typeof tenant !== 'string' || !tenant.trim()) {
        throw new Error(
            `TENANT_NAME not set. Add TENANT_NAME to verticals/migrate/.env.${env} (e.g. Golf6 for smbpp, Golf5 for amp).`
        );
    }
    return tenant.trim();
}

/**
 * Tenant code derived from TENANT_NAME.
 * Rule: first 4 alphanumeric characters, uppercased.
 * Example: AutomationTesting -> AUTO, Golf6 -> GOLF.
 */
export function getTenantCodeFromEnv(): string {
    const tenant = getTenantNameFromEnv();
    const code = tenant.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
    if (!code) {
        throw new Error(`Unable to derive tenant code from TENANT_NAME="${tenant}".`);
    }
    return code;
}

/** Build tenant-scoped prefixes like PS_AUTO_ or CRD_AUTO_. */
export function getTenantScopedPrefix(prefixType: 'PS' | 'CRD'): string {
    return `${prefixType}_${getTenantCodeFromEnv()}_`;
}

/**
 * Rewrites names that already carry a tenant-coded prefix to the current tenant code.
 * Example: PS_TRNZ_validationserv -> PS_AUTO_validationserv (when TENANT_NAME=AutomationTesting).
 */
export function applyTenantScopedPrefix(value: string, prefixType: 'PS' | 'CRD'): string {
    const input = (value ?? '').trim();
    if (!input) return input;
    const pattern = new RegExp(`^${prefixType}_[A-Z0-9]{4}_`, 'i');
    if (!pattern.test(input)) return input;
    return input.replace(pattern, getTenantScopedPrefix(prefixType));
}

/**
 * Loads config for the current environment from migrate data.
 * Path: data/{env}/config.json (e.g. data/smbpp/config.json). No fallback; each env must have its own folder.
 *
 * @param world - CustomWorld (has dataManager with migrate base path when project is migrate)
 * @returns Config object (tenantname, urlConfig, etc.)
 */
export function getConfig(world: CustomWorld): any {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/config.json`);
}

/**
 * Proxy static data shape (per-env). Dynamic fields (name, socksPort) are generated at runtime.
 */
export interface ProxyStaticData {
    ipAddress: string;
    username: string;
    sshKeyFilePath: string;
    sshPort: string;
}

/**
 * Loads proxy static data for the current environment.
 * Path: data/{env}/proxy.json (e.g. data/smbpp/proxy.json). No fallback; each env must have its own folder.
 *
 * @param world - CustomWorld
 * @returns Proxy static data (ipAddress, username, sshKeyFilePath, sshPort)
 */
export function getProxyConfig(world: CustomWorld): ProxyStaticData {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/proxy.json`) as ProxyStaticData;
}

// ==================== Scope ====================

export interface ScopeStaticData {
    description: string;
    ipAddresses: string;
}

export function getScopeConfig(world: CustomWorld): ScopeStaticData {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/scope.json`) as ScopeStaticData;
}

// ==================== Credentials ====================

export interface CredentialsStaticData {
    ssh: { username: string; sshKeyFilePath: string };
    windows: { username: string; password: string };
}

export function getCredentialsConfig(world: CustomWorld): CredentialsStaticData {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/credentials.json`) as CredentialsStaticData;
}

// ==================== File-based discovery ====================

export interface FileBasedStaticData {
    dataSourceFilePath: string;
}

export function getFileBasedConfig(world: CustomWorld): FileBasedStaticData {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/fileBased.json`) as FileBasedStaticData;
}

// ==================== RVTools discovery ====================

export interface RvtoolsStaticData {
    filePath: string;
}

export function getRvtoolsConfig(world: CustomWorld): RvtoolsStaticData {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/rvtools.json`) as RvtoolsStaticData;
}

// ==================== RVTool Multi App discovery ====================

export interface RvToolMultiAppStaticData {
    filePath: string;
}

export function getRvToolMultiAppConfig(world: CustomWorld): RvToolMultiAppStaticData {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/rvToolMultiApp.json`) as RvToolMultiAppStaticData;
}

// ==================== Assessment ====================

export interface AssessmentStaticData {
    namePrefix: string;
    assessmentNamePrefix?: string;
    assessmentType: string;
    offlineAssessment: string;
    create?: {
        /** Discovery name to search for in Discovery Lookup (fill in config; e.g. discovery name or DIS_GOLF_MyDiscovery). */
        discoveryName?: string;
        /** Scope name for file-based discovery (e.g. FileScope_20260224). */
        scopeName?: string;
        /** Business application name to search for in Business Applications Lookup (e.g. cqm-Test). */
        businessApplicationName?: string;
        applicationName?: string;
        /** Discovery name for Infra assessment with RVTools (e.g. DIS_GOLF_RVToolDiscovery_mlq). */
        infraRvToolDiscoveryName?: string;
        /** Discovery name for Infra assessment with host-based IPs (e.g. DIS_GOLF_HostDiscovery_xxx). */
        infraHostDiscoveryName?: string;
        /** Owner name to select in dropdown (e.g. Trianz). */
        ownerName: string;
        /** Business function to select in dropdown (e.g. Engineering). */
        businessFunction: string;
        /** Interval in ms to click refresh while waiting for status Completed (e.g. 10000). */
        statusRefreshIntervalMs: number;
    };
    cloud: {
        provider: string;
        providerLabel: string;
        region: string;
        instanceType: string;
        reservedInstance: boolean;
        reservedInstanceOption: string;
        threeYearPlan: boolean;
        includeEbsLabel: string;
    };
    review: {
        /** Assessment name to select when running Review Assessment only (e.g. ASSMNT_GOLF_TestAssessment001). Fill in config. */
        assessmentName?: string;
        /** User dropdown button text for logout (e.g. "user Deepak"). */
        userDropdownName?: string;
        /** Questionnaire file path to upload. */
        questionnaireFilePath?: string;
        /** Application name to select in the Major Dependencies / Recommendations dropdown. */
        applicationName?: string;
        /** Environment name to select after picking the application (e.g. 'AWS'). */
        environmentName?: string;
        /** CSV file name to upload on the Consumption Based Analysis page (inside uploads/ConsumptionBasedAnalysis/). */
        consumptionCsvFileName?: string;
        /** CAB Approver name. */
        approverName?: string;
        /** Overrides for cloud settings in Review Assessment */
        cloud?: {
            provider: string;
            region: string;
            instanceType: string;
            reservedInstance: boolean;
            reservedInstanceOption: string;
            threeYearPlan: boolean;
            includeEbs: boolean;
        };
    };
    timeouts: {
        discoveryTableWaitMs: number;
        discoveredITEstateSectionWaitMs: number;
        statusCompletionMaxMs: number;
        submitEmailActiveWaitMs: number;
    };
    /** Migration Wave Plan (SSP Mobilize → Create Migration Plan). */
    wavePlan?: {
        /** Plan description text (e.g. "Creating the migrate wave"). */
        description?: string;
    };
    /** Build Migrate Waves: description and AWS Lookup row (cell name, e.g. HotfixVerification1). */
    buildMigrateWaves?: {
        description?: string;
        awsLookupRowName?: string;
    };
    /** Landing Zone (use existing): name and template name for Define Landing Zones page. */
    landingZone?: {
        landingZoneName: string;
        templateName: string;
    };
    /** Automated Move Groups: prefix for move group name, volume type, credentials, proxy. */
    moveGroup?: {
        moveGroupNamePrefix?: string;
        volumeType?: string;
        windowsCredentialName?: string;
        linuxCredentialName?: string;
        proxy?: string;
        stagingServerName?: string;
        diskType?: string;
        /** SSP Move Group VM table — Windows License Type cascade (optional; page has defaults). */
        windowsLicenseTypeLevel1?: string;
        windowsLicenseTypeLevel2?: string;
        windowsLicenseTypeLevel3?: string;
    };
}

export function getAssessmentConfig(world: CustomWorld): AssessmentStaticData {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/assessment.json`) as AssessmentStaticData;
}

// ==================== RVTool Infra Assessment (all-in-one config) ====================

export interface RVToolAssessmentConfig {
    scope: {
        basicDetails: {
            discoverySourceType: string;
            scopeNamePrefix: string;
            migrationLeadName: string;
            migrationLeadEmail: string;
            description: string;
            location: string;
            dataCenter: string;
        };
        sourceAndTarget: {
            sourceEnvironment: string;
            hostName: string;
            targetEnvironment: string;
            accountName: string;
            targetAwsRegion: string;
        };
        upload: {
            uploadOption: string;
            filePath: string;
        };
        notifyTeam: {
            teamMemberName: string;
        };
    };
    assessment: {
        namePrefix: string;
        statusRefreshIntervalMs: number;
        approverName: string;
        cloud: {
            provider: string;
            region: string;
            instanceType: string;
            reservedInstance: boolean;
            reservedInstanceOption: string;
            threeYearPlan: boolean;
            includeEbs: boolean;
        };
    };
    timeouts: {
        statusCompletionMaxMs: number;
        submitEmailActiveWaitMs: number;
    };
    landingZone: {
        landingZoneName: string;
        templateName: string;
    };
    moveGroup: {
        stagingServerName: string;
        diskType: string;
        windowsCredentialName: string;
        linuxCredentialName: string;
        vms: Array<{ osType: string; privateIpAddress: string }>;
        windowsLicenseTypeLevel1?: string;
        windowsLicenseTypeLevel2?: string;
        windowsLicenseTypeLevel3?: string;
    };
}

export function getRVToolAssessmentConfig(world: CustomWorld): RVToolAssessmentConfig {
    const env = getCurrentEnv();
    return world.dataManager.loadStaticData(`${env}/rvToolAssessment.json`) as RVToolAssessmentConfig;
}

/** SSP Migration Preparation config (data/ssp/migrationPreparation.json). */
export function getMigrationPreparationConfig(world: CustomWorld): Record<string, unknown> {
    return (world.dataManager.loadStaticData('ssp/migrationPreparation.json') as Record<string, unknown>) || {};
}

/** SSP Discovery form config (data/ssp/discovery.json). */
export function getSSPDiscoveryConfig(world: CustomWorld): Record<string, unknown> {
    return (world.dataManager.loadStaticData('ssp/discovery.json') as Record<string, unknown>) || {};
}

/**
 * Generate a unique name by appending a YYYYMMDD_HHmmss timestamp to a prefix.
 * Ensures each run produces a distinct name without randomness.
 *
 * Example: generateUniqueName('CloudScope') → 'CloudScope_20260222_143022'
 *
 * @param prefix - Base name prefix (e.g. 'CloudScope', 'IPBasedScope')
 * @returns Prefixed name with date-time suffix
 */
export function generateUniqueName(prefix: string): string {
    // Keep the suffix COMPACT. The app derives much longer composite identifiers
    // from the scope name (e.g. Run ID "MCS_<hash>_SS_DIS_<name>_<appTimestamp>")
    // and stores CI keys in a varchar(60) column. A long name here overflows that
    // column during discovery CI insert ("value too long for type character
    // varying(60)"). Dropping the year keeps names unique (per run) but short.
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const suffix = `${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`; // MMDDHHmmss
    // RUN_INDEX disambiguates parallel runners that start in the same second
    // (container-per-run / load testing). Kept short to stay under the varchar(60) limit.
    const idx = process.env.RUN_INDEX ? `${process.env.RUN_INDEX}_` : '';
    return `${prefix}_${idx}${suffix}`;
}


/**
 * Application BASE_URL from env file (.env.smbpp, .env.amp) or config.
 * Use this when navigating to the main app (e.g. after CAB logout).
 *
 * @param world - CustomWorld (has dataManager for migrate)
 * @returns Base URL without path (e.g. https://smbpp.cmigrate.com)
 */
export function getAppBaseUrl(world: CustomWorld): string {
    const env = getCurrentEnv();
    EnvLoader.load('migrate', env);
    const baseUrlFromEnv = EnvLoader.get('BASE_URL') || process.env.BASE_URL;
    if (baseUrlFromEnv && typeof baseUrlFromEnv === 'string' && baseUrlFromEnv.startsWith('http')) {
        try {
            const u = new URL(baseUrlFromEnv);
            return u.origin;
        } catch {
            return baseUrlFromEnv.replace(/\/+$/, '');
        }
    }
    const config = getConfig(world);
    const conciertoUrl = config?.urlConfig?.concierto;
    if (conciertoUrl && typeof conciertoUrl === 'string' && conciertoUrl.startsWith('http')) {
        try {
            const u = new URL(conciertoUrl);
            return u.origin;
        } catch {
            // fall through
        }
    }
    throw new Error(
        `Application BASE_URL not set. Add BASE_URL in verticals/migrate/.env.${env} or urlConfig.concierto in verticals/migrate/data/${env}/config.json`
    );
}

/**
 * Base URL for CAB approver login (same host as Concierto, realm Golf6).
 * Used to build login URL: baseUrl + '/login?realm=Golf6'
 *
 * @param world - CustomWorld (has dataManager with migrate base path when project is migrate)
 * @returns Base URL without path (e.g. https://smbpp.cmigrate.com)
 */
export function getCABApproverBaseUrl(world: CustomWorld): string {
    const config = getConfig(world);
    const conciertoUrl = config?.urlConfig?.concierto;
    if (conciertoUrl && typeof conciertoUrl === 'string' && conciertoUrl.startsWith('http')) {
        try {
            const u = new URL(conciertoUrl);
            return u.origin;
        } catch {
            // fall through
        }
    }
    const env = getCurrentEnv();
    EnvLoader.load('migrate', env);
    const baseUrl = EnvLoader.get('BASE_URL');
    if (baseUrl && typeof baseUrl === 'string' && baseUrl.startsWith('http')) {
        try {
            const u = new URL(baseUrl);
            return u.origin;
        } catch {
            return baseUrl.replace(/\/+$/, '');
        }
    }
    throw new Error(
        `CAB approver base URL not set. Add urlConfig.concierto in verticals/migrate/data/${env}/config.json or BASE_URL in .env.${env}`
    );
}

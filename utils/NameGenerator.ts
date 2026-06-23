/**
 * ============================================================================
 * MIGRATE NAME GENERATOR
 * ============================================================================
 *
 * Generates unique names and ports for Discover IT Estate entities (proxy, scope,
 * credential, profile, discovery, datasource) to avoid collisions across runs.
 *
 * @module verticals/migrate/utils/NameGenerator
 */

/**
 * Generate a unique proxy name (e.g. Proxy_1738234567_abc123).
 */
export function generateProxyName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RS_${ts}_${rnd}`;
}

/**
 * Generate a unique scope name (e.g. Scope_1738234567_abc123).
 */
export function generateScopeName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `MS_${ts}_${rnd}`;
}

/**
 * Generate a unique credential name (e.g. Credential_1738234567_abc123).
 */
export function generateCredentialName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `Cred_${ts}_${rnd}`;
}

/**
 * Generate a unique profile name (e.g. Profile_1738234567_abc123).
 */
export function generateProfileName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `Profile_${ts}_${rnd}`;
}

/**
 * Generate a unique discovery name (e.g. Discovery_1738234567_abc123).
 */
export function generateDiscoveryName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `Discovery_${ts}_${rnd}`;
}

/**
 * Generate a unique data source name (e.g. DataSource_1738234567_abc123).
 */
export function generateDataSourceName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `DataSource_${ts}_${rnd}`;
}

/**
 * Generate a unique file scope name (e.g. FileScope_1738234567_abc123).
 */
export function generateFileScopeName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `FileScope_${ts}_${rnd}`;
}

/**
 * Generate a unique file profile name (e.g. FileProfile_1738234567_abc123).
 */
export function generateFileProfileName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `FileProfile_${ts}_${rnd}`;
}

/**
 * Generate a unique file discovery name (e.g. FileDiscovery_1738234567_abc123).
 */
export function generateFileDiscoveryName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `FileDiscovery_${ts}_${rnd}`;
}

/**
 * Generate a unique 4-digit port in the 9xxx range for SOCKS/SSH (avoids common ports).
 */
export function generateUniquePort(): string {
    // 9000-9999 to avoid 22, 80, 443, 1080, etc.
    const port = 9000 + Math.floor(Math.random() * 1000);
    return String(port);
}

// ==================== RVTools Discovery ====================

/**
 * Generate a unique RVTools data source name (e.g. RVToolsDataSource_m5x2_abc123).
 */
export function generateRVToolsDataSourceName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RVToolsDataSource_${ts}_${rnd}`;
}

/**
 * Generate a unique RVTools scope name (e.g. RVToolScope_m5x2_abc123).
 */
export function generateRVToolsScopeName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RVToolScope_${ts}_${rnd}`;
}

/**
 * Generate a unique RVTools profile name (e.g. RVToolProfile_m5x2_abc123).
 */
export function generateRVToolsProfileName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RVToolProfile_${ts}_${rnd}`;
}

/**
 * Generate a unique RVTools discovery name (e.g. RVToolDiscovery_m5x2_abc123).
 */
export function generateRVToolsDiscoveryName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RVToolDiscovery_${ts}_${rnd}`;
}

/**
 * Generate a unique customer name for RVTools data source (e.g. TempCustomer_m5x2_abc123).
 */
export function generateRVToolsCustomerName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 6);
    return `TempCustomer_${ts}_${rnd}`;
}

// ==================== RVTool Multi App Discovery (file-based flow) ====================

/**
 * Generate a unique RVTool Multi App data source name (e.g. RVToolMultiAppDataSource_m5x2_abc123).
 */
export function generateRVToolMultiAppDataSourceName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RVToolMultiAppDataSource_${ts}_${rnd}`;
}

/**
 * Generate a unique RVTool Multi App scope name (e.g. RVToolMultiAppScope_m5x2_abc123).
 */
export function generateRVToolMultiAppScopeName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RVToolMultiAppScope_${ts}_${rnd}`;
}

/**
 * Generate a unique RVTool Multi App profile name (e.g. RVToolMultiAppProfile_m5x2_abc123).
 */
export function generateRVToolMultiAppProfileName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RVToolMultiAppProfile_${ts}_${rnd}`;
}

/**
 * Generate a unique RVTool Multi App discovery name (e.g. RVToolMultiAppDiscovery_m5x2_abc123).
 */
export function generateRVToolMultiAppDiscoveryName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `RVToolMultiAppDiscovery_${ts}_${rnd}`;
}

// ==================== Cloud Discovery (AWS) ====================

/**
 * Generate a unique Cloud data source name (e.g. CloudDataSource_m5x2_abc123).
 */
export function generateCloudDataSourceName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `CloudDataSource_${ts}_${rnd}`;
}

/**
 * Generate a unique Cloud scope name (e.g. CloudScope_m5x2_abc123).
 */
export function generateCloudScopeName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `CloudScope_${ts}_${rnd}`;
}

/**
 * Generate a unique Cloud profile name (e.g. CloudProfile_m5x2_abc123).
 */
export function generateCloudProfileName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `CloudProfile_${ts}_${rnd}`;
}

/**
 * Generate a unique Cloud discovery name (e.g. CloudDiscovery_m5x2_abc123).
 */
export function generateCloudDiscoveryName(): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `CloudDiscovery_${ts}_${rnd}`;
}

// ==================== Landing Zone ====================

/**
 * Generate a short unique text for landing zone / template (e.g. 997273_421).
 * Use for landing zone name, cost center, template name, keypair, etc.
 */
export function generateLandingZoneUniqueShort(): string {
    const timeStr = Date.now().toString().slice(-6);
    const idStr = String(Math.floor(100 + Math.random() * 900));
    return `${timeStr}_${idStr}`;
}

/**
 * Generate a unique move group name with a given prefix (e.g. MG_GOLF_1738234567_abc123).
 */
export function generateMoveGroupName(prefix: string): string {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    const p = prefix.replace(/_$/, '');
    return `${p}_${ts}_${rnd}`;
}

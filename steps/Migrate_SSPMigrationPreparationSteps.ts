/**
 * ============================================================================
 * MIGRATE SSP – MIGRATION PREPARATION STEP DEFINITIONS
 * ============================================================================
 *
 * Steps for creating migration scope (Basic Details and subsequent steps).
 * Config from verticals/migrate/data/ssp/migrationPreparation.json.
 * Account IDs: verticals/migrate/.env.SSP
 *   IP_TARGET_ACCOUNT_ID – target account asserted on the Target Environment card
 * Tagged @2.0.
 *
 * @module steps/Migrate_SSPMigrationPreparationSteps
 */

import { Given, When, Then } from '../core/fixtures/fixtures';
import { CustomWorld } from '../core/fixtures/world';
import { Migrate_SSP_BasicDetailsPage } from '../pages/migration-preparation/BasicDetailsPage';
import type { BasicDetailsConfig } from '../pages/migration-preparation/BasicDetailsPage';
import { Migrate_SSP_SourceAndTargetEnvironmentPage } from '../pages/migration-preparation/SourceAndTargetEnvironmentPage';
import type { SourceAndTargetConfig } from '../pages/migration-preparation/SourceAndTargetEnvironmentPage';
import { Migrate_SSP_ReplicationServerPage } from '../pages/migration-preparation/ReplicationServerPage';
import type { ReplicationServerConfig, NewReplicationServerConfig } from '../pages/migration-preparation/ReplicationServerPage';
import { Migrate_SSP_ReplicationServerValidationPage } from '../pages/migration-preparation/ReplicationServerValidationPage';
import type { ReplicationServerValidationConfig } from '../pages/migration-preparation/ReplicationServerValidationPage';
import { Migrate_SSP_CredentialsPage } from '../pages/migration-preparation/CredentialsPage';
import type { CredentialsConfig } from '../pages/migration-preparation/CredentialsPage';
import { Migrate_SSP_SourceVMsPage } from '../pages/migration-preparation/SourceVMsPage';
import type { SourceVmsConfig, SourceVmEntry } from '../pages/migration-preparation/SourceVMsPage';
import { Migrate_SSP_VMValidationPage } from '../pages/migration-preparation/VMValidationPage';
import type { VMValidationConfig } from '../pages/migration-preparation/VMValidationPage';
import { Migrate_SSP_NotifyTeamPage } from '../pages/migration-preparation/NotifyTeamPage';
import {
  getMigrationPreparationConfig,
  generateUniqueName,
  getCurrentEnv,
  applyTenantScopedPrefix,
  getTenantScopedPrefix,
} from '../utils/envUtils';
import { EnvLoader } from '../lib/env/EnvLoader';
import { recordRunResult } from '../core/utils/runResults';

// ============================================================================
// NAVIGATION – AFTER LOGIN
// ============================================================================

Given('I am on the Migration Preparation basic details page', async function (this: CustomWorld) {
  const basicPage = new Migrate_SSP_BasicDetailsPage(this.page);
  await basicPage.clickMigrationPreparation();
  await basicPage.waitForLoader();
  await basicPage.clickCreateMigrationScope();
  await basicPage.waitForLoader();
  await basicPage.verifyMigrationPreparationHeading();
});

Given('I am on the Migration Preparation home page', async function (this: CustomWorld) {
  const basicPage = new Migrate_SSP_BasicDetailsPage(this.page);
  await basicPage.clickMigrationPreparation();
  await basicPage.waitForLoader();
  await basicPage.verifyMigrationPreparationHeading();
});

Then('I should see the Migration Preparation home page', async function (this: CustomWorld) {
  const basicPage = new Migrate_SSP_BasicDetailsPage(this.page);
  await basicPage.verifyMigrationPreparationHeading();
});

// ============================================================================
// BASIC DETAILS – IP ADDRESS SCOPE FROM CONFIG
// ============================================================================

When('I fill and save basic details for IP Address scope from config', async function (this: CustomWorld) {
  const config = getMigrationPreparationConfig(this);
  const basicDetails = config?.basicDetails as Record<string, unknown> | undefined;
  const ipConfig = basicDetails?.ipAddress as Record<string, string> | undefined;
  if (!ipConfig) {
    throw new Error('migrationPreparation.json must have basicDetails.ipAddress');
  }

  const prefix = ipConfig.scopeNamePrefix ?? 'IPBasedScope';
  const scopeName = generateUniqueName(prefix);

  const formConfig: BasicDetailsConfig = {
    discoverySourceType: ipConfig.discoverySourceType ?? 'IP Address',
    scopeName,
    migrationLeadName: ipConfig.migrationLeadName ?? 'Deepak',
    migrationLeadEmail: ipConfig.migrationLeadEmail ?? 'deepak.nagda@trianz.com',
    description: ipConfig.description ?? 'Creating the scope using IP Address',
    location: ipConfig.location ?? 'HYD',
    dataCenter: ipConfig.dataCenter ?? 'BLR',
  };

  const basicPage = new Migrate_SSP_BasicDetailsPage(this.page);
  await basicPage.fillAndSaveBasicDetailsIPAddress(formConfig);

  this.sharedData.migrationScopeName = scopeName;
});

Then('the migration scope basic details should be saved successfully', async function (this: CustomWorld) {
  // Toaster and Next are already handled in fillAndSaveBasicDetailsIPAddress.
  const basicPage = new Migrate_SSP_BasicDetailsPage(this.page);
  await basicPage.waitForLoader();
});

// ============================================================================
// SOURCE AND TARGET ENVIRONMENT (after Basic Details Next)
// ============================================================================

When('I fill and save source and target environment from config', async function (this: CustomWorld) {
  const config = getMigrationPreparationConfig(this);
  const stConfig = config?.sourceAndTargetEnvironment as Record<string, string> | undefined;
  if (!stConfig) {
    throw new Error('migrationPreparation.json must have sourceAndTargetEnvironment');
  }

  const envName = getCurrentEnv();
  EnvLoader.load('migrate', envName);
  const targetAccountId = EnvLoader.get('IP_TARGET_ACCOUNT_ID') ?? '';

  const formConfig: SourceAndTargetConfig = {
    sourceEnvironment: stConfig.sourceEnvironment ?? 'VMware vCenter',
    hostName: stConfig.hostName ?? 'Host',
    targetEnvironment: stConfig.targetEnvironment ?? 'AWS',
    accountName: stConfig.accountName ?? 'awstarget',
    targetAwsRegion: stConfig.targetAwsRegion ?? 'us-east-1',
    expectedTargetAccountId: targetAccountId || undefined,
  };

  const scopeName = this.sharedData.migrationScopeName as string | undefined;
  const sourceTargetPage = new Migrate_SSP_SourceAndTargetEnvironmentPage(this.page);
  await sourceTargetPage.fillAndSaveSourceAndTarget(formConfig, scopeName);
});

Then('the source and target environment should be saved successfully', async function (this: CustomWorld) {
  const sourceTargetPage = new Migrate_SSP_SourceAndTargetEnvironmentPage(this.page);
  await sourceTargetPage.waitForLoader();
});

// ============================================================================
// REPLICATION SERVER (after Source and Target Next)
// ============================================================================

When('I add replication server from config', async function (this: CustomWorld) {
  const config = getMigrationPreparationConfig(this);
  const newReplConfig = config?.newReplicationServer as Record<string, string> | undefined;
  if (!newReplConfig) {
    throw new Error('migrationPreparation.json must have newReplicationServer');
  }

  const envName = getCurrentEnv();
  EnvLoader.load('migrate', envName);
  const passphraseFromEnv = EnvLoader.get('SSP_REPL_SSH_PASSPHRASE') ?? '';

  const formConfig: NewReplicationServerConfig = {
    serverNamePrefix: newReplConfig.serverNamePrefix ?? 'ProxyServer',
    ipAddress: newReplConfig.ipAddress ?? '10.20.16.88',
    username: newReplConfig.username ?? 'svc_ansible',
    sshKeyFilePath: newReplConfig.sshKeyFilePath ?? 'verticals/migrate/uploads/ssh-keys/ansible1.txt',
    passphraseSshKey: newReplConfig.passphraseSshKey ?? passphraseFromEnv,
    replicationServerType: newReplConfig.replicationServerType,
    privilegeEscalation: newReplConfig.privilegeEscalation,
    socksPort: newReplConfig.socksPort,
  };

  const nameSuffix = generateUniqueName(formConfig.serverNamePrefix);
  const replicationPage = new Migrate_SSP_ReplicationServerPage(this.page);
  const fullServerName = await replicationPage.createAndSaveNewReplicationServer(formConfig, nameSuffix);

  // Store for use by validation and source VMs steps
  this.sharedData.replicationServerName = fullServerName;
});

Then('replication server should be saved successfully', async function (this: CustomWorld) {
  const replicationPage = new Migrate_SSP_ReplicationServerPage(this.page);
  await this.page.waitForTimeout(1000);
});

// ============================================================================
// REPLICATION SERVER VALIDATION (after Replication Server Next)
// ============================================================================

When('I complete replication server validation from config', async function (this: CustomWorld) {
  const config = getMigrationPreparationConfig(this);
  const validationConfig = config?.replicationServerValidation as Record<string, unknown> | undefined;
  if (!validationConfig) {
    throw new Error('migrationPreparation.json must have replicationServerValidation');
  }

  const formConfig: ReplicationServerValidationConfig = {
    replicationServerName: (this.sharedData.replicationServerName as string)
      || applyTenantScopedPrefix((validationConfig.replicationServerName as string) ?? '', 'PS')
      || `${getTenantScopedPrefix('PS')}validationserv`,
    refreshIntervalMs: (validationConfig.refreshIntervalMs as number) ?? 5000,
    maxRefreshAttempts: (validationConfig.maxRefreshAttempts as number) ?? 60,
  };

  const validationPage = new Migrate_SSP_ReplicationServerValidationPage(this.page);
  await validationPage.completeReplicationServerValidation(formConfig);
});

Then('replication server validation should complete and I am on the next step', async function (this: CustomWorld) {
  const validationPage = new Migrate_SSP_ReplicationServerValidationPage(this.page);
  await this.page.waitForTimeout(1000);
});

// ============================================================================
// CREDENTIALS (after Replication Server Validation Next)
// ============================================================================

When('I add Windows and Linux credentials from config', async function (this: CustomWorld) {
  const config = getMigrationPreparationConfig(this);
  const credConfig = config?.credentials as Record<string, string> | undefined;
  if (!credConfig) {
    throw new Error('migrationPreparation.json must have credentials');
  }

  // Use the credential names EXACTLY as written in migrationPreparation.json — these must match
  // existing credentials in the app verbatim. Do NOT rewrite the tenant prefix here (the old
  // applyTenantScopedPrefix turned e.g. "CRD_TRNZ_..." into "CRD_TRIA_..." from TENANT_NAME).
  const windowsCredentialName = (credConfig.windowsCredentialName ?? '').trim();
  const linuxCredentialName = (credConfig.linuxCredentialName ?? '').trim();
  if (!windowsCredentialName || !linuxCredentialName) {
    throw new Error(
      'migrationPreparation.json credentials must set windowsCredentialName and linuxCredentialName (full exact names).',
    );
  }
  const formConfig: CredentialsConfig = {
    windowsCredentialName,
    linuxCredentialName,
  };

  const credentialsPage = new Migrate_SSP_CredentialsPage(this.page);
  await credentialsPage.fillAndSaveCredentials(formConfig);
});

Then('credentials should be saved and I am on the next step', async function (this: CustomWorld) {
  const credentialsPage = new Migrate_SSP_CredentialsPage(this.page);
  await this.page.waitForTimeout(1000);
});

// ============================================================================
// SOURCE VMs (after Credentials Next)
// ============================================================================

When('I add source VMs from config', async function (this: CustomWorld) {
  const config = getMigrationPreparationConfig(this);
  const sourceVmsConfig = config?.sourceVms as Record<string, unknown> | undefined;
  if (!sourceVmsConfig) {
    throw new Error('migrationPreparation.json must have sourceVms');
  }

  const replicationServerName = (this.sharedData.replicationServerName as string)
    || applyTenantScopedPrefix((sourceVmsConfig.replicationServerName as string) ?? '', 'PS')
    || `${getTenantScopedPrefix('PS')}validationserv`;
  const vmsRaw = sourceVmsConfig.vms as Array<{ osType: string; privateIpAddress: string }> | undefined;
  if (!vmsRaw?.length) {
    throw new Error('migrationPreparation.json sourceVms must have vms array');
  }

  const vms: SourceVmEntry[] = vmsRaw.map((v) => ({
    osType: v.osType ?? '',
    privateIpAddress: v.privateIpAddress ?? '',
  }));

  const formConfig: SourceVmsConfig = {
    replicationServerName,
    vms,
  };

  const sourceVmsPage = new Migrate_SSP_SourceVMsPage(this.page);
  await sourceVmsPage.fillAndSaveSourceVms(formConfig);
});

Then('source VMs should be saved and I am on the next step', async function (this: CustomWorld) {
  const sourceVmsPage = new Migrate_SSP_SourceVMsPage(this.page);
  await this.page.waitForTimeout(1000);
});

// ============================================================================
// VM VALIDATION (after Source VMs Next)
// ============================================================================

When('I complete VM validation from config', async function (this: CustomWorld) {
  const config = getMigrationPreparationConfig(this);
  const vmValidationConfig = config?.vmValidation as Record<string, unknown> | undefined;
  const sourceVmsConfig = config?.sourceVms as Record<string, unknown> | undefined;
  if (!vmValidationConfig) {
    throw new Error('migrationPreparation.json must have vmValidation');
  }
  if (!sourceVmsConfig?.vms || !Array.isArray(sourceVmsConfig.vms)) {
    throw new Error('migrationPreparation.json sourceVms must have vms array (used for VM validation IPs)');
  }

  const privateIpAddresses = (sourceVmsConfig.vms as Array<{ privateIpAddress?: string }>)
    .map((v) => v.privateIpAddress)
    .filter((ip): ip is string => typeof ip === 'string' && ip.length > 0);

  const formConfig: VMValidationConfig = {
    privateIpAddresses,
    refreshIntervalMs: (vmValidationConfig.refreshIntervalMs as number) ?? 5000,
    maxRefreshAttempts: (vmValidationConfig.maxRefreshAttempts as number) ?? 60,
  };

  const vmValidationPage = new Migrate_SSP_VMValidationPage(this.page);
  const results = await vmValidationPage.completeVMValidation(formConfig);

  // Per-server pass/fail for the PDF report (recorded BEFORE any throw so failures show)
  const osByIp: Record<string, string> = {};
  (sourceVmsConfig.vms as Array<{ osType?: string; privateIpAddress?: string }>).forEach((v) => {
    if (v.privateIpAddress) osByIp[v.privateIpAddress] = v.osType || '';
  });
  const validatedServers = results.map((r) => ({ ip: r.ip, osType: osByIp[r.ip] || '', status: r.status, connection: r.connection }));
  const passedCount = results.filter((r) => r.status === 'passed').length;
  const failedCount = results.length - passedCount;
  recordRunResult('migrationPrep', {
    completed: true,
    scopeName: (this.sharedData.migrationScopeName as string) || '',
    replicationServer: (this.sharedData.replicationServerName as string) || '',
    validatedServers,
    passed: passedCount,
    failed: failedCount,
  });

  if (failedCount) {
    console.warn(`[Step] VM validation: ${failedCount}/${results.length} VM(s) failed — continuing with ${passedCount} passed.`);
  }
  if (!passedCount) {
    throw new Error(`Source VM validation failed for all VMs: ${results.map((r) => `${r.ip} (${r.connection})`).join('; ')}`);
  }
});

Then('VM validation should complete and I am on the next step', async function (this: CustomWorld) {
  const vmValidationPage = new Migrate_SSP_VMValidationPage(this.page);
  await this.page.waitForTimeout(1000);
});

// ============================================================================
// NOTIFY TEAM (after VM Validation Next)
// ============================================================================

When('I complete notify team from config', async function (this: CustomWorld) {
  const config = getMigrationPreparationConfig(this) as Record<string, unknown>;
  const notifyTeam = config.notifyTeam as { teamMemberName?: string } | undefined;
  if (!notifyTeam?.teamMemberName) {
    throw new Error('migrationPreparation.json must have notifyTeam.teamMemberName');
  }
  const notifyTeamPage = new Migrate_SSP_NotifyTeamPage(this.page);
  await notifyTeamPage.completeNotifyTeam(notifyTeam.teamMemberName);
});

Then('notify team should complete and Cloud Ignite is visible', async function (this: CustomWorld) {
  const notifyTeamPage = new Migrate_SSP_NotifyTeamPage(this.page);
  await this.page.waitForTimeout(1000);
});

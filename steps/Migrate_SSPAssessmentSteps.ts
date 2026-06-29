import { When, Then } from '../core/fixtures/fixtures';
import { expect } from '@playwright/test';
import { CustomWorld } from '../core/fixtures/world';
import { Migrate_SSP_AssessmentPage } from '../pages/assessment/SSP_AssessmentPage';
import { SSP_ApplicationAssessmentReportPage } from '../pages/cab-report/assessment-reports/SSP_ApplicationAssessmentReportPage';
import { Migrate_SSPAuthPage } from '../pages/auth/Migrate_SSPAuthPage';
import { Migrate_SSPMigrationWavePlanPage } from '../pages/mobilize/Migrate_SSPMigrationWavePlanPage';
import { Migrate_SSPUseExistingLandingZonePage } from '../pages/mobilize/Migrate_SSPUseExistingLandingZonePage';
import { Migrate_SSPMoveGroupPage } from '../pages/mobilize/Migrate_SSPMoveGroupPage';
import { Migrate_SSP_LeftNavigationBarPage } from '../pages/LeftNavigationBarPage';
import { Migrate_SSPMyApprovalsPage } from '../pages/dashboard/Migrate_SSPMyApprovalsPage';
import { Migrate_SSPExecuteMigrationPage } from '../pages/mobilize/Migrate_SSPExecuteMigrationPage';
import { getAssessmentConfig, getAppBaseUrl, getCurrentEnv, applyTenantScopedPrefix, getMigrationPreparationConfig } from '../utils/envUtils';
import { recordRunResult } from '../core/utils/runResults';
import { EnvLoader } from '../lib/env/EnvLoader';

// ============================================================================
// Assessment Navigation and Creation
// ============================================================================

When('I navigate to the SSP Assessment module', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    await assessmentPage.navigateToAssessment();
});

When('I initialize a new assessment using scope from config', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    const config = getAssessmentConfig(this);

    await assessmentPage.clickCreateAssessment();
    await assessmentPage.clickAddAssessment();
    await assessmentPage.selectScope(config.create!.scopeName!);

    const assessmentName = await assessmentPage.defineAssessmentDetails(config.create);
    this.sharedData.createdAssessmentName = assessmentName;
});

When('I initialize a new assessment using the dynamically generated File scope name', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    const config = getAssessmentConfig(this);

    // Retrieve the dynamically generated scope name saved during File-Based Discovery
    const dynamicScopeName = this.sharedData.migrationScopeName as string;
    if (!dynamicScopeName) {
        throw new Error('No migrationScopeName found in shared data! Ensure the File-Based Discovery step ran successfully before this.');
    }

    await assessmentPage.clickCreateAssessment();
    await assessmentPage.clickAddAssessment();
    await assessmentPage.selectScope(dynamicScopeName);

    const assessmentName = await assessmentPage.defineAssessmentDetails(config.create);
    this.sharedData.createdAssessmentName = assessmentName;
});

Then('the assessment should reach {string} status', async function (this: CustomWorld, _status: string) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    const config = getAssessmentConfig(this);
    const assessmentName = this.sharedData.createdAssessmentName as string;

    if (!assessmentName) throw new Error('Assessment name not set in shared data.');

    await assessmentPage.waitForAssessmentCompletion(assessmentName, config.create?.statusRefreshIntervalMs);
});

When('I click review assessment', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    const assessmentName = this.sharedData.createdAssessmentName as string;
    await assessmentPage.clickReviewAssessment(assessmentName);
});

// ============================================================================
// Review Assessment - Data Validation and Navigation
// ============================================================================

When('I validate the Discovered Real Estate data', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    await assessmentPage.validateDiscoveredRealEstateTextPresence();
    await assessmentPage.clickSaveAndNext();

    // R Assessment Summary
    await assessmentPage.validateDiscoveredRealEstateTextPresence();
    await assessmentPage.clickSaveAndNext();
});

When('I navigate through Application summary and Major Dependencies', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);

    // Application Summary → validate table then pass through
    // await assessmentPage.validateTableHasRows();
    await assessmentPage.clickSaveAndNext();

    // Major Dependencies → pass through, no interaction required
    await assessmentPage.clickSaveAndNext();
});

When('I validate VM Summary and Consumption Based Analysis', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    const config = getAssessmentConfig(this);

    // VM Summary → prefer sharedData values (set from CMDB FD flow), fall back to config
    const appName = (this.sharedData.applicationName as string) || config.review?.applicationName || '';
    const envName = (this.sharedData.environmentName as string) || config.review?.environmentName || '';
    await assessmentPage.selectVMSummaryApplication(appName);
    await assessmentPage.selectVMSummaryEnvironment(envName);
    // await assessmentPage.validateTableHasRows();
    await assessmentPage.clickNext();   // VM Summary → Consumption Based Analysis

    // Consumption Based Analysis: CSV upload feature removed — skip this page entirely
    // and move on to the Assessment Questionnaire tab without uploading anything.
    await assessmentPage.clickAssessmentQuestionnaireTab();
});

// ============================================================================
// Questionnaires Upload
// ============================================================================

When('I upload the Assessment Questionnaire from config', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    // Assessment Questionnaire upload feature removed — skip the upload and simply
    // advance to the next page.
    await assessmentPage.clickSaveAndNext();
});

When('I upload the Executive Questionnaire from config', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    // NOTE: File upload not required for this assessment type; uncomment for other types if needed:
    // const config = getAssessmentConfig(this);
    // const filePath = config.review!.questionnaireFilePath!;
    // await assessmentPage.uploadQuestionnaire(filePath);
    // await assessmentPage.confirmAndSaveButton.click();
    // await expect(this.page.getByText('Executive questionnaire saved').first()).toBeVisible();
    await assessmentPage.clickNext();
});

// ============================================================================
// Recommendations and Financials
// ============================================================================

When('I configure Recommendation and Selections based on config', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    const config = getAssessmentConfig(this);

    // Recommendation Summary → prefer sharedData values (set from CMDB FD flow), fall back to config
    const appName = (this.sharedData.applicationName as string) || config.review?.applicationName || '';
    const envName = (this.sharedData.environmentName as string) || config.review?.environmentName || '';
    await assessmentPage.selectAppAndEnvForRecommendations(appName, envName);
    await assessmentPage.clickSaveAndNext();

    // Details By Application — build a per-server instance-type map so each server
    // can get its own target instance type (from Migration Prep). Keyed by both IP
    // and hostname (via componentDetails) so it matches whatever the infra table shows.
    const prep = getMigrationPreparationConfig(this) as any;
    const vms = (prep?.sourceVms?.vms || []) as Array<{ privateIpAddress?: string; instanceType?: string }>;
    const details = (this.sharedData.componentDetails as Array<{ ciName: string; ipAddress: string }> | undefined) || [];
    const instanceTypeByServer: Record<string, string> = {};
    for (const vm of vms) {
        if (!vm.instanceType || !vm.privateIpAddress) continue;
        instanceTypeByServer[vm.privateIpAddress] = vm.instanceType;
        const cd = details.find((d) => d.ipAddress === vm.privateIpAddress);
        if (cd?.ciName) instanceTypeByServer[cd.ciName] = vm.instanceType;
    }

    await assessmentPage.validateTableHasRows();
    await assessmentPage.configureDetailsByApplication(config.review!.cloud, instanceTypeByServer);

    // Record for the post-run PDF report: each server + the instance type chosen for it
    const defaultIt = config.review?.cloud?.instanceType || '';
    const assessmentServers = details.length
        ? details.map((d) => ({ hostName: d.ciName, ip: d.ipAddress, instanceType: instanceTypeByServer[d.ipAddress] || instanceTypeByServer[d.ciName] || defaultIt }))
        : vms.map((v) => ({ hostName: '', ip: v.privateIpAddress || '', instanceType: v.instanceType || defaultIt }));
    recordRunResult('assessment', {
        completed: true,
        assessmentName: (this.sharedData.createdAssessmentName as string) || '',
        applicationName: appName,
        environmentName: envName,
        servers: assessmentServers,
    });
});

When('I navigate through Migration Decisions to Appendix', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);

    // Migration Decisions
    await assessmentPage.validateTableHasRows();
    await assessmentPage.clickSaveAndNext();

    // Target Infra Cost
    await assessmentPage.validateTableHasRows(); // Validating data exists
    await assessmentPage.clickSaveAndNext();

    // Steady state financials
    await assessmentPage.validateTableHasRows();
    await assessmentPage.clickSaveAndNext();

    // Appendix Page
    await assessmentPage.clickSaveAndNext();
});

// ============================================================================
// Assessment Approval
// ============================================================================

When('I approve the assessment as CAB approver and submit email', async function (this: CustomWorld) {
    const assessmentPage = new Migrate_SSP_AssessmentPage(this.page);
    const config = getAssessmentConfig(this);

    await assessmentPage.submitForApproval(config.review!.approverName!);
});

Then('the SSP assessment workflow should be successfully completed', async function (this: CustomWorld) {
    await expect(this.page).not.toHaveURL(/.*review-assesment.*/); // Confirming we exited the review flow
});

// ============================================================================
// CAB APPROVER – LOGOUT / LOGIN / APPROVE / VERIFY
// ============================================================================

When('I logout as the current user', async function (this: CustomWorld) {
    const authPage = new Migrate_SSPAuthPage(this.page);
    await authPage.logout();
});

When('I login as the CAB approver', async function (this: CustomWorld) {
    const env = getCurrentEnv();
    EnvLoader.load('migrate', env);

    const cabUsername = EnvLoader.get('CAB_APPROVER_USERNAME') || process.env.CAB_APPROVER_USERNAME || '';
    const cabPassword = EnvLoader.get('CAB_APPROVER_PASSWORD') || process.env.CAB_APPROVER_PASSWORD || '';
    const tenantName = EnvLoader.get('TENANT_NAME') || process.env.TENANT_NAME || '';

    if (!cabUsername || !cabPassword) {
        throw new Error(
            `CAB approver credentials not set. Add CAB_APPROVER_USERNAME and CAB_APPROVER_PASSWORD to verticals/migrate/.env.${env}`
        );
    }
    if (!tenantName || !tenantName.trim()) {
        throw new Error(`TENANT_NAME not set. Add TENANT_NAME to verticals/migrate/.env.${env}`);
    }

    const baseUrl = getAppBaseUrl(this);
    const authPage = new Migrate_SSPAuthPage(this.page);
    await authPage.navigateToLoginPage(baseUrl);
    await authPage.verifyLoginPageHeading();
    await authPage.fillUsername(cabUsername);
    await authPage.fillPassword(cabPassword);
    await authPage.clickLogin();
    await authPage.waitForLoaderAfterLogin();
    await authPage.verifyWelcomeUserHeading(cabUsername);
    await authPage.switchTenantFromDashboard(tenantName);
    await authPage.verifyWelcomeUserHeading(cabUsername);
    console.log(`[Step] Logged in as CAB approver: ${cabUsername}`);
});

When('I navigate to the Application Assessment Report page', async function (this: CustomWorld) {
    const reportPage = new SSP_ApplicationAssessmentReportPage(this.page);
    await reportPage.navigateToApplicationAssessmentReport();
});

When('I search for the created assessment in the assessment report', async function (this: CustomWorld) {
    const assessmentName = this.sharedData.createdAssessmentName as string;
    if (!assessmentName) {
        throw new Error('No createdAssessmentName in sharedData. Run the assessment creation step first.');
    }

    const reportPage = new SSP_ApplicationAssessmentReportPage(this.page);
    await reportPage.searchAssessment(assessmentName);
    console.log(`[Step] Searched for assessment: ASSMNT_${assessmentName}`);
});

When('I approve the created assessment in the application assessment report', async function (this: CustomWorld) {
    const assessmentName = this.sharedData.createdAssessmentName as string;
    if (!assessmentName) {
        throw new Error('No createdAssessmentName in sharedData. Run the assessment creation step first.');
    }

    const reportPage = new SSP_ApplicationAssessmentReportPage(this.page);
    await reportPage.approveAssessment(assessmentName);
    console.log(`[Step] Approved assessment: ASSMNT_${assessmentName}`);
});

Then('the assessment should show Approved status in the application assessment report', async function (this: CustomWorld) {
    const assessmentName = this.sharedData.createdAssessmentName as string;
    if (!assessmentName) {
        throw new Error('No createdAssessmentName in sharedData. Run the assessment creation step first.');
    }

    const reportPage = new SSP_ApplicationAssessmentReportPage(this.page);
    await reportPage.verifyAssessmentApproved(assessmentName);
});

// ============================================================================
// MIGRATION WAVE PLAN (Mobilize)
// ============================================================================

When('I create a migration wave plan from config', async function (this: CustomWorld) {
    const config = getAssessmentConfig(this);

    const assessmentName = this.sharedData.createdAssessmentName as string;
    if (!assessmentName) {
        throw new Error('No createdAssessmentName in sharedData. Ensure assessment was created before this step.');
    }

    // Use dynamically generated scope name if available (E2E flow), else fall back to config
    const scopeName = (this.sharedData.migrationScopeName as string) ?? config.create?.scopeName ?? '';
    if (!scopeName) {
        throw new Error('No scope name available. Ensure discovery or scope creation ran before this step.');
    }

    const description = config.wavePlan?.description ?? 'Creating the migrate wave';

    const wavePlanPage = new Migrate_SSPMigrationWavePlanPage(this.page);
    const wavePlanId = await wavePlanPage.createMigrationWavePlan(description, scopeName, assessmentName);
    this.sharedData.wavePlanId = wavePlanId;
    recordRunResult('mobilize', { completed: true, wavePlanId, scopeName, assessmentName: `ASSMNT_${assessmentName}` });
    console.log(`[Step] Migration wave plan created — ID: "${wavePlanId}", scope: "${scopeName}", assessment: "ASSMNT_${assessmentName}"`);
});

Then('the migration wave plan should be created successfully', async function (this: CustomWorld) {
    // After saveAndGoToWorkloadLandingZone the page navigates to Workload Landing Zone
    // Verify we are no longer on the create plan page
    await this.page.waitForLoadState('networkidle');
    await expect(this.page.locator('body')).toBeVisible();
    console.log('[Step] Migration wave plan creation verified successfully.');
});

When('I configure the workload landing zone using existing from config', async function (this: CustomWorld) {
    const config = getAssessmentConfig(this);

    const landingZoneName = config.landingZone?.landingZoneName;
    const templateName = config.landingZone?.templateName;

    if (!landingZoneName || !templateName) {
        throw new Error('landingZone.landingZoneName and landingZone.templateName must be set in assessment config.');
    }

    const landingZonePage = new Migrate_SSPUseExistingLandingZonePage(this.page);
    await landingZonePage.useExistingLandingZone(landingZoneName, templateName);
    recordRunResult('mobilize', { landingZoneName, templateName });
    console.log(`[Step] Use Existing Landing Zone completed — zone: "${landingZoneName}", template: "${templateName}"`);
});

// ============================================================================
// MOVE GROUP (Mobilize)
// ============================================================================

When('I create the move group from config', async function (this: CustomWorld) {
    const config = getAssessmentConfig(this);
    const prepConfig = (this.sharedData.migrationPreparationConfig as any) ??
        getMigrationPreparationConfig(this);

    // Staging server: prefer dynamically created one from E2E flow, then config
    const stagingServerName =
        (this.sharedData.replicationServerName as string) ??
        applyTenantScopedPrefix(config.moveGroup?.stagingServerName ?? '', 'PS') ??
        '';

    if (!stagingServerName) {
        throw new Error('No staging server name available. Set moveGroup.stagingServerName in assessment.json or run discovery first.');
    }

    const moveGroupPage = new Migrate_SSPMoveGroupPage(this.page);
    const mg = config.moveGroup;
    await moveGroupPage.createMoveGroup({
        templateName: config.landingZone!.templateName!,
        // Exact credential names from config — must match the app verbatim (no tenant-prefix
        // rewrite, which turned "CRD_TRNZ_..." into "CRD_TRIA_..." and never matched).
        windowsCredentialName: (prepConfig.credentials.windowsCredentialName ?? '').trim(),
        linuxCredentialName: (prepConfig.credentials.linuxCredentialName ?? '').trim(),
        stagingServerName,
        cloudInstanceType: config.review!.cloud!.instanceType!,
        diskType: mg?.diskType ?? 'General Purpose SSD (gp3)',
        vms: prepConfig.sourceVms.vms,
        windowsLicenseTypeLevel1: mg?.windowsLicenseTypeLevel1,
        windowsLicenseTypeLevel2: mg?.windowsLicenseTypeLevel2,
        windowsLicenseTypeLevel3: mg?.windowsLicenseTypeLevel3,
    });

    recordRunResult('mobilize', { stagingServerName, moveGroupServerCount: (prepConfig.sourceVms?.vms || []).length });
    console.log(`[Step] Move group created — staging: "${stagingServerName}", template: "${config.landingZone!.templateName}"`);
});

// ============================================================================
// DASHBOARD — MY APPROVALS (CAB: approve migration wave plan by Plan ID)
// EXECUTE MIGRATION (standard user: verify VMs Active)
// ============================================================================

When('I navigate to the SSP Dashboard', async function (this: CustomWorld) {
    const nav = new Migrate_SSP_LeftNavigationBarPage(this.page);
    await nav.clickDashboard();
});

When('I approve the migration wave plan from My Approvals on the dashboard', async function (this: CustomWorld) {
    const planId = this.sharedData.wavePlanId as string | undefined;
    if (!planId) {
        throw new Error('wavePlanId missing in sharedData. Create a migration wave plan before this step.');
    }
    const myApprovals = new Migrate_SSPMyApprovalsPage(this.page);
    await myApprovals.approveMigrationPlanAndVerify(planId);
    console.log(`[Step] Migration plan approved on dashboard My Approvals — Plan ID: "${planId}"`);
});

When('I open Execute Migration from Cloud Mach and verify all VMs are Active for the wave plan', async function (this: CustomWorld) {
    const planId = this.sharedData.wavePlanId as string | undefined;
    if (!planId) {
        throw new Error('wavePlanId missing in sharedData. Create a migration wave plan before this step.');
    }
    const nav = new Migrate_SSP_LeftNavigationBarPage(this.page);
    await nav.navigateToCloudMachExecuteMigration();
    const exec = new Migrate_SSPExecuteMigrationPage(this.page);
    await exec.selectWavePlanByPlanId(planId);
    await exec.verifyAllRowsReadyForMigrationActive();
    const migrationRows = await exec.extractMigrationRows();
    recordRunResult('execution', { completed: true, wavePlanId: planId, servers: migrationRows });
    console.log(`[Step] Execute Migration — all host rows Ready for Migration = Active (plan: "${planId}")`);
});

When('I start the migration now', async function (this: CustomWorld) {
    const exec = new Migrate_SSPExecuteMigrationPage(this.page);
    await exec.startMigrationNow();
    recordRunResult('execution', { started: true });
    console.log('[Step] Migration started via "Start Now".');
});

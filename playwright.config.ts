/**
 * ============================================================================
 * PLAYWRIGHT CONFIGURATION — MIGRATE (flattened layout)
 * ============================================================================
 *
 * This configuration supports the Migrate vertical only (Manage / Modernize /
 * Agentic are on hold — their projects were removed but can be restored from
 * git history when needed).
 *
 * Flattened folder layout used by this repo:
 *   - Feature files:  features/SSP/<name>.feature
 *   - Step defs:      steps/<name>.ts
 *   - Fixtures:       core/fixtures/<name>.ts
 *   - Generated specs (after `npx bddgen`):  migrate/.features-gen
 *
 * Environment Configuration:
 *   - Set MIGRATE_BASE_URL (or UI_BASE_URL / BASE_URL) for the app URL.
 *   - Select an env file with ENV=ssp / ENV=staging (loaded from root .env.<ENV>).
 *
 * Usage:
 *   1. Generate specs from features:   npx bddgen
 *   2. Run all migrate tests:          npx cross-env ENV=ssp npx playwright test --project=migrate
 *   3. Open the report:                npm run report
 */

import * as fs from 'fs';
import * as path from 'path';
import { defineConfig } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { EnvLoader } from './lib/env/EnvLoader';

// Load environment variables (root .env + root .env.<ENV> for the migrate vertical).
// ssp is the only environment, so it's the default — no need to pass ENV=ssp.
// Override with ENV=<name> only if another environment is ever added.
const ENV_NAME = process.env.ENV || process.env.TEST_ENV || 'ssp';
EnvLoader.load();
EnvLoader.load('migrate', ENV_NAME);

// BDD config: read by `npx bddgen`, which generates one .spec.js per scenario into outputDir.
// defineBddConfig registers globally (side effect) — bddgen reads it; the return value is unused
// here because testDir below points at the same outputDir.
defineBddConfig({
    paths: ['features/**/*.feature'],
    require: ['steps/**/*.ts', 'core/fixtures/*.ts'],
    outputDir: 'migrate/.features-gen',
});

// Base URL priority: MIGRATE_BASE_URL > UI_BASE_URL > BASE_URL
const migrateBaseURL = EnvLoader.get('MIGRATE_BASE_URL')
    || EnvLoader.get('UI_BASE_URL')
    || EnvLoader.get('BASE_URL')
    || '';

// Per-run smart report dir. PROJECT env (set by npm scripts) > --project= from CLI > 'migrate'.
function getReportVertical(): string {
    if (process.env.PROJECT) return process.env.PROJECT;
    const projectArg = process.argv.find((a) => a.startsWith('--project='));
    if (projectArg) return projectArg.split('=')[1].trim();
    const idx = process.argv.indexOf('--project');
    if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1].trim();
    return 'migrate';
}
const reportVertical = getReportVertical();
const reportDir = `reports/${reportVertical}`;
const htmlReportDir = `playwright-report/${reportVertical}`;
// Ensure report dirs exist; playwright-smart-reporter does not create them (causes ENOENT on write)
fs.mkdirSync(reportDir, { recursive: true });
fs.mkdirSync(htmlReportDir, { recursive: true });

// When ENV=ssp and the saved auth file exists, tests start already logged in
// (one login via scripts/ssp-auth-setup.ts, then all tests reuse the session).
const sspAuthPath = path.join(process.cwd(), 'migrate', 'data', 'runtime', 'auth-ssp.json');
const useSspStorageState = ENV_NAME === 'ssp' && fs.existsSync(sspAuthPath);

export default defineConfig({
    reporter: [
        ['list'], // Prints each test and failures with errors to the console/terminal
        ['playwright-smart-reporter', {
            outputFile: `${reportDir}/smart-report.html`,
            historyFile: `${reportDir}/test-history.json`,
            maxHistoryRuns: 10,
            enableRetryAnalysis: true,
            enableFailureClustering: true,
            enableStabilityScore: true,
            enableTraceViewer: true,
            enableNetworkLogs: true,
            enableAIRecommendations: true,
        }],
        ['html', { outputFolder: htmlReportDir, open: 'never' }],
        // Live per-module sanity pipeline dashboard (reports/pipeline/index.html)
        ['./reporting/PipelineReporter.ts', { outputDir: 'reports/pipeline' }],
    ],
    timeout: 120000,
    expect: { timeout: 15000 },
    workers: 1, // Single worker: app allows only one login instance (single-session). See docs/SINGLE_SESSION_APPS.md.
    use: {
        actionTimeout: 30000,   // click, fill, etc.
        navigationTimeout: 60000,
        ignoreHTTPSErrors: true,
        viewport: { width: 1920, height: 1080 },
        // The SSP app sits behind a WAF that blocks the default headless UA
        // ("...HeadlessChrome/...") as a bot — it returns a "Web Page Blocked! Attack ID"
        // page, which is why headed passes but headless (local & container) was blocked.
        // Present a normal desktop-Chrome identity so headless looks like a real browser.
        userAgent:
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        locale: 'en-US',
        timezoneId: 'Asia/Kolkata',
        extraHTTPHeaders: {
            'Accept-Language': 'en-US,en;q=0.9',
        },
        launchOptions: {
            // Drop the navigator.webdriver automation flag that bot-detection/WAFs key on.
            args: ['--disable-blink-features=AutomationControlled'],
        },
    },
    projects: [
        {
            name: 'migrate',
            testDir: 'migrate/.features-gen',
            timeout: 2400000, // long flows (e.g. Complete Host-Based Discovery) can run 10+ min
            use: {
                baseURL: migrateBaseURL || undefined,
                screenshot: 'only-on-failure',
                // retain-on-failure (not on-first-retry) so a failing run with 0 retries still
                // captures a full DOM snapshot we can inspect (e.g. the Component Details modal).
                trace: 'retain-on-failure',
                navigationTimeout: 60000,
                ignoreHTTPSErrors: true,
                ...(useSspStorageState && { storageState: sspAuthPath }),
            },
        },
    ],
});

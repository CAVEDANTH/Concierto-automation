/**
 * ============================================================================
 * MIGRATE SSP LOGIN STEP DEFINITIONS
 * ============================================================================
 *
 * Steps for SSP (Self-Service Portal) login under Migrate. Tagged @2.0.
 * URL and credentials from verticals/migrate/.env.{env} (e.g. .env.SSP).
 *
 * @module steps/Migrate_SSPLoginSteps
 */

import { Given, When, Then } from '../core/fixtures/fixtures';
import { CustomWorld } from '../core/fixtures/world';
import { Migrate_SSPAuthPage } from '../pages/auth/Migrate_SSPAuthPage';
import { EnvLoader } from '../lib/env/EnvLoader';
import { getCurrentEnv } from '../utils/envUtils';

/** SSP base URL from verticals/migrate/.env.{env} (e.g. .env.SSP). */
function getSSPBaseUrl(): string {
  const envName = getCurrentEnv();
  EnvLoader.load('migrate', envName);
  const baseUrl = EnvLoader.get('BASE_URL');
  if (!baseUrl || !baseUrl.startsWith('http')) {
    throw new Error(
      `BASE_URL not set for SSP. Add BASE_URL to verticals/migrate/.env.${envName} (e.g. https://selfservice-qa.cmigrate.com).`
    );
  }
  return baseUrl.replace(/\/+$/, '');
}

// ============================================================================
// NAVIGATION
// ============================================================================

/**
 * Use when storage state is enabled (after running scripts/ssp-auth-setup.ts).
 * Navigates to SSP base URL; with saved session we land on home without logging in again.
 */
Given('I am logged in to SSP and on the home page', async function (this: CustomWorld) {
  const url = getSSPBaseUrl();
  await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  await this.page.waitForLoadState('domcontentloaded');
});

Given('I navigate to the SSP login page', async function (this: CustomWorld) {
  const url = getSSPBaseUrl();
  console.log(`[Migrate_SSPLoginSteps] Navigating to SSP: ${url} (env: ${getCurrentEnv()})`);
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.navigateToLoginPage(url);
});

// ============================================================================
// VERIFICATION (login page)
// ============================================================================

Then('I should see the SSP login page heading {string}', async function (this: CustomWorld, expectedHeading: string) {
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.verifyLoginPageHeading(expectedHeading);
});

// ============================================================================
// LOGIN ACTIONS
// ============================================================================

When('I enter SSP username', async function (this: CustomWorld) {
  const envName = getCurrentEnv();
  EnvLoader.load('migrate', envName);
  const username = EnvLoader.get('STANDARD_USERNAME') || EnvLoader.require('STANDARD_USERNAME', 'STANDARD_USERNAME required in verticals/migrate/.env.{ENV}');
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.fillUsername(username);
});

When('I enter SSP password', async function (this: CustomWorld) {
  EnvLoader.load('migrate', getCurrentEnv());
  const password = EnvLoader.get('STANDARD_PASSWORD') || EnvLoader.require('STANDARD_PASSWORD', 'STANDARD_PASSWORD required in verticals/migrate/.env.{ENV}');
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.fillPassword(password);
});

When('I click SSP login button', async function (this: CustomWorld) {
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.clickLogin();
});

When('I wait for SSP login loader if present', async function (this: CustomWorld) {
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.waitForLoaderAfterLogin();
});

When('I enter invalid SSP username and password', async function (this: CustomWorld) {
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.fillUsername('invaliduser');
  await loginPage.fillPassword('wrongpassword');
});

// ============================================================================
// VERIFICATION (post-login)
// ============================================================================

Then('I should see the SSP welcome heading for the logged-in user', async function (this: CustomWorld) {
  EnvLoader.load('migrate', getCurrentEnv());
  const username = EnvLoader.get('STANDARD_USERNAME') || EnvLoader.require('STANDARD_USERNAME', 'STANDARD_USERNAME required');
  const tenantName = EnvLoader.get('TENANT_NAME') || EnvLoader.require('TENANT_NAME', 'TENANT_NAME required in verticals/migrate/.env.{ENV}');
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.verifyWelcomeUserHeading(username);
  await loginPage.switchTenantFromDashboard(tenantName);
  await loginPage.verifyWelcomeUserHeading(username);
});

// ============================================================================
// NEGATIVE LOGIN (error toaster)
// ============================================================================

Then('I should see the SSP login error toaster', async function (this: CustomWorld) {
  await this.page.waitForTimeout(2000);
  const loginPage = new Migrate_SSPAuthPage(this.page);
  await loginPage.verifyLoginErrorToaster();
});

/**
 * ============================================================================
 * SSP AUTH SETUP - SAVE STORAGE STATE AFTER ONE LOGIN
 * ============================================================================
 *
 * Runs one browser login to SSP and saves cookies/localStorage to a file.
 * When Playwright is configured to use this file (storageState), every test
 * gets a new context that is already logged in — so tests start from the
 * home page without logging in again.
 *
 * Usage (from project root):
 *   cross-env ENV=ssp npx ts-node scripts/ssp-auth-setup.ts
 *
 * Output: migrate/data/runtime/auth-ssp.json
 *
 * Then run tests with project migrate; config will use this file when present.
 * @see docs/SINGLE_SESSION_APPS.md
 */

import * as path from 'path';
import * as fs from 'fs';
import { chromium } from '@playwright/test';
import { EnvLoader } from '../lib/env/EnvLoader';

const PROJECT_ROOT = path.resolve(__dirname, '..');
const AUTH_FILE = path.join(PROJECT_ROOT, 'migrate', 'data', 'runtime', 'auth-ssp.json');

async function main(): Promise<void> {
  const envName = process.env.ENV || process.env.TEST_ENV || 'ssp';
  EnvLoader.load('migrate', envName);

  const baseUrl = EnvLoader.get('BASE_URL');
  const username = EnvLoader.get('STANDARD_USERNAME');
  const password = EnvLoader.get('STANDARD_PASSWORD');

  if (!baseUrl?.startsWith('http')) {
    throw new Error('BASE_URL not set or invalid. Set ENV=ssp and ensure root .env.ssp has BASE_URL.');
  }
  if (!username || !password) {
    throw new Error('STANDARD_USERNAME and STANDARD_PASSWORD required in root .env.' + envName);
  }

  const url = baseUrl.replace(/\/+$/, '');
  console.log(`[ssp-auth-setup] Logging in to ${url} (env: ${envName})...`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });

    // Same flow as Migrate_SSPLoginPage (minimal selectors)
    const usernameInput = page.locator('input[name="username"], input[type="text"]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    const loginButton = page.locator('button[type="submit"], button:has-text("Login"), button:has-text("Log in")').first();

    await usernameInput.fill(username);
    await passwordInput.fill(password);
    await loginButton.click();

    // Wait for post-login: welcome text or loader gone
    await page.waitForSelector('text=/Welcome/i', { timeout: 30000 }).catch(() => {
      // Loader might be present
      return page.waitForLoadState('domcontentloaded');
    });

    const runtimeDir = path.dirname(AUTH_FILE);
    if (!fs.existsSync(runtimeDir)) {
      fs.mkdirSync(runtimeDir, { recursive: true });
    }
    await context.storageState({ path: AUTH_FILE });
    console.log(`[ssp-auth-setup] Saved storage state to ${AUTH_FILE}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

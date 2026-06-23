/**
 * ============================================================================
 * SSP SELECTOR SELF-VALIDATION SCRIPT
 * ============================================================================
 *
 * Runs a minimal Playwright flow against the live SSP app to validate that
 * key selectors (login page heading, username/password, login button, and
 * optionally post-login welcome) work. Use for self-correction and CI smoke.
 *
 * Usage:
 *   ENV=ssp npx ts-node scripts/validate-ssp-selectors.ts
 *   ENV=ssp npx ts-node scripts/validate-ssp-selectors.ts --login   # include login + welcome check
 *
 * Requires: root .env.ssp with BASE_URL and (for --login) STANDARD_USERNAME, STANDARD_PASSWORD.
 *
 * @module scripts/validate-ssp-selectors
 */

import { chromium } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

// Load vertical env (migrate + ssp) without full EnvLoader from lib (avoid circular deps in script)
function loadSspEnv(): { BASE_URL: string; USERNAME?: string; PASSWORD?: string } {
  const projectRoot = path.resolve(__dirname, '..');
  const envPath = path.join(projectRoot, '.env.ssp');
  if (!fs.existsSync(envPath)) {
    throw new Error(`Missing ${envPath}. Create root .env.ssp with BASE_URL.`);
  }
  const content = fs.readFileSync(envPath, 'utf-8');
  const vars: Record<string, string> = {};
  content.split('\n').forEach((line) => {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (m) vars[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
  });
  const BASE_URL = vars.BASE_URL || vars.MIGRATE_BASE_URL;
  if (!BASE_URL || !BASE_URL.startsWith('http')) {
    throw new Error('BASE_URL must be set in root .env.ssp');
  }
  return {
    BASE_URL: BASE_URL.replace(/\/+$/, ''),
    USERNAME: vars.STANDARD_USERNAME,
    PASSWORD: vars.STANDARD_PASSWORD,
  };
}

async function main() {
  const doLogin = process.argv.includes('--login');
  const env = loadSspEnv();
  console.log('[validate-ssp] BASE_URL:', env.BASE_URL);
  if (doLogin && (!env.USERNAME || !env.PASSWORD)) {
    console.warn('[validate-ssp] STANDARD_USERNAME/PASSWORD not set; skipping login step.');
  }

  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();

  try {
    await page.goto(env.BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('domcontentloaded');

    // 1) Login page heading
    const heading = page.getByRole('heading', { name: 'Welcome!' });
    await heading.waitFor({ state: 'visible', timeout: 15000 });
    console.log('[validate-ssp] OK: Login page heading visible');

    // 2) Username field (role or input)
    const usernameInput = page.getByRole('textbox', { name: /enter username|user name|username/i }).or(page.locator('input[name="username"], input[type="text"]').first());
    await usernameInput.first().waitFor({ state: 'visible', timeout: 5000 });
    console.log('[validate-ssp] OK: Username input visible');

    // 3) Password field
    const passwordInput = page.locator('input[type="password"]').first();
    await passwordInput.waitFor({ state: 'visible', timeout: 5000 });
    console.log('[validate-ssp] OK: Password input visible');

    // 4) Login button
    const loginBtn = page.getByRole('button', { name: /login|log in|sign in/i }).first();
    await loginBtn.waitFor({ state: 'visible', timeout: 5000 });
    console.log('[validate-ssp] OK: Login button visible');

    if (doLogin && env.USERNAME && env.PASSWORD) {
      await usernameInput.first().fill(env.USERNAME);
      await passwordInput.fill(env.PASSWORD);
      await loginBtn.click();
      await page.waitForLoadState('domcontentloaded');
      // Wait for welcome or dashboard (flexible)
      const welcome = page.getByText(new RegExp(`Welcome[\\s,]+${escapeRegExp(env.USERNAME)}`, 'i')).or(page.locator('div.font-bold', { hasText: new RegExp(`Welcome[\\s,]+${escapeRegExp(env.USERNAME)}`, 'i') }));
      await welcome.first().waitFor({ state: 'visible', timeout: 20000 });
      console.log('[validate-ssp] OK: Post-login welcome visible');

      // Optional: side nav / Discovery entry
      const discovery = page.getByText('Discovery', { exact: true }).first();
      try {
        await discovery.waitFor({ state: 'visible', timeout: 8000 });
        console.log('[validate-ssp] OK: Side nav "Discovery" visible');
      } catch {
        console.log('[validate-ssp] SKIP: Side nav "Discovery" not found (expand menu or check selectors)');
      }
    }

    console.log('[validate-ssp] Self-validation passed.');
  } catch (e) {
    console.error('[validate-ssp] FAIL:', e);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

main();

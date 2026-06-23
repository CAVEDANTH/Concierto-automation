/**
 * ============================================================================
 * MIGRATE SSP DASHBOARD STEP DEFINITIONS
 * ============================================================================
 *
 * Steps for SSP dashboard validation after login (Plan Migration + Execute Migration).
 *
 * @module steps/Migrate_SSPDashboardSteps
 */

import { Given, When, Then } from '../core/fixtures/fixtures';
import { CustomWorld } from '../core/fixtures/world';
import { Migrate_SSPDashboardPage } from '../pages/dashboard/Migrate_SSPDashboardPage';

// ============================================================================
// DASHBOARD VISIBILITY (post-login)
// ============================================================================

Then(
  'I should see the SSP dashboard with Plan Migration and Execute Migration buttons',
  async function (this: CustomWorld) {
    const dashboardPage = new Migrate_SSPDashboardPage(this.page);
    await dashboardPage.verifyDashboardButtonsVisible();
  }
);

// ============================================================================
// FULL DASHBOARD VALIDATION
// ============================================================================

When(
  'I validate the full SSP dashboard \\(Plan Migration and Execute Migration\\)',
  async function (this: CustomWorld) {
    const dashboardPage = new Migrate_SSPDashboardPage(this.page);
    await dashboardPage.verifyFullDashboard();
  }
);

/**
 * ============================================================================
 * MIGRATE SSP – LEFT NAVIGATION BAR STEP DEFINITIONS
 * ============================================================================
 *
 * Steps for verifying the left navigation bar after login.
 *
 * Flow:
 *   1. Hover all 8 nav icons in the collapsed/minimized sidebar.
 *   2. Click the expand toggle button to open the sidebar.
 *   3. Verify all 8 text labels are visible in the expanded sidebar.
 *
 * Tagged @2.0.
 *
 * @module steps/Migrate_SSPNavigationSteps
 */

import { When, Then } from '../core/fixtures/fixtures';
import { CustomWorld } from '../core/fixtures/world';
import { Migrate_SSP_LeftNavigationBarPage } from '../pages/LeftNavigationBarPage';

// ============================================================================
// MINIMIZED STATE – hover all 8 icons
// ============================================================================

Then(
  'I hover over all eight left navigation bar icons to verify they are present',
  async function (this: CustomWorld) {
    const navPage = new Migrate_SSP_LeftNavigationBarPage(this.page);
    await navPage.verifyMinimizedStateByHovering();
  }
);

// ============================================================================
// EXPAND – click the toggle button
// ============================================================================

When(
  'I click the left navigation bar expand toggle button',
  async function (this: CustomWorld) {
    const navPage = new Migrate_SSP_LeftNavigationBarPage(this.page);
    await navPage.clickExpandToggle();
  }
);

// ============================================================================
// EXPANDED STATE – verify all 8 labels
// ============================================================================

Then(
  'I should see all eight left navigation bar items in the expanded sidebar',
  async function (this: CustomWorld) {
    const navPage = new Migrate_SSP_LeftNavigationBarPage(this.page);
    await navPage.verifyExpandedStateHasAllLabels();
  }
);

// ============================================================================
// COMBINED (legacy / single-step)
// ============================================================================

Then(
  'the left navigation bar has all eight items visible when minimized and when expanded',
  async function (this: CustomWorld) {
    const navPage = new Migrate_SSP_LeftNavigationBarPage(this.page);
    await navPage.verifyLeftNavigationBar();
  }
);

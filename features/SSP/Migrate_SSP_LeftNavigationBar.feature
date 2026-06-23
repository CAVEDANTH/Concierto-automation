# Feature: Migrate SSP – Left Navigation Bar Validation
#
# Validates the left side navigation bar after login.
#
# Flow:
#   1. Log in to SSP.
#   2. Hover over all 8 nav icons in the collapsed/minimized sidebar to
#      confirm they are all present.
#   3. Click the expand toggle button to open the sidebar.
#   4. Verify all 8 item labels are visible in the expanded sidebar.
#
# Eight nav items: Dashboard, Migration Preparation, Cloud Ignite, Cloud Mach,
#                  CMDB, Reports, Admin, Concierto Support.
#
# Run:
#   npx bddgen && cross-env PROJECT=migrate ENV=SSP npx playwright test \
#     --project=migrate verticals/migrate/features/Migrate_SSP_LeftNavigationBar.feature

Feature: Migrate SSP Left Navigation Bar

  @migrate @ssp @navigation @2.0
  Scenario: Left navigation bar shows all eight items when minimized and when expanded
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user
    Then I hover over all eight left navigation bar icons to verify they are present
    When I click the left navigation bar expand toggle button
    Then I should see all eight left navigation bar items in the expanded sidebar

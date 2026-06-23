# Feature: Migrate SSP Dashboard Validation
#
# After login, user lands on the dashboard. This feature validates:
# - Visibility of two clickable buttons: Plan Migration, Execute Migration
# - Plan Migration: Summary View, Total Plans, Approved Plans, Pending Approval,
#   Rejected Plans, Plans By Department, Plans By Workspace
# - Execute Migration: Summary View, Approved/Completed/In-Progress/Failed Migrations,
#   Completed Migrations By Source/Target/OS
#
# Run with: cross-env PROJECT=migrate ENV=SSP npx playwright test --project=migrate --grep "@ssp-dashboard"

Feature: Migrate SSP Dashboard Validation

  @migrate @ssp @dashboard @ssp-dashboard @2.0
  Scenario: Dashboard shows Plan Migration and Execute Migration sections
    Given I navigate to the SSP login page
    And I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user
    And I should see the SSP dashboard with Plan Migration and Execute Migration buttons
    When I validate the full SSP dashboard (Plan Migration and Execute Migration)

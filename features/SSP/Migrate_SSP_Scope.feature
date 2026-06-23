# Feature: Migrate SSP – Migration Scope Creation (Complete)
#
# End-to-end creation of a migration scope. Steps will be added incrementally:
# 1. Basic Details (IP Address) – this scenario
# 2. (Next) Add more steps for complete scope creation
#
# Config: verticals/migrate/data/ssp/migrationPreparation.json
# Tagged @2.0.
# Run home page sanity: --grep "@homepage" or run scenario "Migration Preparation home page visible"

Feature: Migrate SSP Migration Scope Creation

  @migrate @ssp @scope @homepage @2.0
  Scenario: Migration Preparation home page visible
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user
    Given I am on the Migration Preparation home page
    Then I should see the Migration Preparation home page

  @migrate @ssp @scope @2.0
  Scenario: Create migration scope basic details for IP Address from config
    # Login (SSP)
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user
    # Migration Preparation – Basic Details (IP Address)
    Given I am on the Migration Preparation basic details page
    When I fill and save basic details for IP Address scope from config
    Then the migration scope basic details should be saved successfully
    # Migration Preparation – Source and Target Environment
    When I fill and save source and target environment from config
    Then the source and target environment should be saved successfully
    # Migration Preparation – Replication Server
    When I add replication server from config
    Then replication server should be saved successfully
    # Migration Preparation – Replication Server Validation
    When I complete replication server validation from config
    Then replication server validation should complete and I am on the next step
    # Migration Preparation – Credentials
    When I add Windows and Linux credentials from config
    Then credentials should be saved and I am on the next step
    # Migration Preparation – Source VMs
    When I add source VMs from config
    Then source VMs should be saved and I am on the next step
    # Migration Preparation – VM Validation
    When I complete VM validation from config
    Then VM validation should complete and I am on the next step
    # Migration Preparation – Notify Team
    When I complete notify team from config
    Then notify team should complete and Cloud Ignite is visible

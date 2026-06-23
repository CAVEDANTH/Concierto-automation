# Feature: Migrate SSP – File-Based Discovery
#
# End-to-end flow: create a File Inventory scope, then perform the full
# file-based discovery lifecycle from Cloud Ignite through Component Details.
#
# Config: data/ssp/migrationPreparation.json
#   basicDetails.fileScope         – location, dataCenter, scopeNamePrefix
#   fileScopeSourceAndTarget       – VMware vCenter source + AWS target
#   fileScopeUpload                – uploadOption, filePath, transformationMapping
# Tagged @2.0
#
# Run:
#   npx bddgen && cross-env PROJECT=migrate ENV=SSP npx playwright test \
#     --project=migrate verticals/migrate/features/Migrate_SSP_FileBasedDiscovery.feature --headed

Feature: Migrate SSP File-Based Discovery

  @migrate @ssp @file-discovery @2.0
  Scenario: Create file inventory scope and run file-based discovery
    # ── Login ────────────────────────────────────────────────────────────────
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user

    # ── Migration Preparation – Basic Details (File Inventory) ────────────────
    Given I am on the Migration Preparation basic details page
    When I fill and save file scope basic details from config
    Then the migration scope basic details should be saved successfully

    # ── Migration Preparation – Source and Target Environment ─────────────────
    When I fill and save file scope source and target environment from config
    Then the file scope source and target environment should be saved successfully

    # ── Migration Preparation – Upload File + Transformation Mapping ──────────
    When I complete the file scope upload step from config
    Then the file scope upload and transformation mapping should be completed successfully

    # ── Migration Preparation – Notify Team → Cloud Ignite ───────────────────
    When I complete notify team from config
    Then notify team should complete and Cloud Ignite is visible

    # ── File-Based Discovery – Create Discovery ───────────────────────────────
    When I create the file-based discovery from the file scope
    Then the file-based discovery should be created successfully

    # ── File-Based Discovery – Activate ──────────────────────────────────────
    When I activate the file-based discovery
    Then the file-based discovery should be activated successfully

    # ── File-Based Discovery – Wait for Completion ───────────────────────────
    When I wait for the file-based discovery to complete
    Then the file-based discovery should be completed successfully

    # ── File-Based Discovery – Verify Logs ───────────────────────────────────
    When I verify the file-based discovery logs
    Then the file-based discovery logs should show no errors

    # ── File-Based Discovery – Component Details ──────────────────────────────
    When I view the component details for the file-based discovery
    Then the file-based discovery component details should be stored for future use

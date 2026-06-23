# Feature: Migrate SSP – File Inventory Scope Creation
#
# End-to-end scope creation with File Inventory discovery source type.
# Steps: Login → Basic Details → Source & Target Environment → Upload File → Notify Team
#
# Config: data/ssp/migrationPreparation.json
#   basicDetails.fileScope          – form values
#   fileScopeSourceAndTarget        – environments / accounts / regions
#   fileScopeUpload                 – upload option (e.g. Other Files), transformation mapping, then file path
#                                     UI order: option → Add mapping → Save+toast → upload file → toast → Next
# Account IDs: .env.SSP → FILE_SOURCE_ACCOUNT_ID / FILE_TARGET_ACCOUNT_ID
# Tagged @2.0
#
# Run:
#   npx bddgen && cross-env PROJECT=migrate ENV=SSP npx playwright test \
#     --project=migrate verticals/migrate/features/Migrate_SSP_FileScope.feature --headed

Feature: Migrate SSP File Inventory Scope Creation

  @migrate @ssp @file-scope @2.0
  Scenario: Create file inventory scope with upload and transformation mapping
    # Login
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user
    # Basic Details
    Given I am on the Migration Preparation basic details page
    When I fill and save file scope basic details from config
    Then the migration scope basic details should be saved successfully
    # Source and Target Environment
    When I fill and save file scope source and target environment from config
    Then the file scope source and target environment should be saved successfully
    # Upload File + Transformation Mapping
    When I complete the file scope upload step from config
    Then the file scope upload and transformation mapping should be completed successfully
    # Notify Team
    When I complete notify team from config
    Then notify team should complete and Cloud Ignite is visible

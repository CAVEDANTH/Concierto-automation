# Feature: Migrate SSP – E2E Migration
#
# Combined end-to-end flow:
# 1. Host-Based Discovery (IP Scope -> CMDB)
# 2. File-Based Discovery (File Scope -> CMDB)
# 3. Assessment Creation (using the dynamically generated File Scope) -> Approvals
#
# Configs:
#   data/ssp/migrationPreparation.json (for discoveries)
#   data/ssp/assessment.json (for assessment review)
#
# Run:
#   npx bddgen && cross-env PROJECT=migrate ENV=ssp npx playwright test \
#     --project=migrate verticals/migrate/features/SSP/Migrate_SSP_E2E_Migration.feature --headed

Feature: Migrate SSP End-to-End Migration

  @migrate @ssp @e2e @2.0
  Scenario: Run Host Discovery, File Discovery, and Complete Assessment Flow
    # =========================================================================
    # PART 1: LOGIN
    # =========================================================================
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user

    # =========================================================================
    # PART 2: HOST-BASED DISCOVERY
    # =========================================================================
    # ── Migration Preparation (IP Scope) ──
    Given I am on the Migration Preparation basic details page
    When I fill and save basic details for IP Address scope from config
    Then the migration scope basic details should be saved successfully

    When I fill and save source and target environment from config
    Then the source and target environment should be saved successfully

    When I add replication server from config
    Then replication server should be saved successfully
    When I complete replication server validation from config
    Then replication server validation should complete and I am on the next step

    When I add Windows and Linux credentials from config
    Then credentials should be saved and I am on the next step

    When I add source VMs from config
    Then source VMs should be saved and I am on the next step

    When I complete VM validation from config
    Then VM validation should complete and I am on the next step

    When I complete notify team from config
    Then notify team should complete and Cloud Ignite is visible

    # ── Host-Based Discovery execution ──
    When I create the host-based discovery from the IP scope
    Then the host-based discovery should be created successfully

    When I activate the host-based discovery
    Then the host-based discovery should be activated successfully

    When I launch the host-based discovery with servers from config
    When I wait for the host-based discovery to complete
    Then the host-based discovery should be completed successfully

    When I verify the host-based discovery logs
    Then the host-based discovery logs should show no errors

    When I view the component details for the host-based discovery
    Then the component details should be stored for future use

    # =========================================================================
    # PART 3: FILE-BASED DISCOVERY
    # =========================================================================
    # ── Migration Preparation (File Scope) ──
    # User needs to be back on Migration Preparation to start a new scope
    Given I am on the Migration Preparation basic details page
    
    When I fill and save file scope basic details from config
    Then the migration scope basic details should be saved successfully

    When I fill and save file scope source and target environment from config
    Then the file scope source and target environment should be saved successfully

    When I complete the file scope upload step from config
    Then the file scope upload and transformation mapping should be completed successfully

    When I complete notify team from config
    Then notify team should complete and Cloud Ignite is visible

    # ── File-Based Discovery execution ──
    When I create the file-based discovery from the file scope
    Then the file-based discovery should be created successfully

    When I activate the file-based discovery
    Then the file-based discovery should be activated successfully

    When I wait for the file-based discovery to complete
    Then the file-based discovery should be completed successfully

    When I verify the file-based discovery logs
    Then the file-based discovery logs should show no errors

    When I view the component details for the file-based discovery
    Then the file-based discovery component details should be stored for future use

    # =========================================================================
    # PART 4: ASSESSMENT CREATION & REVIEW
    # =========================================================================
    When I navigate to the SSP Assessment module
    And I initialize a new assessment using the dynamically generated File scope name
    Then the assessment should reach "Completed" status

    # Review Assessment
    When I click review assessment
    And I validate the Discovered Real Estate data
    And I navigate through Application summary and Major Dependencies
    And I validate VM Summary and Consumption Based Analysis
    
    # Upload Questionnaires
    And I upload the Assessment Questionnaire from config
    And I upload the Executive Questionnaire from config
    
    # Recommendations & Approvals
    And I configure Recommendation and Selections based on config
    And I navigate through Migration Decisions to Appendix
    And I approve the assessment as CAB approver and submit email

    # CAB Approver – Login, Approve, Verify
    When I logout as the current user
    Then I should see the SSP login page heading "Welcome!"
    When I login as the CAB approver
    And I navigate to the Application Assessment Report page
    And I search for the created assessment in the assessment report
    And I approve the created assessment in the application assessment report
    Then the assessment should show Approved status in the application assessment report
    When I logout as the current user
    Then I should see the SSP login page heading "Welcome!"

    # Re-login as standard user
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user

    # Migration Wave Plan (Cloud Ignite → Mobilize)
    When I create a migration wave plan from config
    Then the migration wave plan should be created successfully

    # Workload Landing Zone – Use Existing
    When I configure the workload landing zone using existing from config

    # Move Group
    When I create the move group from config

    # CAB approver — approve migration wave plan (My Approvals on Dashboard)
    When I logout as the current user
    Then I should see the SSP login page heading "Welcome!"
    When I login as the CAB approver
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user
    When I navigate to the SSP Dashboard
    And I approve the migration wave plan from My Approvals on the dashboard
    When I logout as the current user
    Then I should see the SSP login page heading "Welcome!"

    # Standard user — Execute Migration (Cloud Mach) and verify VMs Active
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user
    When I open Execute Migration from Cloud Mach and verify all VMs are Active for the wave plan
    And I start the migration now

    Then the SSP assessment workflow should be successfully completed

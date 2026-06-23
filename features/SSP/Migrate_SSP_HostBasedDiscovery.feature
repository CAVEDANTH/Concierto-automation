# Feature: Migrate SSP – Host-Based Discovery
#
# End-to-end flow: create an IP-based scope, then perform the full
# host-based discovery lifecycle from Cloud Ignite through Component Details.
#
# Config: data/ssp/migrationPreparation.json
#   basicDetails.ipAddress        – scope basic details
#   sourceAndTargetEnvironment    – VMware source, AWS target
#   sourceVms.vms                 – IP list (Windows + Linux VMs)
#   credentials                   – windows + linux credential names
#   replicationServer             – replication server config
# Account IDs: .env.SSP → IP_TARGET_ACCOUNT_ID
# Tagged @2.0
#
# Run:
#   npx bddgen && cross-env PROJECT=migrate ENV=SSP npx playwright test \
#     --project=migrate verticals/migrate/features/Migrate_SSP_HostBasedDiscovery.feature --headed

Feature: Migrate SSP Host-Based Discovery

  @migrate @ssp @host-discovery @2.0
  Scenario: Create IP scope and run host-based discovery
    # ── Login ───────────────────────────────────────────────────────────────
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user

    # ── Migration Preparation – Basic Details (IP Address) ─────────────────
    Given I am on the Migration Preparation basic details page
    When I fill and save basic details for IP Address scope from config
    Then the migration scope basic details should be saved successfully

    # ── Migration Preparation – Source and Target Environment ───────────────
    When I fill and save source and target environment from config
    Then the source and target environment should be saved successfully

    # ── Migration Preparation – Replication Server ───────────────────────
    When I add replication server from config
    Then replication server should be saved successfully
    When I complete replication server validation from config
    Then replication server validation should complete and I am on the next step

    # ── Migration Preparation – Credentials ────────────────────────────────
    When I add Windows and Linux credentials from config
    Then credentials should be saved and I am on the next step

    # ── Migration Preparation – Source VMs ─────────────────────────────────
    When I add source VMs from config
    Then source VMs should be saved and I am on the next step

    # ── Migration Preparation – VM Validation ───────────────────────────────
    When I complete VM validation from config
    Then VM validation should complete and I am on the next step

    # ── Migration Preparation – Notify Team → Cloud Ignite ─────────────────
    When I complete notify team from config
    Then notify team should complete and Cloud Ignite is visible

    # ── Host-Based Discovery – Create Discovery ─────────────────────────────
    When I create the host-based discovery from the IP scope
    Then the host-based discovery should be created successfully

    # ── Host-Based Discovery – Activate ────────────────────────────────────
    When I activate the host-based discovery
    Then the host-based discovery should be activated successfully

    # ── Host-Based Discovery – Launch + Wait ───────────────────────────────
    When I launch the host-based discovery with servers from config
    When I wait for the host-based discovery to complete
    Then the host-based discovery should be completed successfully

    # ── Host-Based Discovery – Verify Logs ─────────────────────────────────
    When I verify the host-based discovery logs
    Then the host-based discovery logs should show no errors

    # ── Host-Based Discovery – Component Details ────────────────────────────
    When I view the component details for the host-based discovery
    Then the component details should be stored for future use

# Feature: Migrate SSP (Self-Service Portal) Login
#
# This feature covers SSP login under the Migrate 2.0 flow.
# All tests are tagged @2.0 for running next-version scenarios separately.
#
# Run only 2.0 scenarios: npx bddgen && cross-env PROJECT=migrate ENV=SSP npx playwright test --project=migrate --grep "@2.0"
# (Use ENV=SSP so verticals/migrate/.env.SSP is loaded for BASE_URL and credentials.)
#
# Flow:
# 1. Navigate to SSP base URL
# 2. Validate login page heading "Welcome!"
# 3. Enter username
# 4. Enter password
# 5. Click Login
# 6. Wait for loader (if any) during login
# 7. Validate post-login heading "Welcome ${username}"

Feature: Migrate SSP Login

  @migrate @ssp @login @2.0
  Scenario: Valid user can login to SSP and see welcome heading
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user

  @migrate @ssp @login @2.0
  Scenario: Invalid credentials show error toaster
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter invalid SSP username and password
    And I click SSP login button
    Then I should see the SSP login error toaster

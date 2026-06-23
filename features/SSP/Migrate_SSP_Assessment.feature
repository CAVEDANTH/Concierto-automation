Feature: SSP Online Assessment Creation

  @ssp @assessment @online @2.0
  Scenario: Create and complete an online assessment in SSP
    # Login
    Given I navigate to the SSP login page
    Then I should see the SSP login page heading "Welcome!"
    When I enter SSP username
    And I enter SSP password
    And I click SSP login button
    And I wait for SSP login loader if present
    Then I should see the SSP welcome heading for the logged-in user

    # Assessment Creation
    When I navigate to the SSP Assessment module
    And I initialize a new assessment using scope from config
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

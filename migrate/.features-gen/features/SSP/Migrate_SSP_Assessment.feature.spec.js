// Generated from: features\SSP\Migrate_SSP_Assessment.feature
import { test } from "../../../../core/fixtures/fixtures.ts";

test.describe('SSP Online Assessment Creation', () => {

  test('Create and complete an online assessment in SSP', { tag: ['@ssp', '@assessment', '@online', '@2.0'] }, async ({ Given, When, Then, And }) => { 
    await Given('I navigate to the SSP login page'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await When('I navigate to the SSP Assessment module'); 
    await And('I initialize a new assessment using scope from config'); 
    await Then('the assessment should reach "Completed" status'); 
    await When('I click review assessment'); 
    await And('I validate the Discovered Real Estate data'); 
    await And('I navigate through Application summary and Major Dependencies'); 
    await And('I validate VM Summary and Consumption Based Analysis'); 
    await And('I upload the Assessment Questionnaire from config'); 
    await And('I upload the Executive Questionnaire from config'); 
    await And('I configure Recommendation and Selections based on config'); 
    await And('I navigate through Migration Decisions to Appendix'); 
    await And('I approve the assessment as CAB approver and submit email'); 
    await When('I logout as the current user'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I login as the CAB approver'); 
    await And('I navigate to the Application Assessment Report page'); 
    await And('I search for the created assessment in the assessment report'); 
    await And('I approve the created assessment in the application assessment report'); 
    await Then('the assessment should show Approved status in the application assessment report'); 
    await When('I logout as the current user'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await When('I create a migration wave plan from config'); 
    await Then('the migration wave plan should be created successfully'); 
    await When('I configure the workload landing zone using existing from config'); 
    await When('I create the move group from config'); 
    await When('I logout as the current user'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I login as the CAB approver'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await When('I navigate to the SSP Dashboard'); 
    await And('I approve the migration wave plan from My Approvals on the dashboard'); 
    await When('I logout as the current user'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await When('I open Execute Migration from Cloud Mach and verify all VMs are Active for the wave plan'); 
    await And('I start the migration now'); 
    await Then('the SSP assessment workflow should be successfully completed'); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('features\\SSP\\Migrate_SSP_Assessment.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
  $world: [({ world }, use) => use(world), { scope: 'test', box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":6,"pickleLine":4,"tags":["@ssp","@assessment","@online","@2.0"],"steps":[{"pwStepLine":7,"gherkinStepLine":6,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":7,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":9,"gherkinStepLine":8,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":10,"gherkinStepLine":9,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":11,"gherkinStepLine":10,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":11,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":12,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":14,"gherkinStepLine":15,"keywordType":"Action","textWithKeyword":"When I navigate to the SSP Assessment module","stepMatchArguments":[]},{"pwStepLine":15,"gherkinStepLine":16,"keywordType":"Action","textWithKeyword":"And I initialize a new assessment using scope from config","stepMatchArguments":[]},{"pwStepLine":16,"gherkinStepLine":17,"keywordType":"Outcome","textWithKeyword":"Then the assessment should reach \"Completed\" status","stepMatchArguments":[{"group":{"start":28,"value":"\"Completed\"","children":[{"start":29,"value":"Completed","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":17,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"When I click review assessment","stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"And I validate the Discovered Real Estate data","stepMatchArguments":[]},{"pwStepLine":19,"gherkinStepLine":22,"keywordType":"Action","textWithKeyword":"And I navigate through Application summary and Major Dependencies","stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":23,"keywordType":"Action","textWithKeyword":"And I validate VM Summary and Consumption Based Analysis","stepMatchArguments":[]},{"pwStepLine":21,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"And I upload the Assessment Questionnaire from config","stepMatchArguments":[]},{"pwStepLine":22,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I upload the Executive Questionnaire from config","stepMatchArguments":[]},{"pwStepLine":23,"gherkinStepLine":30,"keywordType":"Action","textWithKeyword":"And I configure Recommendation and Selections based on config","stepMatchArguments":[]},{"pwStepLine":24,"gherkinStepLine":31,"keywordType":"Action","textWithKeyword":"And I navigate through Migration Decisions to Appendix","stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":32,"keywordType":"Action","textWithKeyword":"And I approve the assessment as CAB approver and submit email","stepMatchArguments":[]},{"pwStepLine":26,"gherkinStepLine":35,"keywordType":"Action","textWithKeyword":"When I logout as the current user","stepMatchArguments":[]},{"pwStepLine":27,"gherkinStepLine":36,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":28,"gherkinStepLine":37,"keywordType":"Action","textWithKeyword":"When I login as the CAB approver","stepMatchArguments":[]},{"pwStepLine":29,"gherkinStepLine":38,"keywordType":"Action","textWithKeyword":"And I navigate to the Application Assessment Report page","stepMatchArguments":[]},{"pwStepLine":30,"gherkinStepLine":39,"keywordType":"Action","textWithKeyword":"And I search for the created assessment in the assessment report","stepMatchArguments":[]},{"pwStepLine":31,"gherkinStepLine":40,"keywordType":"Action","textWithKeyword":"And I approve the created assessment in the application assessment report","stepMatchArguments":[]},{"pwStepLine":32,"gherkinStepLine":41,"keywordType":"Outcome","textWithKeyword":"Then the assessment should show Approved status in the application assessment report","stepMatchArguments":[]},{"pwStepLine":33,"gherkinStepLine":42,"keywordType":"Action","textWithKeyword":"When I logout as the current user","stepMatchArguments":[]},{"pwStepLine":34,"gherkinStepLine":43,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":35,"gherkinStepLine":46,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":36,"gherkinStepLine":47,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":37,"gherkinStepLine":48,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":38,"gherkinStepLine":49,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":39,"gherkinStepLine":50,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":40,"gherkinStepLine":53,"keywordType":"Action","textWithKeyword":"When I create a migration wave plan from config","stepMatchArguments":[]},{"pwStepLine":41,"gherkinStepLine":54,"keywordType":"Outcome","textWithKeyword":"Then the migration wave plan should be created successfully","stepMatchArguments":[]},{"pwStepLine":42,"gherkinStepLine":57,"keywordType":"Action","textWithKeyword":"When I configure the workload landing zone using existing from config","stepMatchArguments":[]},{"pwStepLine":43,"gherkinStepLine":60,"keywordType":"Action","textWithKeyword":"When I create the move group from config","stepMatchArguments":[]},{"pwStepLine":44,"gherkinStepLine":63,"keywordType":"Action","textWithKeyword":"When I logout as the current user","stepMatchArguments":[]},{"pwStepLine":45,"gherkinStepLine":64,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":46,"gherkinStepLine":65,"keywordType":"Action","textWithKeyword":"When I login as the CAB approver","stepMatchArguments":[]},{"pwStepLine":47,"gherkinStepLine":66,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":48,"gherkinStepLine":67,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":49,"gherkinStepLine":68,"keywordType":"Action","textWithKeyword":"When I navigate to the SSP Dashboard","stepMatchArguments":[]},{"pwStepLine":50,"gherkinStepLine":69,"keywordType":"Action","textWithKeyword":"And I approve the migration wave plan from My Approvals on the dashboard","stepMatchArguments":[]},{"pwStepLine":51,"gherkinStepLine":70,"keywordType":"Action","textWithKeyword":"When I logout as the current user","stepMatchArguments":[]},{"pwStepLine":52,"gherkinStepLine":71,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":53,"gherkinStepLine":74,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":54,"gherkinStepLine":75,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":55,"gherkinStepLine":76,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":56,"gherkinStepLine":77,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":57,"gherkinStepLine":78,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":58,"gherkinStepLine":79,"keywordType":"Action","textWithKeyword":"When I open Execute Migration from Cloud Mach and verify all VMs are Active for the wave plan","stepMatchArguments":[]},{"pwStepLine":59,"gherkinStepLine":80,"keywordType":"Action","textWithKeyword":"And I start the migration now","stepMatchArguments":[]},{"pwStepLine":60,"gherkinStepLine":82,"keywordType":"Outcome","textWithKeyword":"Then the SSP assessment workflow should be successfully completed","stepMatchArguments":[]}]},
]; // bdd-data-end
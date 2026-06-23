// Generated from: features\SSP\Migrate_SSP_Dashboard.feature
import { test } from "../../../../core/fixtures/fixtures.ts";

test.describe('Migrate SSP Dashboard Validation', () => {

  test('Dashboard shows Plan Migration and Execute Migration sections', { tag: ['@migrate', '@ssp', '@dashboard', '@ssp-dashboard', '@2.0'] }, async ({ Given, When, Then, And }) => { 
    await Given('I navigate to the SSP login page'); 
    await And('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await And('I should see the SSP dashboard with Plan Migration and Execute Migration buttons'); 
    await When('I validate the full SSP dashboard (Plan Migration and Execute Migration)'); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('features\\SSP\\Migrate_SSP_Dashboard.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
  $world: [({ world }, use) => use(world), { scope: 'test', box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":6,"pickleLine":15,"tags":["@migrate","@ssp","@dashboard","@ssp-dashboard","@2.0"],"steps":[{"pwStepLine":7,"gherkinStepLine":16,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":17,"keywordType":"Context","textWithKeyword":"And I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":9,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":10,"gherkinStepLine":19,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":11,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":21,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":22,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":14,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"And I should see the SSP dashboard with Plan Migration and Execute Migration buttons","stepMatchArguments":[]},{"pwStepLine":15,"gherkinStepLine":24,"keywordType":"Action","textWithKeyword":"When I validate the full SSP dashboard (Plan Migration and Execute Migration)","stepMatchArguments":[]}]},
]; // bdd-data-end
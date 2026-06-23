// Generated from: features\SSP\Migrate_SSP_LeftNavigationBar.feature
import { test } from "../../../../core/fixtures/fixtures.ts";

test.describe('Migrate SSP Left Navigation Bar', () => {

  test('Left navigation bar shows all eight items when minimized and when expanded', { tag: ['@migrate', '@ssp', '@navigation', '@2.0'] }, async ({ Given, When, Then, And }) => { 
    await Given('I navigate to the SSP login page'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await Then('I hover over all eight left navigation bar icons to verify they are present'); 
    await When('I click the left navigation bar expand toggle button'); 
    await Then('I should see all eight left navigation bar items in the expanded sidebar'); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('features\\SSP\\Migrate_SSP_LeftNavigationBar.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
  $world: [({ world }, use) => use(world), { scope: 'test', box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":6,"pickleLine":22,"tags":["@migrate","@ssp","@navigation","@2.0"],"steps":[{"pwStepLine":7,"gherkinStepLine":23,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":24,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":9,"gherkinStepLine":25,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":10,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":11,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":29,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":14,"gherkinStepLine":30,"keywordType":"Outcome","textWithKeyword":"Then I hover over all eight left navigation bar icons to verify they are present","stepMatchArguments":[]},{"pwStepLine":15,"gherkinStepLine":31,"keywordType":"Action","textWithKeyword":"When I click the left navigation bar expand toggle button","stepMatchArguments":[]},{"pwStepLine":16,"gherkinStepLine":32,"keywordType":"Outcome","textWithKeyword":"Then I should see all eight left navigation bar items in the expanded sidebar","stepMatchArguments":[]}]},
]; // bdd-data-end
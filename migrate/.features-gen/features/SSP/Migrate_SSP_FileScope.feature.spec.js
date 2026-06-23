// Generated from: features\SSP\Migrate_SSP_FileScope.feature
import { test } from "../../../../core/fixtures/fixtures.ts";

test.describe('Migrate SSP File Inventory Scope Creation', () => {

  test('Create file inventory scope with upload and transformation mapping', { tag: ['@migrate', '@ssp', '@file-scope', '@2.0'] }, async ({ Given, When, Then, And }) => { 
    await Given('I navigate to the SSP login page'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await Given('I am on the Migration Preparation basic details page'); 
    await When('I fill and save file scope basic details from config'); 
    await Then('the migration scope basic details should be saved successfully'); 
    await When('I fill and save file scope source and target environment from config'); 
    await Then('the file scope source and target environment should be saved successfully'); 
    await When('I complete the file scope upload step from config'); 
    await Then('the file scope upload and transformation mapping should be completed successfully'); 
    await When('I complete notify team from config'); 
    await Then('notify team should complete and Cloud Ignite is visible'); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('features\\SSP\\Migrate_SSP_FileScope.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
  $world: [({ world }, use) => use(world), { scope: 'test', box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":6,"pickleLine":21,"tags":["@migrate","@ssp","@file-scope","@2.0"],"steps":[{"pwStepLine":7,"gherkinStepLine":23,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":24,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":9,"gherkinStepLine":25,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":10,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":11,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":29,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":14,"gherkinStepLine":31,"keywordType":"Context","textWithKeyword":"Given I am on the Migration Preparation basic details page","stepMatchArguments":[]},{"pwStepLine":15,"gherkinStepLine":32,"keywordType":"Action","textWithKeyword":"When I fill and save file scope basic details from config","stepMatchArguments":[]},{"pwStepLine":16,"gherkinStepLine":33,"keywordType":"Outcome","textWithKeyword":"Then the migration scope basic details should be saved successfully","stepMatchArguments":[]},{"pwStepLine":17,"gherkinStepLine":35,"keywordType":"Action","textWithKeyword":"When I fill and save file scope source and target environment from config","stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":36,"keywordType":"Outcome","textWithKeyword":"Then the file scope source and target environment should be saved successfully","stepMatchArguments":[]},{"pwStepLine":19,"gherkinStepLine":38,"keywordType":"Action","textWithKeyword":"When I complete the file scope upload step from config","stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":39,"keywordType":"Outcome","textWithKeyword":"Then the file scope upload and transformation mapping should be completed successfully","stepMatchArguments":[]},{"pwStepLine":21,"gherkinStepLine":41,"keywordType":"Action","textWithKeyword":"When I complete notify team from config","stepMatchArguments":[]},{"pwStepLine":22,"gherkinStepLine":42,"keywordType":"Outcome","textWithKeyword":"Then notify team should complete and Cloud Ignite is visible","stepMatchArguments":[]}]},
]; // bdd-data-end
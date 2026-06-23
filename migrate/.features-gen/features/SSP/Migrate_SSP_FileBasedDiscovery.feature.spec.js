// Generated from: features\SSP\Migrate_SSP_FileBasedDiscovery.feature
import { test } from "../../../../core/fixtures/fixtures.ts";

test.describe('Migrate SSP File-Based Discovery', () => {

  test('Create file inventory scope and run file-based discovery', { tag: ['@migrate', '@ssp', '@file-discovery', '@2.0'] }, async ({ Given, When, Then, And }) => { 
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
    await When('I create the file-based discovery from the file scope'); 
    await Then('the file-based discovery should be created successfully'); 
    await When('I activate the file-based discovery'); 
    await Then('the file-based discovery should be activated successfully'); 
    await When('I wait for the file-based discovery to complete'); 
    await Then('the file-based discovery should be completed successfully'); 
    await When('I verify the file-based discovery logs'); 
    await Then('the file-based discovery logs should show no errors'); 
    await When('I view the component details for the file-based discovery'); 
    await Then('the file-based discovery component details should be stored for future use'); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('features\\SSP\\Migrate_SSP_FileBasedDiscovery.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
  $world: [({ world }, use) => use(world), { scope: 'test', box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":6,"pickleLine":19,"tags":["@migrate","@ssp","@file-discovery","@2.0"],"steps":[{"pwStepLine":7,"gherkinStepLine":21,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":22,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":9,"gherkinStepLine":23,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":10,"gherkinStepLine":24,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":11,"gherkinStepLine":25,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":27,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":14,"gherkinStepLine":30,"keywordType":"Context","textWithKeyword":"Given I am on the Migration Preparation basic details page","stepMatchArguments":[]},{"pwStepLine":15,"gherkinStepLine":31,"keywordType":"Action","textWithKeyword":"When I fill and save file scope basic details from config","stepMatchArguments":[]},{"pwStepLine":16,"gherkinStepLine":32,"keywordType":"Outcome","textWithKeyword":"Then the migration scope basic details should be saved successfully","stepMatchArguments":[]},{"pwStepLine":17,"gherkinStepLine":35,"keywordType":"Action","textWithKeyword":"When I fill and save file scope source and target environment from config","stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":36,"keywordType":"Outcome","textWithKeyword":"Then the file scope source and target environment should be saved successfully","stepMatchArguments":[]},{"pwStepLine":19,"gherkinStepLine":39,"keywordType":"Action","textWithKeyword":"When I complete the file scope upload step from config","stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":40,"keywordType":"Outcome","textWithKeyword":"Then the file scope upload and transformation mapping should be completed successfully","stepMatchArguments":[]},{"pwStepLine":21,"gherkinStepLine":43,"keywordType":"Action","textWithKeyword":"When I complete notify team from config","stepMatchArguments":[]},{"pwStepLine":22,"gherkinStepLine":44,"keywordType":"Outcome","textWithKeyword":"Then notify team should complete and Cloud Ignite is visible","stepMatchArguments":[]},{"pwStepLine":23,"gherkinStepLine":47,"keywordType":"Action","textWithKeyword":"When I create the file-based discovery from the file scope","stepMatchArguments":[]},{"pwStepLine":24,"gherkinStepLine":48,"keywordType":"Outcome","textWithKeyword":"Then the file-based discovery should be created successfully","stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":51,"keywordType":"Action","textWithKeyword":"When I activate the file-based discovery","stepMatchArguments":[]},{"pwStepLine":26,"gherkinStepLine":52,"keywordType":"Outcome","textWithKeyword":"Then the file-based discovery should be activated successfully","stepMatchArguments":[]},{"pwStepLine":27,"gherkinStepLine":55,"keywordType":"Action","textWithKeyword":"When I wait for the file-based discovery to complete","stepMatchArguments":[]},{"pwStepLine":28,"gherkinStepLine":56,"keywordType":"Outcome","textWithKeyword":"Then the file-based discovery should be completed successfully","stepMatchArguments":[]},{"pwStepLine":29,"gherkinStepLine":59,"keywordType":"Action","textWithKeyword":"When I verify the file-based discovery logs","stepMatchArguments":[]},{"pwStepLine":30,"gherkinStepLine":60,"keywordType":"Outcome","textWithKeyword":"Then the file-based discovery logs should show no errors","stepMatchArguments":[]},{"pwStepLine":31,"gherkinStepLine":63,"keywordType":"Action","textWithKeyword":"When I view the component details for the file-based discovery","stepMatchArguments":[]},{"pwStepLine":32,"gherkinStepLine":64,"keywordType":"Outcome","textWithKeyword":"Then the file-based discovery component details should be stored for future use","stepMatchArguments":[]}]},
]; // bdd-data-end
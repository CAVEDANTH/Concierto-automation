// Generated from: features\SSP\Migrate_SSP_Scope.feature
import { test } from "../../../../core/fixtures/fixtures.ts";

test.describe('Migrate SSP Migration Scope Creation', () => {

  test('Migration Preparation home page visible', { tag: ['@migrate', '@ssp', '@scope', '@homepage', '@2.0'] }, async ({ Given, When, Then, And }) => { 
    await Given('I navigate to the SSP login page'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await Given('I am on the Migration Preparation home page'); 
    await Then('I should see the Migration Preparation home page'); 
  });

  test('Create migration scope basic details for IP Address from config', { tag: ['@migrate', '@ssp', '@scope', '@2.0'] }, async ({ Given, When, Then, And }) => { 
    await Given('I navigate to the SSP login page'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
    await Given('I am on the Migration Preparation basic details page'); 
    await When('I fill and save basic details for IP Address scope from config'); 
    await Then('the migration scope basic details should be saved successfully'); 
    await When('I fill and save source and target environment from config'); 
    await Then('the source and target environment should be saved successfully'); 
    await When('I add replication server from config'); 
    await Then('replication server should be saved successfully'); 
    await When('I complete replication server validation from config'); 
    await Then('replication server validation should complete and I am on the next step'); 
    await When('I add Windows and Linux credentials from config'); 
    await Then('credentials should be saved and I am on the next step'); 
    await When('I add source VMs from config'); 
    await Then('source VMs should be saved and I am on the next step'); 
    await When('I complete VM validation from config'); 
    await Then('VM validation should complete and I am on the next step'); 
    await When('I complete notify team from config'); 
    await Then('notify team should complete and Cloud Ignite is visible'); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('features\\SSP\\Migrate_SSP_Scope.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
  $world: [({ world }, use) => use(world), { scope: 'test', box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":6,"pickleLine":14,"tags":["@migrate","@ssp","@scope","@homepage","@2.0"],"steps":[{"pwStepLine":7,"gherkinStepLine":15,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":16,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":9,"gherkinStepLine":17,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":10,"gherkinStepLine":18,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":11,"gherkinStepLine":19,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":20,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":21,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":14,"gherkinStepLine":22,"keywordType":"Context","textWithKeyword":"Given I am on the Migration Preparation home page","stepMatchArguments":[]},{"pwStepLine":15,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"Then I should see the Migration Preparation home page","stepMatchArguments":[]}]},
  {"pwTestLine":18,"pickleLine":26,"tags":["@migrate","@ssp","@scope","@2.0"],"steps":[{"pwStepLine":19,"gherkinStepLine":28,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":29,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":21,"gherkinStepLine":30,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":22,"gherkinStepLine":31,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":23,"gherkinStepLine":32,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":24,"gherkinStepLine":33,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":34,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":26,"gherkinStepLine":36,"keywordType":"Context","textWithKeyword":"Given I am on the Migration Preparation basic details page","stepMatchArguments":[]},{"pwStepLine":27,"gherkinStepLine":37,"keywordType":"Action","textWithKeyword":"When I fill and save basic details for IP Address scope from config","stepMatchArguments":[]},{"pwStepLine":28,"gherkinStepLine":38,"keywordType":"Outcome","textWithKeyword":"Then the migration scope basic details should be saved successfully","stepMatchArguments":[]},{"pwStepLine":29,"gherkinStepLine":40,"keywordType":"Action","textWithKeyword":"When I fill and save source and target environment from config","stepMatchArguments":[]},{"pwStepLine":30,"gherkinStepLine":41,"keywordType":"Outcome","textWithKeyword":"Then the source and target environment should be saved successfully","stepMatchArguments":[]},{"pwStepLine":31,"gherkinStepLine":43,"keywordType":"Action","textWithKeyword":"When I add replication server from config","stepMatchArguments":[]},{"pwStepLine":32,"gherkinStepLine":44,"keywordType":"Outcome","textWithKeyword":"Then replication server should be saved successfully","stepMatchArguments":[]},{"pwStepLine":33,"gherkinStepLine":46,"keywordType":"Action","textWithKeyword":"When I complete replication server validation from config","stepMatchArguments":[]},{"pwStepLine":34,"gherkinStepLine":47,"keywordType":"Outcome","textWithKeyword":"Then replication server validation should complete and I am on the next step","stepMatchArguments":[]},{"pwStepLine":35,"gherkinStepLine":49,"keywordType":"Action","textWithKeyword":"When I add Windows and Linux credentials from config","stepMatchArguments":[]},{"pwStepLine":36,"gherkinStepLine":50,"keywordType":"Outcome","textWithKeyword":"Then credentials should be saved and I am on the next step","stepMatchArguments":[]},{"pwStepLine":37,"gherkinStepLine":52,"keywordType":"Action","textWithKeyword":"When I add source VMs from config","stepMatchArguments":[]},{"pwStepLine":38,"gherkinStepLine":53,"keywordType":"Outcome","textWithKeyword":"Then source VMs should be saved and I am on the next step","stepMatchArguments":[]},{"pwStepLine":39,"gherkinStepLine":55,"keywordType":"Action","textWithKeyword":"When I complete VM validation from config","stepMatchArguments":[]},{"pwStepLine":40,"gherkinStepLine":56,"keywordType":"Outcome","textWithKeyword":"Then VM validation should complete and I am on the next step","stepMatchArguments":[]},{"pwStepLine":41,"gherkinStepLine":58,"keywordType":"Action","textWithKeyword":"When I complete notify team from config","stepMatchArguments":[]},{"pwStepLine":42,"gherkinStepLine":59,"keywordType":"Outcome","textWithKeyword":"Then notify team should complete and Cloud Ignite is visible","stepMatchArguments":[]}]},
]; // bdd-data-end
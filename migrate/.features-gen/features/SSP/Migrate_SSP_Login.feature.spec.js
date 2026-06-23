// Generated from: features\SSP\Migrate_SSP_Login.feature
import { test } from "../../../../core/fixtures/fixtures.ts";

test.describe('Migrate SSP Login', () => {

  test('Valid user can login to SSP and see welcome heading', { tag: ['@migrate', '@ssp', '@login', '@2.0'] }, async ({ Given, When, Then, And }) => { 
    await Given('I navigate to the SSP login page'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter SSP username'); 
    await And('I enter SSP password'); 
    await And('I click SSP login button'); 
    await And('I wait for SSP login loader if present'); 
    await Then('I should see the SSP welcome heading for the logged-in user'); 
  });

  test('Invalid credentials show error toaster', { tag: ['@migrate', '@ssp', '@login', '@2.0'] }, async ({ Given, When, Then, And }) => { 
    await Given('I navigate to the SSP login page'); 
    await Then('I should see the SSP login page heading "Welcome!"'); 
    await When('I enter invalid SSP username and password'); 
    await And('I click SSP login button'); 
    await Then('I should see the SSP login error toaster'); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('features\\SSP\\Migrate_SSP_Login.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
  $world: [({ world }, use) => use(world), { scope: 'test', box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":6,"pickleLine":21,"tags":["@migrate","@ssp","@login","@2.0"],"steps":[{"pwStepLine":7,"gherkinStepLine":22,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":23,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":9,"gherkinStepLine":24,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":10,"gherkinStepLine":25,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":11,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":28,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]}]},
  {"pwTestLine":16,"pickleLine":31,"tags":["@migrate","@ssp","@login","@2.0"],"steps":[{"pwStepLine":17,"gherkinStepLine":32,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":33,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":19,"gherkinStepLine":34,"keywordType":"Action","textWithKeyword":"When I enter invalid SSP username and password","stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":35,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":21,"gherkinStepLine":36,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login error toaster","stepMatchArguments":[]}]},
]; // bdd-data-end
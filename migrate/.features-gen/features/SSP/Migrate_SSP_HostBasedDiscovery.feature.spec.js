// Generated from: features\SSP\Migrate_SSP_HostBasedDiscovery.feature
import { test } from "../../../../core/fixtures/fixtures.ts";

test.describe('Migrate SSP Host-Based Discovery', () => {

  test('Create IP scope and run host-based discovery', { tag: ['@migrate', '@ssp', '@host-discovery', '@2.0'] }, async ({ Given, When, Then, And }) => { 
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
    await When('I create the host-based discovery from the IP scope'); 
    await Then('the host-based discovery should be created successfully'); 
    await When('I activate the host-based discovery'); 
    await Then('the host-based discovery should be activated successfully'); 
    await When('I launch the host-based discovery with servers from config'); 
    await When('I wait for the host-based discovery to complete'); 
    await Then('the host-based discovery should be completed successfully'); 
    await When('I verify the host-based discovery logs'); 
    await Then('the host-based discovery logs should show no errors'); 
    await When('I view the component details for the host-based discovery'); 
    await Then('the component details should be stored for future use'); 
  });

});

// == technical section ==

test.use({
  $test: [({}, use) => use(test), { scope: 'test', box: true }],
  $uri: [({}, use) => use('features\\SSP\\Migrate_SSP_HostBasedDiscovery.feature'), { scope: 'test', box: true }],
  $bddFileData: [({}, use) => use(bddFileData), { scope: "test", box: true }],
  $world: [({ world }, use) => use(world), { scope: 'test', box: true }],
});

const bddFileData = [ // bdd-data-start
  {"pwTestLine":6,"pickleLine":22,"tags":["@migrate","@ssp","@host-discovery","@2.0"],"steps":[{"pwStepLine":7,"gherkinStepLine":24,"keywordType":"Context","textWithKeyword":"Given I navigate to the SSP login page","stepMatchArguments":[]},{"pwStepLine":8,"gherkinStepLine":25,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP login page heading \"Welcome!\"","stepMatchArguments":[{"group":{"start":40,"value":"\"Welcome!\"","children":[{"start":41,"value":"Welcome!","children":[{}]},{"children":[{}]}]},"parameterTypeName":"string"}]},{"pwStepLine":9,"gherkinStepLine":26,"keywordType":"Action","textWithKeyword":"When I enter SSP username","stepMatchArguments":[]},{"pwStepLine":10,"gherkinStepLine":27,"keywordType":"Action","textWithKeyword":"And I enter SSP password","stepMatchArguments":[]},{"pwStepLine":11,"gherkinStepLine":28,"keywordType":"Action","textWithKeyword":"And I click SSP login button","stepMatchArguments":[]},{"pwStepLine":12,"gherkinStepLine":29,"keywordType":"Action","textWithKeyword":"And I wait for SSP login loader if present","stepMatchArguments":[]},{"pwStepLine":13,"gherkinStepLine":30,"keywordType":"Outcome","textWithKeyword":"Then I should see the SSP welcome heading for the logged-in user","stepMatchArguments":[]},{"pwStepLine":14,"gherkinStepLine":33,"keywordType":"Context","textWithKeyword":"Given I am on the Migration Preparation basic details page","stepMatchArguments":[]},{"pwStepLine":15,"gherkinStepLine":34,"keywordType":"Action","textWithKeyword":"When I fill and save basic details for IP Address scope from config","stepMatchArguments":[]},{"pwStepLine":16,"gherkinStepLine":35,"keywordType":"Outcome","textWithKeyword":"Then the migration scope basic details should be saved successfully","stepMatchArguments":[]},{"pwStepLine":17,"gherkinStepLine":38,"keywordType":"Action","textWithKeyword":"When I fill and save source and target environment from config","stepMatchArguments":[]},{"pwStepLine":18,"gherkinStepLine":39,"keywordType":"Outcome","textWithKeyword":"Then the source and target environment should be saved successfully","stepMatchArguments":[]},{"pwStepLine":19,"gherkinStepLine":42,"keywordType":"Action","textWithKeyword":"When I add replication server from config","stepMatchArguments":[]},{"pwStepLine":20,"gherkinStepLine":43,"keywordType":"Outcome","textWithKeyword":"Then replication server should be saved successfully","stepMatchArguments":[]},{"pwStepLine":21,"gherkinStepLine":44,"keywordType":"Action","textWithKeyword":"When I complete replication server validation from config","stepMatchArguments":[]},{"pwStepLine":22,"gherkinStepLine":45,"keywordType":"Outcome","textWithKeyword":"Then replication server validation should complete and I am on the next step","stepMatchArguments":[]},{"pwStepLine":23,"gherkinStepLine":48,"keywordType":"Action","textWithKeyword":"When I add Windows and Linux credentials from config","stepMatchArguments":[]},{"pwStepLine":24,"gherkinStepLine":49,"keywordType":"Outcome","textWithKeyword":"Then credentials should be saved and I am on the next step","stepMatchArguments":[]},{"pwStepLine":25,"gherkinStepLine":52,"keywordType":"Action","textWithKeyword":"When I add source VMs from config","stepMatchArguments":[]},{"pwStepLine":26,"gherkinStepLine":53,"keywordType":"Outcome","textWithKeyword":"Then source VMs should be saved and I am on the next step","stepMatchArguments":[]},{"pwStepLine":27,"gherkinStepLine":56,"keywordType":"Action","textWithKeyword":"When I complete VM validation from config","stepMatchArguments":[]},{"pwStepLine":28,"gherkinStepLine":57,"keywordType":"Outcome","textWithKeyword":"Then VM validation should complete and I am on the next step","stepMatchArguments":[]},{"pwStepLine":29,"gherkinStepLine":60,"keywordType":"Action","textWithKeyword":"When I complete notify team from config","stepMatchArguments":[]},{"pwStepLine":30,"gherkinStepLine":61,"keywordType":"Outcome","textWithKeyword":"Then notify team should complete and Cloud Ignite is visible","stepMatchArguments":[]},{"pwStepLine":31,"gherkinStepLine":64,"keywordType":"Action","textWithKeyword":"When I create the host-based discovery from the IP scope","stepMatchArguments":[]},{"pwStepLine":32,"gherkinStepLine":65,"keywordType":"Outcome","textWithKeyword":"Then the host-based discovery should be created successfully","stepMatchArguments":[]},{"pwStepLine":33,"gherkinStepLine":68,"keywordType":"Action","textWithKeyword":"When I activate the host-based discovery","stepMatchArguments":[]},{"pwStepLine":34,"gherkinStepLine":69,"keywordType":"Outcome","textWithKeyword":"Then the host-based discovery should be activated successfully","stepMatchArguments":[]},{"pwStepLine":35,"gherkinStepLine":72,"keywordType":"Action","textWithKeyword":"When I launch the host-based discovery with servers from config","stepMatchArguments":[]},{"pwStepLine":36,"gherkinStepLine":73,"keywordType":"Action","textWithKeyword":"When I wait for the host-based discovery to complete","stepMatchArguments":[]},{"pwStepLine":37,"gherkinStepLine":74,"keywordType":"Outcome","textWithKeyword":"Then the host-based discovery should be completed successfully","stepMatchArguments":[]},{"pwStepLine":38,"gherkinStepLine":77,"keywordType":"Action","textWithKeyword":"When I verify the host-based discovery logs","stepMatchArguments":[]},{"pwStepLine":39,"gherkinStepLine":78,"keywordType":"Outcome","textWithKeyword":"Then the host-based discovery logs should show no errors","stepMatchArguments":[]},{"pwStepLine":40,"gherkinStepLine":81,"keywordType":"Action","textWithKeyword":"When I view the component details for the host-based discovery","stepMatchArguments":[]},{"pwStepLine":41,"gherkinStepLine":82,"keywordType":"Outcome","textWithKeyword":"Then the component details should be stored for future use","stepMatchArguments":[]}]},
]; // bdd-data-end
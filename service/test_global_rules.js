const { EvaluationConfigService } = require('./dist/services/evaluationConfigService');

async function testGlobalRules() {
  try {
    console.log('Testing global rules...');
    
    // Test getting all rules
    console.log('\n1. Getting all global rules:');
    const allRules = await EvaluationConfigService.getAllRules();
    console.log(`Found ${allRules.length} global rules:`);
    allRules.forEach(rule => {
      console.log(`  - ${rule.name} (${rule.action}, priority: ${rule.priority}, weight: ${rule.weight})`);
      console.log(`    Conditions: ${rule.conditions.length}`);
    });
    
    // Test getting config for demo site
    console.log('\n2. Getting config for demo site:');
    const config = await EvaluationConfigService.getConfig('demo-site-key-12345');
    if (config) {
      console.log(`Site: ${config.site_key}`);
      console.log(`Default action: ${config.default_action}`);
      console.log(`Rules: ${config.rules.length}`);
      config.rules.forEach(rule => {
        console.log(`  - ${rule.name} (${rule.action}, priority: ${rule.priority})`);
      });
    } else {
      console.log('No config found for demo site');
    }
    
    // Test creating a new rule
    console.log('\n3. Creating a new test rule:');
    const newRule = await EvaluationConfigService.upsertRule({
      name: 'Test Rule',
      enabled: true,
      weight: 0.4,
      priority: 3,
      action: 'CHALLENGE',
      conditions: [
        {
          field: 'keypress_count',
          operator: 'gte',
          value: 3,
          description: 'At least 3 keypresses'
        }
      ]
    });
    console.log('Created rule:', newRule.name);
    
    // Test getting all rules again
    console.log('\n4. Getting all rules after creation:');
    const updatedRules = await EvaluationConfigService.getAllRules();
    console.log(`Now have ${updatedRules.length} rules`);
    
    // Test deleting the test rule
    console.log('\n5. Deleting test rule:');
    const deleted = await EvaluationConfigService.deleteRule('Test Rule');
    console.log(`Rule deleted: ${deleted}`);
    
    console.log('\nTest completed successfully!');
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testGlobalRules();

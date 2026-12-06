/**
 * The Great Garden School OS - Headless Phase 20B Test Runner
 */

import { TestRunner } from './testRunner';
import { registerLearningOutcomesTests } from './learningOutcomesSuites';

async function main() {
  console.log('🚀 Starting Phase 20B Learning Outcomes, Rubrics, Gradebook & Portfolios Test Execution...\n');
  const runner = new TestRunner();
  registerLearningOutcomesTests(runner);

  const results = await runner.runAll();

  let totalTests = 0;
  let totalPassed = 0;
  let totalFailed = 0;

  results.forEach((suite) => {
    console.log(`\n📦 Suite: ${suite.suiteName} (${suite.cases.length} tests, ${suite.durationMs}ms)`);
    suite.cases.forEach((c) => {
      totalTests++;
      if (c.passed) {
        totalPassed++;
        console.log(`  ✅ ${c.name} (${c.durationMs}ms)`);
      } else {
        totalFailed++;
        console.log(`  ❌ ${c.name} (${c.durationMs}ms)`);
        if (c.error) {
          console.log(`     Error: ${c.error}`);
        }
      }
    });
  });

  console.log('\n==================================================');
  console.log(`🏁 Phase 20B Test Summary: ${totalPassed}/${totalTests} Passed (${totalFailed} Failed)`);
  console.log('==================================================\n');

  if (totalFailed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test execution error:', err);
  process.exit(1);
});

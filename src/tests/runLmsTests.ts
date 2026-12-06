/**
 * The Great Garden School OS - Headless LMS Test Runner
 */

process.env.NODE_ENV = 'test';
process.env.DATABASE_MODE = 'demo';
import './setupEnv';
import { TestRunner } from './testRunner';
import { registerLMSTests } from './lmsSuites';
import { registerLearningOutcomesTests } from './learningOutcomesSuites';
import { registerLiveTeachingTests } from './liveTeachingSuites';
import { registerCanteenTests } from './canteenSuites';
import { registerStoreTests } from './storeSuites';
import { registerExecutiveTests } from './executiveSuites';
import { registerIntegrationTests } from './integrationSuites';
import { registerSecurityHardeningTests } from './securityHardeningSuites';
import { registerPerformanceTests } from './performanceSuites';
import { registerDisasterRecoveryTests } from './disasterRecoverySuites';
import { registerReleaseReadinessTests } from './releaseReadinessSuites';
import { registerBackendDatabaseTests } from './backendDatabaseSuites';
import { registerBackendHardeningTests } from './backendHardeningSuites';

async function main() {
  console.log('🚀 Starting The Great Garden School OS Test Execution (LMS + Canteen + Store + Executive 22A + Integration Hub 22B + Security 22C + Performance 22D + Disaster Recovery 22E + Release Readiness 22F + Backend 22G + Hardening 22G-F)...\n');
  const runner = new TestRunner();
  registerLMSTests(runner);
  registerLearningOutcomesTests(runner);
  registerLiveTeachingTests(runner);
  registerCanteenTests(runner);
  registerStoreTests(runner);
  registerExecutiveTests(runner);
  registerIntegrationTests(runner);
  registerSecurityHardeningTests(runner);
  registerPerformanceTests(runner);
  registerDisasterRecoveryTests(runner);
  registerReleaseReadinessTests(runner);
  registerBackendDatabaseTests(runner);
  registerBackendHardeningTests(runner);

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
        console.error(`  ❌ ${c.name} (${c.durationMs}ms): ${c.error}`);
      }
    });
  });

  console.log('\n==================================================');
  console.log(`The Great Garden School OS Test Results:`);
  console.log(`Total:  ${totalTests}`);
  console.log(`Passed: ${totalPassed}`);
  console.log(`Failed: ${totalFailed}`);
  console.log('==================================================\n');

  if (totalFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});

/**
 * The Great Garden School OS - Full Node Test Registration
 * Combines browser-safe domain suites with Node-only backend/database hardening suites.
 */

import { TestRunner } from './testRunner';
import { registerBrowserSafeTests } from './suites';
import { registerBackendDatabaseTests } from './backendDatabaseSuites';
import { registerBackendHardeningTests } from './backendHardeningSuites';

export function registerAllNodeTests(runner: TestRunner) {
  registerBrowserSafeTests(runner);
  registerBackendDatabaseTests(runner);
  registerBackendHardeningTests(runner);
}

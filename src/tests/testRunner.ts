/**
 * The Great Garden School OS - Lightweight In-Browser & Headless Test Runner
 */

export interface TestCaseResult {
  name: string;
  passed: boolean;
  error?: string;
  durationMs: number;
}

export interface TestSuiteResult {
  suiteName: string;
  total: number;
  passed: number;
  failed: number;
  durationMs: number;
  cases: TestCaseResult[];
}

export class TestRunner {
  private suites: Map<string, Array<{ name: string; fn: () => void | Promise<void> }>> = new Map();

  public describe(suiteName: string, fn: () => void) {
    this.currentSuiteName = suiteName;
    this.suites.set(suiteName, []);
    fn();
    this.currentSuiteName = '';
  }

  private currentSuiteName = '';

  public it(name: string, fn: () => void | Promise<void>) {
    if (!this.currentSuiteName) {
      throw new Error('Test case declared outside describe block');
    }
    const suite = this.suites.get(this.currentSuiteName);
    if (suite) {
      suite.push({ name, fn });
    }
  }

  public async runAll(): Promise<TestSuiteResult[]> {
    const results: TestSuiteResult[] = [];

    for (const [suiteName, cases] of this.suites.entries()) {
      const suiteStart = performance.now();
      let passedCount = 0;
      let failedCount = 0;
      const caseResults: TestCaseResult[] = [];

      for (const testCase of cases) {
        const caseStart = performance.now();
        try {
          await testCase.fn();
          passedCount++;
          caseResults.push({
            name: testCase.name,
            passed: true,
            durationMs: Math.round(performance.now() - caseStart),
          });
        } catch (err: any) {
          failedCount++;
          caseResults.push({
            name: testCase.name,
            passed: false,
            error: err?.message || String(err),
            durationMs: Math.round(performance.now() - caseStart),
          });
        }
      }

      results.push({
        suiteName,
        total: cases.length,
        passed: passedCount,
        failed: failedCount,
        durationMs: Math.round(performance.now() - suiteStart),
        cases: caseResults,
      });
    }

    return results;
  }
}

export const expect = (actual: any) => ({
  toBe: (expected: any) => {
    if (actual !== expected) {
      throw new Error(`Expected ${JSON.stringify(expected)} but received ${JSON.stringify(actual)}`);
    }
  },
  not: {
    toBe: (expected: any) => {
      if (actual === expected) {
        throw new Error(`Expected value not to be ${JSON.stringify(expected)}`);
      }
    },
    toEqual: (expected: any) => {
      if (JSON.stringify(actual) === JSON.stringify(expected)) {
        throw new Error(`Expected value not to equal ${JSON.stringify(expected)}`);
      }
    },
    toContain: (item: any) => {
      if (actual && actual.includes(item)) {
        throw new Error(`Expected collection not to contain ${JSON.stringify(item)}`);
      }
    },
  },
  toEqual: (expected: any) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`Expected ${JSON.stringify(expected)} but received ${JSON.stringify(actual)}`);
    }
  },
  toBeTruthy: () => {
    if (!actual) {
      throw new Error(`Expected truthy value but received ${JSON.stringify(actual)}`);
    }
  },
  toBeFalsy: () => {
    if (actual) {
      throw new Error(`Expected falsy value but received ${JSON.stringify(actual)}`);
    }
  },
  toContain: (item: any) => {
    if (!actual || !actual.includes(item)) {
      throw new Error(`Expected collection to contain ${JSON.stringify(item)}`);
    }
  },
  toBeGreaterThan: (expected: number) => {
    if (typeof actual !== 'number' || actual <= expected) {
      throw new Error(`Expected ${actual} to be greater than ${expected}`);
    }
  },
  toBeGreaterThanOrEqual: (expected: number) => {
    if (typeof actual !== 'number' || actual < expected) {
      throw new Error(`Expected ${actual} to be greater than or equal to ${expected}`);
    }
  },
  toBeLessThan: (expected: number) => {
    if (typeof actual !== 'number' || actual >= expected) {
      throw new Error(`Expected ${actual} to be less than ${expected}`);
    }
  },
  toBeDefined: () => {
    if (actual === undefined) {
      throw new Error('Expected value to be defined but received undefined');
    }
  },
});

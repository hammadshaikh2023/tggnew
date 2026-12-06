import React, { useState, useEffect } from 'react';
import {
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Layers,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { TestRunner, TestSuiteResult } from '../../tests/testRunner';
import { registerBrowserSafeTests } from '../../tests/suites';

export const TestingSuiteView: React.FC = () => {
  const [results, setResults] = useState<TestSuiteResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);

  const runTests = async () => {
    setIsRunning(true);
    const runner = new TestRunner();
    registerBrowserSafeTests(runner);
    const testResults = await runner.runAll();
    setResults(testResults);
    setIsRunning(false);
    setHasRun(true);
  };

  useEffect(() => {
    runTests();
  }, []);

  const totalTests = results.reduce((acc, r) => acc + r.total, 0);
  const totalPassed = results.reduce((acc, r) => acc + r.passed, 0);
  const totalFailed = results.reduce((acc, r) => acc + r.failed, 0);
  const totalDuration = results.reduce((acc, r) => acc + r.durationMs, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Architectural Test Harness & Quality Gate</h2>
            <Badge variant={totalFailed === 0 && hasRun ? 'emerald' : 'amber'} size="sm">
              {hasRun ? (totalFailed === 0 ? 'All Checks Passing' : `${totalFailed} Failed`) : 'Pending'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automated verification of Auth Tokens, RBAC <code>can()</code> Permission Engine, Tenant Isolation, and Schema Validators.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          isLoading={isRunning}
          onClick={runTests}
          leftIcon={<RotateCcw className="w-4 h-4" />}
        >
          Re-run All Test Suites
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Tests</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalTests}</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
              <Layers className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Passed</p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{totalPassed}</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Failed</p>
              <h3 className="text-2xl font-bold text-rose-600 mt-1">{totalFailed}</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
              <XCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Execution Time</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalDuration} ms</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Test Suites Results */}
      <div className="space-y-4">
        {results.map((suite) => (
          <Card key={suite.suiteName}>
            <CardHeader>
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <CardTitle>{suite.suiteName}</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={suite.failed === 0 ? 'emerald' : 'rose'} size="sm">
                    {suite.passed}/{suite.total} Passed
                  </Badge>
                  <span className="text-[11px] text-slate-400 font-mono">{suite.durationMs}ms</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {suite.cases.map((c, i) => (
                  <div key={i} className="p-3.5 px-5 flex items-center justify-between gap-3 text-xs hover:bg-slate-50/60">
                    <div className="flex items-center gap-2.5">
                      {c.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span className="font-medium text-slate-800">{c.name}</span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {c.error && <span className="text-[11px] text-rose-600 font-mono">{c.error}</span>}
                      <span className="text-[10px] text-slate-400 font-mono">{c.durationMs}ms</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

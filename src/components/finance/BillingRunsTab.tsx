/**
 * The Great Garden School OS - Phase 12B
 * Bulk Billing Runs Engine & Audit History Tab
 */

import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Play,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Layers,
  ChevronRight,
  Eye,
  Building,
  User,
} from 'lucide-react';
import { BillingRun } from '../../types/finance';
import { billingRunService } from '../../services/finance/billingRunService';
import { MoneyUtil } from '../../utils/money';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { NewBillingRunWizardModal } from './NewBillingRunWizardModal';
import { UserSession } from '../../types/auth';

interface BillingRunsTabProps {
  session: UserSession | null;
}

export const BillingRunsTab: React.FC<BillingRunsTabProps> = ({ session }) => {
  const [runs, setRuns] = useState<BillingRun[]>(() => billingRunService.getAllRuns());
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [selectedRun, setSelectedRun] = useState<BillingRun | null>(null);

  const reload = () => {
    setRuns(billingRunService.getAllRuns());
  };

  useEffect(() => {
    const unsub = billingRunService.subscribe(() => {
      reload();
    });
    return unsub;
  }, []);

  const getStatusBadge = (status: BillingRun['status']) => {
    switch (status) {
      case 'completed':
        return <Badge variant="emerald" size="sm">Completed</Badge>;
      case 'generating':
        return <Badge variant="sky" size="sm">Generating</Badge>;
      case 'previewed':
        return <Badge variant="amber" size="sm">Preview Only</Badge>;
      case 'partially_failed':
        return <Badge variant="rose" size="sm">Partially Failed</Badge>;
      case 'cancelled':
        return <Badge variant="slate" size="sm">Cancelled</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            Bulk Billing Runs Engine
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Execute campus-wide or class-level automated billing runs. Pre-validates fee plans, applies sibling/merit discounts, and emits verified invoices.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsWizardOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5 text-xs font-semibold"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Launch New Billing Run</span>
        </Button>
      </div>

      {/* Runs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
              <tr>
                <th className="py-3.5 px-4">Run #</th>
                <th className="py-3.5 px-4">Billing Period</th>
                <th className="py-3.5 px-4">Target Scope</th>
                <th className="py-3.5 px-4 text-center">Invoices Generated</th>
                <th className="py-3.5 px-4 text-right">Total Net Billed</th>
                <th className="py-3.5 px-4">Executed By</th>
                <th className="py-3.5 px-4">Execution Date</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No billing runs on record. Click "Launch New Billing Run" to generate invoices.
                  </td>
                </tr>
              ) : (
                runs.map((run) => (
                  <tr
                    key={run.id}
                    onClick={() => setSelectedRun(run)}
                    className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {run.runNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {run.billingPeriodName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <span className="capitalize font-semibold text-slate-700">
                        {run.targetScope.replace('_', ' ')}
                      </span>
                      {run.targetClassName && (
                        <span className="text-[11px] text-slate-500 block">
                          ({run.targetClassName})
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                      {run.invoicesGeneratedCount}
                      {run.invoicesFailedCount > 0 && (
                        <span className="text-rose-600 text-[10px] block">
                          ({run.invoicesFailedCount} skipped)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700">
                      {MoneyUtil.formatMinor(run.totalNetBilledMinor, run.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {run.executedByName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-mono">
                      {new Date(run.startedAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {getStatusBadge(run.status)}
                    </td>
                    <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedRun(run)}
                        className="text-[11px] py-1 px-2.5 flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Logs</span>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Run Detail / Audit Logs Modal */}
      {selectedRun && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 font-mono">
                  {selectedRun.runNumber}
                  {getStatusBadge(selectedRun.status)}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedRun.billingPeriodName} • Executed by {selectedRun.executedByName}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSelectedRun(null)}>
                Close
              </Button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Invoices Generated</span>
                  <p className="text-lg font-bold text-slate-900">{selectedRun.invoicesGeneratedCount}</p>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                  <span className="text-[10px] text-emerald-700 uppercase font-bold">Total Billed</span>
                  <p className="text-lg font-bold font-mono text-emerald-800">
                    {MoneyUtil.formatMinor(selectedRun.totalNetBilledMinor, selectedRun.currency)}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Auto-Issue Status</span>
                  <p className="text-sm font-bold text-slate-800">
                    {selectedRun.autoIssue ? 'Issued Live' : 'Saved as Draft'}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2">Audit Execution Logs</h4>
                <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-[11px] max-h-64 overflow-y-auto space-y-1">
                  {selectedRun.generationLogs?.map((log, idx) => (
                    <div key={idx}>
                      <span className="text-slate-500">
                        [{new Date(log.timestamp).toLocaleTimeString()}]
                      </span>{' '}
                      <span
                        className={
                          log.level === 'warn'
                            ? 'text-amber-400'
                            : log.level === 'error'
                            ? 'text-rose-400'
                            : 'text-emerald-400'
                        }
                      >
                        {log.level.toUpperCase()}
                      </span>
                      : {log.message}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Launch Wizard */}
      <NewBillingRunWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        session={session}
        onRunCompleted={() => reload()}
      />
    </div>
  );
};

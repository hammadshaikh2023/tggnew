/**
 * The Great Garden School OS - Promotion & Academic History Ledger Tab (Phase 7E)
 * Immutable historical audit trail of student cohort promotions, retentions,
 * graduation conferrals, and administrative overrides.
 */

import React, { useState, useMemo } from 'react';
import {
  Clock,
  History,
  Search,
  Filter,
  Download,
  Printer,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Award,
  Layers,
  Calendar,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { UserSession } from '../../types/auth';
import { PromotionHistoryRecord, PromotionRecommendationType } from '../../types/promotion';
import { promotionService } from '../../services/academic/promotionService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';

interface PromotionHistoryTabProps {
  session: UserSession;
}

export const PromotionHistoryTab: React.FC<PromotionHistoryTabProps> = ({ session }) => {
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const classes = useMemo(() => classSectionService.getClasses(session), [session]);

  const [search, setSearch] = useState('');
  const [selectedYearId, setSelectedYearId] = useState<string>('all');
  const [selectedDecision, setSelectedDecision] = useState<string>('all');
  const [overridesOnly, setOverridesOnly] = useState(false);

  const [selectedRecord, setSelectedRecord] = useState<PromotionHistoryRecord | null>(null);

  const historyRecords = useMemo(() => {
    let list = promotionService.getPromotionHistory(
      {
        academicYearId: selectedYearId === 'all' ? undefined : selectedYearId,
        decision: selectedDecision === 'all' ? undefined : (selectedDecision as PromotionRecommendationType),
        search,
      },
      session
    );

    if (overridesOnly) {
      list = list.filter((r) => r.wasOverridden);
    }

    return list;
  }, [selectedYearId, selectedDecision, search, overridesOnly, session]);

  const handleExportCSV = () => {
    const headers = [
      'History ID',
      'Student Name',
      'Admission Number',
      'From Academic Year',
      'From Class',
      'From Section',
      'To Academic Year',
      'To Class',
      'To Section',
      'Decision',
      'Was Overridden',
      'Override Reason',
      'Rule Applied',
      'Executed By',
      'Executed At',
    ];

    const rows = historyRecords.map((r) => [
      r.id,
      r.studentName,
      r.admissionNumber,
      r.fromAcademicYearName,
      r.fromClassName,
      r.fromSectionName,
      r.toAcademicYearName,
      r.toClassName,
      r.toSectionName,
      r.decision.toUpperCase(),
      r.wasOverridden ? 'YES' : 'NO',
      `"${r.overrideReason || ''}"`,
      `"${r.ruleNameApplied || ''}"`,
      r.executedByUserName || '',
      r.executedAt,
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `promotion_history_ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-600" />
            Immutable Promotion & Academic History Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete cryptographic audit trail of past cohort transitions, annual retentions, graduation conferrals, and override logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleExportCSV}
            className="text-xs h-9 font-bold bg-white hover:bg-slate-50 text-slate-700"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export Ledger (CSV)
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              placeholder="Search student, admission #, class..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs h-9 w-60"
            />
          </div>

          <Select
            value={selectedYearId}
            onChange={(e) => setSelectedYearId(e.target.value)}
            className="text-xs h-9 w-44"
          >
            <option value="all">All Academic Sessions</option>
            {academicYears.map((ay) => (
              <option key={ay.id} value={ay.id}>
                {ay.name}
              </option>
            ))}
          </Select>

          <Select
            value={selectedDecision}
            onChange={(e) => setSelectedDecision(e.target.value)}
            className="text-xs h-9 w-36"
          >
            <option value="all">All Decisions</option>
            <option value="promote">Promoted</option>
            <option value="repeat">Retained / Repeat</option>
            <option value="graduate">Graduated</option>
          </Select>

          <label className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold cursor-pointer pl-2">
            <input
              type="checkbox"
              checked={overridesOnly}
              onChange={(e) => setOverridesOnly(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Overrides Only</span>
          </label>
        </div>

        <div className="text-xs font-bold text-slate-500">
          Showing <strong>{historyRecords.length}</strong> historical records
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-3.5">Student & ID</th>
                <th className="p-3.5">Source Placement (From)</th>
                <th className="p-3.5">Target Placement (To)</th>
                <th className="p-3.5">Transition Decision</th>
                <th className="p-3.5">Applied Rule & Approvals</th>
                <th className="p-3.5">Execution Timestamp</th>
                <th className="p-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {historyRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No historical promotion records match the specified filters.
                  </td>
                </tr>
              ) : (
                historyRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60 transition">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-800 font-bold flex items-center justify-center text-xs shrink-0">
                          {rec.studentName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{rec.studentName}</p>
                          <p className="text-[11px] text-slate-400 font-mono">{rec.admissionNumber}</p>
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="space-y-0.5">
                        <p className="font-bold text-slate-800">{rec.fromClassName} ({rec.fromSectionName})</p>
                        <p className="text-[11px] text-slate-400">{rec.fromAcademicYearName}</p>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="space-y-0.5">
                        <p className="font-bold text-emerald-800">{rec.toClassName} ({rec.toSectionName})</p>
                        <p className="text-[11px] text-slate-400">Roll: {rec.toRollNumber || 'N/A'}</p>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={
                              rec.decision === 'promote'
                                ? 'emerald'
                                : rec.decision === 'repeat'
                                ? 'amber'
                                : rec.decision === 'graduate'
                                ? 'purple'
                                : 'default'
                            }
                            className="uppercase text-[10px] font-extrabold"
                          >
                            {rec.decision}
                          </Badge>
                          {rec.wasOverridden && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                              Override
                            </span>
                          )}
                        </div>
                        {rec.overrideReason && (
                          <p className="text-[10px] text-slate-500 truncate max-w-xs" title={rec.overrideReason}>
                            Reason: {rec.overrideReason}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="space-y-0.5">
                        <p className="font-bold text-slate-900 truncate max-w-xs" title={rec.ruleNameApplied}>
                          {rec.ruleNameApplied || 'General Standard'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Approved: {rec.approvedByUserName || 'Principal'}
                        </p>
                      </div>
                    </td>

                    <td className="p-3.5 text-slate-500 font-mono text-[11px]">
                      {new Date(rec.executedAt).toLocaleDateString()} {new Date(rec.executedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>

                    <td className="p-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedRecord(rec)}
                        className="text-xs h-7 px-2.5 font-bold"
                      >
                        Audit Details
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Audit Details Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-slate-900 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold">Historical Audit Details</h3>
                  <p className="text-xs text-slate-400">Record ID: {selectedRecord.id}</p>
                </div>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase">Student Name</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedRecord.studentName}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase">Admission ID</p>
                  <p className="font-mono font-bold text-slate-900 mt-0.5">{selectedRecord.admissionNumber}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 text-emerald-950">
                <div>
                  <p className="text-emerald-700 text-[10px] font-bold uppercase">Source Enrollment</p>
                  <p className="font-bold mt-0.5">{selectedRecord.fromClassName} ({selectedRecord.fromSectionName})</p>
                  <p className="text-[10px] text-emerald-800 font-mono">{selectedRecord.fromAcademicYearName}</p>
                </div>
                <div>
                  <p className="text-emerald-700 text-[10px] font-bold uppercase">Target Placement</p>
                  <p className="font-bold mt-0.5">{selectedRecord.toClassName} ({selectedRecord.toSectionName})</p>
                  <p className="text-[10px] text-emerald-800 font-mono">{selectedRecord.toAcademicYearName}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase">Applied Progression Rule</p>
                  <p className="font-bold text-slate-900 mt-0.5">{selectedRecord.ruleNameApplied || 'General Standard'}</p>
                </div>

                {selectedRecord.wasOverridden && (
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 text-blue-900">
                    <p className="font-bold text-[11px] uppercase">Decision Override Log:</p>
                    <p className="mt-0.5 text-xs">{selectedRecord.overrideReason}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                  <div>
                    <span>Approved By: <strong>{selectedRecord.approvedByUserName || 'Principal'}</strong></span>
                  </div>
                  <div>
                    <span>Executed By: <strong>{selectedRecord.executedByUserName || 'System'}</strong></span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedRecord(null)}
                className="text-xs font-bold"
              >
                Close Audit Record
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

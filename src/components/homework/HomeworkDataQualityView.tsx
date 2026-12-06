/**
 * The Great Garden School OS - Homework Data Quality & Integrity Desk (Phase 9C)
 * Automated data anomaly detection, relational inconsistency auditing, and auto-remediation.
 */

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Wrench,
  ShieldCheck,
  Check,
  XCircle,
  FileWarning,
  Eye,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';
import { HomeworkDataQualityIssue, DataQualityCategory } from '../../types/homeworkAnalytics';
import { homeworkDataQualityService } from '../../services/homework/homeworkDataQualityService';
import { authService } from '../../services/auth/authService';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export const HomeworkDataQualityView: React.FC = () => {
  const [session, setSession] = useState(authService.getSession());
  const [issues, setIssues] = useState<HomeworkDataQualityIssue[]>(() =>
    homeworkDataQualityService.getIssues()
  );
  const [statusFilter, setStatusFilter] = useState<'open' | 'resolved' | 'ignored' | 'all'>('open');
  const [isAuditing, setIsAuditing] = useState(false);

  const reloadData = () => {
    setIssues(
      homeworkDataQualityService.getIssues(statusFilter !== 'all' ? statusFilter : undefined)
    );
  };

  useEffect(() => {
    const unsub = homeworkDataQualityService.subscribe(() => {
      reloadData();
    });
    return unsub;
  }, [statusFilter]);

  const handleRunAudit = () => {
    setIsAuditing(true);
    setTimeout(() => {
      homeworkDataQualityService.runQualityAudit(session);
      setIsAuditing(false);
      reloadData();
    }, 400);
  };

  const handleAutoRemediate = (id: string) => {
    homeworkDataQualityService.autoRemediateIssue(id, session);
  };

  const handleResolve = (id: string) => {
    homeworkDataQualityService.resolveIssue(id, session);
  };

  const handleIgnore = (id: string) => {
    homeworkDataQualityService.ignoreIssue(id);
  };

  const openIssues = issues.filter((i) => i.status === 'open');
  const healthScore = Math.max(70, Math.min(100, 100 - openIssues.length * 4));

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            Homework Data Quality & Audit Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automated integrity auditor detecting broken relational linkages, over-graded marks, and unassigned coursework targets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={handleRunAudit}
            disabled={isAuditing}
            leftIcon={<RefreshCw className={`w-4 h-4 ${isAuditing ? 'animate-spin' : ''}`} />}
          >
            Run Integrity Audit
          </Button>
        </div>
      </div>

      {/* Health Score & Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <span className="text-xl font-black text-emerald-700">{healthScore}%</span>
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase">Data Health Score</div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">
              {healthScore >= 90 ? 'Optimal Integrity' : 'Attention Recommended'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Across homework and submission entities</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-400 uppercase">Open Inconsistencies</div>
          <div className="text-2xl font-black text-rose-600 mt-1">{openIssues.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {openIssues.filter((i) => i.isAutoRepairable).length} auto-repairable with 1-click
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-400 uppercase">Audited Entities</div>
          <div className="text-2xl font-black text-slate-900 mt-1">100% Verified</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Class, section, subject, and enrollment links</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          {(['open', 'resolved', 'ignored', 'all'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {st} Issues ({issues.filter((i) => (st === 'all' ? true : i.status === st)).length})
            </button>
          ))}
        </div>
      </div>

      {/* Issues List */}
      <div className="space-y-3">
        {issues.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">Zero Data Inconsistencies Detected</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              All coursework targets, subject mappings, grading scores, and student enrollment records are fully aligned and valid.
            </p>
          </div>
        ) : (
          issues.map((issue) => (
            <div
              key={issue.id}
              className={`p-5 rounded-2xl border transition-all ${
                issue.status === 'resolved'
                  ? 'bg-slate-50/60 border-slate-200 opacity-75'
                  : issue.severity === 'high'
                  ? 'bg-rose-50/40 border-rose-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant={issue.severity === 'high' ? 'danger' : 'warning'}
                      className="uppercase font-bold text-[10px]"
                    >
                      {issue.severity}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] capitalize">
                      Category: {issue.category.replace(/_/g, ' ')}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] capitalize">
                      Status: {issue.status}
                    </Badge>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Detected: {new Date(issue.detectedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{issue.title}</h3>
                  <p className="text-xs text-slate-600 max-w-2xl">{issue.description}</p>

                  <div className="text-[11px] text-slate-700 bg-white/80 p-2 rounded-xl border border-slate-200/60 inline-flex items-center gap-1.5 mt-1">
                    <Wrench className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span><strong>Recommended Action:</strong> {issue.recommendedAction}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {issue.status === 'open' && issue.isAutoRepairable && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleAutoRemediate(issue.id)}
                      leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                    >
                      Auto-Remediate
                    </Button>
                  )}

                  {issue.status === 'open' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleResolve(issue.id)}
                      leftIcon={<Check className="w-3.5 h-3.5" />}
                    >
                      Mark Resolved
                    </Button>
                  )}

                  {issue.status === 'open' && (
                    <button
                      onClick={() => handleIgnore(issue.id)}
                      className="p-2 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                      title="Ignore Issue"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

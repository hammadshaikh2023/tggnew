/**
 * The Great Garden School OS - Promotion Engine & Cohort Preview Tab (Phase 7E)
 * Handles cohort analysis, rule-based recommendations, decision overrides,
 * section capacity collision checks, and transactional bulk promotion execution.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
  RefreshCw,
  Edit3,
  Sliders,
  Check,
  X,
  Building2,
  Calendar,
  Layers,
  Award,
  HelpCircle,
  Clock,
  Play,
  RotateCcw,
  Hash,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { UserSession } from '../../types/auth';
import {
  PromotionCandidate,
  PromotionRule,
  PromotionRecommendationType,
  RollNumberStrategy,
} from '../../types/promotion';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { promotionService } from '../../services/academic/promotionService';
import { academicSettingsService } from '../../services/academic/academicSettingsService';

interface PromotionEngineTabProps {
  session: UserSession;
  onNavigateToRepeat?: () => void;
  onNavigateToGraduation?: () => void;
  onNavigateToHistory?: () => void;
}

export const PromotionEngineTab: React.FC<PromotionEngineTabProps> = ({
  session,
  onNavigateToRepeat,
  onNavigateToGraduation,
  onNavigateToHistory,
}) => {
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);
  const nextScheduledYear = useMemo(() => {
    return academicYears.find((y) => y.status === 'scheduled' || (y.status === 'active' && y.id !== currentYear?.id)) || academicYears[0];
  }, [academicYears, currentYear]);

  const classes = useMemo(() => classSectionService.getClasses(session), [session]);
  const rules = useMemo(() => promotionService.getRules(session.organizationId || 'org_the_great_garden'), [session]);

  // Form Controls
  const [sourceYearId, setSourceYearId] = useState<string>(currentYear?.id || 'ay_2026_2027');
  const [targetYearId, setTargetYearId] = useState<string>(nextScheduledYear?.id || 'ay_2026_2027');
  const [campusId, setCampusId] = useState<string>(session.campusId || 'all');
  const [sourceClassId, setSourceClassId] = useState<string>(classes[0]?.id || '');
  const [sourceSectionId, setSourceSectionId] = useState<string>('all');
  const [targetClassId, setTargetClassId] = useState<string>('auto');
  const [rollStrategy, setRollStrategy] = useState<RollNumberStrategy>('auto_assign');

  // Analysis State
  const [candidates, setCandidates] = useState<PromotionCandidate[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisRun, setAnalysisRun] = useState(false);
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [searchFilter, setSearchFilter] = useState('');
  const [recommendationFilter, setRecommendationFilter] = useState<string>('all');

  // Override Modal
  const [overrideTarget, setOverrideTarget] = useState<PromotionCandidate | null>(null);
  const [overrideDecision, setOverrideDecision] = useState<PromotionRecommendationType>('promote');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideTargetClassId, setOverrideTargetClassId] = useState('');
  const [overrideTargetSectionId, setOverrideTargetSectionId] = useState('');
  const [overrideRollNumber, setOverrideRollNumber] = useState('');

  // Bulk Execution Modal & Progress
  const [isExecuteModalOpen, setIsExecuteModalOpen] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<{
    success: boolean;
    batchId?: string;
    promotedCount: number;
    repeatCount: number;
    graduatedCount: number;
    errors: string[];
  } | null>(null);

  // Available sections for source class
  const sourceSections = useMemo(() => {
    if (!sourceClassId) return [];
    return classSectionService.getSections({
      academicYearId: sourceYearId,
      classId: sourceClassId,
      campusId: campusId !== 'all' ? campusId : undefined,
    });
  }, [sourceYearId, sourceClassId, campusId]);

  // Target class selection
  const selectedSourceClass = useMemo(() => classes.find((c) => c.id === sourceClassId), [classes, sourceClassId]);
  const autoNextClass = useMemo(() => {
    if (!selectedSourceClass) return null;
    const sorted = [...classes].sort((a, b) => a.levelOrder - b.levelOrder);
    return sorted.find((c) => c.levelOrder === selectedSourceClass.levelOrder + 1) || selectedSourceClass;
  }, [classes, selectedSourceClass]);

  const effectiveTargetClass = useMemo(() => {
    if (targetClassId !== 'auto') {
      return classes.find((c) => c.id === targetClassId) || autoNextClass;
    }
    return autoNextClass;
  }, [classes, targetClassId, autoNextClass]);

  // Target sections for overrides
  const targetClassSections = useMemo(() => {
    if (!effectiveTargetClass) return [];
    return classSectionService.getSections({
      academicYearId: targetYearId,
      classId: effectiveTargetClass.id,
      campusId: campusId !== 'all' ? campusId : undefined,
    });
  }, [targetYearId, effectiveTargetClass, campusId]);

  // Active Rule
  const activeRule = useMemo(() => {
    if (!sourceClassId) return rules[0];
    return promotionService.findApplicableRule(sourceClassId, campusId);
  }, [sourceClassId, campusId, rules]);

  // Run Analysis
  const handleRunAnalysis = () => {
    if (!sourceClassId) return;
    setIsAnalyzing(true);
    setExecutionResult(null);

    setTimeout(() => {
      try {
        const results = promotionService.analyzeCohortForPromotion(
          {
            sourceAcademicYearId: sourceYearId,
            targetAcademicYearId: targetYearId,
            campusId,
            sourceClassId,
            sourceSectionId,
            targetClassId: targetClassId !== 'auto' ? targetClassId : undefined,
            rollNumberStrategy: rollStrategy,
          },
          session
        );
        setCandidates(results);
        setSelectedCandidateIds(results.map((c) => c.id));
        setAnalysisRun(true);
      } catch (err: any) {
        alert(err.message || 'Failed to run promotion analysis.');
      } finally {
        setIsAnalyzing(false);
      }
    }, 350);
  };

  // Open Override Modal
  const handleOpenOverride = (candidate: PromotionCandidate) => {
    setOverrideTarget(candidate);
    setOverrideDecision(candidate.finalDecision);
    setOverrideReason(candidate.overrideReason || '');
    setOverrideTargetClassId(candidate.targetClassId);
    setOverrideTargetSectionId(candidate.targetSectionId);
    setOverrideRollNumber(candidate.targetRollNumber || '');
  };

  // Save Override
  const handleSaveOverride = () => {
    if (!overrideTarget) return;
    if (!overrideReason.trim()) {
      alert('Please provide a mandatory justification reason for overriding the promotion recommendation.');
      return;
    }

    try {
      const updated = promotionService.overrideCandidateDecision(
        overrideTarget,
        overrideDecision,
        overrideReason,
        {
          targetClassId: overrideTargetClassId,
          targetSectionId: overrideTargetSectionId,
          targetRollNumber: overrideRollNumber,
        },
        session
      );

      setCandidates((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setOverrideTarget(null);
    } catch (err: any) {
      alert(err.message || 'Failed to apply decision override.');
    }
  };

  // Execute Bulk Promotion
  const handleExecutePromotion = () => {
    const selectedList = candidates.filter((c) => selectedCandidateIds.includes(c.id));
    if (selectedList.length === 0) {
      alert('Please select at least one candidate student for promotion execution.');
      return;
    }

    setIsExecuting(true);
    setTimeout(() => {
      const res = promotionService.executePromotionBatch(
        selectedList,
        `Bulk Cohort Promotion: ${selectedSourceClass?.name} → ${effectiveTargetClass?.name}`,
        session
      );
      setIsExecuting(false);
      setExecutionResult(res);
      if (res.success) {
        setIsExecuteModalOpen(false);
        // Clear promoted candidates from analysis list
        setCandidates((prev) => prev.filter((c) => !selectedCandidateIds.includes(c.id)));
        setSelectedCandidateIds([]);
      }
    }, 600);
  };

  // Filtered Candidate List
  const filteredCandidates = useMemo(() => {
    let list = [...candidates];
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.studentName.toLowerCase().includes(q) ||
          c.admissionNumber.toLowerCase().includes(q) ||
          c.currentSectionName.toLowerCase().includes(q)
      );
    }
    if (recommendationFilter !== 'all') {
      list = list.filter((c) => c.finalDecision === recommendationFilter);
    }
    return list;
  }, [candidates, searchFilter, recommendationFilter]);

  // Statistics Summary
  const stats = useMemo(() => {
    const total = candidates.length;
    const promote = candidates.filter((c) => c.finalDecision === 'promote').length;
    const repeat = candidates.filter((c) => c.finalDecision === 'repeat').length;
    const graduate = candidates.filter((c) => c.finalDecision === 'graduate').length;
    const overrides = candidates.filter((c) => c.isOverridden).length;
    const capacityErrors = candidates.filter((c) => c.hasCapacityError).length;
    const duplicateErrors = candidates.filter((c) => c.hasDuplicateError).length;
    return { total, promote, repeat, graduate, overrides, capacityErrors, duplicateErrors };
  }, [candidates]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider border border-emerald-500/30">
                Phase 7E Engine
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-300">Cohort Transition & Bulk Progression</span>
            </div>
            <h2 className="text-2xl lg:text-3xl font-black tracking-tight text-white">
              Student Promotion & Placement Engine
            </h2>
            <p className="text-sm text-emerald-100/80 leading-relaxed">
              Evaluate cohort progression eligibility against active institutional policies, preview class and section placements, resolve capacity constraints, and execute atomic promotion transactions without modifying historical enrollment ledgers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onNavigateToHistory && (
              <Button
                variant="outline"
                onClick={onNavigateToHistory}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 font-bold"
              >
                <Clock className="w-4 h-4 mr-2" />
                Promotion Ledger
              </Button>
            )}
            {onNavigateToGraduation && (
              <Button
                variant="outline"
                onClick={onNavigateToGraduation}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 font-bold"
              >
                <Award className="w-4 h-4 mr-2" />
                Senior Graduation
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Execution Success / Error Notice */}
      {executionResult && (
        <div
          className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
            executionResult.success
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-start gap-3">
            {executionResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold text-sm">
                {executionResult.success
                  ? `Promotion batch executed successfully! Batch ID: ${executionResult.batchId}`
                  : 'Promotion transaction failed.'}
              </p>
              {executionResult.success && (
                <p className="text-xs mt-1 text-emerald-700">
                  {executionResult.promotedCount} Promoted • {executionResult.repeatCount} Retained • {executionResult.graduatedCount} Graduated. All new enrollment records are live, and previous enrollments are cleanly sealed as historical.
                </p>
              )}
              {executionResult.errors.length > 0 && (
                <ul className="text-xs list-disc list-inside mt-1 text-red-700 space-y-0.5">
                  {executionResult.errors.map((e, idx) => (
                    <li key={idx}>{e}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <button
            onClick={() => setExecutionResult(null)}
            className="text-slate-400 hover:text-slate-700 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Cohort Configuration Card */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardHeader className="pb-4 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-emerald-600" />
                Cohort Promotion Parameters
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Select source cohort, target academic year, and applicable progression rule.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2 text-xs bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-slate-600">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Applied Rule: <strong className="text-slate-900">{activeRule?.name || 'Default Policy'}</strong></span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Source Academic Year (From)
              </label>
              <Select
                value={sourceYearId}
                onChange={(e) => setSourceYearId(e.target.value)}
                className="w-full text-xs"
              >
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>
                    {ay.name} ({ay.status.toUpperCase()})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Target Academic Year (To)
              </label>
              <Select
                value={targetYearId}
                onChange={(e) => setTargetYearId(e.target.value)}
                className="w-full text-xs"
              >
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id} disabled={ay.status === 'closed' || ay.status === 'archived'}>
                    {ay.name} {ay.status === 'closed' ? '(CLOSED - LOCKED)' : `(${ay.status.toUpperCase()})`}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Source Class Cohort
              </label>
              <Select
                value={sourceClassId}
                onChange={(e) => {
                  setSourceClassId(e.target.value);
                  setSourceSectionId('all');
                }}
                className="w-full text-xs"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.code})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Source Section
              </label>
              <Select
                value={sourceSectionId}
                onChange={(e) => setSourceSectionId(e.target.value)}
                className="w-full text-xs"
              >
                <option value="all">All Sections (Entire Grade Cohort)</option>
                {sourceSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name} (Cap: {sec.capacity || 'Unlimited'})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Target Class Placement
              </label>
              <Select
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                className="w-full text-xs"
              >
                <option value="auto">Auto Next Level ({autoNextClass ? autoNextClass.name : 'Next Grade'})</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.code})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Roll Number Assignment Strategy
              </label>
              <Select
                value={rollStrategy}
                onChange={(e) => setRollStrategy(e.target.value as RollNumberStrategy)}
                className="w-full text-xs"
              >
                <option value="auto_assign">Auto-Sequence by Target Section (e.g. 10A-01)</option>
                <option value="keep_roll_number">Preserve Current Roll Number</option>
                <option value="custom_prefix">Section Code Prefix</option>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                onClick={handleRunAnalysis}
                disabled={isAnalyzing || !sourceClassId}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 shadow-xs"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing Cohort...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Run Promotion Analysis
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cohort Candidates Preview Section */}
      {analysisRun && (
        <div className="space-y-4">
          {/* Summary Stat Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Candidates</p>
              <p className="text-xl font-black text-slate-900 mt-1">{stats.total}</p>
            </div>
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 shadow-2xs">
              <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Promote</p>
              <p className="text-xl font-black text-emerald-800 mt-1">{stats.promote}</p>
            </div>
            <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 shadow-2xs">
              <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Repeat / Retain</p>
              <p className="text-xl font-black text-amber-800 mt-1">{stats.repeat}</p>
            </div>
            <div className="p-3.5 bg-purple-50 rounded-xl border border-purple-200 shadow-2xs">
              <p className="text-[11px] font-bold text-purple-700 uppercase tracking-wider">Graduation</p>
              <p className="text-xl font-black text-purple-800 mt-1">{stats.graduate}</p>
            </div>
            <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200 shadow-2xs">
              <p className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">Overridden</p>
              <p className="text-xl font-black text-blue-800 mt-1">{stats.overrides}</p>
            </div>
            <div className={`p-3.5 rounded-xl border shadow-2xs ${stats.capacityErrors > 0 ? 'bg-red-50 border-red-200 text-red-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
              <p className="text-[11px] font-bold uppercase tracking-wider">Capacity Warnings</p>
              <p className="text-xl font-black mt-1">{stats.capacityErrors}</p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Filter by student name or ID..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-64 text-xs h-9"
              />
              <Select
                value={recommendationFilter}
                onChange={(e) => setRecommendationFilter(e.target.value)}
                className="text-xs h-9 w-40"
              >
                <option value="all">All Decisions</option>
                <option value="promote">Promote</option>
                <option value="repeat">Repeat</option>
                <option value="graduate">Graduate</option>
                <option value="review">Under Review</option>
              </Select>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-500">
                Selected: <strong>{selectedCandidateIds.length}</strong> of {candidates.length}
              </span>
              <Button
                disabled={selectedCandidateIds.length === 0}
                onClick={() => setIsExecuteModalOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                Commit Bulk Promotion ({selectedCandidateIds.length})
              </Button>
            </div>
          </div>

          {/* Candidates Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                    <th className="p-3.5 w-10">
                      <input
                        type="checkbox"
                        checked={selectedCandidateIds.length === candidates.length && candidates.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedCandidateIds(candidates.map((c) => c.id));
                          else setSelectedCandidateIds([]);
                        }}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                    </th>
                    <th className="p-3.5">Student & ID</th>
                    <th className="p-3.5">Current Placement</th>
                    <th className="p-3.5">Academic & Attendance</th>
                    <th className="p-3.5">Rule & Recommendation</th>
                    <th className="p-3.5">Target Placement (Preview)</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {filteredCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        No candidate students match the specified filters.
                      </td>
                    </tr>
                  ) : (
                    filteredCandidates.map((c) => {
                      const isSelected = selectedCandidateIds.includes(c.id);
                      return (
                        <tr
                          key={c.id}
                          className={`hover:bg-slate-50/60 transition ${
                            isSelected ? 'bg-emerald-50/20' : ''
                          }`}
                        >
                          <td className="p-3.5">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedCandidateIds([...selectedCandidateIds, c.id]);
                                else setSelectedCandidateIds(selectedCandidateIds.filter((id) => id !== c.id));
                              }}
                              className="rounded text-emerald-600 focus:ring-emerald-500"
                            />
                          </td>

                          <td className="p-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs shrink-0">
                                {c.studentName.charAt(0)}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{c.studentName}</p>
                                <p className="text-[11px] text-slate-400 font-mono">{c.admissionNumber}</p>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <div className="space-y-0.5">
                              <p className="font-bold text-slate-800">{c.currentClassName}</p>
                              <p className="text-slate-500 text-[11px]">
                                {c.currentSectionName} • Roll: {c.currentRollNumber || 'N/A'}
                              </p>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                                <span className="text-[11px] text-slate-600 font-semibold">
                                  {c.academicEligibility === 'awaiting_results_data' ? 'Awaiting Marks Module' : c.academicEligibility}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                <span className="text-[11px] text-slate-600 font-semibold">
                                  {c.attendanceEligibility === 'awaiting_attendance_data' ? 'Awaiting Attendance Module' : c.attendanceEligibility}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant={
                                    c.finalDecision === 'promote'
                                      ? 'emerald'
                                      : c.finalDecision === 'repeat'
                                      ? 'amber'
                                      : c.finalDecision === 'graduate'
                                      ? 'purple'
                                      : 'default'
                                  }
                                  className="uppercase text-[10px] font-extrabold"
                                >
                                  {c.finalDecision}
                                </Badge>
                                {c.isOverridden && (
                                  <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                                    Overridden
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate max-w-xs" title={c.recommendationReason}>
                                {c.overrideReason || c.recommendationReason}
                              </p>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1 font-bold text-slate-900">
                                <span>{c.targetClassName}</span>
                                <ArrowRight className="w-3 h-3 text-slate-400" />
                                <span>{c.targetSectionName}</span>
                              </div>
                              <p className="text-[11px] text-slate-500">
                                Target Roll: <strong className="text-slate-700">{c.targetRollNumber || 'Auto'}</strong>
                              </p>
                              {c.hasCapacityError && (
                                <p className="text-[10px] font-bold text-red-600 flex items-center gap-1 mt-0.5">
                                  <AlertTriangle className="w-3 h-3" /> Section Capacity Warning
                                </p>
                              )}
                              {c.hasDuplicateError && (
                                <p className="text-[10px] font-bold text-red-600 flex items-center gap-1 mt-0.5">
                                  <AlertTriangle className="w-3 h-3" /> Already Enrolled in Target Year
                                </p>
                              )}
                            </div>
                          </td>

                          <td className="p-3.5 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenOverride(c)}
                              className="text-xs h-7 px-2.5 hover:bg-slate-100"
                            >
                              <Edit3 className="w-3.5 h-3.5 mr-1" />
                              Override
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Override Modal */}
      {overrideTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-slate-900 p-5 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-emerald-400" />
                  Manual Recommendation Override
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Student: <strong>{overrideTarget.studentName}</strong> ({overrideTarget.admissionNumber})
                </p>
              </div>
              <button
                onClick={() => setOverrideTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <p className="text-slate-500 font-semibold">Original Recommendation by Policy:</p>
                <p className="font-bold text-slate-800 uppercase tracking-wide">
                  {overrideTarget.systemRecommendation} ({overrideTarget.recommendationReason})
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Administrative Decision <span className="text-red-500">*</span>
                </label>
                <Select
                  value={overrideDecision}
                  onChange={(e) => setOverrideDecision(e.target.value as PromotionRecommendationType)}
                  className="w-full text-xs font-bold"
                >
                  <option value="promote">Promote to Next Grade</option>
                  <option value="repeat">Retain / Repeat Current Grade</option>
                  <option value="graduate">Confer Senior Graduation</option>
                  <option value="hold">Administrative Academic Hold</option>
                  <option value="transfer">Exit / External School Transfer</option>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Section Placement
                  </label>
                  <Select
                    value={overrideTargetSectionId}
                    onChange={(e) => {
                      setOverrideTargetSectionId(e.target.value);
                    }}
                    className="w-full text-xs"
                  >
                    {targetClassSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Custom Roll Number (Optional)
                  </label>
                  <Input
                    value={overrideRollNumber}
                    onChange={(e) => setOverrideRollNumber(e.target.value)}
                    placeholder="e.g. 10A-05"
                    className="text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mandatory Justification & Audit Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="State the academic, medical, or administrative reason for this override..."
                  rows={3}
                  className="w-full text-xs rounded-lg border border-slate-200 p-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOverrideTarget(null)}
                className="text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSaveOverride}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Check className="w-4 h-4 mr-1.5" />
                Apply Override & Sign Off
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Execution Confirmation Modal */}
      {isExecuteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-emerald-950 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold">Confirm Promotion Transaction</h3>
                  <p className="text-xs text-emerald-300/80">
                    Executing {selectedCandidateIds.length} student transitions
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsExecuteModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Transaction & Historical Ledger Guarantee:
                </p>
                <ul className="list-disc list-inside space-y-1 text-emerald-800">
                  <li>Previous academic year enrollment records will be preserved as immutable history.</li>
                  <li>New active enrollments will be created in target academic year <strong>({candidates[0]?.targetAcademicYearName})</strong>.</li>
                  <li>Roll numbers and section allocations will be committed atomically.</li>
                  <li>In the event of any system conflict, all actions will automatically roll back cleanly.</li>
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-slate-400 uppercase text-[10px] font-bold">Promote</p>
                  <p className="text-base font-bold text-slate-800 mt-0.5">
                    {candidates.filter((c) => selectedCandidateIds.includes(c.id) && c.finalDecision === 'promote').length}
                  </p>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-slate-400 uppercase text-[10px] font-bold">Repeat</p>
                  <p className="text-base font-bold text-slate-800 mt-0.5">
                    {candidates.filter((c) => selectedCandidateIds.includes(c.id) && c.finalDecision === 'repeat').length}
                  </p>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-slate-400 uppercase text-[10px] font-bold">Graduate</p>
                  <p className="text-base font-bold text-slate-800 mt-0.5">
                    {candidates.filter((c) => selectedCandidateIds.includes(c.id) && c.finalDecision === 'graduate').length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsExecuteModalOpen(false)}
                className="text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={isExecuting}
                onClick={handleExecutePromotion}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4"
              >
                {isExecuting ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Executing Batch...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    Authorize & Commit Bulk Promotion
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

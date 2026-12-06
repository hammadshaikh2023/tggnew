/**
 * The Great Garden School OS - Promotion Policy Rules Tab (Phase 7E)
 * Configures institutional progression thresholds, grade-specific policies,
 * minimum attendance percentages, and priority hierarchy.
 */

import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Sparkles,
  ArrowUpDown,
  BookOpen,
  Check,
  X,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { UserSession } from '../../types/auth';
import { PromotionRule, PromotionRuleStatus } from '../../types/promotion';
import { promotionService } from '../../services/academic/promotionService';
import { classSectionService } from '../../services/academic/classSectionService';

interface PromotionRulesTabProps {
  session: UserSession;
}

export const PromotionRulesTab: React.FC<PromotionRulesTabProps> = ({ session }) => {
  const [rules, setRules] = useState<PromotionRule[]>(() =>
    promotionService.getRules(session.organizationId || 'org_the_great_garden')
  );
  const levels = useMemo(() => classSectionService.getAcademicLevels(session), [session]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PromotionRule | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [academicLevelId, setAcademicLevelId] = useState('');
  const [priority, setPriority] = useState<number>(1);
  const [minimumPercentage, setMinimumPercentage] = useState<number>(50);
  const [minimumPassedSubjects, setMinimumPassedSubjects] = useState<number>(4);
  const [maximumFailedSubjects, setMaximumFailedSubjects] = useState<number>(1);
  const [minimumAttendancePercentage, setMinimumAttendancePercentage] = useState<number>(75);
  const [manualApprovalRequired, setManualApprovalRequired] = useState(true);
  const [automaticRecommendation, setAutomaticRecommendation] = useState(true);
  const [status, setStatus] = useState<PromotionRuleStatus>('active');

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refreshRules = () => {
    setRules(promotionService.getRules(session.organizationId || 'org_the_great_garden'));
  };

  const handleOpenAdd = () => {
    setEditingRule(null);
    setName('');
    setCode(`PR-POLICY-${rules.length + 1}`);
    setDescription('');
    setAcademicLevelId('');
    setPriority(rules.length + 1);
    setMinimumPercentage(50);
    setMinimumPassedSubjects(4);
    setMaximumFailedSubjects(1);
    setMinimumAttendancePercentage(75);
    setManualApprovalRequired(true);
    setAutomaticRecommendation(true);
    setStatus('active');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (rule: PromotionRule) => {
    setEditingRule(rule);
    setName(rule.name);
    setCode(rule.code);
    setDescription(rule.description || '');
    setAcademicLevelId(rule.academicLevelId || '');
    setPriority(rule.priority);
    setMinimumPercentage(rule.minimumPercentage ?? 50);
    setMinimumPassedSubjects(rule.minimumPassedSubjects ?? 4);
    setMaximumFailedSubjects(rule.maximumFailedSubjects ?? 1);
    setMinimumAttendancePercentage(rule.minimumAttendancePercentage ?? 75);
    setManualApprovalRequired(rule.manualApprovalRequired);
    setAutomaticRecommendation(rule.automaticRecommendation);
    setStatus(rule.status);
    setIsModalOpen(true);
  };

  const handleSaveRule = () => {
    if (!name.trim() || !code.trim()) {
      setToast({ type: 'error', text: 'Rule name and code are required.' });
      return;
    }

    if (editingRule) {
      const res = promotionService.updateRule(
        editingRule.id,
        {
          name: name.trim(),
          code: code.trim(),
          description: description.trim(),
          academicLevelId: academicLevelId || undefined,
          priority: Number(priority),
          minimumPercentage: Number(minimumPercentage),
          minimumPassedSubjects: Number(minimumPassedSubjects),
          maximumFailedSubjects: Number(maximumFailedSubjects),
          minimumAttendancePercentage: Number(minimumAttendancePercentage),
          manualApprovalRequired,
          automaticRecommendation,
          status,
        },
        session
      );

      if (res.success) {
        setToast({ type: 'success', text: `Updated promotion policy "${name}".` });
        setIsModalOpen(false);
        refreshRules();
      } else {
        setToast({ type: 'error', text: res.error || 'Failed to update rule.' });
      }
    } else {
      const res = promotionService.createRule(
        {
          organizationId: session.organizationId || 'org_the_great_garden',
          campusId: session.campusId || 'all',
          name: name.trim(),
          code: code.trim(),
          description: description.trim(),
          academicLevelId: academicLevelId || undefined,
          priority: Number(priority),
          minimumPercentage: Number(minimumPercentage),
          minimumPassedSubjects: Number(minimumPassedSubjects),
          maximumFailedSubjects: Number(maximumFailedSubjects),
          minimumAttendancePercentage: Number(minimumAttendancePercentage),
          manualApprovalRequired,
          automaticRecommendation,
          isDefault: false,
          status,
        },
        session
      );

      if (res.success) {
        setToast({ type: 'success', text: `Created promotion policy "${name}".` });
        setIsModalOpen(false);
        refreshRules();
      } else {
        setToast({ type: 'error', text: res.error || 'Failed to create rule.' });
      }
    }
  };

  const handleDeleteRule = (id: string) => {
    if (!confirm('Are you sure you want to delete this promotion policy rule?')) return;
    const res = promotionService.deleteRule(id, session);
    if (res.success) {
      setToast({ type: 'success', text: 'Promotion policy rule deleted.' });
      refreshRules();
    } else {
      setToast({ type: 'error', text: res.error || 'Failed to delete rule.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            Promotion Policy Rules & Progression Thresholds
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure academic progression criteria, minimum passing marks, attendance requirements, and priority ranking.
          </p>
        </div>

        <Button
          onClick={handleOpenAdd}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 shadow-xs"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Promotion Policy Rule
        </Button>
      </div>

      {toast && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600" />
            )}
            <span>{toast.text}</span>
          </div>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>
      )}

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rules.map((r) => {
          const matchedLevel = levels.find((l) => l.id === r.academicLevelId);
          return (
            <Card key={r.id} className="border-slate-200 shadow-sm bg-white hover:border-emerald-200 transition">
              <CardHeader className="pb-3 border-b border-slate-100">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                        {r.code}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        Priority: <strong>#{r.priority}</strong>
                      </span>
                      {r.isDefault && (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                          Default
                        </span>
                      )}
                    </div>
                    <CardTitle className="text-sm font-bold text-slate-900 mt-1">
                      {r.name}
                    </CardTitle>
                  </div>

                  <Badge
                    variant={r.status === 'active' ? 'emerald' : 'default'}
                    className="uppercase text-[10px] font-bold shrink-0"
                  >
                    {r.status}
                  </Badge>
                </div>
                {r.description && (
                  <CardDescription className="text-xs text-slate-500 mt-1">
                    {r.description}
                  </CardDescription>
                )}
              </CardHeader>

              <CardContent className="pt-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase">Min Pass %:</span>
                    <p className="font-bold text-slate-900">{r.minimumPercentage || 50}%</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase">Min Attendance:</span>
                    <p className="font-bold text-slate-900">{r.minimumAttendancePercentage || 75}%</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase">Min Passed Subjects:</span>
                    <p className="font-bold text-slate-900">{r.minimumPassedSubjects || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold uppercase">Max Allowed Fails:</span>
                    <p className="font-bold text-slate-900">{r.maximumFailedSubjects ?? '0'}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>
                    Scope: <strong>{matchedLevel ? matchedLevel.name : 'All School Tiers'}</strong>
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenEdit(r)}
                      className="text-xs h-7 px-2"
                    >
                      <Edit3 className="w-3.5 h-3.5 mr-1" /> Edit
                    </Button>
                    {!r.isDefault && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteRule(r.id)}
                        className="text-xs h-7 px-2 text-red-600 hover:bg-red-50 hover:border-red-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Add / Edit Rule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-slate-900 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold">
                  {editingRule ? 'Edit Promotion Policy Rule' : 'New Promotion Policy Rule'}
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Policy Rule Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Senior Secondary Promotion Policy (Grades 9–11)"
                    className="text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Rule Code <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="e.g. PR-SEC-STD"
                    className="text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Priority Precedence <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={99}
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Academic Level Tier Scope
                </label>
                <Select
                  value={academicLevelId}
                  onChange={(e) => setAcademicLevelId(e.target.value)}
                  className="w-full text-xs"
                >
                  <option value="">Universal / All Academic Tiers</option>
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Minimum Cumulative Pass %
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={minimumPercentage}
                    onChange={(e) => setMinimumPercentage(Number(e.target.value))}
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Minimum Attendance %
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={minimumAttendancePercentage}
                    onChange={(e) => setMinimumAttendancePercentage(Number(e.target.value))}
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Minimum Passed Subjects
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={minimumPassedSubjects}
                    onChange={(e) => setMinimumPassedSubjects(Number(e.target.value))}
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Max Allowed Failed Subjects
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={maximumFailedSubjects}
                    onChange={(e) => setMaximumFailedSubjects(Number(e.target.value))}
                    className="text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Rule Description & Standards
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summarize academic standards and requirements for this progression policy..."
                  rows={2}
                  className="w-full text-xs rounded-lg border border-slate-200 p-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualApprovalRequired}
                    onChange={(e) => setManualApprovalRequired(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Require Manual Administrative / Principal Approval</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={automaticRecommendation}
                    onChange={(e) => setAutomaticRecommendation(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Enable Automatic Recommendation in Cohort Scanner</span>
                </label>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
                className="text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSaveRule}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4"
              >
                <Check className="w-4 h-4 mr-1.5" />
                {editingRule ? 'Save Changes' : 'Create Policy Rule'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

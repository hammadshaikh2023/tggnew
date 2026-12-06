/**
 * The Great Garden School OS - Institutional Academic Policies & Settings (Phase 7E)
 * Configures promotion engine behavior, repeat consent requirements, graduation rules,
 * and historical record locking policies.
 */

import React, { useState, useMemo } from 'react';
import {
  Settings,
  ShieldCheck,
  CheckCircle2,
  Sliders,
  Sparkles,
  Lock,
  RotateCcw,
  Award,
  Save,
  Check,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { UserSession } from '../../types/auth';
import { InstitutionalAcademicSettings } from '../../types/promotion';
import { academicSettingsService } from '../../services/academic/academicSettingsService';
import { promotionService } from '../../services/academic/promotionService';

interface InstitutionalAcademicSettingsTabProps {
  session: UserSession;
}

export const InstitutionalAcademicSettingsTab: React.FC<InstitutionalAcademicSettingsTabProps> = ({ session }) => {
  const currentSettings = useMemo(() => {
    return academicSettingsService.getSettings(session.organizationId || 'org_the_great_garden', session);
  }, [session]);

  const rules = useMemo(() => {
    return promotionService.getRules(session.organizationId || 'org_the_great_garden');
  }, [session]);

  const [settings, setSettings] = useState<InstitutionalAcademicSettings>(currentSettings);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      const res = academicSettingsService.updateSettings(
        session.organizationId || 'org_the_great_garden',
        settings,
        session
      );
      setIsSaving(false);
      if (res.success && res.data) {
        setSettings(res.data);
        setToast({ type: 'success', text: 'Institutional academic policies updated successfully.' });
      } else {
        setToast({ type: 'error', text: res.error || 'Failed to update settings.' });
      }
    }, 350);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-600" />
            Institutional Academic Policies & Progression Controls
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure enterprise promotion workflows, repeat consent mandates, senior graduation rules, and audit lock settings.
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 shadow-xs px-4"
        >
          <Save className="w-4 h-4 mr-1.5" />
          {isSaving ? 'Saving Policies...' : 'Save Academic Policies'}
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
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast.text}</span>
          </div>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Promotion Engine Policies */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" />
              Student Promotion Engine Controls
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Rules governing bulk progression algorithms and overrides.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Enable Promotion Engine</p>
                <p className="text-[11px] text-slate-500">Permits administrators to analyze and execute annual transitions.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.promotionEngine?.enablePromotionEngine ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    promotionEngine: {
                      ...settings.promotionEngine,
                      enablePromotionEngine: e.target.checked,
                    },
                  })
                }
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Automatic Policy Recommendations</p>
                <p className="text-[11px] text-slate-500">Scan candidate eligibility against passing criteria automatically.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.promotionEngine?.autoRecommendDecisions ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    promotionEngine: {
                      ...settings.promotionEngine,
                      autoRecommendDecisions: e.target.checked,
                    },
                  })
                }
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Allow Principal Decision Overrides</p>
                <p className="text-[11px] text-slate-500">Authorized personnel may override recommendations with mandatory reasons.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.promotionEngine?.allowPrincipalOverrides ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    promotionEngine: {
                      ...settings.promotionEngine,
                      allowPrincipalOverrides: e.target.checked,
                    },
                  })
                }
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
            </label>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Default Institutional Promotion Policy Rule
              </label>
              <Select
                value={settings.promotionEngine?.defaultRuleId || 'pr_rule_standard_01'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    promotionEngine: {
                      ...settings.promotionEngine,
                      defaultRuleId: e.target.value,
                    },
                  })
                }
                className="w-full text-xs font-bold"
              >
                {rules.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.code})
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Repeat & Retention Policies */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-600" />
              Student Repeat & Retention Policies
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Mandates for grade retention, remediation, and parent consent.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Permit Grade Retention</p>
                <p className="text-[11px] text-slate-500">Allows enrolling students into repeat academic cohorts.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.studentRepeat?.allowStudentRepeat ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    studentRepeat: {
                      ...settings.studentRepeat,
                      allowStudentRepeat: e.target.checked,
                    },
                  })
                }
                className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Require Parental / Guardian Consent</p>
                <p className="text-[11px] text-slate-500">Enforces signed consent verification before finalizing repeat placement.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.studentRepeat?.requireParentalConsentForRepeat ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    studentRepeat: {
                      ...settings.studentRepeat,
                      requireParentalConsentForRepeat: e.target.checked,
                    },
                  })
                }
                className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
              />
            </label>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Repeat Section Allocation Policy
              </label>
              <Select
                value={settings.studentRepeat?.repeatSectionAssignmentPolicy || 'assign_new_section'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    studentRepeat: {
                      ...settings.studentRepeat,
                      repeatSectionAssignmentPolicy: e.target.value as any,
                    },
                  })
                }
                className="w-full text-xs font-bold"
              >
                <option value="assign_new_section">Rotate to Alternate Section</option>
                <option value="keep_same_section">Keep in Parallel Section Name</option>
                <option value="manual_choice">Manual Administrative Selection</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Graduation Foundation Policies */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-purple-600" />
              Senior Graduation & Conferral Policies
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Departmental clearance and diploma numbering mandates.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Enforce Multi-Department Clearances</p>
                <p className="text-[11px] text-slate-500">Requires academic, financial, attendance, and disciplinary sign-offs.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.graduation?.requireGraduationClearance ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    graduation: {
                      ...settings.graduation,
                      requireGraduationClearance: e.target.checked,
                    },
                  })
                }
                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Auto-Generate Diploma Certificate Numbers</p>
                <p className="text-[11px] text-slate-500">Assign structured sequential certificate codes upon conferral.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.graduation?.autoGenerateDiplomaNumbers ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    graduation: {
                      ...settings.graduation,
                      autoGenerateDiplomaNumbers: e.target.checked,
                    },
                  })
                }
                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
            </label>
          </CardContent>
        </Card>

        {/* Historical Record Locking Policies */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-600" />
              Historical Record Locking & Audit Security
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              System architecture guarantees for immutable past academic years.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs">
            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-950 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Immutable Historical Integrity (Enforced)
              </p>
              <p className="text-[11px] leading-relaxed">
                Past student enrollments are sealed upon annual closure. Direct overwrites of previous academic sessions are blocked at the service architecture layer.
              </p>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Auto-Lock on Academic Year Closure</p>
                <p className="text-[11px] text-slate-500">Automatically switch year to read-only state upon finalizing closure.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.historicalLocking?.autoLockOnYearClosure ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    historicalLocking: {
                      ...settings.historicalLocking,
                      autoLockOnYearClosure: e.target.checked,
                    },
                  })
                }
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">Mandatory Reason for Lock Overrides</p>
                <p className="text-[11px] text-slate-500">Require written justification for any administrative unlock incident.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.historicalLocking?.requireReasonForLockOverride ?? true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    historicalLocking: {
                      ...settings.historicalLocking,
                      requireReasonForLockOverride: e.target.checked,
                    },
                  })
                }
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
            </label>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - Student Promotion, Repeat, Graduation & Academic Closure Hub (Phase 7E)
 * Unified Enterprise Control Center for annual progression, grade retentions, senior graduation,
 * policy rule sets, immutable academic history, and session closure locking.
 */

import React, { useState } from 'react';
import {
  Sparkles,
  Award,
  RotateCcw,
  ShieldCheck,
  History,
  Lock,
  Settings,
  Users,
  Calendar,
  Layers,
  GraduationCap,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { authService } from '../../services/auth/authService';
import { PromotionEngineTab } from './PromotionEngineTab';
import { StudentRepeatTab } from './StudentRepeatTab';
import { GraduationManagementTab } from './GraduationManagementTab';
import { PromotionRulesTab } from './PromotionRulesTab';
import { PromotionHistoryTab } from './PromotionHistoryTab';
import { AcademicYearClosureTab } from './AcademicYearClosureTab';
import { InstitutionalAcademicSettingsTab } from './InstitutionalAcademicSettingsTab';

export type PromotionHubTabKey =
  | 'engine'
  | 'repeat'
  | 'graduation'
  | 'rules'
  | 'history'
  | 'closure'
  | 'settings';

interface StudentPromotionHubProps {
  initialTab?: PromotionHubTabKey;
}

export const StudentPromotionHub: React.FC<StudentPromotionHubProps> = ({
  initialTab = 'engine',
}) => {
  const session = authService.getSession() as UserSession;
  const [activeTab, setActiveTab] = useState<PromotionHubTabKey>(initialTab);

  const tabs: { key: PromotionHubTabKey; label: string; icon: React.ElementType; badge?: string }[] = [
    { key: 'engine', label: 'Promotion Engine & Cohort Preview', icon: Sparkles, badge: 'Phase 7E' },
    { key: 'repeat', label: 'Student Repeat & Retention', icon: RotateCcw },
    { key: 'graduation', label: 'Senior Graduation & Clearances', icon: Award },
    { key: 'rules', label: 'Promotion Policy Rules', icon: ShieldCheck },
    { key: 'history', label: 'Promotion & Academic History Ledger', icon: History },
    { key: 'closure', label: 'Academic Year Closure & Locking', icon: Lock },
    { key: 'settings', label: 'Institutional Policies', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Module Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold tracking-wide uppercase">
              Phase 7E Complete
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-500">Student Progression, Graduation & Closure</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
            Student Promotion, Graduation & Academic Year Closure
          </h1>
        </div>

        <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Immutable Historical Ledger & Atomic Transitions Active</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 border-b border-slate-200 pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-t-xl transition border-b-2 -mb-px ${
                isActive
                  ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50 shadow-2xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="ml-1 px-1.5 py-0.2 rounded text-[10px] bg-emerald-100 text-emerald-800 font-extrabold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab View Container */}
      <div className="pt-2">
        {activeTab === 'engine' && (
          <PromotionEngineTab
            session={session}
            onNavigateToRepeat={() => setActiveTab('repeat')}
            onNavigateToGraduation={() => setActiveTab('graduation')}
            onNavigateToHistory={() => setActiveTab('history')}
          />
        )}

        {activeTab === 'repeat' && <StudentRepeatTab session={session} />}

        {activeTab === 'graduation' && <GraduationManagementTab session={session} />}

        {activeTab === 'rules' && <PromotionRulesTab session={session} />}

        {activeTab === 'history' && <PromotionHistoryTab session={session} />}

        {activeTab === 'closure' && <AcademicYearClosureTab session={session} />}

        {activeTab === 'settings' && <InstitutionalAcademicSettingsTab session={session} />}
      </div>
    </div>
  );
};

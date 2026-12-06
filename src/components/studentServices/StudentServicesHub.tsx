import React, { useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  AlertTriangle,
  UserCheck,
  Eye,
  Shield,
  HeartHandshake,
  ShieldAlert,
  MessageSquare,
  FileSpreadsheet,
  Bell,
  Scale,
  Building,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { StudentServicesExecutiveDashboard } from './dashboard/StudentServicesExecutiveDashboard';
import { StudentServiceCaseDirectory } from './cases/StudentServiceCaseDirectory';
import { IncidentRegisterView } from './discipline/IncidentRegisterView';
import { WarningManagementView } from './discipline/WarningManagementView';
import { DisciplineActionView } from './discipline/DisciplineActionView';
import { RestorativeActionView } from './discipline/RestorativeActionView';
import { BehaviorObservationView } from './observations/BehaviorObservationView';
import { ReferralQueueView } from './referrals/ReferralQueueView';
import { SupportPlanView } from './support/SupportPlanView';
import { SafeguardingConcernView } from './safeguarding/SafeguardingConcernView';
import { StudentServicesCommunicationView } from './communication/StudentServicesCommunicationView';
import { StudentServicesReportsView } from './reports/StudentServicesReportsView';
import { StudentServicesAlertsView } from './alerts/StudentServicesAlertsView';
import { studentSafeguardingService } from '../../services/studentServices/studentSafeguardingService';

export type StudentServicesTabId =
  | 'dashboard'
  | 'cases'
  | 'discipline'
  | 'warnings'
  | 'observations'
  | 'referrals'
  | 'support'
  | 'safeguarding'
  | 'communication'
  | 'reports'
  | 'alerts';

interface StudentServicesHubProps {
  session: UserSession | null;
  initialTab?: StudentServicesTabId;
}

export const StudentServicesHub: React.FC<StudentServicesHubProps> = ({
  session,
  initialTab = 'dashboard',
}) => {
  const [activeTab, setActiveTab] = useState<StudentServicesTabId>(initialTab);
  const [activeCampus, setActiveCampus] = useState<string>('all');
  const [warningsSubTab, setWarningsSubTab] = useState<'warnings' | 'actions' | 'restorative'>('warnings');

  const hasSafeguarding = studentSafeguardingService.hasSafeguardingAccess(session);

  const TABS = [
    { id: 'dashboard', label: 'Command Overview', icon: LayoutDashboard },
    { id: 'cases', label: 'Active Caseload', icon: FileText, badge: 'Cases' },
    { id: 'discipline', label: 'Incidents', icon: AlertTriangle },
    { id: 'warnings', label: 'Warnings & Actions', icon: Scale },
    { id: 'observations', label: 'Observations', icon: Eye },
    { id: 'referrals', label: 'Referral Queue', icon: UserCheck },
    { id: 'support', label: 'Support Plans', icon: HeartHandshake },
    {
      id: 'safeguarding',
      label: 'Safeguarding Vault',
      icon: ShieldAlert,
      badge: hasSafeguarding ? 'Vault' : 'Restricted',
      highlight: true,
    },
    { id: 'communication', label: 'Family Contact', icon: MessageSquare },
    { id: 'reports', label: 'Registers & Reports', icon: FileSpreadsheet },
    { id: 'alerts', label: 'Alerts & Integrity', icon: Bell },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Top Banner & Context Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 to-orange-500 flex items-center justify-center text-white shadow-xs">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Student Services & Pastoral Hub
              </h2>
              <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">
                Phase 17A · Discipline, Welfare, Interventions & Safeguarding
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-500 max-w-3xl pt-1">
            Centralized student welfare operations, behavioral case workflows, restorative dialogue, formal warnings,
            and confidential safeguarding oversight.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
            <Building className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-slate-500 font-medium">Campus:</span>
            <select
              value={activeCampus}
              onChange={(e) => setActiveCampus(e.target.value)}
              className="bg-transparent font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Campuses</option>
              <option value="campus_primary">Oakridge Primary Campus</option>
              <option value="campus_secondary">Highland Secondary Campus</option>
            </select>
          </div>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as StudentServicesTabId)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {'badge' in tab && tab.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                      isActive
                        ? 'bg-slate-800 text-slate-200'
                        : 'highlight' in tab && tab.highlight
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-tabs for Warnings & Actions */}
      {activeTab === 'warnings' && (
        <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 p-1.5 shadow-xs w-fit text-xs">
          <button
            onClick={() => setWarningsSubTab('warnings')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              warningsSubTab === 'warnings'
                ? 'bg-amber-100 text-amber-900'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Official Warning Register
          </button>
          <button
            onClick={() => setWarningsSubTab('actions')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              warningsSubTab === 'actions'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Discipline Actions & Interventions
          </button>
          <button
            onClick={() => setWarningsSubTab('restorative')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              warningsSubTab === 'restorative'
                ? 'bg-emerald-100 text-emerald-900'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Restorative Justice & Mediation
          </button>
        </div>
      )}

      {/* Main Tab Content Render */}
      <div>
        {activeTab === 'dashboard' && (
          <StudentServicesExecutiveDashboard
            session={session}
            campusId={activeCampus}
            onNavigateTab={(tabId) => setActiveTab(tabId as StudentServicesTabId)}
          />
        )}

        {activeTab === 'cases' && (
          <StudentServiceCaseDirectory
            session={session}
            campusId={activeCampus}
          />
        )}

        {activeTab === 'discipline' && (
          <IncidentRegisterView
            session={session}
            campusId={activeCampus}
          />
        )}

        {activeTab === 'warnings' && (
          <div>
            {warningsSubTab === 'warnings' && (
              <WarningManagementView session={session} campusId={activeCampus} />
            )}
            {warningsSubTab === 'actions' && (
              <DisciplineActionView session={session} campusId={activeCampus} />
            )}
            {warningsSubTab === 'restorative' && (
              <RestorativeActionView session={session} campusId={activeCampus} />
            )}
          </div>
        )}

        {activeTab === 'observations' && (
          <BehaviorObservationView
            session={session}
            campusId={activeCampus}
          />
        )}

        {activeTab === 'referrals' && (
          <ReferralQueueView
            session={session}
            campusId={activeCampus}
          />
        )}

        {activeTab === 'support' && (
          <SupportPlanView
            session={session}
            campusId={activeCampus}
          />
        )}

        {activeTab === 'safeguarding' && (
          <SafeguardingConcernView
            session={session}
            campusId={activeCampus}
          />
        )}

        {activeTab === 'communication' && (
          <StudentServicesCommunicationView
            session={session}
            campusId={activeCampus}
          />
        )}

        {activeTab === 'reports' && (
          <StudentServicesReportsView
            session={session}
            campusId={activeCampus}
          />
        )}

        {activeTab === 'alerts' && (
          <StudentServicesAlertsView
            session={session}
            campusId={activeCampus}
            onNavigateTab={(tabId) => setActiveTab(tabId as StudentServicesTabId)}
          />
        )}
      </div>
    </div>
  );
};

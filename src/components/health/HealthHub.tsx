import React, { useState } from 'react';
import {
  HeartPulse,
  LayoutDashboard,
  Activity,
  AlertTriangle,
  Pill,
  Syringe,
  FileText,
  Bell,
  FileSpreadsheet,
  Building,
  UserCheck,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { HealthOfficeDashboard } from './HealthOfficeDashboard';
import { ClinicVisitRegister } from './ClinicVisitRegister';
import { ClinicVisitCreateModal } from './ClinicVisitCreateModal';
import { AllergyManagementView } from './AllergyManagementView';
import { MedicationManagementView } from './MedicationManagementView';
import { ImmunizationScreeningView } from './ImmunizationScreeningView';
import { HealthActionPlanView } from './HealthActionPlanView';
import { HealthDocumentView } from './HealthDocumentView';
import { StudentHealthAlertCenter } from './StudentHealthAlertCenter';
import { HealthReportsView } from './HealthReportsView';

export type HealthTabId =
  | 'dashboard'
  | 'clinic'
  | 'allergies'
  | 'medications'
  | 'immunizations'
  | 'action-plans'
  | 'documents'
  | 'alerts'
  | 'reports';

interface HealthHubProps {
  session: UserSession | null;
  initialTab?: HealthTabId;
}

export const HealthHub: React.FC<HealthHubProps> = ({
  session,
  initialTab = 'dashboard',
}) => {
  const [activeTab, setActiveTab] = useState<HealthTabId>(initialTab);
  const [activeCampus, setActiveCampus] = useState<string>('all');
  const [isClinicModalOpen, setIsClinicModalOpen] = useState(false);

  const TABS = [
    { id: 'dashboard', label: 'Health Command', icon: LayoutDashboard },
    { id: 'clinic', label: 'Clinic Register', icon: Activity },
    { id: 'allergies', label: 'Allergies & Alerts', icon: AlertTriangle, badge: 'Critical' },
    { id: 'medications', label: 'Medications', icon: Pill },
    { id: 'immunizations', label: 'Vaccines & Screenings', icon: Syringe },
    { id: 'action-plans', label: 'Health Action Plans', icon: FileText },
    { id: 'documents', label: 'Medical Documents', icon: UserCheck },
    { id: 'alerts', label: 'Alert Center', icon: Bell },
    { id: 'reports', label: 'Registers & Reports', icon: FileSpreadsheet },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Top Banner & Campus Context */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-600 flex items-center justify-center text-white shadow-xs">
              <HeartPulse className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                School Health, Clinic & Medical Hub
              </h2>
              <span className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">
                Phase 17B · Student Health Profiles, Clinic Operations, Medications & Action Plans
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-500 max-w-3xl pt-1">
            Authoritative institutional medical governance, verified allergy alerts, clinical presentations,
            controlled nurse medication administration, and health emergency action plans.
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
              <option value="campus_tgg_main">Main Campus</option>
              <option value="campus_tgg_junior">Junior Campus</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as HealthTabId)}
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
                        : 'bg-rose-100 text-rose-700'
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

      {/* Main Tab Render */}
      <div>
        {activeTab === 'dashboard' && (
          <HealthOfficeDashboard
            session={session}
            campusId={activeCampus}
            onNavigateTab={(tab) => setActiveTab(tab as HealthTabId)}
            onOpenClinicModal={() => setIsClinicModalOpen(true)}
          />
        )}

        {activeTab === 'clinic' && (
          <ClinicVisitRegister
            session={session}
            campusId={activeCampus}
            onOpenCreateModal={() => setIsClinicModalOpen(true)}
          />
        )}

        {activeTab === 'allergies' && (
          <AllergyManagementView session={session} campusId={activeCampus} />
        )}

        {activeTab === 'medications' && (
          <MedicationManagementView session={session} campusId={activeCampus} />
        )}

        {activeTab === 'immunizations' && (
          <ImmunizationScreeningView session={session} campusId={activeCampus} />
        )}

        {activeTab === 'action-plans' && (
          <HealthActionPlanView session={session} campusId={activeCampus} />
        )}

        {activeTab === 'documents' && (
          <HealthDocumentView session={session} campusId={activeCampus} />
        )}

        {activeTab === 'alerts' && (
          <StudentHealthAlertCenter session={session} campusId={activeCampus} />
        )}

        {activeTab === 'reports' && (
          <HealthReportsView session={session} campusId={activeCampus} />
        )}
      </div>

      {/* Global Presentation Modal */}
      {isClinicModalOpen && (
        <ClinicVisitCreateModal
          session={session}
          campusId={activeCampus}
          onClose={() => setIsClinicModalOpen(false)}
          onSaved={() => {
            setIsClinicModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

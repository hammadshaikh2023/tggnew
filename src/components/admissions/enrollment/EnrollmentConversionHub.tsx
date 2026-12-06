/**
 * The Great Garden School OS - Phase 16C Enrollment Conversion Hub
 * Central command center uniting Accepted Offers Queue, Conversion Review Workspace,
 * Identity Match & Deduplication, Academic Placement, Billing Integration, and Post-Conversion Onboarding.
 */

import React, { useState } from 'react';
import { UserSession } from '../../../types/auth';
import { AdmissionEnrollmentConversion } from '../../../types/admissions';
import { EnrollmentConversionQueue } from './EnrollmentConversionQueue';
import { EnrollmentConversionReviewView } from './EnrollmentConversionReviewView';
import { StudentOnboardingDashboard } from './StudentOnboardingDashboard';
import { CompletedEnrollmentsView } from './CompletedEnrollmentsView';
import { EnrollmentPlacementView } from './EnrollmentPlacementView';
import { AdmissionEnrollmentFinanceView } from './AdmissionEnrollmentFinanceView';
import { EnrollmentDataQualityModal } from './EnrollmentDataQualityModal';
import {
  UserCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  GraduationCap,
  Receipt,
  Layers,
  ShieldAlert,
  Building,
  ArrowRight,
} from 'lucide-react';

interface EnrollmentConversionHubProps {
  session: UserSession | null;
  initialSubTab?: 'queue' | 'review' | 'onboarding' | 'enrolled' | 'placement' | 'finance';
  initialApplicationId?: string;
  campusId?: string;
}

export const EnrollmentConversionHub: React.FC<EnrollmentConversionHubProps> = ({
  session,
  initialSubTab = 'queue',
  initialApplicationId,
  campusId: propCampusId,
}) => {
  const [subTab, setSubTab] = useState<'queue' | 'review' | 'onboarding' | 'enrolled' | 'placement' | 'finance'>(
    initialSubTab
  );
  const [selectedApplicationId, setSelectedApplicationId] = useState<string>(
    initialApplicationId || 'appl_001'
  );
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    propCampusId || session?.campusId || 'all'
  );
  const [isDataQualityOpen, setIsDataQualityOpen] = useState(false);

  const effectiveCampusId = selectedCampusId === 'all' ? undefined : selectedCampusId;

  const handleSelectApplicationFromQueue = (applicationId: string) => {
    setSelectedApplicationId(applicationId);
    setSubTab('review');
  };

  const handleConversionCompleted = (conversion: AdmissionEnrollmentConversion) => {
    // Keep in review or allow switching
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Campus Selector and Integrity Scanner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 rounded-3xl p-6 text-white shadow-xl border border-emerald-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-full font-bold text-xs uppercase tracking-wider border border-emerald-500/30">
                Phase 16C Engine
              </span>
              <span className="text-emerald-400 font-semibold text-xs">
                Idempotent Intake → Active Student Pipeline
              </span>
            </div>
            <h1 className="text-2xl font-black mt-2 tracking-tight">
              Student Enrollment Conversion & Onboarding Hub
            </h1>
            <p className="text-xs text-emerald-200 mt-1 max-w-3xl">
              Controlled transformation of accepted admission offers into authoritative Student profiles, academic class
              rosters, and AR fee invoices with strict duplicate prevention and audited placement.
            </p>
          </div>

          <div className="flex items-center space-x-3 self-start md:self-auto">
            {/* Campus Selector */}
            <div className="flex items-center space-x-1.5 bg-black/30 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-white/10 text-xs">
              <Building className="w-3.5 h-3.5 text-emerald-400" />
              <select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                className="bg-transparent text-white font-medium focus:outline-hidden cursor-pointer"
              >
                <option value="all" className="bg-slate-900">All Campuses</option>
                <option value="campus_tgg_main" className="bg-slate-900">Main Campus</option>
                <option value="campus_tgg_north" className="bg-slate-900">North Campus (STEM)</option>
                <option value="campus_tgg_south" className="bg-slate-900">South Campus (Arts)</option>
              </select>
            </div>

            {/* Integrity Scanner Button */}
            <button
              onClick={() => setIsDataQualityOpen(true)}
              className="px-3.5 py-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-100 rounded-xl border border-emerald-500/40 text-xs font-bold transition flex items-center space-x-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-emerald-300" />
              <span>Diagnostic Scanner</span>
            </button>
          </div>
        </div>

        {/* Phase 16C Navigation Pills */}
        <div className="flex items-center space-x-1 overflow-x-auto pt-5 mt-5 border-t border-emerald-800/60">
          {[
            { id: 'queue', label: 'Conversion Queue & Readiness', icon: Clock },
            { id: 'review', label: 'Conversion Review Workspace', icon: UserCheck },
            { id: 'onboarding', label: 'Post-Conversion Onboarding', icon: Sparkles },
            { id: 'enrolled', label: 'Enrolled Register & Corrections', icon: CheckCircle2 },
            { id: 'placement', label: 'Academic Capacities & Sections', icon: GraduationCap },
            { id: 'finance', label: 'Admission Fee Billing & Invoices', icon: Receipt },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = subTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 shrink-0 ${
                  isActive
                    ? 'bg-white text-emerald-950 shadow-md font-extrabold'
                    : 'text-emerald-100/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-700' : 'text-emerald-300'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtab Content */}
      {subTab === 'queue' && (
        <EnrollmentConversionQueue
          campusId={effectiveCampusId}
          onSelectApplication={handleSelectApplicationFromQueue}
        />
      )}

      {subTab === 'review' && (
        <EnrollmentConversionReviewView
          applicationId={selectedApplicationId}
          onBack={() => setSubTab('queue')}
          onConversionCompleted={handleConversionCompleted}
        />
      )}

      {subTab === 'onboarding' && (
        <StudentOnboardingDashboard campusId={effectiveCampusId} />
      )}

      {subTab === 'enrolled' && (
        <CompletedEnrollmentsView campusId={effectiveCampusId} />
      )}

      {subTab === 'placement' && (
        <EnrollmentPlacementView campusId={effectiveCampusId} />
      )}

      {subTab === 'finance' && (
        <AdmissionEnrollmentFinanceView campusId={effectiveCampusId} />
      )}

      {/* Data Quality Scanner Modal */}
      {isDataQualityOpen && (
        <EnrollmentDataQualityModal
          isOpen={isDataQualityOpen}
          campusId={effectiveCampusId}
          onClose={() => setIsDataQualityOpen(false)}
          onNavigateToApp={(appId) => {
            setSelectedApplicationId(appId);
            setSubTab('review');
            setIsDataQualityOpen(false);
          }}
        />
      )}
    </div>
  );
};

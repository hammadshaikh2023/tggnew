import React, { useState } from 'react';
import {
  FileText,
  Award,
  CreditCard,
  ArrowRightLeft,
  UserMinus,
  GraduationCap,
  BarChart3,
  ShieldCheck,
} from 'lucide-react';
import { DocumentVaultTab } from './DocumentVaultTab';
import { CertificatesTab } from './CertificatesTab';
import { IdCardCenterTab } from './IdCardCenterTab';
import { TransfersTab } from './TransfersTab';
import { WithdrawalClearanceTab } from './WithdrawalClearanceTab';
import { AlumniDirectoryTab } from './AlumniDirectoryTab';
import { OfficialRecordsAnalyticsTab } from './OfficialRecordsAnalyticsTab';
import { UserSession } from '../../types/auth';

export type OfficialRecordsTab =
  | 'vault'
  | 'certificates'
  | 'id-cards'
  | 'transfers'
  | 'withdrawal'
  | 'alumni'
  | 'analytics';

interface StudentOfficialRecordsHubProps {
  session?: UserSession | null;
  initialTab?: OfficialRecordsTab;
}

export const StudentOfficialRecordsHub: React.FC<StudentOfficialRecordsHubProps> = ({
  session,
  initialTab = 'vault',
}) => {
  const [activeTab, setActiveTab] = useState<OfficialRecordsTab>(initialTab);

  const tabs: { id: OfficialRecordsTab; label: string; icon: React.ElementType }[] = [
    { id: 'vault', label: 'Document Vault & Verification', icon: FileText },
    { id: 'certificates', label: 'Official Certificates & QR', icon: Award },
    { id: 'id-cards', label: 'Student ID Cards', icon: CreditCard },
    { id: 'transfers', label: 'Transfers & Relocation', icon: ArrowRightLeft },
    { id: 'withdrawal', label: 'Withdrawal & Exit Clearance', icon: UserMinus },
    { id: 'alumni', label: 'Alumni Foundation', icon: GraduationCap },
    { id: 'analytics', label: 'Compliance & Quality', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>The Great Garden School OS</span>
            <span aria-hidden="true">·</span>
            <span>Student Official Records & Identity</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-emerald-700">Phase 17C</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Student Official Records, Identity, Transfers & Alumni Foundation
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl">
            Governing authenticated student credentials, tamper-resistant certificates with cryptographic QR validation, smart NFC/RFID student badges, multi-department departure clearance (Finance, Transport, Library, Academic, Admin), and lifelong alumni linkage.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono block">INSTITUTIONAL REGISTRY</span>
            <span className="text-xs font-bold text-emerald-800 font-mono">ACCREDITED & AUDITED</span>
          </div>
        </div>
      </div>

      {/* Interactive Filter Tabs / Segmented Control */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-slate-900' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-view rendering */}
      <div>
        {activeTab === 'vault' && <DocumentVaultTab />}
        {activeTab === 'certificates' && <CertificatesTab />}
        {activeTab === 'id-cards' && <IdCardCenterTab />}
        {activeTab === 'transfers' && <TransfersTab />}
        {activeTab === 'withdrawal' && <WithdrawalClearanceTab />}
        {activeTab === 'alumni' && <AlumniDirectoryTab />}
        {activeTab === 'analytics' && <OfficialRecordsAnalyticsTab />}
      </div>
    </div>
  );
};

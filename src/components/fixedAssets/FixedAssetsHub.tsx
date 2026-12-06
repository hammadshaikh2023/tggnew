import React, { useState } from 'react';
import {
  DollarSign,
  Layers,
  TrendingDown,
  HardHat,
  Trash2,
  RotateCcw,
  FileText,
  ShieldCheck,
  BarChart3,
  Settings,
  Building,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  FixedAssetAccountingProfile,
  CapitalWorkInProgressProject,
} from '../../types/fixedAssetAccounting';
import { FixedAssetOverviewTab } from './tabs/FixedAssetOverviewTab';
import { FixedAssetRegisterTab } from './tabs/FixedAssetRegisterTab';
import { CapitalizationTab } from './tabs/CapitalizationTab';
import { DepreciationEngineTab } from './tabs/DepreciationEngineTab';
import { CIPProjectsTab } from './tabs/CIPProjectsTab';
import { DisposalsTab } from './tabs/DisposalsTab';
import { AdjustmentsTab } from './tabs/AdjustmentsTab';
import { AssetJournalsTab } from './tabs/AssetJournalsTab';
import { ReconciliationAuditTab } from './tabs/ReconciliationAuditTab';
import { FixedAssetReportsTab } from './tabs/FixedAssetReportsTab';
import { FixedAssetSettingsTab } from './tabs/FixedAssetSettingsTab';

// Modals
import { FixedAssetDetailModal } from './modals/FixedAssetDetailModal';
import { CapitalizationCreateModal } from './modals/CapitalizationCreateModal';
import { DepreciationRunCreateModal } from './modals/DepreciationRunCreateModal';
import { AssetDisposalModal } from './modals/AssetDisposalModal';
import { CIPProjectModal } from './modals/CIPProjectModal';
import { ReclassificationModal } from './modals/ReclassificationModal';
import { ImpairmentReviewModal } from './modals/ImpairmentReviewModal';

import { capitalizationService } from '../../services/fixedAssetAccounting/capitalizationService';
import { assetReconciliationService } from '../../services/fixedAssetAccounting/assetReconciliationService';

export interface FixedAssetsHubProps {
  session: UserSession;
  initialTab?: string;
  onNavigate?: (path: string) => void;
}

export const FixedAssetsHub: React.FC<FixedAssetsHubProps> = ({
  session,
  initialTab = 'overview',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [selectedCampusId, setSelectedCampusId] = useState<string>('all');
  const [refreshKey, setRefreshKey] = useState(0);

  // Modals state
  const [detailProfile, setDetailProfile] = useState<FixedAssetAccountingProfile | null>(null);
  const [showCapitalizeModal, setShowCapitalizeModal] = useState(false);
  const [showDepreciateModal, setShowDepreciateModal] = useState(false);
  const [showDisposalModal, setShowDisposalModal] = useState(false);
  const [disposalProfile, setDisposalProfile] = useState<FixedAssetAccountingProfile | null>(null);

  const [cipModalMode, setCipModalMode] = useState<'create_project' | 'add_cost' | 'capitalize' | null>(null);
  const [selectedCIPProject, setSelectedCIPProject] = useState<CapitalWorkInProgressProject | null>(null);

  const [reclassifyProfile, setReclassifyProfile] = useState<FixedAssetAccountingProfile | null>(null);
  const [impairmentProfile, setImpairmentProfile] = useState<FixedAssetAccountingProfile | null>(null);

  const triggerRefresh = () => {
    setRefreshKey((k) => k + 1);
  };

  const pendingCapsCount = capitalizationService
    .getRecords(session.organizationId, selectedCampusId === 'all' ? undefined : selectedCampusId)
    .filter((r) => r.status === 'SUBMITTED').length;

  const openExceptionsCount = assetReconciliationService
    .getExceptions()
    .filter((e) => e.status === 'OPEN').length;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: DollarSign },
    { id: 'register', label: 'Asset Register', icon: Layers },
    { id: 'capitalization', label: 'Capitalization', icon: Plus, badge: pendingCapsCount || undefined },
    { id: 'depreciation', label: 'Depreciation Engine', icon: TrendingDown },
    { id: 'cip', label: 'Capital WIP (CIP)', icon: HardHat },
    { id: 'disposals', label: 'Disposals', icon: Trash2 },
    { id: 'adjustments', label: 'Adjustments', icon: RotateCcw },
    { id: 'journals', label: 'GL Journals', icon: FileText },
    { id: 'reconciliation', label: 'Reconciliation', icon: ShieldCheck, badge: openExceptionsCount || undefined, badgeColor: 'bg-amber-500' },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleActionFromDetail = (
    action: 'dispose' | 'reclassify' | 'impair',
    profile: FixedAssetAccountingProfile
  ) => {
    setDetailProfile(null);
    if (action === 'dispose') {
      setDisposalProfile(profile);
      setShowDisposalModal(true);
    } else if (action === 'reclassify') {
      setReclassifyProfile(profile);
    } else if (action === 'impair') {
      setImpairmentProfile(profile);
    }
  };

  return (
    <div key={refreshKey} className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 sticky top-0 z-40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-emerald-500 to-teal-700 rounded-xl text-white shadow-lg shadow-emerald-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-white tracking-tight">Fixed Asset Accounting</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Phase 18D
                </span>
                <span className="hidden sm:inline-block text-xs text-slate-400 font-mono">
                  • General Ledger Integration
                </span>
              </div>
              <p className="text-xs text-slate-400">
                The Great Garden School OS — Capitalization, Depreciation Engine & Sub-Ledger
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Campus Selector */}
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300">
              <Building className="w-3.5 h-3.5 text-emerald-400" />
              <select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                className="bg-transparent text-white focus:outline-none cursor-pointer"
              >
                <option value="all">All School Campuses</option>
                <option value="campus_tgg_main">Main Campus</option>
                <option value="campus_tgg_junior">Junior School Campus</option>
              </select>
            </div>

            <button
              onClick={triggerRefresh}
              title="Refresh ledger state"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex overflow-x-auto no-scrollbar border-t border-slate-800/80">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-emerald-500 text-emerald-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full font-bold text-white ${
                      tab.badgeColor || 'bg-emerald-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
        {activeTab === 'overview' && (
          <FixedAssetOverviewTab
            session={session}
            selectedCampusId={selectedCampusId}
            onNavigateTab={setActiveTab}
            onOpenModal={(modal) => {
              if (modal === 'capitalize') setShowCapitalizeModal(true);
              if (modal === 'depreciate') setShowDepreciateModal(true);
              if (modal === 'dispose') {
                setDisposalProfile(null);
                setShowDisposalModal(true);
              }
              if (modal === 'cip_create') {
                setSelectedCIPProject(null);
                setCipModalMode('create_project');
              }
            }}
          />
        )}

        {activeTab === 'register' && (
          <FixedAssetRegisterTab
            session={session}
            selectedCampusId={selectedCampusId}
            onSelectProfile={(p) => setDetailProfile(p)}
            onOpenModal={(modal) => {
              if (modal === 'capitalize') setShowCapitalizeModal(true);
            }}
            onAction={handleActionFromDetail}
          />
        )}

        {activeTab === 'capitalization' && (
          <CapitalizationTab
            session={session}
            selectedCampusId={selectedCampusId}
            onOpenCreateModal={() => setShowCapitalizeModal(true)}
            onSuccess={triggerRefresh}
          />
        )}

        {activeTab === 'depreciation' && (
          <DepreciationEngineTab
            session={session}
            selectedCampusId={selectedCampusId}
            onOpenRunModal={() => setShowDepreciateModal(true)}
            onSuccess={triggerRefresh}
          />
        )}

        {activeTab === 'cip' && (
          <CIPProjectsTab
            session={session}
            selectedCampusId={selectedCampusId}
            onOpenCreateProjectModal={() => {
              setSelectedCIPProject(null);
              setCipModalMode('create_project');
            }}
            onOpenAddCostModal={(p) => {
              setSelectedCIPProject(p);
              setCipModalMode('add_cost');
            }}
            onOpenCapitalizeModal={(p) => {
              setSelectedCIPProject(p);
              setCipModalMode('capitalize');
            }}
          />
        )}

        {activeTab === 'disposals' && (
          <DisposalsTab
            session={session}
            selectedCampusId={selectedCampusId}
            onOpenDisposalModal={() => {
              setDisposalProfile(null);
              setShowDisposalModal(true);
            }}
            onSuccess={triggerRefresh}
          />
        )}

        {activeTab === 'adjustments' && (
          <AdjustmentsTab
            session={session}
            selectedCampusId={selectedCampusId}
            onOpenReclassifyModal={() => {
              // Select first active profile if available
              const first = detailProfile || null;
              if (first) setReclassifyProfile(first);
            }}
            onOpenImpairmentModal={() => {
              const first = detailProfile || null;
              if (first) setImpairmentProfile(first);
            }}
            onSuccess={triggerRefresh}
          />
        )}

        {activeTab === 'journals' && (
          <AssetJournalsTab
            session={session}
            selectedCampusId={selectedCampusId}
          />
        )}

        {activeTab === 'reconciliation' && (
          <ReconciliationAuditTab
            session={session}
            selectedCampusId={selectedCampusId}
            onNavigateTab={setActiveTab}
            onSuccess={triggerRefresh}
          />
        )}

        {activeTab === 'reports' && (
          <FixedAssetReportsTab
            session={session}
            selectedCampusId={selectedCampusId}
          />
        )}

        {activeTab === 'settings' && (
          <FixedAssetSettingsTab
            session={session}
            onSuccess={triggerRefresh}
          />
        )}
      </main>

      {/* Global Modals */}
      {detailProfile && (
        <FixedAssetDetailModal
          profile={detailProfile}
          onClose={() => setDetailProfile(null)}
          onAction={handleActionFromDetail}
        />
      )}

      {showCapitalizeModal && (
        <CapitalizationCreateModal
          session={session}
          onClose={() => setShowCapitalizeModal(false)}
          onSuccess={triggerRefresh}
        />
      )}

      {showDepreciateModal && (
        <DepreciationRunCreateModal
          session={session}
          onClose={() => setShowDepreciateModal(false)}
          onSuccess={() => {
            setActiveTab('depreciation');
            triggerRefresh();
          }}
        />
      )}

      {showDisposalModal && (
        <AssetDisposalModal
          session={session}
          initialProfile={disposalProfile}
          onClose={() => {
            setShowDisposalModal(false);
            setDisposalProfile(null);
          }}
          onSuccess={triggerRefresh}
        />
      )}

      {cipModalMode && (
        <CIPProjectModal
          session={session}
          project={selectedCIPProject}
          mode={cipModalMode}
          onClose={() => {
            setCipModalMode(null);
            setSelectedCIPProject(null);
          }}
          onSuccess={triggerRefresh}
        />
      )}

      {reclassifyProfile && (
        <ReclassificationModal
          session={session}
          profile={reclassifyProfile}
          onClose={() => setReclassifyProfile(null)}
          onSuccess={triggerRefresh}
        />
      )}

      {impairmentProfile && (
        <ImpairmentReviewModal
          session={session}
          profile={impairmentProfile}
          onClose={() => setImpairmentProfile(null)}
          onSuccess={triggerRefresh}
        />
      )}
    </div>
  );
};

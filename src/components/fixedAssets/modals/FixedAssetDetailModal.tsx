import React, { useState } from 'react';
import {
  X,
  DollarSign,
  TrendingDown,
  Layers,
  Calendar,
  Building,
  ShieldCheck,
  FileText,
  AlertTriangle,
  Clock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { FixedAssetAccountingProfile } from '../../../types/fixedAssetAccounting';
import { assetJournalService } from '../../../services/fixedAssetAccounting/assetJournalService';

interface FixedAssetDetailModalProps {
  profile: FixedAssetAccountingProfile | null;
  onClose: () => void;
  onAction?: (action: 'dispose' | 'reclassify' | 'impair', profile: FixedAssetAccountingProfile) => void;
}

export const FixedAssetDetailModal: React.FC<FixedAssetDetailModalProps> = ({
  profile,
  onClose,
  onAction,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'components' | 'accounting' | 'journals'>('overview');

  if (!profile) return null;

  const linkedJournals = assetJournalService.getJournals(profile.organizationId).filter((j) =>
    j.lines.some((l) => l.assetId === profile.assetId || l.assetNumber === profile.assetNumber)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-800 flex items-start justify-between bg-slate-950/40">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {profile.assetNumber}
                </span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  {profile.assetTag}
                </span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                    profile.accountingStatus === 'IN_SERVICE'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : profile.accountingStatus === 'IMPAIRED'
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      : profile.accountingStatus === 'DISPOSED'
                      ? 'bg-red-500/10 text-red-400 border-red-500/30'
                      : 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                  }`}
                >
                  {profile.accountingStatus.replace('_', ' ')}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-1">{profile.assetName}</h2>
              <p className="text-sm text-slate-400 flex items-center gap-2 mt-0.5">
                <span>{profile.assetClassName}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building className="w-3.5 h-3.5" />
                  {profile.campusName}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Financial KPI Banner */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-slate-950/80 border-b border-slate-800">
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block">Total Capitalized Cost</span>
            <span className="text-lg font-bold text-white">
              ${(profile.totalCapitalizedCostMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-slate-500 block mt-0.5">
              Base: ${(profile.originalCostMinor / 100).toLocaleString()} + Addl: ${(profile.capitalizedAdditionalCostMinor / 100).toLocaleString()}
            </span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block">Accumulated Depreciation</span>
            <span className="text-lg font-bold text-amber-400">
              ${(profile.accumulatedDepreciationMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-slate-500 block mt-0.5">
              {Math.min(100, Math.round((profile.accumulatedDepreciationMinor / Math.max(1, profile.totalCapitalizedCostMinor)) * 100))}% Depreciated
            </span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block">Net Book Value (Carrying)</span>
            <span className="text-lg font-bold text-emerald-400">
              ${(profile.netBookValueMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-slate-500 block mt-0.5">
              Residual: ${(profile.residualValueMinor / 100).toLocaleString()}
            </span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block">Remaining Life</span>
            <span className="text-lg font-bold text-blue-400">
              {profile.remainingLifeMonths} <span className="text-xs font-normal text-slate-400">of {profile.usefulLifeMonths} mo</span>
            </span>
            <span className="text-xs text-slate-500 block mt-0.5">
              {profile.depreciationMethod.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Tabs Bar */}
        <div className="flex border-b border-slate-800 px-6 bg-slate-900">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Asset Profile Overview
          </button>
          <button
            onClick={() => setActiveTab('components')}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'components'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Cost Components ({profile.costComponents.length})
          </button>
          <button
            onClick={() => setActiveTab('accounting')}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'accounting'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            GL Accounts & Dimensions
          </button>
          <button
            onClick={() => setActiveTab('journals')}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'journals'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Linked GL Journals ({linkedJournals.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    Key Accounting Dates & Lifecycles
                  </h3>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block">Acquisition Date</span>
                      <span className="text-slate-200 font-medium">{profile.acquisitionDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">In-Service Date</span>
                      <span className="text-slate-200 font-medium">{profile.inServiceDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Capitalization Date</span>
                      <span className="text-slate-200 font-medium">{profile.capitalizationDate || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Last Depreciation Run</span>
                      <span className="text-slate-200 font-medium">{profile.lastDepreciationDate || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-blue-400" />
                    Depreciation Parameters
                  </h3>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block">Depreciation Method</span>
                      <span className="text-slate-200 font-medium">{profile.depreciationMethod}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Depreciation Frequency</span>
                      <span className="text-slate-200 font-medium">{profile.depreciationFrequency}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Convention</span>
                      <span className="text-slate-200 font-medium">{profile.depreciationConvention}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Depreciation Book</span>
                      <span className="text-slate-200 font-medium">{profile.depreciationBookName}</span>
                    </div>
                  </div>
                </div>
              </div>

              {profile.impairmentAmountMinor > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-amber-300">Impairment Recorded</h4>
                    <p className="text-xs text-amber-400/90 mt-0.5">
                      This asset has experienced an impairment loss of ${(profile.impairmentAmountMinor / 100).toFixed(2)}.
                      Its recoverable amount has been adjusted and future depreciation schedules reflect the lowered carrying base.
                    </p>
                  </div>
                </div>
              )}

              {profile.notes && (
                <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800">
                  <span className="text-xs font-semibold text-slate-400 block mb-1">Accounting Audit Notes</span>
                  <p className="text-xs text-slate-300 whitespace-pre-line">{profile.notes}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'components' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Capitalized cost components represent the aggregate historical cost basis (purchase invoice, freight, specialized installation, site preparation, and rigging).
              </p>
              <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
                {profile.costComponents.map((comp) => (
                  <div key={comp.id} className="p-4 flex items-center justify-between hover:bg-slate-900/50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">{comp.name}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                          {comp.sourceType}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                        <span>Ref: {comp.sourceReference}</span>
                        <span>•</span>
                        <span>Date: {comp.date}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold text-emerald-400">
                        ${(comp.amountMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-xs text-slate-500 block">
                        {comp.isCapitalized ? 'Capitalized into basis' : 'Expensed'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'accounting' && (
            <div className="space-y-4">
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                <h3 className="text-sm font-semibold text-slate-300">Chart of Accounts Mappings</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between p-2 rounded bg-slate-900/60 border border-slate-800/80">
                    <span className="text-slate-400">Fixed Asset Balance Sheet Account</span>
                    <span className="text-white font-mono">{profile.assetAccountId}</span>
                  </div>
                  <div className="flex justify-between p-2 rounded bg-slate-900/60 border border-slate-800/80">
                    <span className="text-slate-400">Accumulated Depreciation Contra-Asset</span>
                    <span className="text-amber-400 font-mono">{profile.accumulatedDepreciationAccountId}</span>
                  </div>
                  <div className="flex justify-between p-2 rounded bg-slate-900/60 border border-slate-800/80">
                    <span className="text-slate-400">Depreciation Expense (P&L)</span>
                    <span className="text-blue-400 font-mono">{profile.depreciationExpenseAccountId}</span>
                  </div>
                  <div className="flex justify-between p-2 rounded bg-slate-900/60 border border-slate-800/80">
                    <span className="text-slate-400">Gain / Loss on Disposal Account</span>
                    <span className="text-purple-400 font-mono">{profile.gainLossAccountId}</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                <h3 className="text-sm font-semibold text-slate-300">Financial Reporting Dimensions</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Cost Center</span>
                    <span className="text-slate-200 font-medium">{profile.costCenterName || 'General Administration'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Department</span>
                    <span className="text-slate-200 font-medium">{profile.departmentName || 'Operations'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Restricted Fund / Endowment</span>
                    <span className="text-slate-200 font-medium">{profile.fundName || 'General Operating Fund'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Project / Grant</span>
                    <span className="text-slate-200 font-medium">{profile.projectName || 'None'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'journals' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                General Ledger double-entry balanced journals associated with this asset profile.
              </p>
              {linkedJournals.length === 0 ? (
                <div className="p-8 text-center bg-slate-950/40 rounded-xl border border-slate-800 text-slate-500 text-xs">
                  No GL journals currently found specifically referencing this asset ID.
                </div>
              ) : (
                <div className="space-y-3">
                  {linkedJournals.map((j) => (
                    <div key={j.id} className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {j.journalNumber}
                          </span>
                          <span className="text-xs font-semibold text-white">{j.description}</span>
                        </div>
                        <span className="text-xs text-slate-400">{j.journalDate}</span>
                      </div>
                      <div className="divide-y divide-slate-850 bg-slate-900/50 rounded-lg p-2 text-xs">
                        {j.lines.map((l) => (
                          <div key={l.id} className="flex justify-between py-1 text-xs">
                            <span className="text-slate-300 font-mono">{l.accountName}</span>
                            <div className="flex gap-4">
                              {l.debitMinor > 0 && (
                                <span className="text-emerald-400">DR ${(l.debitMinor / 100).toFixed(2)}</span>
                              )}
                              {l.creditMinor > 0 && (
                                <span className="text-amber-400">CR ${(l.creditMinor / 100).toFixed(2)}</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {profile.accountingStatus === 'IN_SERVICE' && onAction && (
              <>
                <button
                  onClick={() => onAction('dispose', profile)}
                  className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-semibold transition-colors"
                >
                  Dispose / Scrap Asset
                </button>
                <button
                  onClick={() => onAction('reclassify', profile)}
                  className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 rounded-lg text-xs font-semibold transition-colors"
                >
                  Reclassify Class & GL
                </button>
                <button
                  onClick={() => onAction('impair', profile)}
                  className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-lg text-xs font-semibold transition-colors"
                >
                  Record Impairment
                </button>
              </>
            )}
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

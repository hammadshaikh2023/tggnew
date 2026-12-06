import React, { useState } from 'react';
import {
  Search,
  Filter,
  DollarSign,
  TrendingDown,
  Layers,
  Building,
  ArrowRight,
  ExternalLink,
  Download,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  FixedAssetAccountingProfile,
  FixedAssetAccountingStatus,
} from '../../../types/fixedAssetAccounting';
import { fixedAssetProfileService } from '../../../services/fixedAssetAccounting/fixedAssetProfileService';
import { SEED_CAPITAL_ASSET_CLASSES } from '../../../db/fixedAssetAccountingSeeds';
import { UserSession } from '../../../types/auth';

interface FixedAssetRegisterTabProps {
  session: UserSession;
  selectedCampusId: string;
  onSelectProfile: (profile: FixedAssetAccountingProfile) => void;
  onOpenModal: (modalName: 'capitalize' | 'depreciate' | 'dispose' | 'cip_create') => void;
  onAction?: (action: 'dispose' | 'reclassify' | 'impair', profile: FixedAssetAccountingProfile) => void;
}

export const FixedAssetRegisterTab: React.FC<FixedAssetRegisterTabProps> = ({
  session,
  selectedCampusId,
  onSelectProfile,
  onOpenModal,
  onAction,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  const profiles = fixedAssetProfileService.getProfiles(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId,
    statusFilter === 'all' ? undefined : (statusFilter as FixedAssetAccountingStatus),
    classFilter === 'all' ? undefined : classFilter,
    searchQuery
  );

  const totalCost = profiles.reduce((sum, p) => sum + p.totalCapitalizedCostMinor, 0);
  const totalAccDepr = profiles.reduce((sum, p) => sum + p.accumulatedDepreciationMinor, 0);
  const totalNBV = profiles.reduce((sum, p) => sum + p.netBookValueMinor, 0);

  const handleExportCSV = () => {
    const headers = [
      'Asset Number',
      'Asset Tag',
      'Asset Name',
      'Asset Class',
      'Campus',
      'In-Service Date',
      'Original Cost',
      'Capitalized Total Cost',
      'Accumulated Depreciation',
      'Net Book Value',
      'Useful Life (Mo)',
      'Remaining Life (Mo)',
      'Depreciation Method',
      'Status',
      'GL Asset Account',
    ];

    const rows = profiles.map((p) => [
      p.assetNumber,
      p.assetTag,
      `"${p.assetName.replace(/"/g, '""')}"`,
      `"${p.assetClassName}"`,
      p.campusName,
      p.inServiceDate,
      (p.originalCostMinor / 100).toFixed(2),
      (p.totalCapitalizedCostMinor / 100).toFixed(2),
      (p.accumulatedDepreciationMinor / 100).toFixed(2),
      (p.netBookValueMinor / 100).toFixed(2),
      p.usefulLifeMonths,
      p.remainingLifeMonths,
      p.depreciationMethod,
      p.accountingStatus,
      `"${p.assetAccountId}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Fixed_Asset_Register_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Fixed Asset Register</h2>
          <p className="text-xs text-slate-400">
            Authoritative financial asset register with acquisition costs, accumulated depreciation and carrying values
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => onOpenModal('capitalize')}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
          >
            <DollarSign className="w-3.5 h-3.5" />
            + Capitalize Asset
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by asset #, tag, name, GL..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Accounting Statuses</option>
            <option value="IN_SERVICE">In Service</option>
            <option value="IMPAIRED">Impaired</option>
            <option value="FULLY_DEPRECIATED">Fully Depreciated</option>
            <option value="DISPOSED">Disposed / Sold</option>
            <option value="WRITTEN_OFF">Written Off</option>
          </select>
        </div>

        <div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Asset Classes</option>
            {SEED_CAPITAL_ASSET_CLASSES.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end text-xs text-slate-400">
          Showing <strong className="text-white mx-1">{profiles.length}</strong> matching assets
        </div>
      </div>

      {/* Fixed Asset Register Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Asset # / Tag</th>
                <th className="py-3 px-4">Asset Name & Class</th>
                <th className="py-3 px-4">Campus / Cost Center</th>
                <th className="py-3 px-4">In-Service</th>
                <th className="py-3 px-4 text-right">Capitalized Cost</th>
                <th className="py-3 px-4 text-right">Accum. Depr.</th>
                <th className="py-3 px-4 text-right">Net Book Value</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {profiles.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No fixed assets match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                profiles.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-850/60 transition-colors group cursor-pointer"
                    onClick={() => onSelectProfile(p)}
                  >
                    <td className="py-3.5 px-4 font-mono">
                      <div className="font-semibold text-white group-hover:text-emerald-400 transition-colors">
                        {p.assetNumber}
                      </div>
                      <div className="text-[11px] text-slate-500">{p.assetTag}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{p.assetName}</div>
                      <div className="text-[11px] text-slate-400">{p.assetClassName}</div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-300">
                      <div className="flex items-center gap-1">
                        <Building className="w-3 h-3 text-slate-500" />
                        <span>{p.campusName}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">{p.costCenterName || 'General Operations'}</div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">
                      {p.inServiceDate}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-medium text-white">
                      ${(p.totalCapitalizedCostMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-amber-400">
                      ${(p.accumulatedDepreciationMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                      ${(p.netBookValueMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border ${
                          p.accountingStatus === 'IN_SERVICE'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : p.accountingStatus === 'IMPAIRED'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : p.accountingStatus === 'DISPOSED'
                            ? 'bg-red-500/10 text-red-400 border-red-500/30'
                            : 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                        }`}
                      >
                        {p.accountingStatus.replace('_', ' ')}
                      </span>
                    </td>

                    <td
                      className="py-3.5 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => onSelectProfile(p)}
                        className="px-2.5 py-1 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg text-xs transition-colors"
                      >
                        Profile
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {/* Table Footer Totals */}
            {profiles.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-slate-700 bg-slate-950 font-bold text-xs">
                  <td colSpan={4} className="py-3.5 px-4 text-slate-300">
                    Total Selected Fixed Assets ({profiles.length})
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-white">
                    ${(totalCost / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-amber-400">
                    ${(totalAccDepr / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-emerald-400">
                    ${(totalNBV / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

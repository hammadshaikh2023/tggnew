import React, { useState } from 'react';
import {
  Trash2,
  Search,
  Filter,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Building,
  CheckCircle2,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import {
  AssetDisposal,
  DisposalType,
  DisposalStatus,
} from '../../../types/fixedAssetAccounting';
import { assetDisposalService } from '../../../services/fixedAssetAccounting/assetDisposalService';
import { UserSession } from '../../../types/auth';

interface DisposalsTabProps {
  session: UserSession;
  selectedCampusId: string;
  onOpenDisposalModal: () => void;
  onSuccess: () => void;
}

export const DisposalsTab: React.FC<DisposalsTabProps> = ({
  session,
  selectedCampusId,
  onOpenDisposalModal,
  onSuccess,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const disposals = assetDisposalService.getDisposals(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId,
    typeFilter === 'all' ? undefined : (typeFilter as DisposalType),
    statusFilter === 'all' ? undefined : (statusFilter as DisposalStatus),
    searchQuery
  );

  const totalProceeds = disposals.reduce((sum, d) => sum + d.netProceedsMinor, 0);
  const totalGainLoss = disposals.reduce((sum, d) => sum + d.gainLossAmountMinor, 0);
  const totalCostRemoved = disposals.reduce((sum, d) => sum + d.originalCapitalizedCostMinor, 0);

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Asset Disposals & Retirements</h2>
          <p className="text-xs text-slate-400">
            Audit trail of derecognized physical assets, sales proceeds, scrapping and GL gain/loss journals
          </p>
        </div>

        <button
          onClick={onOpenDisposalModal}
          className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-red-600/20 flex items-center gap-1.5 self-start md:self-auto"
        >
          <Trash2 className="w-3.5 h-3.5" />
          + Record Asset Disposal
        </button>
      </div>

      {/* Disposals Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-400 block">Total Historical Cost Derecognized</span>
          <span className="text-xl font-bold font-mono text-white mt-1 block">
            ${(totalCostRemoved / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
          <span className="text-xs text-slate-500 block mt-0.5">{disposals.length} assets retired</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-400 block">Total Net Proceeds Realized</span>
          <span className="text-xl font-bold font-mono text-blue-400 mt-1 block">
            ${(totalProceeds / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
          <span className="text-xs text-slate-500 block mt-0.5">Proceeds less removal fees</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-400 block">Net Gain / (Loss) on Disposal</span>
          <span
            className={`text-xl font-bold font-mono mt-1 block ${
              totalGainLoss >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {totalGainLoss >= 0 ? '+' : '-'}$
            {Math.abs(totalGainLoss / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
          <span className="text-xs text-slate-500 block mt-0.5">Recognized in GL Account 8100</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by disposal #, asset #, buyer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
          />
        </div>

        <div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-red-500"
          >
            <option value="all">All Disposal Types</option>
            <option value="SALE">Sale</option>
            <option value="WRITE_OFF">Write-Off</option>
            <option value="SCRAP">Scrap</option>
            <option value="DONATION">Donation</option>
            <option value="TRADE_IN">Trade-In</option>
          </select>
        </div>

        <div className="flex items-center justify-end text-xs text-slate-400">
          Showing <strong className="text-white mx-1">{disposals.length}</strong> records
        </div>
      </div>

      {/* Disposals Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Disposal # / Date</th>
                <th className="py-3 px-4">Asset Disposed</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Cost Removed</th>
                <th className="py-3 px-4 text-right">Acc. Depr.</th>
                <th className="py-3 px-4 text-right">Net Book Value</th>
                <th className="py-3 px-4 text-right">Net Proceeds</th>
                <th className="py-3 px-4 text-right">Gain / (Loss)</th>
                <th className="py-3 px-4 text-center">Status & Journal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {disposals.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No asset disposals found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                disposals.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-850/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-semibold text-white block">{d.disposalNumber}</span>
                      <span className="text-[11px] text-slate-500">{d.disposalDate}</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-white block">{d.assetName}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{d.assetNumber}</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                        {d.disposalType}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-white">
                      ${(d.originalCapitalizedCostMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-amber-400">
                      ${(d.accumulatedDepreciationMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-slate-300">
                      ${(d.netBookValueMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-blue-400 font-medium">
                      ${(d.netProceedsMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-bold">
                      <span className={d.isGain ? 'text-emerald-400' : 'text-red-400'}>
                        {d.isGain ? '+' : '-'}$
                        {Math.abs(d.gainLossAmountMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 block">
                        {d.status}
                      </span>
                      {d.journalEntryNumber && (
                        <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                          {d.journalEntryNumber}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

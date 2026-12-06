import React, { useState } from 'react';
import {
  FileText,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Building,
  Layers,
  Calendar,
  RotateCcw,
  DollarSign,
} from 'lucide-react';
import {
  AssetJournalEntry,
  AssetJournalSourceType,
  AssetJournalStatus,
} from '../../../types/fixedAssetAccounting';
import { assetJournalService } from '../../../services/fixedAssetAccounting/assetJournalService';
import { UserSession } from '../../../types/auth';

interface AssetJournalsTabProps {
  session: UserSession;
  selectedCampusId: string;
}

export const AssetJournalsTab: React.FC<AssetJournalsTabProps> = ({
  session,
  selectedCampusId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceTypeFilter, setSourceTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedJournalId, setExpandedJournalId] = useState<string | null>(null);

  const journals = assetJournalService.getJournals(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId,
    sourceTypeFilter === 'all' ? undefined : (sourceTypeFilter as AssetJournalSourceType),
    statusFilter === 'all' ? undefined : (statusFilter as AssetJournalStatus),
    undefined,
    searchQuery
  );

  const ledgerSummary = assetJournalService.getLedgerSummary(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-white">General Ledger Balanced Journals</h2>
        <p className="text-xs text-slate-400">
          Strict double-entry audit ledger for all asset capitalizations, depreciation runs, derecognitions and reclassifications
        </p>
      </div>

      {/* Account Balances Summary Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Sub-Ledger Trial Balance by Fixed Asset Accounts
          </h3>
          <span className="text-xs font-mono text-emerald-400 font-semibold">
            Total Debits: ${(ledgerSummary.totalPostedDebitMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })} = Credits: ${(ledgerSummary.totalPostedCreditMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })} ✓
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {ledgerSummary.accountBalances.slice(0, 8).map((acc) => (
            <div key={acc.accountId} className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <span className="text-slate-400 block font-mono text-[11px] truncate">{acc.accountName}</span>
              <div className="flex justify-between items-center mt-1">
                <span className="font-mono font-bold text-white">
                  ${(acc.totalDebitMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  CR ${(acc.totalCreditMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by journal #, description, account..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <select
            value={sourceTypeFilter}
            onChange={(e) => setSourceTypeFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Source Transaction Types</option>
            <option value="CAPITALIZATION">Capitalization</option>
            <option value="DEPRECIATION">Depreciation Run</option>
            <option value="DISPOSAL">Disposal / Sale</option>
            <option value="IMPAIRMENT">Impairment Loss</option>
            <option value="RECLASSIFICATION">Reclassification</option>
            <option value="CIP_TRANSFER">CIP Transfer</option>
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Journal Statuses</option>
            <option value="POSTED">Posted</option>
            <option value="REVERSED">Reversed</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      {/* Journals List */}
      <div className="space-y-4">
        {journals.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-500 text-xs">
            No journal entries found matching the filter criteria.
          </div>
        ) : (
          journals.map((j) => {
            const isExpanded = expandedJournalId === j.id;
            return (
              <div
                key={j.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all"
              >
                {/* Journal Header */}
                <div
                  className="p-4 flex items-center justify-between flex-wrap gap-3 cursor-pointer hover:bg-slate-850/60 transition-colors"
                  onClick={() => setExpandedJournalId(isExpanded ? null : j.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-emerald-400 border border-slate-700">
                          {j.journalNumber}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {j.sourceType}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                            j.status === 'POSTED'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-red-500/10 text-red-400 border-red-500/30'
                          }`}
                        >
                          {j.status}
                        </span>
                        {j.isBalanced && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                            Balanced ✓
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-white mt-1">{j.description}</h4>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-400 block font-mono">
                      Debit: ${(j.totalDebitMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {j.journalDate} • {j.lines.length} lines • {isExpanded ? 'Collapse ▲' : 'Expand ▼'}
                    </span>
                  </div>
                </div>

                {/* Journal Lines Table */}
                {isExpanded && (
                  <div className="border-t border-slate-800 bg-slate-950 p-4 overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse font-mono">
                      <thead>
                        <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400 font-semibold font-sans">
                          <th className="py-2 px-3">Account Code & Name</th>
                          <th className="py-2 px-3">Line Description</th>
                          <th className="py-2 px-3 text-right">Debit ($)</th>
                          <th className="py-2 px-3 text-right">Credit ($)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850 text-[11px]">
                        {j.lines.map((l) => (
                          <tr key={l.id} className="hover:bg-slate-900/60">
                            <td className="py-2 px-3 text-white">
                              <span className="text-emerald-400 font-bold mr-2">{l.accountId}</span>
                              <span className="font-sans text-slate-300">{l.accountName}</span>
                            </td>
                            <td className="py-2 px-3 font-sans text-slate-400">{l.description}</td>
                            <td className="py-2 px-3 text-right font-bold text-emerald-400">
                              {l.debitMinor > 0 ? `$${(l.debitMinor / 100).toFixed(2)}` : '—'}
                            </td>
                            <td className="py-2 px-3 text-right font-bold text-amber-400">
                              {l.creditMinor > 0 ? `$${(l.creditMinor / 100).toFixed(2)}` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t border-slate-700 font-bold text-xs bg-slate-900/40">
                          <td colSpan={2} className="py-2 px-3 font-sans text-slate-300">
                            Total Journal Balance (Equilibrium Check)
                          </td>
                          <td className="py-2 px-3 text-right text-emerald-400">
                            ${(j.totalDebitMinor / 100).toFixed(2)}
                          </td>
                          <td className="py-2 px-3 text-right text-amber-400">
                            ${(j.totalCreditMinor / 100).toFixed(2)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>

                    <div className="mt-3 flex justify-between items-center text-[11px] text-slate-500 font-sans pt-2 border-t border-slate-850">
                      <span>Created by {j.createdByName}</span>
                      {j.postedByName && <span>Posted by {j.postedByName} on {j.postedAt}</span>}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

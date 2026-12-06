import React, { useState } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Layers,
  DollarSign,
  TrendingDown,
  Building,
  Printer,
} from 'lucide-react';
import { fixedAssetProfileService } from '../../../services/fixedAssetAccounting/fixedAssetProfileService';
import { capitalizationService } from '../../../services/fixedAssetAccounting/capitalizationService';
import { assetDisposalService } from '../../../services/fixedAssetAccounting/assetDisposalService';
import { SEED_CAPITAL_ASSET_CLASSES } from '../../../db/fixedAssetAccountingSeeds';
import { UserSession } from '../../../types/auth';

interface FixedAssetReportsTabProps {
  session: UserSession;
  selectedCampusId: string;
}

export const FixedAssetReportsTab: React.FC<FixedAssetReportsTabProps> = ({
  session,
  selectedCampusId,
}) => {
  const [selectedReport, setSelectedReport] = useState<'rollforward' | 'additions' | 'disposals' | 'forecast'>('rollforward');

  const profiles = fixedAssetProfileService.getProfiles(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  const capitalizations = capitalizationService.getRecords(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  const disposals = assetDisposalService.getDisposals(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  // Rollforward calculations by asset class
  const rollforwardByClass = SEED_CAPITAL_ASSET_CLASSES.map((cls) => {
    const classProfiles = profiles.filter((p) => p.assetClassId === cls.id);
    const activeProfiles = classProfiles.filter((p) => p.accountingStatus !== 'DISPOSED' && p.accountingStatus !== 'WRITTEN_OFF');

    const totalCostMinor = activeProfiles.reduce((sum, p) => sum + p.totalCapitalizedCostMinor, 0);
    const totalAccDeprMinor = activeProfiles.reduce((sum, p) => sum + p.accumulatedDepreciationMinor, 0);
    const totalNBVMinor = activeProfiles.reduce((sum, p) => sum + p.netBookValueMinor, 0);

    const classAdditionsMinor = capitalizations
      .filter((c) => c.assetClassId === cls.id && c.status === 'CAPITALIZED')
      .reduce((sum, c) => sum + c.totalCapitalizedAmountMinor, 0);

    const classDisposalsMinor = disposals
      .filter((d) => d.status === 'DISPOSED')
      .reduce((sum, d) => sum + d.originalCapitalizedCostMinor, 0);

    return {
      classId: cls.id,
      className: cls.name,
      assetAccountId: cls.assetAccountId,
      activeCount: activeProfiles.length,
      totalCostMinor,
      totalAccDeprMinor,
      totalNBVMinor,
      additionsMinor: classAdditionsMinor,
      disposalsMinor: classDisposalsMinor,
    };
  });

  const grandTotalCost = rollforwardByClass.reduce((sum, r) => sum + r.totalCostMinor, 0);
  const grandTotalAccDepr = rollforwardByClass.reduce((sum, r) => sum + r.totalAccDeprMinor, 0);
  const grandTotalNBV = rollforwardByClass.reduce((sum, r) => sum + r.totalNBVMinor, 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Fixed Asset Accounting Reports & Schedules</h2>
          <p className="text-xs text-slate-400">
            GAAP & IFRS compliant rollforward schedules, additions, disposals and depreciation forecast reports
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* Report Selector Pills */}
      <div className="flex gap-2 flex-wrap bg-slate-900 border border-slate-800 p-2 rounded-2xl">
        <button
          onClick={() => setSelectedReport('rollforward')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            selectedReport === 'rollforward'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          Fixed Asset Rollforward (Movement Schedule)
        </button>
        <button
          onClick={() => setSelectedReport('additions')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            selectedReport === 'additions'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          Capital Additions & Capitalizations
        </button>
        <button
          onClick={() => setSelectedReport('disposals')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            selectedReport === 'disposals'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          Asset Disposals & Retirements Report
        </button>
        <button
          onClick={() => setSelectedReport('forecast')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            selectedReport === 'forecast'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          Depreciation Expense Forecast
        </button>
      </div>

      {/* Report Display */}
      {selectedReport === 'rollforward' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Fixed Asset Movement & Rollforward Schedule</h3>
              <p className="text-xs text-slate-400">
                FY2026-2027 Year-to-Date Cost, Depreciation & Net Book Value Rollforward
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 font-semibold">
              Authoritative Statutory Book
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/80 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Asset Class & Account</th>
                  <th className="py-3 px-4 text-center">Active Assets</th>
                  <th className="py-3 px-4 text-right">Historical Cost</th>
                  <th className="py-3 px-4 text-right">Accumulated Depr.</th>
                  <th className="py-3 px-4 text-right">Ending Net Book Value</th>
                  <th className="py-3 px-4 text-right">Period Additions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rollforwardByClass.map((row) => (
                  <tr key={row.classId} className="hover:bg-slate-850/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-white block">{row.className}</span>
                      <span className="text-[11px] font-mono text-slate-400">{row.assetAccountId}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-slate-300 font-mono">
                      {row.activeCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-white">
                      ${(row.totalCostMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-amber-400">
                      ${(row.totalAccDeprMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                      ${(row.totalNBVMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-blue-400">
                      ${(row.additionsMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-700 bg-slate-950 font-bold">
                  <td className="py-3.5 px-4 text-white">Grand Total All Capital Classes</td>
                  <td className="py-3.5 px-4 text-center font-mono text-slate-300">
                    {profiles.length}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-white">
                    ${(grandTotalCost / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-amber-400">
                    ${(grandTotalAccDepr / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-emerald-400">
                    ${(grandTotalNBV / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td colSpan={1}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {selectedReport === 'additions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-slate-800 bg-slate-950/60">
            <h3 className="text-base font-bold text-white">Capital Additions & In-Service Acquisitions</h3>
            <p className="text-xs text-slate-400">
              Procurement PO and CIP projects capitalized during current financial period
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/80 text-[11px] font-semibold text-slate-400 uppercase">
                  <th className="py-3 px-4">Cap. Record #</th>
                  <th className="py-3 px-4">Asset Name</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">In-Service Date</th>
                  <th className="py-3 px-4 text-right">Base Cost</th>
                  <th className="py-3 px-4 text-right">Freight/Setup</th>
                  <th className="py-3 px-4 text-right">Total Capitalized</th>
                  <th className="py-3 px-4 text-center">GL Journal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {capitalizations.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-850/60 font-mono text-xs">
                    <td className="py-3 px-4 text-emerald-400 font-bold">{c.recordNumber}</td>
                    <td className="py-3 px-4 font-sans text-white font-medium">{c.assetName}</td>
                    <td className="py-3 px-4 font-sans text-slate-300">{c.assetClassName}</td>
                    <td className="py-3 px-4 text-slate-400">{c.proposedInServiceDate}</td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      ${(c.acquisitionCostMinor / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      ${(c.additionalCapitalizedCostMinor / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-400 font-bold">
                      ${(c.totalCapitalizedAmountMinor / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-400 font-sans text-[11px]">
                      {c.journalEntryNumber || 'Pending'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedReport === 'disposals' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-slate-800 bg-slate-950/60">
            <h3 className="text-base font-bold text-white">Fixed Asset Retirements & Disposals Schedule</h3>
            <p className="text-xs text-slate-400">
              Derecognitions, sales proceeds realized, and gain/loss recognized on disposal
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/80 text-[11px] font-semibold text-slate-400 uppercase font-sans">
                  <th className="py-3 px-4">Disposal #</th>
                  <th className="py-3 px-4">Asset Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Cost Removed</th>
                  <th className="py-3 px-4 text-right">Acc. Depr.</th>
                  <th className="py-3 px-4 text-right">NBV</th>
                  <th className="py-3 px-4 text-right">Net Proceeds</th>
                  <th className="py-3 px-4 text-right">Gain / (Loss)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-xs">
                {disposals.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-850/60">
                    <td className="py-3 px-4 text-white font-bold">{d.disposalNumber}</td>
                    <td className="py-3 px-4 font-sans text-white font-medium">{d.assetName}</td>
                    <td className="py-3 px-4 font-sans text-slate-300">{d.disposalType}</td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      ${(d.originalCapitalizedCostMinor / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right text-amber-400">
                      ${(d.accumulatedDepreciationMinor / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      ${(d.netBookValueMinor / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right text-blue-400">
                      ${(d.netProceedsMinor / 100).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold">
                      <span className={d.isGain ? 'text-emerald-400' : 'text-red-400'}>
                        {d.isGain ? '+' : '-'}${Math.abs(d.gainLossAmountMinor / 100).toFixed(2)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedReport === 'forecast' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white">Monthly Depreciation Expense Forecast</h3>
          <p className="text-xs text-slate-400">
            Projected monthly straight-line depreciation charges by capital asset class for the next 12 fiscal periods
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {rollforwardByClass.map((cls) => {
              const monthlyEst = Math.round(cls.totalCostMinor / 36);
              return (
                <div key={cls.classId} className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-xs text-slate-400 block font-semibold">{cls.className}</span>
                  <span className="text-lg font-bold font-mono text-emerald-400">
                    ${(monthlyEst / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })} / mo
                  </span>
                  <span className="text-[11px] text-slate-500 block">
                    Annual Run Rate: ${(monthlyEst * 12 / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

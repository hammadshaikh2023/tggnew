import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Filter,
  CheckCircle2,
  Table,
} from 'lucide-react';
import {
  operationsReportService,
  OPERATIONS_REPORTS_CATALOG,
  OperationsReportType,
} from '../../../services/operations/operationsReportService';
import { UserSession } from '../../../types/auth';

interface SchoolOperationsReportCenterProps {
  session?: UserSession | null;
}

export const SchoolOperationsReportCenter: React.FC<SchoolOperationsReportCenterProps> = ({ session }) => {
  const [selectedReportId, setSelectedReportId] = useState<OperationsReportType>('ASSET_REGISTER');
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const activeReport = OPERATIONS_REPORTS_CATALOG.find((r) => r.id === selectedReportId)!;
  const reportData = operationsReportService.generateReportData(selectedReportId, session?.campusId);

  const handleExport = () => {
    const csv = operationsReportService.exportReportCSV(selectedReportId, session?.campusId, session);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedReportId.toLowerCase()}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Report Selection & Action Strip */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Select Authoritative Operational Register
          </label>
          <select
            value={selectedReportId}
            onChange={(e) => setSelectedReportId(e.target.value as OperationsReportType)}
            className="w-full md:w-96 text-xs font-semibold rounded-xl border border-slate-200 p-2.5 bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          >
            <optgroup label="School Assets & Registers">
              <option value="ASSET_REGISTER">1. Master School Asset Register</option>
              <option value="ASSET_ASSIGNMENTS">2. Asset Assignment Register</option>
              <option value="ASSET_TRANSFERS">3. Asset Transfer Register</option>
              <option value="ASSET_RETURNS">4. Asset Return & Check-in Register</option>
              <option value="ASSET_VERIFICATIONS">5. Asset Physical Verification Register</option>
              <option value="ASSET_MISSING_LOST">6. Asset Missing & Lost Register</option>
              <option value="ASSET_DAMAGES">7. Asset Damage & Repair Register</option>
              <option value="ASSET_RETIREMENTS">8. Asset Retirement Register</option>
              <option value="WARRANTY_EXPIRY">9. Warranty Expiry & Service Plan Report</option>
            </optgroup>
            <optgroup label="Audit & Stocktake Registers">
              <option value="ASSET_STOCKTAKES">10. Asset Stocktake Session Register</option>
              <option value="ASSET_DISCREPANCIES">11. Asset Stocktake Discrepancy Report</option>
              <option value="INVENTORY_STOCKTAKES">19. Inventory Stocktake Session Report</option>
            </optgroup>
            <optgroup label="Consumables & Inventory">
              <option value="INVENTORY_REGISTER">12. Inventory Item Master Register</option>
              <option value="INVENTORY_STOCK_BALANCES">13. Inventory Current Stock Balance</option>
              <option value="INVENTORY_MOVEMENTS">14. Master Inventory Movement Ledger</option>
              <option value="INVENTORY_ISSUES">15. Inventory Departmental Issue Register</option>
              <option value="INVENTORY_TRANSFERS">16. Inventory Inter-Store Transfer Register</option>
              <option value="INVENTORY_ADJUSTMENTS">17. Inventory Stock Adjustment Register</option>
              <option value="INVENTORY_LOSS_DAMAGE">18. Inventory Loss & Damage Report</option>
              <option value="LOW_CRITICAL_STOCK">20. Low & Critical Stock Reorder Report</option>
            </optgroup>
          </select>
        </div>

        <div className="flex items-center gap-3">
          {downloadSuccess && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl flex items-center gap-1 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              CSV Exported & Audited
            </span>
          )}

          <button
            onClick={handleExport}
            className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 shadow-xs transition-colors flex items-center gap-2 shrink-0"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Export CSV ({reportData.length} records)
          </button>
        </div>
      </div>

      {/* Report Info Banner */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
        <div>
          <h4 className="font-bold text-slate-900">{activeReport.title}</h4>
          <p className="text-slate-500 mt-0.5">{activeReport.description}</p>
        </div>
        <span className="font-mono text-slate-500 bg-white px-2 py-1 rounded-lg border border-slate-200 shrink-0">
          {reportData.length} Total Rows
        </span>
      </div>

      {/* Table Preview */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px] z-10">
              <tr>
                {activeReport.columnHeaders.map((header, idx) => (
                  <th key={idx} className="py-3 px-4 whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-normal">
              {reportData.length === 0 ? (
                <tr>
                  <td colSpan={activeReport.columnHeaders.length} className="py-8 text-center text-slate-400">
                    No records found for this register under current campus scope.
                  </td>
                </tr>
              ) : (
                reportData.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70 transition-colors">
                    {row.map((cell: any, cIdx: number) => (
                      <td key={cIdx} className="py-3 px-4 whitespace-nowrap font-medium text-slate-800">
                        {String(cell ?? '')}
                      </td>
                    ))}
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

import React, { useState } from 'react';
import {
  FileText,
  Search,
  Plus,
  Building2,
  Calendar,
  DollarSign,
  CheckCircle,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { MaintenanceServiceContract, ServiceVisit } from '../../../types/maintenance';
import { serviceContractService } from '../../../services/maintenance/serviceContractService';
import { UserSession } from '../../../types/auth';

interface ServiceContractsTabProps {
  contracts: MaintenanceServiceContract[];
  visits: ServiceVisit[];
  onOpenCreateModal: () => void;
  onRefresh: () => void;
  session?: UserSession | null;
}

export const ServiceContractsTab: React.FC<ServiceContractsTabProps> = ({
  contracts,
  visits,
  onOpenCreateModal,
  onRefresh,
  session,
}) => {
  const [search, setSearch] = useState('');
  const [activeSubTab, setActiveSubTab] = useState<'contracts' | 'visits'>('contracts');

  const filteredContracts = contracts.filter((c) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.contractNumber.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.vendorName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const formatMoney = (cents: number = 0) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(cents / 100);
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setActiveSubTab('contracts')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeSubTab === 'contracts'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Service Contracts ({contracts.length})
            </button>
            <button
              onClick={() => setActiveSubTab('visits')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeSubTab === 'visits'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vendor Visits ({visits.length})
            </button>
          </div>

          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contracts or vendors..."
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Service Contract
        </button>
      </div>

      {/* Contracts View */}
      {activeSubTab === 'contracts' ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Contract #</th>
                  <th className="py-3 px-4">Contract Title & Scope</th>
                  <th className="py-3 px-4">Vendor Partner</th>
                  <th className="py-3 px-4">Validity Period</th>
                  <th className="py-3 px-4">Visits Quota</th>
                  <th className="py-3 px-4 text-right">Value Ref</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredContracts.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{c.contractNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{c.title}</div>
                      <div className="text-[11px] text-slate-500">{c.coverageDescription}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-blue-900">{c.vendorName}</div>
                      <div className="text-[10px] text-slate-400">{c.category}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {c.startDate} to <span className="font-semibold text-slate-800">{c.endDate}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-800">
                        {c.completedVisitsCount || 0} / {c.includedVisitsCount}
                      </span>{' '}
                      visits ({c.serviceFrequency})
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-800">
                      {formatMoney(c.contractValueReference)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Visits View */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Visit #</th>
                  <th className="py-3 px-4">Vendor & Technician</th>
                  <th className="py-3 px-4">Contract AMC</th>
                  <th className="py-3 px-4">Scheduled Date</th>
                  <th className="py-3 px-4">Scope & Findings</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Confirmed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visits.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{v.visitNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{v.vendorName}</div>
                      <div className="text-[11px] text-slate-500">Tech: {v.vendorTechnicianName || 'Pending'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{v.contractNumber}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{v.scheduledDate}</td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800">{v.scopeSummary}</div>
                      {v.findings && <div className="text-[11px] text-slate-500">{v.findings}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        v.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      {v.clientConfirmedByName || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

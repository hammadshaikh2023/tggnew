import React, { useState } from 'react';
import {
  Search,
  Filter,
  UserCheck,
  UserX,
  Plus,
  ShieldCheck,
  ShieldAlert,
  Phone,
  Mail,
  Building,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  User,
} from 'lucide-react';
import {
  VisitorProfile,
  VisitorType,
  IdVerificationStatus,
} from '../../../types/frontOffice';
import { visitorService } from '../../../services/frontOffice/visitorService';
import { UserSession } from '../../../types/auth';

interface VisitorsDirectoryTabProps {
  session: UserSession;
  onOpenCheckIn: (visitorId?: string) => void;
}

export const VisitorsDirectoryTab: React.FC<VisitorsDirectoryTabProps> = ({
  session,
  onOpenCheckIn,
}) => {
  const organizationId = session.organizationId;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedVerification, setSelectedVerification] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  const [expandedVisitorId, setExpandedVisitorId] = useState<string | null>(null);

  const visitors = visitorService.getVisitors(organizationId, {
    visitorType: selectedType !== 'ALL' ? (selectedType as VisitorType) : undefined,
    idVerificationStatus:
      selectedVerification !== 'ALL'
        ? (selectedVerification as IdVerificationStatus)
        : undefined,
    status:
      selectedStatus !== 'ALL'
        ? (selectedStatus as 'ACTIVE' | 'FLAGGED' | 'INACTIVE')
        : undefined,
    searchQuery,
  });

  const totalCount = visitors.length;
  const verifiedCount = visitors.filter((v) => v.idVerificationStatus === 'VERIFIED').length;
  const flaggedCount = visitors.filter((v) => v.status === 'FLAGGED').length;

  const handleToggleFlag = (v: VisitorProfile) => {
    if (v.status === 'FLAGGED') {
      visitorService.unflagVisitor(v.id, session);
    } else {
      const reason = window.prompt(
        `Enter operational reason for flagging visitor ${v.fullName}:`,
        'Administrative notice - check credentials before campus entry'
      );
      if (reason) {
        visitorService.flagVisitor(v.id, reason, session);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Institutional Visitor Master Directory</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Unified directory of parents, contractors, vendors, and official guests with identity verification
          </p>
        </div>

        <button
          onClick={() => onOpenCheckIn()}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Register & Check-In Visitor
        </button>
      </div>

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Profiles
          </span>
          <div className="text-xl font-black text-slate-900 mt-0.5">{totalCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Verified IDs
          </span>
          <div className="text-xl font-black text-emerald-700 mt-0.5">{verifiedCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Flagged Profiles
          </span>
          <div className="text-xl font-black text-rose-700 mt-0.5">{flaggedCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Verification Rate
          </span>
          <div className="text-xl font-black text-blue-700 mt-0.5">
            {totalCount > 0 ? Math.round((verifiedCount / totalCount) * 100) : 0}%
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, TGG-VST number, phone, email, or company..."
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="ALL">All Categories</option>
              <option value="PARENT_GUARDIAN">Parent / Guardian</option>
              <option value="VENDOR">Vendor</option>
              <option value="CONTRACTOR">Contractor</option>
              <option value="OFFICIAL_GUEST">Official Guest</option>
              <option value="PROSPECTIVE_PARENT">Prospective Parent</option>
              <option value="OTHER">Other</option>
            </select>

            <select
              value={selectedVerification}
              onChange={(e) => setSelectedVerification(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="ALL">All ID Statuses</option>
              <option value="VERIFIED">Verified ID</option>
              <option value="UNVERIFIED">Unverified</option>
              <option value="EXEMPT">Exempt</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="FLAGGED">Flagged</option>
            </select>
          </div>
        </div>
      </div>

      {/* Directory Table / Cards */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="divide-y divide-slate-200">
          {visitors.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <UserX className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-medium">No visitor profiles found.</p>
              <p className="text-xs mt-1">Try adjusting your search query or filters.</p>
            </div>
          ) : (
            visitors.map((v) => {
              const isExpanded = expandedVisitorId === v.id;
              const isFlagged = v.status === 'FLAGGED';

              return (
                <div
                  key={v.id}
                  className={`p-4 transition-colors ${
                    isFlagged ? 'bg-rose-50/40 hover:bg-rose-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-700 font-bold shrink-0">
                        {v.fullName.charAt(0)}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">{v.fullName}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {v.visitorNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {v.visitorType}
                          </span>
                          {isFlagged && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                              FLAGGED
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                          {v.organizationOrCompany && (
                            <span className="flex items-center gap-1">
                              <Building className="w-3.5 h-3.5 text-slate-400" />
                              {v.organizationOrCompany} {v.designation ? `(${v.designation})` : ''}
                            </span>
                          )}
                          <span className="flex items-center gap-1 font-mono">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            {v.phone}
                          </span>
                          {v.email && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-slate-400" />
                              {v.email}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <button
                        onClick={() => onOpenCheckIn(v.id)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Check-In
                      </button>

                      <button
                        onClick={() => handleToggleFlag(v)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          isFlagged
                            ? 'bg-rose-100 text-rose-800 border-rose-300 hover:bg-rose-200'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {isFlagged ? 'Clear Flag' : 'Flag'}
                      </button>

                      <button
                        onClick={() => setExpandedVisitorId(isExpanded ? null : v.id)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                      >
                        <ChevronRight
                          className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Profile Details */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3 rounded-lg">
                      <div>
                        <span className="font-semibold text-slate-500 block">ID Verification Status:</span>
                        <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                          {v.idVerificationStatus === 'VERIFIED' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          {v.idVerificationStatus} {v.identificationRef ? `[${v.identificationRef}]` : ''}
                        </span>
                      </div>

                      <div>
                        <span className="font-semibold text-slate-500 block">Total Campus Visits:</span>
                        <span className="font-bold text-slate-800 mt-0.5 block">
                          {v.totalVisitsCount} visits (Last:{' '}
                          {v.lastVisitDate ? new Date(v.lastVisitDate).toLocaleDateString() : 'N/A'})
                        </span>
                      </div>

                      <div>
                        <span className="font-semibold text-slate-500 block">Canonical Identity Link:</span>
                        <span className="font-mono text-slate-700 mt-0.5 block truncate">
                          {v.studentId
                            ? `Student: ${v.studentId}`
                            : v.vendorId
                            ? `Vendor: ${v.vendorId}`
                            : v.employeeId
                            ? `Employee: ${v.employeeId}`
                            : 'Direct Guest'}
                        </span>
                      </div>

                      {v.notes && (
                        <div className="sm:col-span-3 text-slate-600 bg-white p-2 rounded border border-slate-200">
                          <span className="font-semibold">Notes:</span> {v.notes}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Search,
  Plus,
  FileCheck2,
  Printer,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building,
  ShieldCheck,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { SchoolCircular, CircularStatus } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { circularService } from '../../../services/communication/circularService';
import { CircularPrintViewModal } from '../modals/CircularPrintViewModal';

interface CircularsTabProps {
  session: UserSession;
  circulars: SchoolCircular[];
  onRefresh: () => void;
  onOpenCreate: () => void;
}

export const CircularsTab: React.FC<CircularsTabProps> = ({
  session,
  circulars,
  onRefresh,
  onOpenCreate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [ackFilter, setAckFilter] = useState<string>('ALL');
  const [printingCircular, setPrintingCircular] = useState<SchoolCircular | null>(null);

  const filtered = circulars.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (ackFilter === 'REQUIRED' && !c.requiresAcknowledgement) return false;
    if (ackFilter === 'OPTIONAL' && c.requiresAcknowledgement) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        c.subject.toLowerCase().includes(q) ||
        c.referenceCode.toLowerCase().includes(q) ||
        c.circularNumber.toLowerCase().includes(q) ||
        c.issuerName.toLowerCase().includes(q) ||
        (c.summary && c.summary.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const handleApprove = (id: string) => {
    circularService.approveCircular(id, session);
    onRefresh();
  };

  const handlePublish = (id: string) => {
    circularService.publishCircular(id, session);
    onRefresh();
  };

  const canManage = session.role === 'school_admin' || session.role === 'principal';

  return (
    <div className="space-y-6">
      {/* Top Filter and Actions Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search circulars by subject, reference code (e.g. ACAD-042), issuer..."
              className="w-full pl-9 pr-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
            />
          </div>

          <button
            onClick={onOpenCreate}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Issue Circular</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center">
            <Filter className="w-3 h-3 mr-1" /> Filters:
          </span>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-medium"
          >
            <option value="ALL">All Circular Statuses</option>
            <option value="PUBLISHED">Published Directives</option>
            <option value="APPROVED">Approved (Awaiting Dispatch)</option>
            <option value="SUBMITTED">Submitted for Review</option>
            <option value="DRAFT">Draft</option>
          </select>

          <select
            value={ackFilter}
            onChange={(e) => setAckFilter(e.target.value)}
            className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-medium"
          >
            <option value="ALL">All Return Slip Types</option>
            <option value="REQUIRED">Mandatory Acknowledgement Only</option>
            <option value="OPTIONAL">Informational (No Ack Required)</option>
          </select>
        </div>
      </div>

      {/* Circulars List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
            <FileCheck2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700">No Circular Directives Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No formal regulatory circulars match your search query. Issue a new circular to broadcast official policies.
            </p>
          </div>
        ) : (
          filtered.map((cir) => {
            const compliancePct =
              cir.stats.totalRecipients > 0
                ? Math.round((cir.stats.acknowledgedCount / cir.stats.totalRecipients) * 100)
                : 0;

            return (
              <div
                key={cir.id}
                className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs hover:border-purple-300 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    {/* Header Badges */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-md bg-purple-100 text-purple-900 font-mono font-bold border border-purple-200">
                        {cir.referenceCode}
                      </span>
                      <span className="font-mono text-slate-400 text-[11px]">{cir.circularNumber}</span>
                      <span className="text-slate-300">•</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          cir.status === 'PUBLISHED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : cir.status === 'APPROVED'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {cir.status}
                      </span>
                      {cir.campusName && (
                        <span className="text-slate-500 flex items-center text-[11px]">
                          <Building className="w-3 h-3 mr-1" />
                          {cir.campusName}
                        </span>
                      )}
                    </div>

                    {/* Subject */}
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {cir.subject}
                    </h3>

                    {/* Summary */}
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-serif">
                      {cir.summary || cir.body.slice(0, 200)}
                    </p>
                  </div>

                  {/* Top Right Action: Print / PDF */}
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => setPrintingCircular(cir)}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors border border-slate-200 shadow-xs"
                    >
                      <Printer className="w-3.5 h-3.5 text-purple-700" />
                      <span>View Official PDF / Print</span>
                    </button>
                  </div>
                </div>

                {/* Acknowledgement Progress Bar (if required) */}
                {cir.requiresAcknowledgement && (
                  <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2 text-purple-950 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-purple-700" />
                        <span>Acknowledgement Compliance:</span>
                        <span className="font-bold">{compliancePct}%</span>
                        <span className="text-[11px] text-purple-700">
                          ({cir.stats.acknowledgedCount} acknowledged of {cir.stats.totalRecipients})
                        </span>
                      </div>

                      {cir.acknowledgementDeadline && (
                        <span className="text-[11px] text-purple-800 flex items-center font-medium">
                          <Clock className="w-3 h-3 mr-1" /> Due: {cir.acknowledgementDeadline.split('T')[0]}
                        </span>
                      )}
                    </div>

                    <div className="w-full h-2 bg-purple-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-purple-600 rounded-full transition-all duration-500"
                        style={{ width: `${compliancePct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Bottom Details Bar */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-3">
                  <div className="flex items-center space-x-4">
                    <span>
                      Issued by: <strong>{cir.issuerName}</strong> ({cir.issuerTitle})
                    </span>
                    <span>•</span>
                    <span>Effective: <strong>{cir.effectiveDate}</strong></span>
                  </div>

                  {/* Administrative Actions */}
                  <div className="flex items-center space-x-2">
                    {cir.approvalStatus === 'SUBMITTED' && canManage && (
                      <button
                        onClick={() => handleApprove(cir.id)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold transition-colors"
                      >
                        Approve Circular
                      </button>
                    )}

                    {(cir.status === 'DRAFT' || cir.approvalStatus === 'APPROVED') &&
                      cir.status !== 'PUBLISHED' &&
                      canManage && (
                        <button
                          onClick={() => handlePublish(cir.id)}
                          className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-xs font-semibold transition-colors"
                        >
                          Publish Directive
                        </button>
                      )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Official Formatted Print Modal */}
      {printingCircular && (
        <CircularPrintViewModal
          isOpen={!!printingCircular}
          onClose={() => setPrintingCircular(null)}
          circular={printingCircular}
        />
      )}
    </div>
  );
};

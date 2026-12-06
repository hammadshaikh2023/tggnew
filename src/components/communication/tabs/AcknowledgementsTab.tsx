import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  Bell,
  Send,
  Users,
  ShieldCheck,
  FileCheck2,
  Filter,
} from 'lucide-react';
import { CommunicationAcknowledgement } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { acknowledgementService } from '../../../services/communication/acknowledgementService';
import { AcknowledgementResponseModal } from '../modals/AcknowledgementResponseModal';

interface AcknowledgementsTabProps {
  session: UserSession;
}

export const AcknowledgementsTab: React.FC<AcknowledgementsTabProps> = ({ session }) => {
  const [acknowledgements, setAcknowledgements] = useState<CommunicationAcknowledgement[]>([]);
  const [filterMode, setFilterMode] = useState<'ALL' | 'ACKNOWLEDGED' | 'PENDING' | 'OVERDUE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAck, setSelectedAck] = useState<CommunicationAcknowledgement | null>(null);
  const [reminderNotification, setReminderNotification] = useState<string | null>(null);

  const loadAcknowledgements = () => {
    const list = acknowledgementService.getAcknowledgements(
      session.organizationId,
      undefined,
      undefined,
      filterMode
    );
    setAcknowledgements(list);
  };

  useEffect(() => {
    loadAcknowledgements();
  }, [session, filterMode]);

  const summary = acknowledgementService.getSummary(session.organizationId);

  const handleSendReminders = (commId: string) => {
    const res = acknowledgementService.sendReminders(commId);
    setReminderNotification(`Successfully dispatched ${res.remindersDispatched} acknowledgement reminder notifications.`);
    setTimeout(() => setReminderNotification(null), 5000);
    loadAcknowledgements();
  };

  const filtered = acknowledgements.filter((a) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        a.communicationTitle.toLowerCase().includes(q) ||
        a.communicationNumber.toLowerCase().includes(q) ||
        a.recipientName.toLowerCase().includes(q) ||
        (a.studentName && a.studentName.toLowerCase().includes(q)) ||
        (a.responseNote && a.responseNote.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* KPI Cards Header */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Compliance Rate</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{summary.acknowledgementRatePercent}%</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Mandatory return slips submitted</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Total Requirements</span>
            <FileCheck2 className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{summary.totalRequired}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Total recipients required to sign</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Pending Submissions</span>
            <Clock className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2">{summary.pendingCount}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Awaiting recipient digital signature</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Overdue Slips</span>
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <div className="text-2xl font-bold text-red-700 mt-2">{summary.overdueCount}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Past compliance deadline</p>
        </div>
      </div>

      {reminderNotification && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{reminderNotification}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search acknowledgements by parent, student, or circular title..."
            className="w-full pl-9 pr-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        {/* Status Mode Pills */}
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold shrink-0">
          {(['ALL', 'ACKNOWLEDGED', 'PENDING', 'OVERDUE'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilterMode(mode)}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                filterMode === mode ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Acknowledgements Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Directive / Circular</th>
                <th className="py-3 px-4">Recipient Name</th>
                <th className="py-3 px-4">Student Context</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Compliance Status</th>
                <th className="py-3 px-4">Signature Timestamp</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                    No acknowledgement records found matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((ack) => (
                  <tr key={ack.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div>{ack.communicationTitle}</div>
                      <div className="text-[10px] font-mono text-slate-400">{ack.communicationNumber}</div>
                    </td>
                    <td className="py-3 px-4 font-medium">
                      {ack.recipientName}
                      <span className="text-[10px] text-slate-400 block capitalize">({ack.recipientRole})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {ack.studentName ? (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-medium text-[11px] border border-blue-200">
                          {ack.studentName}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Self</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {ack.dueDate ? ack.dueDate.split('T')[0] : 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      {ack.isAcknowledged ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>ACKNOWLEDGED</span>
                        </span>
                      ) : ack.isOverdue ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-bold text-[10px]">
                          <AlertTriangle className="w-3 h-3" />
                          <span>OVERDUE</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[10px]">
                          <Clock className="w-3 h-3" />
                          <span>PENDING</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                      {ack.acknowledgedAt ? new Date(ack.acknowledgedAt).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {!ack.isAcknowledged ? (
                        <>
                          <button
                            onClick={() => setSelectedAck(ack)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition-colors"
                          >
                            Sign
                          </button>
                          <button
                            onClick={() => handleSendReminders(ack.communicationId)}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] transition-colors"
                            title="Send Reminder"
                          >
                            <Bell className="w-3 h-3" />
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] text-emerald-700 font-semibold">Verified</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Response Modal */}
      {selectedAck && (
        <AcknowledgementResponseModal
          isOpen={!!selectedAck}
          onClose={() => setSelectedAck(null)}
          session={session}
          acknowledgement={selectedAck}
          onSuccess={loadAcknowledgements}
        />
      )}
    </div>
  );
};

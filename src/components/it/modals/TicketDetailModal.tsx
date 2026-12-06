import React, { useState } from 'react';
import {
  X,
  Clock,
  User,
  Shield,
  MapPin,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  ArrowUpRight,
  Send,
  Lock,
  Globe,
  Wrench,
  RotateCcw,
  Check,
} from 'lucide-react';
import {
  ITTicket,
  ITTicketPriority,
} from '../../../types/itServiceDesk';
import { itTicketService } from '../../../services/itServiceDesk';
import { SEED_TECHNICIANS } from '../../../db/itServiceDeskSeeds';
import { UserSession } from '../../../types/auth';

interface TicketDetailModalProps {
  isOpen: boolean;
  ticket: ITTicket | null;
  onClose: () => void;
  onUpdated: () => void;
  session: UserSession;
}

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({
  isOpen,
  ticket,
  onClose,
  onUpdated,
  session,
}) => {
  const [activeTab, setActiveTab] = useState<'discussion' | 'worklogs' | 'details' | 'links'>('discussion');
  const [noteContent, setNoteContent] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // Work log form
  const [activity, setActivity] = useState('');
  const [duration, setDuration] = useState(30);
  const [workLogNotes, setWorkLogNotes] = useState('');
  const [partsUsed, setPartsUsed] = useState('');
  const [showWorkLogForm, setShowWorkLogForm] = useState(false);

  // Modals / action inputs
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [resolutionCode, setResolutionCode] = useState<ITTicket['resolutionCode']>('SOLVED_PERMANENTLY');

  const [showPauseModal, setShowPauseModal] = useState(false);
  const [pauseType, setPauseType] = useState<'PENDING_USER' | 'PENDING_VENDOR' | 'ON_HOLD'>('PENDING_USER');
  const [pauseReason, setPauseReason] = useState('');

  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [newPriority, setNewPriority] = useState<ITTicketPriority>('URGENT');
  const [escalateReason, setEscalateReason] = useState('');

  const [showMaintenanceLink, setShowMaintenanceLink] = useState(false);
  const [maintenanceWoId, setMaintenanceWoId] = useState('');

  const [reopenReason, setReopenReason] = useState('');
  const [showReopenModal, setShowReopenModal] = useState(false);

  if (!isOpen || !ticket) return null;

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;

    itTicketService.addNote(
      ticket.id,
      noteContent.trim(),
      isInternalNote,
      session
    );
    setNoteContent('');
    onUpdated();
  };

  const handleAddWorkLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activity.trim()) return;

    itTicketService.addWorkLog(
      ticket.id,
      {
        activity: activity.trim(),
        durationMinutes: Number(duration),
        notes: workLogNotes.trim(),
        partsOrReference: partsUsed.trim() || undefined,
      },
      session
    );

    setActivity('');
    setWorkLogNotes('');
    setPartsUsed('');
    setShowWorkLogForm(false);
    onUpdated();
  };

  const handleStartWork = () => {
    itTicketService.startWork(ticket.id, session);
    onUpdated();
  };

  const handlePauseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pauseReason.trim()) return;

    itTicketService.pauseTicket(ticket.id, pauseType, pauseReason.trim(), session);
    setShowPauseModal(false);
    setPauseReason('');
    onUpdated();
  };

  const handleResume = () => {
    itTicketService.resumeTicket(ticket.id, 'Information received / Vendor responded', session);
    onUpdated();
  };

  const handleEscalateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalateReason.trim()) return;

    itTicketService.escalateTicket(ticket.id, newPriority, escalateReason.trim(), session);
    setShowEscalateModal(false);
    setEscalateReason('');
    onUpdated();
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionSummary.trim()) return;

    itTicketService.resolveTicket(
      ticket.id,
      {
        resolutionSummary: resolutionSummary.trim(),
        resolutionCode,
      },
      session
    );
    setShowResolveModal(false);
    onUpdated();
  };

  const handleClose = () => {
    itTicketService.closeTicket(ticket.id, session);
    onUpdated();
  };

  const handleReopenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenReason.trim()) return;

    itTicketService.reopenTicket(ticket.id, reopenReason.trim(), session);
    setShowReopenModal(false);
    setReopenReason('');
    onUpdated();
  };

  const handleLinkMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintenanceWoId.trim()) return;

    itTicketService.linkMaintenanceWorkOrder(ticket.id, maintenanceWoId.trim(), session);
    setShowMaintenanceLink(false);
    setMaintenanceWoId('');
    onUpdated();
  };

  const handleAssignTech = (techId: string) => {
    if (!techId) return;
    itTicketService.assignTicket(ticket.id, techId, session);
    onUpdated();
  };

  const priorityColors: Record<ITTicketPriority, string> = {
    CRITICAL: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30',
    URGENT: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30',
    HIGH: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
    NORMAL: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30',
    LOW: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
                {ticket.ticketNumber}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${priorityColors[ticket.priority]}`}>
                {ticket.priority}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                {ticket.status}
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                SLA: {ticket.slaStatus}
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1">
              {ticket.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="px-6 py-2.5 bg-slate-100/70 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs shrink-0">
          {/* Status-based actions */}
          {ticket.status !== 'IN_PROGRESS' && ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && (
            <button
              onClick={handleStartWork}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Work</span>
            </button>
          )}

          {ticket.status === 'IN_PROGRESS' && (
            <button
              onClick={() => setShowPauseModal(true)}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause SLA</span>
            </button>
          )}

          {(ticket.status === 'PENDING_USER' || ticket.status === 'PENDING_VENDOR' || ticket.status === 'ON_HOLD') && (
            <button
              onClick={handleResume}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Resume Work</span>
            </button>
          )}

          {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && (
            <button
              onClick={() => setShowEscalateModal(true)}
              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Escalate</span>
            </button>
          )}

          {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && (
            <button
              onClick={() => setShowResolveModal(true)}
              className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Resolve Ticket</span>
            </button>
          )}

          {ticket.status === 'RESOLVED' && (
            <button
              onClick={handleClose}
              className="px-3 py-1 bg-slate-700 hover:bg-slate-800 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm & Close</span>
            </button>
          )}

          {ticket.status === 'CLOSED' && (
            <button
              onClick={() => setShowReopenModal(true)}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reopen Ticket</span>
            </button>
          )}

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

          {/* Cross-module physical maintenance link */}
          <button
            onClick={() => setShowMaintenanceLink(true)}
            className="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-800 dark:text-slate-200 font-semibold rounded-lg flex items-center gap-1.5"
          >
            <Wrench className="w-3.5 h-3.5 text-amber-500" />
            <span>{ticket.maintenanceWorkOrderId ? 'Linked to WO' : 'Link Maintenance WO'}</span>
          </button>

          {/* Assign Tech Select */}
          <div className="flex items-center gap-1.5 ml-auto">
            <span className="text-slate-500 text-[11px]">Assigned:</span>
            <select
              value={ticket.assignedTechnicianId || ''}
              onChange={(e) => handleAssignTech(e.target.value)}
              className="px-2 py-0.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
            >
              <option value="">-- Unassigned --</option>
              {SEED_TECHNICIANS.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.fullName} ({tech.teamName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 shrink-0 bg-white dark:bg-slate-900 text-xs font-semibold">
          {[
            { id: 'discussion', label: `Discussion & Notes (${ticket.notes.length})` },
            { id: 'worklogs', label: `Work Logs (${ticket.workLogs.length})` },
            { id: 'details', label: 'Ticket Details & SLA' },
            { id: 'links', label: 'Cross-System Integrations' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-3 border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB: DISCUSSION & NOTES */}
          {activeTab === 'discussion' && (
            <div className="space-y-4">
              {/* Ticket description bubble */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {ticket.requesterName} ({ticket.requesterRole})
                  </span>
                  <span>{new Date(ticket.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line">
                  {ticket.description}
                </p>
                {ticket.location && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Location: {ticket.location}</span>
                  </div>
                )}
              </div>

              {/* Resolution Summary banner if present */}
              {ticket.resolutionSummary && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Official Resolution ({ticket.resolutionCode})</span>
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    {ticket.resolutionSummary}
                  </p>
                </div>
              )}

              {/* Notes Stream */}
              <div className="space-y-3">
                {ticket.notes.map((note) => (
                  <div
                    key={note.id}
                    className={`p-3.5 rounded-xl border ${
                      note.isInternal
                        ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40'
                        : 'bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {note.authorName}
                        </span>
                        <span className="text-[10px] text-slate-400">({note.authorRole})</span>
                        {note.isInternal ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300">
                            <Lock className="w-3 h-3" /> Internal Technician Note
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                            <Globe className="w-3 h-3" /> Requester Visible
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(note.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line">
                      {note.content}
                    </p>
                  </div>
                ))}
              </div>

              {/* Add Note Input */}
              <form onSubmit={handleAddNote} className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Add Communication Update
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span className={isInternalNote ? 'font-bold text-amber-600' : 'text-slate-500'}>
                      Mark as Internal Note (Hidden from Requester)
                    </span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder={
                      isInternalNote
                        ? 'Type internal diagnosis or technician instructions...'
                        : 'Reply to requester with guidance or status update...'
                    }
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB: WORK LOGS */}
          {activeTab === 'worklogs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Technician Time & Activity Log
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Total logged time: {ticket.workLogs.reduce((acc, curr) => acc + curr.durationMinutes, 0)} minutes
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWorkLogForm(!showWorkLogForm)}
                  className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 rounded-lg text-xs font-bold"
                >
                  {showWorkLogForm ? 'Cancel' : '+ Log Work'}
                </button>
              </div>

              {showWorkLogForm && (
                <form onSubmit={handleAddWorkLog} className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Activity Completed *</label>
                      <input
                        type="text"
                        required
                        value={activity}
                        onChange={(e) => setActivity(e.target.value)}
                        placeholder="e.g. Memory diagnostic / Cable replacement"
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Duration (Minutes) *</label>
                      <input
                        type="number"
                        required
                        min="5"
                        step="5"
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Spare Parts or Reference</label>
                    <input
                      type="text"
                      value={partsUsed}
                      onChange={(e) => setPartsUsed(e.target.value)}
                      placeholder="e.g. 16GB DDR4 SODIMM / Cat6 Patch Cable"
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Detailed Technical Notes</label>
                    <textarea
                      rows={2}
                      value={workLogNotes}
                      onChange={(e) => setWorkLogNotes(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold"
                  >
                    Save Work Log
                  </button>
                </form>
              )}

              <div className="space-y-2">
                {ticket.workLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                    <div className="flex items-center justify-between font-semibold mb-1">
                      <span>{log.activity}</span>
                      <span className="font-mono text-indigo-600">{log.durationMinutes} mins</span>
                    </div>
                    <div className="text-slate-500 text-[11px] mb-1">
                      By {log.technicianName} • {new Date(log.timestamp).toLocaleDateString()}
                    </div>
                    {log.notes && <p className="text-slate-700 dark:text-slate-300">{log.notes}</p>}
                    {log.partsOrReference && (
                      <span className="inline-block mt-1 text-[10px] bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded font-mono">
                        Parts: {log.partsOrReference}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: DETAILS & SLA */}
          {activeTab === 'details' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                  <span className="text-slate-500 block mb-0.5">Requester</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{ticket.requesterName}</span>
                  <span className="text-[11px] text-slate-400 block">{ticket.requesterEmail}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                  <span className="text-slate-500 block mb-0.5">Department</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{ticket.department}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                  <span className="text-slate-500 block mb-0.5">Campus / Room</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{ticket.campusName}</span>
                  <span className="text-[11px] text-slate-400 block">{ticket.location}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                  <span className="text-slate-500 block mb-0.5">Impact</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{ticket.impact}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                  <span className="text-slate-500 block mb-0.5">Urgency</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{ticket.urgency}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                  <span className="text-slate-500 block mb-0.5">Service</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{ticket.service}</span>
                </div>
              </div>

              {/* SLA Metrics */}
              <div className="p-4 border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-900 dark:text-indigo-200">SLA Tracking Status</span>
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{ticket.slaStatus}</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Response Deadline:</span>
                    <span className="font-mono">{ticket.responseDueAt ? new Date(ticket.responseDueAt).toLocaleString() : 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Resolution Deadline:</span>
                    <span className="font-mono">{ticket.resolutionDueAt ? new Date(ticket.resolutionDueAt).toLocaleString() : 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: LINKS */}
          {activeTab === 'links' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 border rounded-xl space-y-3 bg-slate-50 dark:bg-slate-800/40">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                  <Laptop className="w-4 h-4 text-indigo-500" />
                  <span>Physical IT Asset Link (Phase 18A)</span>
                </div>
                {ticket.assetTag ? (
                  <div className="text-slate-600 dark:text-slate-300">
                    Linked to: <span className="font-mono font-bold text-indigo-600">{ticket.assetTag}</span> ({ticket.assetName})
                  </div>
                ) : (
                  <div className="text-slate-400">No SchoolAsset tag linked.</div>
                )}
              </div>

              <div className="p-4 border rounded-xl space-y-3 bg-slate-50 dark:bg-slate-800/40">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                  <Wrench className="w-4 h-4 text-amber-500" />
                  <span>Facilities Maintenance Work Order (Phase 18C)</span>
                </div>
                {ticket.maintenanceWorkOrderId ? (
                  <div className="text-slate-600 dark:text-slate-300">
                    Linked Work Order: <span className="font-mono font-bold text-amber-600">{ticket.maintenanceWorkOrderId}</span>
                  </div>
                ) : (
                  <div className="text-slate-400">No physical repair work order linked.</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Modals */}
        {showResolveModal && (
          <div className="p-4 bg-indigo-50 dark:bg-slate-800 border-t border-indigo-200 space-y-3">
            <h4 className="font-bold text-xs">Resolve Ticket {ticket.ticketNumber}</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] block font-semibold mb-1">Resolution Code *</label>
                <select
                  value={resolutionCode}
                  onChange={(e) => setResolutionCode(e.target.value as any)}
                  className="w-full text-xs p-1.5 border rounded bg-white dark:bg-slate-700"
                >
                  <option value="SOLVED_PERMANENTLY">SOLVED_PERMANENTLY</option>
                  <option value="WORKAROUND_APPLIED">WORKAROUND_APPLIED</option>
                  <option value="HARDWARE_REPLACED">HARDWARE_REPLACED</option>
                  <option value="SOFTWARE_UPDATED">SOFTWARE_UPDATED</option>
                  <option value="USER_TRAINING">USER_TRAINING</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] block font-semibold mb-1">Resolution Summary *</label>
                <input
                  type="text"
                  required
                  value={resolutionSummary}
                  onChange={(e) => setResolutionSummary(e.target.value)}
                  placeholder="Summary of fix applied..."
                  className="w-full text-xs p-1.5 border rounded bg-white dark:bg-slate-700"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowResolveModal(false)} className="px-3 py-1 text-xs">Cancel</button>
              <button onClick={handleResolveSubmit} className="px-4 py-1 text-xs bg-indigo-600 text-white font-bold rounded">Confirm Resolve</button>
            </div>
          </div>
        )}

        {showPauseModal && (
          <div className="p-4 bg-amber-50 dark:bg-slate-800 border-t border-amber-200 space-y-3">
            <h4 className="font-bold text-xs text-amber-900 dark:text-amber-200">Pause SLA Clock</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] block font-semibold mb-1">Pause State *</label>
                <select
                  value={pauseType}
                  onChange={(e) => setPauseType(e.target.value as any)}
                  className="w-full text-xs p-1.5 border rounded bg-white dark:bg-slate-700"
                >
                  <option value="PENDING_USER">PENDING_USER (Waiting for Requester Response)</option>
                  <option value="PENDING_VENDOR">PENDING_VENDOR (Waiting for Hardware Vendor)</option>
                  <option value="ON_HOLD">ON_HOLD (Internal Queue Hold)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] block font-semibold mb-1">Pause Justification *</label>
                <input
                  type="text"
                  required
                  value={pauseReason}
                  onChange={(e) => setPauseReason(e.target.value)}
                  placeholder="Reason for pausing SLA clock..."
                  className="w-full text-xs p-1.5 border rounded bg-white dark:bg-slate-700"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowPauseModal(false)} className="px-3 py-1 text-xs">Cancel</button>
              <button onClick={handlePauseSubmit} className="px-4 py-1 text-xs bg-amber-600 text-white font-bold rounded">Apply Pause</button>
            </div>
          </div>
        )}

        {showEscalateModal && (
          <div className="p-4 bg-purple-50 dark:bg-slate-800 border-t border-purple-200 space-y-3">
            <h4 className="font-bold text-xs text-purple-900 dark:text-purple-200">Escalate Ticket Priority</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] block font-semibold mb-1">New Priority *</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as any)}
                  className="w-full text-xs p-1.5 border rounded bg-white dark:bg-slate-700"
                >
                  <option value="CRITICAL">CRITICAL (30m Response SLA)</option>
                  <option value="URGENT">URGENT (1h Response SLA)</option>
                  <option value="HIGH">HIGH (2h Response SLA)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] block font-semibold mb-1">Escalation Reason *</label>
                <input
                  type="text"
                  required
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  placeholder="e.g. Impeding high-stakes examination..."
                  className="w-full text-xs p-1.5 border rounded bg-white dark:bg-slate-700"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowEscalateModal(false)} className="px-3 py-1 text-xs">Cancel</button>
              <button onClick={handleEscalateSubmit} className="px-4 py-1 text-xs bg-purple-600 text-white font-bold rounded">Confirm Escalation</button>
            </div>
          </div>
        )}

        {showMaintenanceLink && (
          <div className="p-4 bg-slate-100 dark:bg-slate-800 border-t space-y-3">
            <h4 className="font-bold text-xs">Link Facilities Maintenance Work Order (Phase 18C)</h4>
            <div className="flex gap-2">
              <input
                type="text"
                value={maintenanceWoId}
                onChange={(e) => setMaintenanceWoId(e.target.value)}
                placeholder="Enter Work Order ID (e.g. WO-2026-0881)..."
                className="flex-1 text-xs p-1.5 border rounded bg-white dark:bg-slate-700"
              />
              <button onClick={handleLinkMaintenance} className="px-4 py-1 text-xs bg-amber-600 text-white font-bold rounded">Save Link</button>
              <button onClick={() => setShowMaintenanceLink(false)} className="px-3 py-1 text-xs">Cancel</button>
            </div>
          </div>
        )}

        {showReopenModal && (
          <div className="p-4 bg-rose-50 dark:bg-slate-800 border-t border-rose-200 space-y-3">
            <h4 className="font-bold text-xs text-rose-900 dark:text-rose-200">Reopen Ticket {ticket.ticketNumber}</h4>
            <input
              type="text"
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="State reason why the issue remains unresolved..."
              className="w-full text-xs p-1.5 border rounded bg-white dark:bg-slate-700"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowReopenModal(false)} className="px-3 py-1 text-xs">Cancel</button>
              <button onClick={handleReopenSubmit} className="px-4 py-1 text-xs bg-rose-600 text-white font-bold rounded">Confirm Reopen</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

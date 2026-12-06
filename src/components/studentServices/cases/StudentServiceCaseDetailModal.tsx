import React, { useState } from 'react';
import {
  X,
  FileText,
  User,
  AlertTriangle,
  Clock,
  Shield,
  CheckCircle2,
  Lock,
  Plus,
  MessageSquare,
  Paperclip,
  Share2,
  Calendar,
  Send,
  Building,
  RefreshCw,
  FolderOpen,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  StudentServiceCase,
  StudentServiceCaseStatus,
  StudentServiceCaseNote,
  StudentDisciplineIncident,
  StudentDisciplineAction,
  StudentRestorativeAction,
  StudentSupportPlan,
  StudentServiceParentCommunication,
} from '../../../types/studentServices';
import { studentServiceCaseService } from '../../../services/studentServices/studentServiceCaseService';
import { studentDisciplineIncidentService } from '../../../services/studentServices/studentDisciplineIncidentService';
import { studentDisciplineActionService } from '../../../services/studentServices/studentDisciplineActionService';
import { studentSupportPlanService } from '../../../services/studentServices/studentSupportPlanService';
import { studentServiceCommunicationService } from '../../../services/studentServices/studentServiceCommunicationService';

interface StudentServiceCaseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  caseData: StudentServiceCase;
  session: UserSession | null;
  onUpdated: () => void;
}

export const StudentServiceCaseDetailModal: React.FC<StudentServiceCaseDetailModalProps> = ({
  isOpen,
  onClose,
  caseData,
  session,
  onUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'incidents' | 'support' | 'notes' | 'comms' | 'docs'>('overview');
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteScope, setNewNoteScope] = useState<StudentServiceCaseNote['visibilityScope']>('CASE_TEAM_ONLY');
  const [statusChangeTarget, setStatusChangeTarget] = useState<StudentServiceCaseStatus>(caseData.status);
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);

  if (!isOpen) return null;

  const notes = studentServiceCaseService.getNotesForCase(caseData.id);
  const docs = studentServiceCaseService.getDocumentsForCase(caseData.id);
  const incidents = studentDisciplineIncidentService.getIncidents({ caseId: caseData.id });
  const actions = studentDisciplineActionService.getActions({ caseId: caseData.id });
  const restorative = studentDisciplineActionService.getRestorativeActions({ caseId: caseData.id });
  const plans = studentSupportPlanService.getPlans({ caseId: caseData.id });
  const comms = studentServiceCommunicationService.getCommunications({ caseId: caseData.id });

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    studentServiceCaseService.addNote(caseData.id, newNoteText, newNoteScope, session);
    setNewNoteText('');
    onUpdated();
  };

  const handleStatusTransition = () => {
    studentServiceCaseService.updateCaseStatus(caseData.id, statusChangeTarget, resolutionSummary, session);
    setIsStatusModalOpen(false);
    onUpdated();
  };

  const handleReopen = () => {
    const reason = prompt('Please enter the formal operational reason for reopening this case:');
    if (!reason || !reason.trim()) return;
    try {
      studentServiceCaseService.reopenCase(caseData.id, reason.trim(), session);
      onUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to reopen case');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold bg-slate-800 text-slate-300 px-2.5 py-0.5 rounded-md">
                {caseData.caseNumber}
              </span>
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md uppercase ${
                  caseData.severity === 'CRITICAL'
                    ? 'bg-rose-500 text-white'
                    : caseData.severity === 'HIGH'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-700 text-slate-200'
                }`}
              >
                {caseData.severity} Severity
              </span>
              <span className="text-xs text-slate-400">· {caseData.caseType}</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              {caseData.category}
            </h2>
            <p className="text-xs text-slate-400">
              Student: <strong className="text-slate-200">{caseData.studentName}</strong> ({caseData.admissionNumber}) · {caseData.gradeLevel} ({caseData.sectionName}) · Campus: {caseData.campusName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status & Sub-tab Bar */}
        <div className="bg-slate-100 border-b border-slate-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'overview', label: 'Case Overview', icon: FileText },
              { id: 'incidents', label: `Discipline & Actions (${incidents.length + actions.length})`, icon: AlertTriangle },
              { id: 'support', label: `Support Plan (${plans.length})`, icon: CheckCircle2 },
              { id: 'notes', label: `Internal Notes (${notes.length})`, icon: MessageSquare },
              { id: 'comms', label: `Parent Notices (${comms.length})`, icon: Share2 },
              { id: 'docs', label: `Documents (${docs.length})`, icon: Paperclip },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Status:</span>
            <span className="text-xs font-bold text-slate-900 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
              {caseData.status}
            </span>
            <button
              type="button"
              onClick={() => {
                setStatusChangeTarget(caseData.status);
                setIsStatusModalOpen(true);
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Transition
            </button>
            {caseData.status === 'CLOSED' && caseData.reopeningEligibility && (
              <button
                type="button"
                onClick={handleReopen}
                className="text-xs font-semibold text-purple-600 hover:text-purple-700 hover:underline ml-2"
              >
                Reopen Case
              </button>
            )}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6 text-xs text-slate-700">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-slate-900 text-sm">Factual Case Summary</h3>
                <p className="leading-relaxed text-slate-700">{caseData.summary}</p>
                {caseData.resolutionSummary && (
                  <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800">
                    <span className="font-bold block mb-0.5">Resolution Outcome ({caseData.resolutionType || 'RESOLVED'})</span>
                    <p>{caseData.resolutionSummary}</p>
                    <span className="text-[10px] text-emerald-600 block mt-1">Closed by {caseData.closedByUserName} on {caseData.closedAt?.split('T')[0]}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-white">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Assigned Staff</span>
                  <div className="font-bold text-slate-900">{caseData.assignedUserName || 'Unassigned'}</div>
                  <div className="text-[11px] text-slate-500">{caseData.assignedRole || 'General Staff'} · {caseData.assignedDepartment || 'Student Services'}</div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Reporting Source</span>
                  <div className="font-bold text-slate-900">{caseData.reportingSource}</div>
                  <div className="text-[11px] text-slate-500">{caseData.reportingStaffName || 'Direct Staff Submission'}</div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Confidentiality Tier</span>
                  <div className="font-bold text-slate-900">{caseData.confidentialityLevel}</div>
                  <div className="text-[11px] text-slate-500">Access strictly restricted by RBAC</div>
                </div>
              </div>
            </div>
          )}

          {/* INCIDENTS & ACTIONS TAB */}
          {activeTab === 'incidents' && (
            <div className="space-y-6">
              {/* Discipline Incidents */}
              <div>
                <h3 className="font-bold text-slate-900 text-sm mb-3">Recorded Incidents ({incidents.length})</h3>
                {incidents.length === 0 ? (
                  <p className="text-slate-400 italic">No formal discipline incidents linked to this case.</p>
                ) : (
                  <div className="space-y-3">
                    {incidents.map((inc) => (
                      <div key={inc.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-slate-900">{inc.incidentNumber}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md">
                            {inc.severity}
                          </span>
                        </div>
                        <p className="font-medium text-slate-800">{inc.description}</p>
                        <div className="text-[11px] text-slate-500 flex flex-wrap gap-4 border-t border-slate-200/60 pt-2">
                          <span>Date: {inc.incidentDate} at {inc.incidentTime}</span>
                          <span>Location: {inc.location}</span>
                          <span>Reported by: {inc.reportedByUserName}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Discipline Actions & Restorative */}
              <div>
                <h3 className="font-bold text-slate-900 text-sm mb-3">Formal Actions & Restorative Agreements ({actions.length + restorative.length})</h3>
                <div className="space-y-3">
                  {actions.map((act) => (
                    <div key={act.id} className="border border-slate-200 rounded-xl p-4 bg-white flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{act.actionType}</span>
                          {act.warningLevel && (
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md">
                              {act.warningLevel} WARNING
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600 mt-1">{act.reason}</p>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Issued by {act.issuedByUserName} on {act.issuedDate} · Parent Ack: {act.parentAcknowledged ? '✅ Yes' : 'Pending'}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-md">
                        {act.status}
                      </span>
                    </div>
                  ))}

                  {restorative.map((rst) => (
                    <div key={rst.id} className="border border-emerald-200 rounded-xl p-4 bg-emerald-50/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-950">{rst.restorativeType}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
                          {rst.outcome}
                        </span>
                      </div>
                      <p className="text-emerald-900">{rst.agreementSummary}</p>
                      <div className="text-[11px] text-emerald-700">
                        Facilitated by {rst.facilitatorUserName} on {rst.scheduledDate}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SUPPORT PLAN TAB */}
          {activeTab === 'support' && (
            <div className="space-y-4">
              {plans.length === 0 ? (
                <p className="text-slate-400 italic">No formal educational support plan active on this case.</p>
              ) : (
                plans.map((p) => (
                  <div key={p.id} className="border border-slate-200 rounded-2xl p-5 bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">{p.planNumber}</span>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
                        {p.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900">{p.title}</h4>
                    <p className="text-slate-600">{p.objective}</p>
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Milestones & Action Items</span>
                      {p.actions.map((act) => (
                        <div key={act.id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                          <span className={act.isCompleted ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}>
                            {act.description}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">Target: {act.targetDate}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* INTERNAL NOTES TAB */}
          {activeTab === 'notes' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-800">
                <Lock className="w-3.5 h-3.5 inline mr-1" /> Internal staff notes are strictly confidential and never displayed on parent or student portals.
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="space-y-2 border border-slate-200 rounded-xl p-3.5 bg-slate-50">
                <textarea
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="Record factual staff observation, consultation note, or case update..."
                  className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-slate-900"
                  rows={3}
                />
                <div className="flex items-center justify-between">
                  <select
                    value={newNoteScope}
                    onChange={(e) => setNewNoteScope(e.target.value as any)}
                    className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700"
                  >
                    <option value="CASE_TEAM_ONLY">Case Team Only</option>
                    <option value="STUDENT_SERVICES">Student Services Department</option>
                    <option value="LEADERSHIP">School Leadership</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition"
                  >
                    Add Staff Note
                  </button>
                </div>
              </form>

              {/* Existing Notes */}
              <div className="space-y-3 pt-2">
                {notes.map((n) => (
                  <div key={n.id} className="border border-slate-200 rounded-xl p-3 bg-white space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-700">{n.authorUserName} ({n.authorRole})</span>
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-800 leading-relaxed">{n.noteText}</p>
                    <span className="text-[10px] text-slate-400 font-mono block">Scope: {n.visibilityScope}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PARENT COMMUNICATIONS TAB */}
          {activeTab === 'comms' && (
            <div className="space-y-3">
              {comms.length === 0 ? (
                <p className="text-slate-400 italic">No parent communications logged on this case yet.</p>
              ) : (
                comms.map((c) => (
                  <div key={c.id} className="border border-slate-200 rounded-xl p-4 bg-white space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{c.communicationType.replace('_', ' ')}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 rounded-md text-slate-700">
                        {c.channel}
                      </span>
                    </div>
                    <p className="text-slate-700">{c.summary}</p>
                    <div className="text-[11px] text-slate-400 flex flex-wrap gap-4 border-t border-slate-100 pt-1.5">
                      <span>Recipient: {c.guardianName} ({c.guardianRelationship})</span>
                      <span>Staff: {c.staffUserName}</span>
                      <span>Ack Status: <strong>{c.acknowledgementStatus}</strong></span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* DOCUMENTS TAB */}
          {activeTab === 'docs' && (
            <div className="space-y-3">
              {docs.length === 0 ? (
                <p className="text-slate-400 italic">No formal administrative documents attached to this case.</p>
              ) : (
                docs.map((d) => (
                  <div key={d.id} className="border border-slate-200 rounded-xl p-3 bg-white flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 block">{d.title}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{d.fileName} · {(d.fileSize / 1024).toFixed(0)} KB · {d.confidentialityLevel}</span>
                    </div>
                    <span className="text-[10px] font-mono bg-slate-100 px-2 py-1 rounded-md text-slate-600">
                      Verified Attachment
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Transition Status Submodal */}
        {isStatusModalOpen && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">New Status:</span>
              <select
                value={statusChangeTarget}
                onChange={(e) => setStatusChangeTarget(e.target.value as any)}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-bold"
              >
                <option value="OPEN">OPEN</option>
                <option value="ASSESSMENT">ASSESSMENT</option>
                <option value="ACTION_PLAN">ACTION_PLAN</option>
                <option value="MONITORING">MONITORING</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
                <option value="ON_HOLD">ON_HOLD</option>
              </select>
            </div>

            {(statusChangeTarget === 'RESOLVED' || statusChangeTarget === 'CLOSED') && (
              <input
                type="text"
                value={resolutionSummary}
                onChange={(e) => setResolutionSummary(e.target.value)}
                placeholder="Resolution summary notes..."
                className="flex-1 max-w-sm px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
              />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsStatusModalOpen(false)}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStatusTransition}
                className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-bold"
              >
                Confirm Status Transition
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

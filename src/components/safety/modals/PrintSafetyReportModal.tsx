import React from 'react';
import {
  X,
  Printer,
  ShieldCheck,
  Building,
  Calendar,
  AlertTriangle,
  Award,
} from 'lucide-react';
import { EmergencyIncident, SafetyDrill, CampusSafetyState } from '../../../types/safety';

interface PrintSafetyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportType: 'INCIDENT' | 'DRILL' | 'CAMPUS_SUMMARY';
  incident?: EmergencyIncident;
  drill?: SafetyDrill;
  campusState: CampusSafetyState;
}

export const PrintSafetyReportModal: React.FC<PrintSafetyReportModalProps> = ({
  isOpen,
  onClose,
  reportType,
  incident,
  drill,
  campusState,
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Controls Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm">Official Institutional Safety Document</h3>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="p-8 bg-white text-slate-900 font-sans space-y-6 print:p-0">
          {/* Header */}
          <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded bg-emerald-800 text-white font-bold flex items-center justify-center text-sm">
                  TGG
                </div>
                <div>
                  <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">
                    The Great Garden School
                  </h1>
                  <p className="text-xs text-slate-600 font-semibold tracking-wide">
                    CAMPUS SAFETY & EMERGENCY MANAGEMENT DIVISION
                  </p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-mono font-bold text-slate-700">
                DATE: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
              </div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
                CONFIDENTIAL — REGULATORY COMPLIANCE
              </div>
            </div>
          </div>

          {/* Report Body */}
          {reportType === 'INCIDENT' && incident && (
            <div className="space-y-4">
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800 block">
                    EMERGENCY INCIDENT COMMAND DOSSIER
                  </span>
                  <h2 className="text-lg font-black text-rose-900">{incident.title}</h2>
                  <p className="text-xs text-rose-700">Reference: {incident.incidentNumber} • Location: {incident.location}</p>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 bg-rose-600 text-white text-xs font-black rounded uppercase">
                    {incident.severity} SEVERITY
                  </span>
                  <div className="text-xs font-bold text-rose-900 mt-1">STATUS: {incident.status}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <span className="font-bold text-slate-600 block mb-1">INCIDENT COMMAND LEAD</span>
                  <div className="font-bold text-sm text-slate-900">{incident.incidentCommander?.name || 'Safety Director'}</div>
                  <div className="text-slate-600 mt-0.5">Assigned at: {new Date(incident.reportedAt).toLocaleString()}</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <span className="font-bold text-slate-600 block mb-1">TEAMS MOBILIZED</span>
                  <div className="font-semibold text-slate-900">{incident.responseTeamIds?.join(', ') || 'Campus Emergency Unit'}</div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 border-b pb-1">
                  Chronological Incident Timeline Log
                </h4>
                <div className="space-y-2">
                  {incident.timeline.map((tl) => (
                    <div key={tl.id} className="text-xs flex items-start gap-3 border-l-2 border-slate-300 pl-3 py-1">
                      <span className="font-mono text-slate-500 whitespace-nowrap">
                        {new Date(tl.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <div>
                        <span className="font-bold text-slate-900">{tl.eventType}</span>
                        <p className="text-slate-600">{tl.notes}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {reportType === 'DRILL' && drill && (
            <div className="space-y-4">
              <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-lg flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 block">
                    MANDATORY EVACUATION DRILL CERTIFICATION
                  </span>
                  <h2 className="text-lg font-black text-indigo-900">{drill.title}</h2>
                  <p className="text-xs text-indigo-700">Record: {drill.drillNumber} • Type: {drill.type}</p>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 bg-indigo-600 text-white text-xs font-black rounded uppercase">
                    RATING: {drill.rating || 'COMPLETED'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs text-center">
                <div className="p-3 bg-slate-50 border rounded">
                  <span className="text-slate-500 block">Target Evacuation Time</span>
                  <span className="text-base font-bold text-slate-900">{drill.targetEvacuationSeconds} seconds</span>
                </div>
                <div className="p-3 bg-slate-50 border rounded">
                  <span className="text-slate-500 block">Actual Evacuation Time</span>
                  <span className="text-base font-bold text-emerald-700">{drill.actualEvacuationSeconds || '--'} seconds</span>
                </div>
                <div className="p-3 bg-slate-50 border rounded">
                  <span className="text-slate-500 block">Participants Mustered</span>
                  <span className="text-base font-bold text-slate-900">{drill.participantsCount || drill.participantsExpected} souls</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1 border-b pb-1">
                  Safety Findings & Marshal Observations
                </h4>
                <p className="text-xs text-slate-700">{drill.summaryNotes || 'No anomalies identified. Evacuation compliant with fire code.'}</p>
              </div>
            </div>
          )}

          {reportType === 'CAMPUS_SUMMARY' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
                  CAMPUS OPERATIONAL SAFETY AUDIT RECORD
                </span>
                <h2 className="text-lg font-black text-emerald-900">
                  Current Campus Status: {campusState.currentStatus}
                </h2>
                <p className="text-xs text-emerald-700">Last Verified: {new Date(campusState.lastUpdated).toLocaleString()}</p>
              </div>

              <p className="text-xs text-slate-700">
                This certifies that The Great Garden School operates in full compliance with local regulatory guidelines,
                NFPA 101 Life Safety Code, and educational safety directives. All emergency exits, muster points,
                and response teams remain in readiness.
              </p>
            </div>
          )}

          {/* Signatures Footer */}
          <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-xs">
            <div>
              <div className="border-b border-slate-400 h-10 mb-1"></div>
              <span className="font-bold text-slate-900 block">Campus Incident Commander / Safety Director</span>
              <span className="text-[10px] text-slate-500">Signature & Official Stamp</span>
            </div>
            <div>
              <div className="border-b border-slate-400 h-10 mb-1"></div>
              <span className="font-bold text-slate-900 block">Head of School / Executive Trustee</span>
              <span className="text-[10px] text-slate-500">Institutional Governance Approval</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

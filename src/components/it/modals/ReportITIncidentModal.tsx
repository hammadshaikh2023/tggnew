import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { ITIncident, ITTicketImpact } from '../../../types/itServiceDesk';
import { itIncidentOutageService } from '../../../services/itServiceDesk';
import { UserSession } from '../../../types/auth';

interface ReportITIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const ReportITIncidentModal: React.FC<ReportITIncidentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [affectedService, setAffectedService] = useState('Wi-Fi & Campus LAN');
  const [severity, setSeverity] = useState<ITIncident['severity']>('SEV_2');
  const [impact, setImpact] = useState<ITTicketImpact>('CAMPUS');
  const [location, setLocation] = useState('Central Server Room - Rack B');
  const [networkSegment, setNetworkSegment] = useState('');
  const [vendorName, setVendorName] = useState('');

  // Major Incident Controls
  const [isMajorIncident, setIsMajorIncident] = useState(false);
  const [commander, setCommander] = useState(session.fullName || 'Lead IT Commander');
  const [technicalLead, setTechnicalLead] = useState('Tariq Al-Mansoor');
  const [commsLead, setCommsLead] = useState('Marcus Vance');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Please provide title and description.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      itIncidentOutageService.createIncident(
        {
          title: title.trim(),
          description: description.trim(),
          affectedService,
          severity,
          impact,
          location: location.trim() || undefined,
          networkSegment: networkSegment.trim() || undefined,
          vendorName: vendorName.trim() || undefined,
          isMajorIncident: isMajorIncident || severity === 'SEV_1',
          incidentCommander: commander,
          technicalLead,
          communicationsLead: commsLead,
          campusId: session.campusId || 'campus-main',
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to declare IT incident.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Declare IT Technology Incident
              </h2>
              <p className="text-xs text-slate-500">
                Log network failures, portal service disruptions, or core switch outages.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Incident Headline *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Core Switch Fiber Link Degradation - East Academic Wing"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Affected Service *
              </label>
              <select
                value={affectedService}
                onChange={(e) => setAffectedService(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="Campus Internet & External Portals">Campus Internet & External Portals</option>
                <option value="Wi-Fi & Campus LAN">Wi-Fi & Campus LAN</option>
                <option value="SIS & Student Portal">SIS & Student Portal</option>
                <option value="Email & Google Workspace">Email & Google Workspace</option>
                <option value="Learning Platform (LMS)">Learning Platform (LMS)</option>
                <option value="School Attendance & Biometrics">School Attendance & Biometrics</option>
                <option value="Fees, Finance & Payroll">Fees, Finance & Payroll</option>
                <option value="Library Circulation">Library Circulation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Severity Level *
              </label>
              <select
                value={severity}
                onChange={(e) => {
                  const s = e.target.value as ITIncident['severity'];
                  setSeverity(s);
                  if (s === 'SEV_1') setIsMajorIncident(true);
                }}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
              >
                <option value="SEV_1">SEV 1 - Critical (Campus Outage / Emergency)</option>
                <option value="SEV_2">SEV 2 - Major (Degraded Key Service)</option>
                <option value="SEV_3">SEV 3 - Moderate (Localized Lab / Wing Issue)</option>
                <option value="SEV_4">SEV 4 - Minor (Cosmetic / Low Impact)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Technical Description & Diagnostic Findings *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State observed symptoms, packet loss percentages, error codes, and preliminary checks..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Impact Scope *
              </label>
              <select
                value={impact}
                onChange={(e) => setImpact(e.target.value as ITTicketImpact)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="CAMPUS">CAMPUS (Entire Campus Wing)</option>
                <option value="SCHOOL_WIDE">SCHOOL_WIDE (All Campuses)</option>
                <option value="DEPARTMENT">DEPARTMENT (Single Department)</option>
                <option value="CLASSROOM">CLASSROOM (Single Lab / Room)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Network Segment / Equipment
              </label>
              <input
                type="text"
                value={networkSegment}
                onChange={(e) => setNetworkSegment(e.target.value)}
                placeholder="e.g. VLAN 20, Core-SW-01"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Major Incident Trigger */}
          <div className="p-4 border rounded-xl bg-slate-50 dark:bg-slate-800/40 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isMajorIncident}
                onChange={(e) => setIsMajorIncident(e.target.checked)}
                className="rounded text-rose-600 focus:ring-rose-500"
              />
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-rose-600" />
                Activate Major Incident Command Bridge
              </span>
            </label>

            {isMajorIncident && (
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Incident Commander</label>
                  <input
                    type="text"
                    value={commander}
                    onChange={(e) => setCommander(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Technical Lead</label>
                  <input
                    type="text"
                    value={technicalLead}
                    onChange={(e) => setTechnicalLead(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Communications Lead</label>
                  <input
                    type="text"
                    value={commsLead}
                    onChange={(e) => setCommsLead(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Declaring...' : 'Declare Incident'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

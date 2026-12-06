import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  Siren,
  ShieldAlert,
  Send,
  Building,
  Users,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import { EmergencyAlert, CommunicationChannel } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { emergencyAlertService } from '../../../services/communication/emergencyAlertService';
import { audienceResolutionService } from '../../../services/communication/audienceResolutionService';

interface EmergencyAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onDispatched: (alert: EmergencyAlert) => void;
}

export const EmergencyAlertModal: React.FC<EmergencyAlertModalProps> = ({
  isOpen,
  onClose,
  session,
  onDispatched,
}) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<'CRITICAL' | 'HIGH'>('CRITICAL');
  const [category, setCategory] = useState<EmergencyAlert['category']>('CAMPUS_CLOSURE');
  const [campusId, setCampusId] = useState<'all' | 'campus_tgg_main' | 'campus_tgg_north'>('all');
  const [confirmedAuthorized, setConfirmedAuthorized] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const targetAudience = {
    scopeType: campusId === 'all' ? ('ALL_ORGANIZATION' as const) : ('CAMPUS' as const),
    campusId: campusId === 'all' ? undefined : campusId,
    targetRoles: ['parent', 'student', 'teacher', 'school_admin'] as any[],
  };

  const recipients = audienceResolutionService.resolveRecipients(
    session.organizationId,
    targetAudience
  );

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      setError('Please provide both an emergency title and alert instructions.');
      return;
    }
    if (!confirmedAuthorized) {
      setError('You must confirm authorization before broadcasting an institutional emergency alert.');
      return;
    }

    setIsDispatching(true);
    setError(null);

    try {
      const channels: CommunicationChannel[] = ['IN_APP', 'PUSH', 'SMS', 'EMAIL'];
      const alert = emergencyAlertService.createAndDispatchAlert(
        {
          organizationId: session.organizationId,
          campusId,
          campusName: campusId === 'campus_tgg_main' ? 'Main Campus' : campusId === 'campus_tgg_north' ? 'North Campus' : 'All Campuses',
          title,
          message,
          severity,
          category,
          channels,
          targetAudience,
        },
        session
      );

      onDispatched(alert);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to dispatch emergency alert');
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-red-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border-2 border-red-500 max-w-2xl w-full overflow-hidden">
        {/* Urgent Header */}
        <div className="px-6 py-4 bg-red-600 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center animate-pulse">
              <Siren className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Institutional Emergency Broadcast</h2>
              <p className="text-xs text-red-100">
                Immediate priority override • Simultaneous SMS, Push, In-App & Email dispatch
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleDispatch} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3.5 bg-red-50/70 rounded-xl border border-red-200 text-xs text-red-900 leading-relaxed">
            <span className="font-bold">⚠️ Warning:</span> This operation immediately bypasses user quiet hours and marketing preferences. Notifications will ring urgently on all linked mobile devices and parents' phones.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Alert Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 bg-white"
              >
                <option value="CAMPUS_CLOSURE">Campus Closure / Inclement Weather</option>
                <option value="WEATHER">Severe Weather / Storm Warning</option>
                <option value="FACILITY_SAFETY">Facility / Structural Safety</option>
                <option value="TRANSPORT_DISRUPTION">School Transport Gridlock / Delay</option>
                <option value="SECURITY">Campus Perimeter Security Lockdown</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Campus Jurisdiction *</label>
              <select
                value={campusId}
                onChange={(e) => setCampusId(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 bg-white"
              >
                <option value="all">Entire Institution (All Campuses)</option>
                <option value="campus_tgg_main">Main Campus</option>
                <option value="campus_tgg_north">North Campus</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Emergency Alert Headline *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FLASH FLOOD WARNING: CAMPUS CLOSED FRIDAY OCT 16"
              className="w-full px-3.5 py-2 text-sm font-bold border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-hidden"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Alert Instructions & Details *</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="All classes suspended. School buses will not depart. Parents should not commute to campus. Further updates will follow by 11:00 AM."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-hidden"
              required
            />
          </div>

          {/* Target Audience Overview */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2 text-slate-700">
              <Users className="w-4 h-4 text-slate-500" />
              <span>Targeted Individuals:</span>
              <span className="font-bold text-slate-900">{recipients.length} recipients</span>
            </div>
            <div className="flex items-center space-x-1.5 text-red-700 font-semibold">
              <Smartphone className="w-3.5 h-3.5" />
              <span>SMS + Push + Email + App</span>
            </div>
          </div>

          {/* Authorization Checkbox */}
          <div className="p-3.5 bg-red-50/50 rounded-xl border border-red-200 flex items-start space-x-3">
            <input
              type="checkbox"
              id="confirmAuth"
              checked={confirmedAuthorized}
              onChange={(e) => setConfirmedAuthorized(e.target.checked)}
              className="mt-0.5 rounded text-red-600 focus:ring-red-500 w-4 h-4 cursor-pointer"
            />
            <label htmlFor="confirmAuth" className="text-xs text-red-950 font-medium cursor-pointer leading-tight">
              I certify that I am authorized by the Principal / Directorate to issue this emergency broadcast on behalf of The Great Garden School OS.
            </label>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isDispatching || !confirmedAuthorized}
              className="px-6 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-lg shadow-red-600/30 flex items-center space-x-2 transition-all disabled:opacity-50"
            >
              <Siren className="w-4 h-4 animate-spin" />
              <span>{isDispatching ? 'Transmitting Overrides...' : 'DISPATCH EMERGENCY BROADCAST NOW'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

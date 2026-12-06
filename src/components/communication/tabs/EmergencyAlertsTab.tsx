import React, { useState } from 'react';
import {
  Siren,
  AlertTriangle,
  ShieldAlert,
  Send,
  CheckCircle2,
  Clock,
  Building,
  Smartphone,
  Mail,
  Layers,
  XCircle,
} from 'lucide-react';
import { EmergencyAlert } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { emergencyAlertService } from '../../../services/communication/emergencyAlertService';

interface EmergencyAlertsTabProps {
  session: UserSession;
  alerts: EmergencyAlert[];
  onRefresh: () => void;
  onOpenCreate: () => void;
}

export const EmergencyAlertsTab: React.FC<EmergencyAlertsTabProps> = ({
  session,
  alerts,
  onRefresh,
  onOpenCreate,
}) => {
  const [standDownAlertId, setStandDownAlertId] = useState<string | null>(null);
  const [standDownReason, setStandDownReason] = useState('');

  const activeAlerts = alerts.filter((a) => a.status === 'DISPATCHED');
  const pastAlerts = alerts.filter((a) => a.status !== 'DISPATCHED');

  const handleStandDown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!standDownAlertId || !standDownReason.trim()) return;

    emergencyAlertService.standDownAlert(standDownAlertId, standDownReason, session);
    setStandDownAlertId(null);
    setStandDownReason('');
    onRefresh();
  };

  const canBroadcast = session.role === 'principal' || session.role === 'school_admin';

  return (
    <div className="space-y-6">
      {/* Top Banner and Quick Dispatch CTA */}
      <div className="p-6 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white rounded-2xl shadow-lg border border-red-500/50 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
            <Siren className="w-8 h-8 text-white animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight">Institutional Emergency Center</h2>
            <p className="text-xs text-red-100 mt-1 max-w-xl leading-relaxed">
              Instantaneous multi-channel priority alerts. Immediate SMS, Push, In-App, and Email delivery overriding quiet hours and notification preferences.
            </p>
          </div>
        </div>

        {canBroadcast && (
          <button
            onClick={onOpenCreate}
            className="px-6 py-3 bg-white text-red-700 hover:bg-red-50 rounded-xl font-bold text-xs uppercase tracking-wider shadow-md transition-all shrink-0 flex items-center space-x-2"
          >
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span>Broadcast Emergency</span>
          </button>
        )}
      </div>

      {/* Active Siren Alerts Section */}
      {activeAlerts.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
            <h3 className="text-sm font-bold text-red-950 uppercase tracking-wider">
              Active Ongoing Emergencies ({activeAlerts.length})
            </h3>
          </div>

          {activeAlerts.map((alert) => (
            <div
              key={alert.id}
              className="p-5 bg-red-50 border-2 border-red-500 rounded-2xl shadow-md space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-md bg-red-600 text-white font-black tracking-wider uppercase">
                      {alert.severity}
                    </span>
                    <span className="font-mono font-bold text-red-800">{alert.alertNumber}</span>
                    <span className="text-red-300">•</span>
                    <span className="font-semibold text-red-900">{alert.category}</span>
                    <span className="text-red-300">•</span>
                    <span className="text-red-700">{alert.campusName}</span>
                  </div>

                  <h4 className="text-lg font-black text-red-950 pt-1 leading-snug">
                    {alert.title}
                  </h4>
                  <p className="text-xs text-red-900 leading-relaxed font-medium">
                    {alert.message}
                  </p>
                </div>

                {canBroadcast && (
                  <button
                    onClick={() => setStandDownAlertId(alert.id)}
                    className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg text-xs font-bold shrink-0 transition-colors shadow-xs"
                  >
                    Authorize Stand-Down
                  </button>
                )}
              </div>

              {/* Delivery Stats Grid */}
              <div className="pt-3 border-t border-red-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 bg-white/80 rounded-xl border border-red-100 flex items-center space-x-2">
                  <Smartphone className="w-4 h-4 text-red-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-red-700 uppercase font-bold block">SMS Delivered</span>
                    <span className="font-bold text-slate-900">{alert.deliveryStats.dispatchedSms}</span>
                  </div>
                </div>

                <div className="p-2.5 bg-white/80 rounded-xl border border-red-100 flex items-center space-x-2">
                  <Siren className="w-4 h-4 text-red-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-red-700 uppercase font-bold block">Push Transmitted</span>
                    <span className="font-bold text-slate-900">{alert.deliveryStats.dispatchedPush}</span>
                  </div>
                </div>

                <div className="p-2.5 bg-white/80 rounded-xl border border-red-100 flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-red-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-red-700 uppercase font-bold block">Email Digest</span>
                    <span className="font-bold text-slate-900">{alert.deliveryStats.dispatchedEmail}</span>
                  </div>
                </div>

                <div className="p-2.5 bg-white/80 rounded-xl border border-red-100 flex items-center space-x-2">
                  <Layers className="w-4 h-4 text-red-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-red-700 uppercase font-bold block">In-App Banner</span>
                    <span className="font-bold text-slate-900">{alert.deliveryStats.dispatchedInApp}</span>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-red-800/80 flex items-center justify-between">
                <span>Authorized by <strong>{alert.authorizedBy}</strong> at {new Date(alert.dispatchedAt).toLocaleTimeString()}</span>
                <span>Total targeted recipients: {alert.deliveryStats.totalTargeted}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stand Down Modal */}
      {standDownAlertId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Authorize Emergency Stand-Down</h3>
            <p className="text-xs text-slate-600">
              Standing down will deactivate the red alert siren and notify community members that conditions are resolved.
            </p>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Reason for Stand-Down *</label>
              <textarea
                rows={3}
                value={standDownReason}
                onChange={(e) => setStandDownReason(e.target.value)}
                placeholder="e.g. Weather warning lifted. Structural safety inspects cleared all campus wings."
                className="w-full p-2.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-red-500"
                required
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setStandDownAlertId(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStandDown}
                disabled={!standDownReason.trim()}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
              >
                Confirm Stand-Down
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Historical Alerts Archive */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Emergency Broadcast Log & History</h3>

        {pastAlerts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No historical emergency broadcasts recorded.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pastAlerts.map((a) => (
              <div key={a.id} className="py-4 space-y-2 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-slate-600">{a.alertNumber}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                      {a.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-semibold text-[10px]">
                      {a.status}
                    </span>
                  </div>
                  <span className="text-slate-400 text-[11px]">{new Date(a.createdAt).toLocaleDateString()}</span>
                </div>

                <h4 className="text-sm font-bold text-slate-800">{a.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{a.message}</p>

                {a.standDownReason && (
                  <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 text-xs text-emerald-900">
                    <span className="font-semibold">Stand-down note ({a.standDownBy}):</span> {a.standDownReason}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - HR Alert Center Tab
 * Unified triage inbox for documents, compliance defects, performance deadlines, and attendance flags.
 */

import React, { useState, useEffect } from 'react';
import { HRAlertItem } from '../../../types/hrIntelligence';
import { hrAnalyticsService } from '../../../services/hr/hrAnalyticsService';
import {
  AlertTriangle,
  AlertCircle,
  Clock,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  FileText,
  Calendar,
  Eye,
  Check,
} from 'lucide-react';

export const HrAlertCenterTab: React.FC = () => {
  const [alerts, setAlerts] = useState<HRAlertItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [includeDismissed, setIncludeDismissed] = useState(false);

  const loadData = () => {
    setAlerts(
      hrAnalyticsService.getAlerts({
        category: selectedCategory,
        includeDismissed,
      })
    );
  };

  useEffect(() => {
    loadData();
    const unsub = hrAnalyticsService.subscribe(loadData);
    return unsub;
  }, [selectedCategory, includeDismissed]);

  const handleDismiss = (id: string) => {
    hrAnalyticsService.dismissAlert(id);
    loadData();
  };

  return (
    <div id="hr_alert_center_tab" className="space-y-6">
      {/* Category filter & Toggles */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'DOCUMENTS', 'COMPLIANCE', 'PERFORMANCE', 'TRAINING', 'ATTENDANCE'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-stone-600">
          <input
            type="checkbox"
            id="chk_dismissed"
            checked={includeDismissed}
            onChange={(e) => setIncludeDismissed(e.target.checked)}
            className="rounded-sm text-emerald-600 focus:ring-emerald-500"
          />
          <label htmlFor="chk_dismissed">Include Acknowledged Alerts</label>
        </div>
      </div>

      {/* Alerts Feed */}
      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-stone-200 text-center text-stone-400">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-stone-700">No active alerts</p>
            <p className="text-xs text-stone-400 mt-0.5">All staff documentation and compliance items are up to date.</p>
          </div>
        ) : (
          alerts.map((alert) => {
            let severityBg = 'bg-stone-50 border-stone-200';
            let icon = <AlertCircle className="w-5 h-5 text-stone-500" />;

            if (alert.severity === 'CRITICAL') {
              severityBg = 'bg-rose-50/50 border-rose-200';
              icon = <XCircle className="w-5 h-5 text-rose-600" />;
            } else if (alert.severity === 'URGENT') {
              severityBg = 'bg-amber-50/50 border-amber-200';
              icon = <AlertTriangle className="w-5 h-5 text-amber-600" />;
            } else if (alert.severity === 'WARNING') {
              severityBg = 'bg-yellow-50/50 border-yellow-200';
              icon = <Clock className="w-5 h-5 text-yellow-600" />;
            } else if (alert.severity === 'EXPIRED') {
              severityBg = 'bg-rose-100/60 border-rose-300';
              icon = <ShieldAlert className="w-5 h-5 text-rose-700" />;
            }

            return (
              <div
                key={alert.id}
                className={`p-4 rounded-xl border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all ${severityBg} ${
                  alert.isDismissed ? 'opacity-60' : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5">{icon}</div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-stone-700 uppercase tracking-wider border border-stone-200">
                        {alert.category}
                      </span>
                      <span className="text-[10px] font-bold text-stone-500 font-mono">
                        {new Date(alert.createdAt).toLocaleDateString()}
                      </span>
                      {alert.isDismissed && (
                        <span className="text-[10px] px-2 py-0.5 bg-stone-200 text-stone-700 rounded-full font-medium">
                          Dismissed
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-stone-900 mt-1">{alert.title}</h4>
                    <p className="text-xs text-stone-600 mt-0.5">{alert.message}</p>
                    {alert.targetEmployeeName && (
                      <p className="text-[11px] text-stone-500 mt-1 font-medium">
                        Staff: {alert.targetEmployeeName}
                      </p>
                    )}
                  </div>
                </div>

                {!alert.isDismissed && (
                  <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDismiss(alert.id)}
                      className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-lg text-xs font-semibold shadow-2xs flex items-center gap-1.5 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Acknowledge</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - Homework Alert Center & Monitoring View (Phase 9C)
 * Real-time operational alert console detecting missing rate spikes, low submission cohorts,
 * and teacher grading backlogs with configurable thresholds.
 */

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Filter,
  RefreshCw,
  Sliders,
  XCircle,
  ArrowRight,
  ShieldAlert,
  Info,
  Check,
  Eye,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  HomeworkAlert,
  HomeworkAlertRule,
  HomeworkAlertSeverity,
  HomeworkAlertStatus,
} from '../../types/homeworkAnalytics';
import { homeworkAlertService } from '../../services/homework/homeworkAlertService';
import { authService } from '../../services/auth/authService';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface HomeworkAlertCenterViewProps {
  onNavigateTab?: (tab: string) => void;
}

export const HomeworkAlertCenterView: React.FC<HomeworkAlertCenterViewProps> = ({ onNavigateTab }) => {
  const [session, setSession] = useState(authService.getSession());
  const [activeTab, setActiveTab] = useState<'alerts' | 'rules'>('alerts');
  const [statusFilter, setStatusFilter] = useState<HomeworkAlertStatus | 'all'>('active');
  const [severityFilter, setSeverityFilter] = useState<HomeworkAlertSeverity | 'all'>('all');

  const [alerts, setAlerts] = useState<HomeworkAlert[]>(() => homeworkAlertService.getAlerts());
  const [rules, setRules] = useState<HomeworkAlertRule[]>(() => homeworkAlertService.getRules());
  const [isScanning, setIsScanning] = useState(false);

  // Edit Rule Modal State
  const [editingRule, setEditingRule] = useState<HomeworkAlertRule | null>(null);

  const reloadData = () => {
    setAlerts(
      homeworkAlertService.getAlerts({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        severity: severityFilter !== 'all' ? severityFilter : undefined,
      })
    );
    setRules(homeworkAlertService.getRules());
  };

  useEffect(() => {
    const unsub = homeworkAlertService.subscribe(() => {
      reloadData();
    });
    return unsub;
  }, [statusFilter, severityFilter]);

  const handleScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      homeworkAlertService.refreshAlerts(session);
      setIsScanning(false);
    }, 400);
  };

  const handleAcknowledge = (id: string) => {
    homeworkAlertService.acknowledgeAlert(id, session);
  };

  const handleResolve = (id: string) => {
    homeworkAlertService.resolveAlert(id, session);
  };

  const handleDismiss = (id: string) => {
    homeworkAlertService.dismissAlert(id, session);
  };

  const handleToggleRule = (rule: HomeworkAlertRule) => {
    homeworkAlertService.updateRule(rule.id, { enabled: !rule.enabled }, session);
  };

  // Metrics
  const activeCount = alerts.filter((a) => a.status === 'active').length;
  const highCount = alerts.filter((a) => a.severity === 'high' && a.status === 'active').length;
  const warningCount = alerts.filter((a) => a.severity === 'warning' && a.status === 'active').length;
  const infoCount = alerts.filter((a) => a.severity === 'info' && a.status === 'active').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-rose-600" />
            Homework Alert & Monitoring Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automated intelligence surveillance for missing coursework spikes, class non-completion, and faculty grading bottlenecks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleScan}
            disabled={isScanning}
            leftIcon={<RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />}
          >
            Run Alert Scan
          </Button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">Active Alerts</span>
            <Bell className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{activeCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Requiring administrative attention</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">High Severity</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-600 mt-2">{highCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Critical missing / overdue spikes</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">Warnings</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-2">{warningCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Grading backlogs & low completion</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">Active Rules</span>
            <Sliders className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2">
            {rules.filter((r) => r.enabled).length} / {rules.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Automated surveillance triggers</div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'alerts'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Active & Past Alerts ({alerts.length})
          </button>
          <button
            onClick={() => setActiveTab('rules')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'rules'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Threshold Rules & Triggers ({rules.length})
          </button>
        </div>

        {activeTab === 'alerts' && (
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="text-xs bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium text-slate-700"
            >
              <option value="all">All Severities</option>
              <option value="high">High Severity</option>
              <option value="warning">Warning</option>
              <option value="info">Info</option>
            </select>
          </div>
        )}
      </div>

      {activeTab === 'alerts' ? (
        /* Alerts List */
        <div className="space-y-3">
          {alerts.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">All Operational Parameters Normal</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No active anomalies or threshold breaches detected. Coursework submission rates and grading workflows are within configured target parameters.
              </p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-5 rounded-2xl border transition-all ${
                  alert.severity === 'high'
                    ? 'bg-rose-50/40 border-rose-200'
                    : alert.severity === 'warning'
                    ? 'bg-amber-50/40 border-amber-200'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={
                          alert.severity === 'high'
                            ? 'danger'
                            : alert.severity === 'warning'
                            ? 'warning'
                            : 'neutral'
                        }
                        className="uppercase font-black text-[10px]"
                      >
                        {alert.severity}
                      </Badge>

                      <Badge variant="outline" className="text-[10px] capitalize">
                        Status: {alert.status}
                      </Badge>

                      <span className="text-[11px] font-semibold text-slate-400">
                        {new Date(alert.detectedAt).toLocaleDateString()} at{' '}
                        {new Date(alert.detectedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">{alert.title}</h3>
                    <p className="text-xs text-slate-600 max-w-2xl">{alert.message}</p>

                    {alert.suggestedAction && (
                      <div className="text-[11px] text-slate-700 bg-white/80 p-2 rounded-xl border border-slate-200/60 inline-flex items-center gap-1.5 mt-1">
                        <Info className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span><strong>Recommended Remediation:</strong> {alert.suggestedAction}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {alert.actionTab && onNavigateTab && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onNavigateTab(alert.actionTab!)}
                        rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                      >
                        Remediate
                      </Button>
                    )}

                    {alert.status === 'active' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleAcknowledge(alert.id)}
                      >
                        Acknowledge
                      </Button>
                    )}

                    {alert.status !== 'resolved' && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleResolve(alert.id)}
                        leftIcon={<Check className="w-3.5 h-3.5" />}
                      >
                        Resolve
                      </Button>
                    )}

                    {alert.status !== 'dismissed' && (
                      <button
                        onClick={() => handleDismiss(alert.id)}
                        className="p-2 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                        title="Dismiss Alert"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Rules Configurator */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule) => (
            <Card key={rule.id} className="bg-white border-slate-200">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{rule.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{rule.description}</p>
                  </div>
                  <Badge
                    variant={rule.severity === 'high' ? 'danger' : 'warning'}
                    className="uppercase text-[10px] font-bold"
                  >
                    {rule.severity}
                  </Badge>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Threshold Condition:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {rule.comparisonOperator.toUpperCase()} {rule.thresholdValue}
                    {rule.alertType.includes('rate') ? '%' : ' items'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-xs text-slate-500 font-medium">
                    Status: <strong className={rule.enabled ? 'text-emerald-600' : 'text-slate-400'}>{rule.enabled ? 'Active Surveillance' : 'Disabled'}</strong>
                  </span>

                  <button
                    onClick={() => handleToggleRule(rule)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      rule.enabled
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    {rule.enabled ? 'Disable Rule' : 'Enable Rule'}
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

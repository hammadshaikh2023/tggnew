import React, { useState, useEffect } from 'react';
import {
  Bell,
  BellRing,
  AlertTriangle,
  Mail,
  MessageSquare,
  Smartphone,
  CheckCircle2,
  Clock,
  Filter,
  Plus,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ShieldAlert,
  Send,
  X,
  Save,
  Check,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  AttendanceAlertRule,
  AttendanceAlertLogItem,
  AlertSeverity,
  AlertDeliveryChannel,
} from '../../types/attendanceAnalytics';
import { attendanceAlertService } from '../../services/attendance/attendanceAlertService';

interface AttendanceAlertsTabProps {
  session?: UserSession | null;
}

export const AttendanceAlertsTab: React.FC<AttendanceAlertsTabProps> = ({ session }) => {
  const [activeSubTab, setActiveSubTab] = useState<'rules' | 'logs'>('rules');
  const [rules, setRules] = useState<AttendanceAlertRule[]>([]);
  const [logs, setLogs] = useState<AttendanceAlertLogItem[]>([]);
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | 'all'>('all');
  const [searchLog, setSearchLog] = useState<string>('');

  // Edit / Create Rule Modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingRule, setEditingRule] = useState<AttendanceAlertRule | null>(null);
  const [ruleForm, setRuleForm] = useState<Partial<AttendanceAlertRule>>({
    name: '',
    description: '',
    ruleType: 'student_absent_today',
    thresholdValue: 1,
    scope: 'all',
    enabled: true,
    severity: 'info',
    channels: ['in_app', 'email'],
    cooldownHours: 24,
    recipientRoles: ['parent', 'teacher'],
    customMessageTemplate: 'Attendance notice for {studentName}.',
  });

  const refreshData = () => {
    setRules(attendanceAlertService.getRules());
    setLogs(
      attendanceAlertService.getLogs({
        severity: severityFilter,
        search: searchLog,
      })
    );
  };

  useEffect(() => {
    refreshData();
    const unsub = attendanceAlertService.subscribe(refreshData);
    return unsub;
  }, [severityFilter, searchLog]);

  const handleToggleRule = (id: string) => {
    attendanceAlertService.toggleRule(id);
  };

  const handleOpenEdit = (rule: AttendanceAlertRule) => {
    setEditingRule(rule);
    setRuleForm({ ...rule });
    setIsModalOpen(true);
  };

  const handleOpenCreate = () => {
    setEditingRule(null);
    setRuleForm({
      organizationId: 'org_the_great_garden',
      name: '',
      description: '',
      ruleType: 'student_absent_today',
      thresholdValue: 1,
      scope: 'all',
      enabled: true,
      severity: 'info',
      channels: ['in_app', 'email'],
      cooldownHours: 24,
      recipientRoles: ['parent', 'teacher'],
      customMessageTemplate: 'Notice: {studentName} attendance update.',
    });
    setIsModalOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRule) {
      attendanceAlertService.updateRule(editingRule.id, ruleForm);
    } else {
      attendanceAlertService.createRule(ruleForm as any);
    }
    setIsModalOpen(false);
  };

  const handleTriggerTestAlert = (rule: AttendanceAlertRule) => {
    attendanceAlertService.evaluateAndTriggerAlert({
      ruleType: rule.ruleType,
      campusId: 'campus_tgg_main',
      subjectType: 'student',
      subjectId: 'std_test_01',
      subjectName: 'Julian Sterling (Test Run)',
      context: {
        date: new Date().toISOString().split('T')[0],
        rate: 71.4,
        consecutiveDays: 3,
        checkInTime: '08:28 AM',
      },
    });
    setActiveSubTab('logs');
  };

  const getSeverityBadge = (sev: AlertSeverity) => {
    switch (sev) {
      case 'critical':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300">
            Critical
          </span>
        );
      case 'high':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300">
            High
          </span>
        );
      case 'warning':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
            Warning
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300">
            Info
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar & Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('rules')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSubTab === 'rules'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Alert Rules & Routing ({rules.length})
          </button>
          <button
            onClick={() => setActiveSubTab('logs')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSubTab === 'logs'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Delivery History & Logs ({logs.length})
          </button>
        </div>

        {activeSubTab === 'rules' && (
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Alert Rule</span>
          </button>
        )}

        {activeSubTab === 'logs' && (
          <div className="flex items-center gap-2">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical Only</option>
              <option value="high">High Only</option>
              <option value="warning">Warning Only</option>
              <option value="info">Info Only</option>
            </select>
          </div>
        )}
      </div>

      {/* Rules List View */}
      {activeSubTab === 'rules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className={`bg-white dark:bg-slate-900 rounded-3xl p-5 border transition-all ${
                rule.enabled
                  ? 'border-slate-200 dark:border-slate-800 shadow-sm'
                  : 'border-slate-200/60 dark:border-slate-800/60 opacity-60 bg-slate-50/50'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      {rule.name}
                    </h4>
                    {getSeverityBadge(rule.severity)}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{rule.description}</p>
                </div>
                <button
                  onClick={() => handleToggleRule(rule.id)}
                  className="text-slate-400 hover:text-emerald-600 transition-colors"
                >
                  {rule.enabled ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-400" />
                  )}
                </button>
              </div>

              {/* Channels & Recipient Badges */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Channels:</span>
                  {rule.channels.map((ch) => (
                    <span
                      key={ch}
                      className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[10px]"
                    >
                      {ch}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Cooldown:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 text-xs">
                    {rule.cooldownHours}h suppression
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Target: {rule.recipientRoles.join(', ')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleTriggerTestAlert(rule)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 transition-all"
                  >
                    <Send className="w-3 h-3" /> Test Alert
                  </button>
                  <button
                    onClick={() => handleOpenEdit(rule)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Logs / Audit Trail View */}
      {activeSubTab === 'logs' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BellRing className="w-5 h-5 text-emerald-600" />
              <span>Attendance Alert Dispatch Log & Deduplication Audit</span>
            </h3>
            <span className="text-xs text-slate-400">{logs.length} Recorded Alerts</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="pb-3">Timestamp</th>
                  <th className="pb-3">Severity</th>
                  <th className="pb-3">Subject / Student</th>
                  <th className="pb-3">Alert Title & Content</th>
                  <th className="pb-3">Recipient Role</th>
                  <th className="pb-3 text-center">Channels</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No alert notifications logged matching this criteria.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 text-slate-400 font-mono">
                        {new Date(log.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3">{getSeverityBadge(log.severity)}</td>
                      <td className="py-3 font-bold text-slate-900 dark:text-white">
                        {log.subjectName}
                      </td>
                      <td className="py-3 max-w-xs">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{log.title}</div>
                        <div className="text-[11px] text-slate-400 truncate">{log.message}</div>
                      </td>
                      <td className="py-3 capitalize text-slate-500">{log.recipientRole}</td>
                      <td className="py-3 text-center">
                        <span className="font-mono text-[10px] text-slate-500">
                          {log.channels.join(', ')}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-bold text-[11px]">
                          <Check className="w-3 h-3" /> Delivered
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit / Create Rule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                {editingRule ? 'Edit Alert Rule' : 'Create New Attendance Alert Rule'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRule} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Rule Name
                </label>
                <input
                  type="text"
                  required
                  value={ruleForm.name}
                  onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Severity Level
                  </label>
                  <select
                    value={ruleForm.severity}
                    onChange={(e) => setRuleForm({ ...ruleForm, severity: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cooldown Hours
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={ruleForm.cooldownHours}
                    onChange={(e) => setRuleForm({ ...ruleForm, cooldownHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={ruleForm.description}
                  onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm"
                >
                  Save Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

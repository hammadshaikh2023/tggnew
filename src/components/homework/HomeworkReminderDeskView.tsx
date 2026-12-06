/**
 * The Great Garden School OS - Homework Reminder & Notification Desk (Phase 9C)
 * Configurable reminder rules, multi-channel dispatch engine, audience segmentation,
 * cooldown enforcement, and idempotency deduplication logs.
 */

import React, { useState, useEffect } from 'react';
import {
  BellRing,
  Clock,
  Users,
  Send,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Smartphone,
  Mail,
  MessageSquare,
  ShieldCheck,
  RefreshCw,
  Info,
} from 'lucide-react';
import {
  HomeworkReminderRule,
  NotificationDeduplicationRecord,
  NotificationAudience,
  NotificationChannel,
} from '../../types/homeworkAnalytics';
import { homeworkReminderService } from '../../services/homework/homeworkReminderService';
import { authService } from '../../services/auth/authService';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export const HomeworkReminderDeskView: React.FC = () => {
  const [session, setSession] = useState(authService.getSession());
  const [rules, setRules] = useState<HomeworkReminderRule[]>(() => homeworkReminderService.getRules());
  const [dedupRecords, setDedupRecords] = useState<NotificationDeduplicationRecord[]>(() =>
    homeworkReminderService.getDedupRecords()
  );

  const [activeTab, setActiveTab] = useState<'rules' | 'audit_log'>('rules');
  const [evalResult, setEvalResult] = useState<{
    evaluatedCount: number;
    dispatchedCount: number;
    skippedCooldownCount: number;
  } | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  // New Rule Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleTiming, setNewRuleTiming] = useState('24 hours before due date');
  const [newRuleOffset, setNewRuleOffset] = useState(-1440);
  const [newRuleAudience, setNewRuleAudience] = useState<NotificationAudience[]>(['student', 'parent']);
  const [newRuleChannels, setNewRuleChannels] = useState<NotificationChannel[]>(['in_app', 'email']);
  const [newRuleCooldown, setNewRuleCooldown] = useState(12);
  const [newRuleTitle, setNewRuleTitle] = useState('Reminder: [Homework Title] Due Soon');
  const [newRuleMessage, setNewRuleMessage] = useState('Your assignment for [Subject] is due soon. Submit on time.');

  const reloadData = () => {
    setRules(homeworkReminderService.getRules());
    setDedupRecords(homeworkReminderService.getDedupRecords());
  };

  useEffect(() => {
    const unsub = homeworkReminderService.subscribe(() => {
      reloadData();
    });
    return unsub;
  }, []);

  const handleToggleRule = (id: string) => {
    homeworkReminderService.toggleRuleEnabled(id, session);
  };

  const handleDeleteRule = (id: string) => {
    if (confirm('Are you sure you want to delete this reminder rule?')) {
      homeworkReminderService.deleteRule(id, session);
    }
  };

  const handleTriggerEvaluation = () => {
    setIsEvaluating(true);
    setTimeout(() => {
      const res = homeworkReminderService.triggerReminderEvaluation(session);
      setEvalResult(res);
      setIsEvaluating(false);
      reloadData();
    }, 400);
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) return;

    homeworkReminderService.createRule(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: session?.campusId || 'campus_tgg_main',
        name: newRuleName.trim(),
        eventType: 'due_soon_24h',
        timingOffsetMinutes: Number(newRuleOffset),
        timingLabel: newRuleTiming,
        audience: newRuleAudience,
        channels: newRuleChannels,
        enabled: true,
        cooldownHours: Number(newRuleCooldown),
        priority: 'important',
        templateTitle: newRuleTitle,
        templateMessage: newRuleMessage,
      },
      session
    );

    setIsCreateModalOpen(false);
    setNewRuleName('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BellRing className="w-6 h-6 text-emerald-600" />
            Homework Reminder & Notification Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automated multi-channel dispatch rules (in-app, push, email, SMS, WhatsApp) with anti-spam cooldown and deduplication.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Rule
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleTriggerEvaluation}
            disabled={isEvaluating}
            leftIcon={<Send className={`w-4 h-4 ${isEvaluating ? 'animate-spin' : ''}`} />}
          >
            Evaluate & Dispatch Now
          </Button>
        </div>
      </div>

      {/* Execution Feedback Banner */}
      {evalResult && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between gap-4 animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <div className="text-xs font-bold text-emerald-950">
                Reminder Engine Evaluated {evalResult.evaluatedCount} Active Assignments
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">
                Dispatched <span className="font-bold">{evalResult.dispatchedCount}</span> new reminders &bull;{' '}
                <span className="font-bold">{evalResult.skippedCooldownCount}</span> skipped due to active cooldown.
              </div>
            </div>
          </div>
          <button
            onClick={() => setEvalResult(null)}
            className="text-xs font-bold text-emerald-800 hover:text-emerald-950 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('rules')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'rules'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Configured Reminder Rules ({rules.length})
          </button>
          <button
            onClick={() => setActiveTab('audit_log')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'audit_log'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Deduplication & Cooldown Log ({dedupRecords.length})
          </button>
        </div>
      </div>

      {activeTab === 'rules' ? (
        /* Rules Cards */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule) => (
            <Card key={rule.id} className="bg-white border-slate-200">
              <CardContent className="p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{rule.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {rule.timingLabel}
                      </span>
                    </div>
                  </div>

                  <Badge
                    variant={rule.priority === 'urgent' ? 'danger' : 'neutral'}
                    className="uppercase font-bold text-[10px]"
                  >
                    {rule.priority}
                  </Badge>
                </div>

                {/* Audience & Channels */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Target Audience</div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {rule.audience.map((a) => (
                        <Badge key={a} variant="outline" className="capitalize text-[10px]">
                          {a}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Channels</div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {rule.channels.map((c) => (
                        <span key={c} className="text-[10px] bg-slate-200/80 px-2 py-0.5 rounded-md font-semibold text-slate-700 capitalize">
                          {c.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Templates preview */}
                <div className="p-3 bg-slate-50/60 rounded-xl border border-dashed border-slate-200 text-xs space-y-1">
                  <div className="font-semibold text-slate-800">{rule.templateTitle}</div>
                  <div className="text-slate-500 text-[11px] leading-relaxed">{rule.templateMessage}</div>
                </div>

                {/* Footer Controls */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Cooldown: <strong>{rule.cooldownHours}h</strong></span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleRule(rule.id)}
                      className={`px-3 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                        rule.enabled
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {rule.enabled ? 'Disable' : 'Enable'}
                    </button>

                    <button
                      onClick={() => handleDeleteRule(rule.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                      title="Delete Rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* Deduplication Table */
        <Card className="bg-white border-slate-200">
          <CardHeader className="p-5 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Notification Idempotency & Cooldown Records
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Immutable ledger of sent notifications guaranteeing zero duplicate spam to students, parents, and teachers.
            </p>
          </CardHeader>
          <CardContent className="p-0">
            {dedupRecords.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                No notification records dispatched in this session yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Recipient ID</th>
                      <th className="p-3.5">Role</th>
                      <th className="p-3.5">Event</th>
                      <th className="p-3.5">Channel</th>
                      <th className="p-3.5">Sent Timestamp</th>
                      <th className="p-3.5">Cooldown Until</th>
                      <th className="p-3.5">Idempotency Key</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {dedupRecords.slice(0, 30).map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50">
                        <td className="p-3.5 font-bold text-slate-800 font-sans">{d.recipientId}</td>
                        <td className="p-3.5 font-sans capitalize">{d.recipientRole}</td>
                        <td className="p-3.5 font-sans font-semibold text-emerald-700">{d.eventType}</td>
                        <td className="p-3.5 font-sans capitalize">{d.channel}</td>
                        <td className="p-3.5 text-slate-500">{new Date(d.sentAt).toLocaleString()}</td>
                        <td className="p-3.5 text-amber-700">{new Date(d.cooldownExpiresAt).toLocaleString()}</td>
                        <td className="p-3.5 text-slate-400 truncate max-w-xs" title={d.idempotencyKey}>
                          {d.idempotencyKey}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create Rule Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                Create Automated Reminder Rule
              </h2>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateRule} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Rule Name</label>
                <Input
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="e.g. 12-Hour Prior Deadline Notice"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Timing Description</label>
                  <Input
                    value={newRuleTiming}
                    onChange={(e) => setNewRuleTiming(e.target.value)}
                    placeholder="e.g. 12 hours before due date"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cooldown (Hours)</label>
                  <Input
                    type="number"
                    value={newRuleCooldown}
                    onChange={(e) => setNewRuleCooldown(Number(e.target.value))}
                    min={1}
                    max={72}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Template Title</label>
                <Input
                  value={newRuleTitle}
                  onChange={(e) => setNewRuleTitle(e.target.value)}
                  placeholder="Notification Subject"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Template Message</label>
                <textarea
                  value={newRuleMessage}
                  onChange={(e) => setNewRuleMessage(e.target.value)}
                  className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-emerald-500"
                  rows={3}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Rule
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

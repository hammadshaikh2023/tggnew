/**
 * The Great Garden School OS - Admissions Communication Automation & Template Center
 * Phase 16D: Configurable automated messages, multi-channel templates, safe variable substitution & deduplication audit log.
 */

import React, { useState } from 'react';
import {
  MessageSquare,
  Mail,
  Smartphone,
  Bell,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCcw,
  Search,
  Filter,
  Eye,
  Settings,
  Layers,
  Sparkles,
  X,
  FileText,
  Clock,
  Send,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  AdmissionCommunicationRule,
  AdmissionCommunicationTemplate,
  CommunicationExecutionRecord,
  CommunicationChannelType,
  CommunicationTemplateCategory,
} from '../../../types/admissionsIntelligence';
import { admissionCommunicationAutomationService } from '../../../services/admissions/admissionCommunicationAutomationService';
import { admissionCommunicationTemplateService } from '../../../services/admissions/admissionCommunicationTemplateService';

interface AdmissionsCommunicationCenterProps {
  session: UserSession | null;
}

export const AdmissionsCommunicationCenter: React.FC<AdmissionsCommunicationCenterProps> = ({ session }) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const [subTab, setSubTab] = useState<'rules' | 'templates' | 'executions'>('rules');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Preview Modal
  const [previewTemplate, setPreviewTemplate] = useState<AdmissionCommunicationTemplate | null>(null);
  const [testRule, setTestRule] = useState<AdmissionCommunicationRule | null>(null);
  const [testResult, setTestResult] = useState<any | null>(null);

  const rules = admissionCommunicationAutomationService.getRules({ organizationId: orgId });
  const templates = admissionCommunicationTemplateService.getTemplates({ organizationId: orgId });
  const executions = admissionCommunicationAutomationService.getExecutions({ organizationId: orgId });

  const handleToggleRule = (ruleId: string) => {
    admissionCommunicationAutomationService.toggleRuleActive(ruleId, session);
    setRefreshKey((p) => p + 1);
  };

  const handleRetryExecution = (execId: string) => {
    admissionCommunicationAutomationService.retryExecution(execId, session);
    setRefreshKey((p) => p + 1);
  };

  const handleRunTestDispatch = (rule: AdmissionCommunicationRule) => {
    const sampleContext = {
      organizationId: orgId,
      campusId: 'campus_tgg_main',
      recipientType: 'APPLICANT_GUARDIAN' as const,
      recipientId: 'grd_test_01',
      recipientName: 'Sarah Jenkins',
      recipientAddress: 'sarah.jenkins@example.com',
      variables: {
        parentName: 'Sarah Jenkins',
        applicantName: 'Zara Ahmed',
        applicationNumber: 'APP-2027-0012',
        admissionCycle: 'Academic Year 2027–2028 Main Intake',
        campusName: 'Main Campus',
        offering: 'Grade 1 - Main Campus',
        offerExpiryDate: 'October 15, 2026',
        interviewDate: 'September 28, 2026 at 10:00 AM',
        assessmentDate: 'September 26, 2026 at 09:00 AM',
        onboardingLink: 'https://portal.thegreatgarden.edu/onboard/APP-2027-0012',
      },
      applicationId: 'app_seed_002',
      applicantNumber: 'APP-2027-0012',
    };

    const dispatched = admissionCommunicationAutomationService.triggerEvent(
      rule.triggerEvent,
      sampleContext,
      session
    );

    setTestResult({
      count: dispatched.length,
      item: dispatched[0] || null,
    });
    setRefreshKey((p) => p + 1);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Phase 16D Automation
              </span>
              <span className="text-xs text-slate-300">Operational Admissions Messaging</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight mt-1 text-white">
              Admissions Communication Automation Center
            </h1>
            <p className="text-sm text-slate-300 mt-0.5">
              Automated trigger rules, customizable multi-channel templates, idempotent deduplication, and execution logs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-mono text-indigo-300">
              {rules.filter((r) => r.isActive).length} Active Rules
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-mono text-emerald-300">
              {executions.length} Dispatches Logged
            </span>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex items-center gap-2 mt-6 pt-5 border-t border-slate-800">
          <button
            onClick={() => setSubTab('rules')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              subTab === 'rules'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Automation Trigger Rules ({rules.length})
          </button>
          <button
            onClick={() => setSubTab('templates')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              subTab === 'templates'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Communication Templates ({templates.length})
          </button>
          <button
            onClick={() => setSubTab('executions')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              subTab === 'executions'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Execution & Delivery Audit Log ({executions.length})
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: AUTOMATION TRIGGER RULES */}
      {subTab === 'rules' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Automated triggers execute idempotently with deterministic deduplication keys.
            </span>
            <span className="text-xs text-slate-500">
              Quiet periods and repeat caps enforced automatically.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rules.map((rule) => {
              const tmpl = templates.find((t) => t.id === rule.templateId);
              return (
                <div
                  key={rule.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-[10px] font-bold font-mono text-indigo-600 uppercase bg-indigo-50 px-2 py-0.5 rounded-md">
                          {rule.triggerEvent}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 mt-1">{rule.name}</h3>
                      </div>

                      <button
                        onClick={() => handleToggleRule(rule.id)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border transition ${
                          rule.isActive
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-slate-100 text-slate-500 border-slate-300'
                        }`}
                      >
                        {rule.isActive ? 'Active' : 'Paused'}
                      </button>
                    </div>

                    <p className="text-xs text-slate-600 mb-3">{rule.description}</p>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Channel:</span>
                        <span className="font-semibold text-slate-800 uppercase font-mono">
                          {rule.channel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Delay:</span>
                        <span className="font-semibold text-slate-800">
                          {rule.delayHours === 0 ? 'Immediate dispatch' : `${rule.delayHours} Hours delay`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Linked Template:</span>
                        <span className="font-semibold text-indigo-700 truncate max-w-[180px]">
                          {rule.templateName}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => tmpl && setPreviewTemplate(tmpl)}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview Message</span>
                    </button>

                    <button
                      onClick={() => handleRunTestDispatch(rule)}
                      className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1 transition"
                      title="Trigger dry-run test dispatch"
                    >
                      <Send className="w-3 h-3 text-indigo-600" />
                      <span>Test Dispatch</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: COMMUNICATION TEMPLATES */}
      {subTab === 'templates' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((tmpl) => (
              <div
                key={tmpl.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 block">
                        {tmpl.code} &bull; {tmpl.category}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">{tmpl.name}</h3>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                      System Default
                    </span>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 mt-2 mb-3">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Subject</span>
                    <p className="text-xs font-medium text-slate-800 mt-0.5">{tmpl.subjectTemplate}</p>
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 mb-3">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Body Preview</span>
                    <p className="text-xs text-slate-600 whitespace-pre-line line-clamp-3 mt-0.5">
                      {tmpl.bodyTemplate}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-2">
                    {tmpl.allowedVariables.map((v) => (
                      <span
                        key={v}
                        className="px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-mono font-medium"
                      >
                        {`{{${v}}}`}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Channels: {tmpl.supportedChannels.join(', ')}
                  </span>
                  <button
                    onClick={() => setPreviewTemplate(tmpl)}
                    className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Render Preview</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: DISPATCH & EXECUTION AUDIT LOG */}
      {subTab === 'executions' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Communication Automation Delivery Ledger
            </h2>
            <span className="text-xs text-slate-500">
              Total Recorded Dispatches: <strong>{executions.length}</strong>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase tracking-wider text-[10px] text-slate-500">
                <tr>
                  <th className="py-3 px-4">Recipient</th>
                  <th className="py-3 px-3">Subject & Channel</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Deduplication Key</th>
                  <th className="py-3 px-3">Dispatched At</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {executions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No automated communication dispatches logged yet.
                    </td>
                  </tr>
                ) : (
                  executions.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{e.recipientName}</span>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {e.recipientAddress}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-800 block truncate max-w-xs">
                          {e.subject}
                        </span>
                        <span className="text-[10px] font-mono text-indigo-600 block uppercase">
                          {e.channel} &bull; {e.ruleName || 'Manual Dispatch'}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                          {e.status}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="text-[10px] font-mono text-slate-500 block truncate max-w-[180px]">
                          {e.deduplicationKey}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                        {new Date(e.sentAt || e.createdAt).toLocaleString()}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleRetryExecution(e.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition"
                          title="Re-verify or re-dispatch"
                        >
                          Retry
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Render Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-indigo-600 font-bold uppercase">
                  {previewTemplate.code}
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Live Rendered Message Preview
                </h2>
              </div>
              <button onClick={() => setPreviewTemplate(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">
                  Sample Rendered Subject
                </span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">
                  {admissionCommunicationTemplateService.render(previewTemplate.id, {
                    parentName: 'Sarah Jenkins',
                    applicantName: 'Zara Ahmed',
                    applicationNumber: 'APP-2027-0012',
                    admissionCycle: 'Academic Year 2027–2028 Main Intake',
                    campusName: 'Main Campus',
                    offering: 'Grade 1 - Main Campus',
                    offerExpiryDate: 'October 15, 2026',
                    interviewDate: 'September 28, 2026 at 10:00 AM',
                    assessmentDate: 'September 26, 2026 at 09:00 AM',
                    onboardingLink: 'https://portal.thegreatgarden.edu/onboard/APP-2027-0012',
                  }).subject}
                </p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-inner">
                <span className="text-[10px] font-bold text-slate-400 block uppercase mb-2">
                  Rendered Body Text
                </span>
                <div className="text-slate-700 leading-relaxed whitespace-pre-line text-xs font-sans">
                  {admissionCommunicationTemplateService.render(previewTemplate.id, {
                    parentName: 'Sarah Jenkins',
                    applicantName: 'Zara Ahmed',
                    applicationNumber: 'APP-2027-0012',
                    admissionCycle: 'Academic Year 2027–2028 Main Intake',
                    campusName: 'Main Campus',
                    offering: 'Grade 1 - Main Campus',
                    offerExpiryDate: 'October 15, 2026',
                    interviewDate: 'September 28, 2026 at 10:00 AM',
                    assessmentDate: 'September 26, 2026 at 09:00 AM',
                    onboardingLink: 'https://portal.thegreatgarden.edu/onboard/APP-2027-0012',
                  }).body}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setPreviewTemplate(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 text-xs transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Test Result Toast / Banner */}
      {testResult && (
        <div className="fixed bottom-6 right-6 z-50 p-4 bg-slate-900 text-white rounded-2xl shadow-2xl border border-indigo-500 max-w-sm flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <strong className="text-white block font-bold">Idempotent Test Dispatched!</strong>
            <p className="text-slate-300 mt-0.5">
              Dispatched <strong>{testResult.count}</strong> test notification(s). Deduplication key verified.
            </p>
            <button
              onClick={() => setTestResult(null)}
              className="text-[10px] font-bold text-indigo-400 hover:text-indigo-200 mt-2 block"
            >
              Dismiss Notification
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

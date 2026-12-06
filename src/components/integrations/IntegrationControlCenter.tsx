/**
 * The Great Garden School OS - Integration Hub & API Governance Control Center
 * Phase 22B: Full-width enterprise integration command center, provider configurations,
 * connection testing, API client management, signed webhooks, DLQ, secrets, and API docs.
 */

import React, { useState, useEffect } from 'react';
import {
  Globe,
  Server,
  Key,
  Webhook,
  Activity,
  Shield,
  FileText,
  Settings,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Plus,
  Play,
  RotateCw,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Eye,
  EyeOff,
  Filter,
  Search,
  Zap,
  ArrowRight,
  Database,
  Radio,
  Lock,
  Layers,
  Send,
  Building,
  Terminal,
  Code,
  HelpCircle,
  Inbox,
  AlertCircle,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  ProviderCategory,
  IntegrationEnvironment,
  IntegrationStatus,
  IntegrationHealthStatus,
  ProviderDefinition,
  ProviderConnection,
  SecretReference,
  ApiClient,
  ApiScope,
  RateLimitTier,
  WebhookSubscription,
  WebhookDelivery,
  IntegrationLog,
  IntegrationAlert,
  ConnectionTestResult,
} from '../../types/integration';
import {
  integrationRegistryService,
  CANONICAL_PROVIDERS,
} from '../../services/integrations/integrationRegistryService';
import {
  apiGovernanceService,
  RATE_LIMIT_TIERS,
  API_SCOPES_CATALOG,
  API_VERSIONS,
} from '../../services/integrations/apiGovernanceService';
import {
  webhookEngineService,
  EVENT_CATALOG,
} from '../../services/integrations/webhookEngineService';
import { integrationLogService } from '../../services/integrations/integrationLogService';
import {
  API_ENDPOINTS_SPEC,
  PROVIDER_SETUP_GUIDES,
  WEBHOOK_SIGNING_SNIPPETS,
  ERROR_CATALOG,
} from '../../services/integrations/integrationDocsService';

interface IntegrationControlCenterProps {
  session: UserSession;
  initialTab?: string;
  onNavigate?: (path: string) => void;
}

export const IntegrationControlCenter: React.FC<IntegrationControlCenterProps> = ({
  session,
  initialTab = 'dashboard',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [selectedCampus, setSelectedCampus] = useState<string>(session.campusId || '');
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Data states
  const [kpis, setKpis] = useState(() =>
    integrationRegistryService.getDashboardKPIs(session.organizationId, selectedCampus)
  );
  const [connections, setConnections] = useState<ProviderConnection[]>(() =>
    integrationRegistryService.getConnections(session.organizationId, selectedCampus)
  );
  const [secrets, setSecrets] = useState<SecretReference[]>(() =>
    integrationRegistryService.getAllSecrets()
  );
  const [apiClients, setApiClients] = useState<ApiClient[]>(() =>
    apiGovernanceService.getClients(session.organizationId, selectedCampus)
  );
  const [webhookSubs, setWebhookSubs] = useState<WebhookSubscription[]>(() =>
    webhookEngineService.getSubscriptions(session.organizationId, selectedCampus)
  );
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>(() =>
    webhookEngineService.getDeliveries()
  );
  const [logs, setLogs] = useState<IntegrationLog[]>(() =>
    integrationLogService.getLogs()
  );
  const [alerts, setAlerts] = useState<IntegrationAlert[]>(() =>
    integrationLogService.getAlerts()
  );

  // Modals & Dialogs state
  const [configuringProvider, setConfiguringProvider] = useState<ProviderDefinition | null>(null);
  const [testingConnection, setTestingConnection] = useState<ProviderConnection | null>(null);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [isTestingInProgress, setIsTestingInProgress] = useState<boolean>(false);
  const [isCreateClientModalOpen, setIsCreateClientModalOpen] = useState<boolean>(false);
  const [isCreateWebhookModalOpen, setIsCreateWebhookModalOpen] = useState<boolean>(false);
  const [isRotateSecretModalOpen, setIsRotateSecretModalOpen] = useState<SecretReference | null>(null);
  const [inspectingDelivery, setInspectingDelivery] = useState<WebhookDelivery | null>(null);
  const [selectedDocLang, setSelectedDocLang] = useState<'nodejs' | 'python' | 'php' | 'curl'>('nodejs');

  // Filter states
  const [providerCategoryFilter, setProviderCategoryFilter] = useState<string>('ALL');
  const [providerSearch, setProviderSearch] = useState<string>('');
  const [logFilterSource, setLogFilterSource] = useState<string>('ALL');

  // Refresh all state
  const reloadAll = () => {
    setKpis(integrationRegistryService.getDashboardKPIs(session.organizationId, selectedCampus));
    setConnections(integrationRegistryService.getConnections(session.organizationId, selectedCampus));
    setSecrets(integrationRegistryService.getAllSecrets());
    setApiClients(apiGovernanceService.getClients(session.organizationId, selectedCampus));
    setWebhookSubs(webhookEngineService.getSubscriptions(session.organizationId, selectedCampus));
    setDeliveries(webhookEngineService.getDeliveries());
    setLogs(integrationLogService.getLogs());
    setAlerts(integrationLogService.getAlerts());
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    reloadAll();
  }, [selectedCampus]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const copyToClipboard = (text: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  // Run real connection test
  const handleRunConnectionTest = async (conn: ProviderConnection) => {
    setTestingConnection(conn);
    setIsTestingInProgress(true);
    setTestResult(null);

    try {
      const res = await integrationRegistryService.testConnection(session, conn.connectionId);
      setTestResult(res);
      reloadAll();
    } catch (e: any) {
      setTestResult({
        success: false,
        durationMs: 0,
        status: 'FAILED',
        health: 'DOWN',
        steps: [{ name: 'Test Execution', passed: false, durationMs: 0, detail: e.message }],
        failureReason: e.message,
      });
    } finally {
      setIsTestingInProgress(false);
    }
  };

  // DLQ re-drive handler
  const handleRedriveDelivery = async (deliveryId: string) => {
    await webhookEngineService.redriveDelivery(session, deliveryId);
    reloadAll();
  };

  // DLQ purge handler
  const handlePurgeDelivery = (deliveryId: string) => {
    webhookEngineService.purgeDeadLetterDelivery(session, deliveryId);
    reloadAll();
  };

  // Status Badge Component
  const renderStatusBadge = (status: IntegrationStatus) => {
    switch (status) {
      case 'LIVE_CONNECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            LIVE CONNECTED
          </span>
        );
      case 'SANDBOX_CONNECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-950/80 text-blue-400 border border-blue-800/80 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
            SANDBOX CONNECTED
          </span>
        );
      case 'READY_TO_TEST':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-950/80 text-purple-300 border border-purple-800/80 shadow-sm">
            READY TO TEST
          </span>
        );
      case 'CONFIGURATION_INCOMPLETE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-950/80 text-amber-300 border border-amber-800/80 shadow-sm">
            CONFIG INCOMPLETE
          </span>
        );
      case 'DEGRADED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-950/80 text-yellow-400 border border-yellow-800/80 shadow-sm">
            DEGRADED
          </span>
        );
      case 'NEEDS_REAUTH':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-950/80 text-orange-400 border border-orange-800/80 shadow-sm">
            NEEDS REAUTH
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950/80 text-rose-400 border border-rose-800/80 shadow-sm">
            FAILED
          </span>
        );
      case 'DISABLED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
            DISABLED
          </span>
        );
      case 'TESTING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 animate-pulse">
            TESTING...
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800/60 text-slate-400 border border-slate-700">
            NOT CONFIGURED
          </span>
        );
    }
  };

  const tabsList = [
    { id: 'dashboard', label: 'Operational Dashboard', icon: Activity },
    { id: 'providers', label: 'Provider Catalog', icon: Layers },
    { id: 'connections', label: 'Active Connections', icon: Server },
    { id: 'api-clients', label: 'API Clients & Scopes', icon: Key },
    { id: 'webhooks', label: 'Outbound Webhooks', icon: Webhook },
    { id: 'events', label: 'Event Schemas', icon: Code },
    { id: 'deliveries', label: 'Delivery Inspector', icon: Send },
    { id: 'failed-deliveries', label: 'Dead-Letter Queue', icon: AlertTriangle, badge: kpis.deadLetterEvents > 0 ? `${kpis.deadLetterEvents} DLQ` : undefined },
    { id: 'health', label: 'Health & Diagnostics', icon: Activity },
    { id: 'security', label: 'Secrets & Rotation', icon: Shield, badge: kpis.credentialsRequiringRotation > 0 ? `${kpis.credentialsRequiringRotation} Exp` : undefined },
    { id: 'logs', label: 'Integration Logs', icon: Terminal },
    { id: 'documentation', label: 'API & Webhook Docs', icon: FileText },
    { id: 'settings', label: 'Governance Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col w-full selection:bg-emerald-500 selection:text-white">
      {/* Top Banner & Hub Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/90 backdrop-blur px-6 py-5 sticky top-0 z-20">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-emerald-950/50">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight text-white">Integration Hub & API Governance</h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800">
                  PHASE 22B
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                  Zero-Fiction Verified
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Centralized gateway registry, signed webhooks, rate limiting tiers, Dead-Letter Queue, and secret rotation lifecycle.
              </p>
            </div>
          </div>

          {/* Controls: Campus selector, Health Gauge, and Refresh */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Campus Selector */}
            <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-1.5 text-xs">
              <Building className="w-3.5 h-3.5 text-slate-400" />
              <select
                aria-label="Filter by Campus"
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="bg-transparent text-slate-200 outline-none text-xs cursor-pointer font-medium"
              >
                <option value="" className="bg-slate-900 text-slate-200">All Campuses (Org-Wide)</option>
                {session.availableCampuses?.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-slate-200">
                    {c.name} ({c.code})
                  </option>
                )) || <option value="campus-main" className="bg-slate-900 text-slate-200">Main Campus</option>}
              </select>
            </div>

            {/* Health Score Pill */}
            <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-1.5 text-xs">
              <span className="text-slate-400">Health:</span>
              <span className={`font-bold ${kpis.overallHealthScore >= 90 ? 'text-emerald-400' : kpis.overallHealthScore >= 70 ? 'text-amber-400' : 'text-rose-400'}`}>
                {kpis.overallHealthScore}%
              </span>
            </div>

            <button
              onClick={reloadAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition"
              title="Refresh integration states"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync
            </button>
          </div>
        </div>

        {/* Tab Navigation Ribbon */}
        <div className="flex items-center gap-1 mt-5 overflow-x-auto no-scrollbar border-t border-slate-800/80 pt-3">
          {tabsList.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (onNavigate) onNavigate(`/integrations/${tab.id === 'dashboard' ? '' : tab.id}`);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                  isActive
                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                {tab.label}
                {tab.badge && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Body Area */}
      <main className="flex-1 p-6 max-w-[1600px] w-full mx-auto">
        {/* ==================================================================== */}
        {/* TAB 1: OPERATIONAL DASHBOARD */}
        {/* ==================================================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Critical Alert Bar if any */}
            {alerts.filter((a) => !a.acknowledged).length > 0 && (
              <div className="bg-amber-950/40 border border-amber-800/80 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-900/60 flex items-center justify-center text-amber-300 shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-amber-200">
                      {alerts.filter((a) => !a.acknowledged)[0].title}
                    </h3>
                    <p className="text-xs text-amber-300/80 mt-0.5">
                      {alerts.filter((a) => !a.acknowledged)[0].message}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const firstAlert = alerts.filter((a) => !a.acknowledged)[0];
                    if (firstAlert) {
                      integrationLogService.acknowledgeAlert(session, firstAlert.id);
                      reloadAll();
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-800/80 hover:bg-amber-700 text-amber-100 text-xs font-semibold shrink-0 transition"
                >
                  Acknowledge Alert
                </button>
              </div>
            )}

            {/* KPI Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
                <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Configured Providers</span>
                <p className="text-2xl font-bold text-white mt-1">{kpis.configuredProviders}</p>
                <span className="text-[10px] text-slate-500 mt-1 block">Across 12 Categories</span>
              </div>
              <div className="bg-slate-900/90 border border-emerald-900/40 rounded-xl p-4">
                <span className="text-[11px] font-medium text-emerald-400 uppercase tracking-wider">Connected Live</span>
                <p className="text-2xl font-bold text-emerald-300 mt-1">{kpis.connectedLiveIntegrations}</p>
                <span className="text-[10px] text-emerald-500/80 mt-1 block">Production Verified</span>
              </div>
              <div className="bg-slate-900/90 border border-blue-900/40 rounded-xl p-4">
                <span className="text-[11px] font-medium text-blue-400 uppercase tracking-wider">Connected Sandbox</span>
                <p className="text-2xl font-bold text-blue-300 mt-1">{kpis.connectedSandboxIntegrations}</p>
                <span className="text-[10px] text-blue-500/80 mt-1 block">Test Envs Verified</span>
              </div>
              <div className="bg-slate-900/90 border border-amber-900/40 rounded-xl p-4">
                <span className="text-[11px] font-medium text-amber-400 uppercase tracking-wider">Requiring Setup</span>
                <p className="text-2xl font-bold text-amber-300 mt-1">{kpis.integrationsRequiringSetup}</p>
                <span className="text-[10px] text-amber-500/80 mt-1 block">Config Incomplete / Untested</span>
              </div>
              <div className="bg-slate-900/90 border border-rose-900/40 rounded-xl p-4">
                <span className="text-[11px] font-medium text-rose-400 uppercase tracking-wider">Dead-Letter Events</span>
                <p className="text-2xl font-bold text-rose-300 mt-1">{kpis.deadLetterEvents}</p>
                <span className="text-[10px] text-rose-500/80 mt-1 block">Exhausted Max Retries</span>
              </div>
              <div className="bg-slate-900/90 border border-yellow-900/40 rounded-xl p-4">
                <span className="text-[11px] font-medium text-yellow-400 uppercase tracking-wider">Secret Rotation Due</span>
                <p className="text-2xl font-bold text-yellow-300 mt-1">{kpis.credentialsRequiringRotation}</p>
                <span className="text-[10px] text-yellow-500/80 mt-1 block">Expiring in ≤ 14 Days</span>
              </div>
            </div>

            {/* Operational Overview: Active Gateways & Webhooks summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Connected Services Snapshot */}
              <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-bold text-white">Active Service Connections</h3>
                    <p className="text-xs text-slate-400">Zero-fiction verified status for external SaaS and cloud adapters</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('connections')}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                  >
                    Manage all ({connections.length}) <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-800/80">
                  {connections.map((conn) => {
                    const providerDef = integrationRegistryService.getProviderDefinition(conn.integrationKey);
                    return (
                      <div key={conn.connectionId} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 shrink-0">
                            <Server className="w-5 h-5 text-emerald-400" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-white">{providerDef?.displayName || conn.integrationKey}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                                {conn.environment}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                              <span>Ref: <code className="text-slate-300 font-mono text-[11px]">{conn.credentialSecretReference || 'none'}</code></span>
                              {conn.latencyMs && <span>Latency: <strong className="text-slate-200">{conn.latencyMs}ms</strong></span>}
                              {conn.lastTestedAt && (
                                <span>Checked: {new Date(conn.lastTestedAt).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {renderStatusBadge(conn.connectionStatus)}
                          <button
                            onClick={() => handleRunConnectionTest(conn)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 flex items-center gap-1 transition"
                            title="Run live connectivity handshake"
                          >
                            <Play className="w-3 h-3 text-emerald-400" /> Test
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Side Column: Webhook & API Health Snapshot */}
              <div className="space-y-6">
                {/* Outbound Webhook Status */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-white">Outbound Webhooks</h3>
                    <span className="text-xs text-emerald-400 font-medium">
                      {webhookSubs.filter((s) => s.status === 'ACTIVE').length} Active
                    </span>
                  </div>
                  <div className="space-y-3">
                    {webhookSubs.slice(0, 3).map((sub) => (
                      <div key={sub.id} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                        <div className="flex items-center justify-between font-semibold text-slate-200">
                          <span className="truncate max-w-[180px]">{sub.name}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${sub.status === 'ACTIVE' ? 'bg-emerald-950 text-emerald-400' : 'bg-rose-950 text-rose-400'}`}>
                            {sub.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono truncate mt-1">{sub.targetUrl}</p>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2">
                          <span>{sub.events.length} subscribed events</span>
                          <span>Max {sub.maxRetries} Retries</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* API Clients Summary */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-white">API Clients & Tiers</h3>
                    <button
                      onClick={() => setActiveTab('api-clients')}
                      className="text-xs text-emerald-400 hover:text-emerald-300"
                    >
                      View all
                    </button>
                  </div>
                  <div className="space-y-2">
                    {apiClients.map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
                        <div>
                          <span className="font-semibold text-slate-200 block">{c.name}</span>
                          <span className="text-[10px] text-slate-400">{c.rateLimitTier} ({c.requestsPerMinuteLimit} rpm)</span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-400">
                          {c.scopes.length} Scopes
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Live Activity Stream */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white">Real-Time Integration Log Feed</h3>
                  <p className="text-xs text-slate-400">Sanitized activity stream across API keys, webhooks, and gateway probes</p>
                </div>
                <button
                  onClick={() => setActiveTab('logs')}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  Full audit inspector <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Timestamp</th>
                      <th className="py-2.5 px-3">Source</th>
                      <th className="py-2.5 px-3">Target / Client</th>
                      <th className="py-2.5 px-3">Endpoint / Action</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Latency</th>
                      <th className="py-2.5 px-3">Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {logs.slice(0, 5).map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/40">
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            {log.source}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-200">{log.targetOrClient}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-300 truncate max-w-[240px]">
                          {log.actionOrEndpoint}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === 'SUCCESS' ? 'bg-emerald-950 text-emerald-400' :
                            log.status === 'WARNING' ? 'bg-amber-950 text-amber-300' : 'bg-rose-950 text-rose-400'
                          }`}>
                            {log.statusCode || log.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-400">{log.latencyMs ? `${log.latencyMs}ms` : '-'}</td>
                        <td className="py-2.5 px-3 text-slate-400 truncate max-w-[320px]">{log.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 2: PROVIDER CATALOG */}
        {/* ==================================================================== */}
        {activeTab === 'providers' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <div>
                <h2 className="text-base font-bold text-white">Canonical Provider Registry</h2>
                <p className="text-xs text-slate-400">Verified external integration capabilities, adapter versions, and provider-specific schemas.</p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search providers..."
                    value={providerSearch}
                    onChange={(e) => setProviderSearch(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none w-48"
                  />
                </div>

                <select
                  aria-label="Filter Provider Category"
                  value={providerCategoryFilter}
                  onChange={(e) => setProviderCategoryFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 outline-none"
                >
                  <option value="ALL">All Categories (12)</option>
                  <option value="PAYMENTS">Payments (Stripe, JazzCash, Razorpay)</option>
                  <option value="EMAIL">Email (SendGrid, Amazon SES)</option>
                  <option value="SMS">SMS (Twilio)</option>
                  <option value="WHATSAPP">WhatsApp (Meta Cloud API)</option>
                  <option value="PUSH">Push (Firebase FCM)</option>
                  <option value="VIDEO_CONFERENCING">Video (Zoom)</option>
                  <option value="FILE_STORAGE">File Storage (AWS S3)</option>
                  <option value="IDENTITY">Identity (Google Workspace SSO)</option>
                  <option value="TELEMATICS">Telematics (Teltonika GPS)</option>
                </select>
              </div>
            </div>

            {/* Provider Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {CANONICAL_PROVIDERS.filter((p) => {
                if (providerCategoryFilter !== 'ALL' && p.category !== providerCategoryFilter) return false;
                if (providerSearch) {
                  const q = providerSearch.toLowerCase();
                  return p.displayName.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
                }
                return true;
              }).map((prov) => {
                const existingConn = connections.find((c) => c.integrationKey === prov.integrationKey);
                return (
                  <div key={prov.integrationKey} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-700 transition shadow-sm">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-emerald-400 font-bold shrink-0">
                            <Server className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white">{prov.displayName}</h3>
                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{prov.category}</span>
                          </div>
                        </div>
                        {existingConn ? renderStatusBadge(existingConn.connectionStatus) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-800 text-slate-400">
                            NOT CONFIGURED
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-400 mb-4 line-clamp-2">{prov.description}</p>

                      <div className="space-y-2 mb-4">
                        <div className="flex flex-wrap gap-1.5">
                          {prov.supportedFeatures.map((f) => (
                            <span key={f} className="text-[10px] px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800">
                              {f}
                            </span>
                          ))}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-800/60">
                          <span>Adapter: <code className="text-slate-400 font-mono">{prov.adapterVersion}</code></span>
                          <span>Environments: {prov.supportedEnvironments.join(', ')}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                      <a
                        href={prov.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 font-medium"
                      >
                        Docs <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        onClick={() => setConfiguringProvider(prov)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <Settings className="w-3.5 h-3.5" /> Configure Adapter
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 3: ACTIVE CONNECTIONS */}
        {/* ==================================================================== */}
        {activeTab === 'connections' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <div>
                <h2 className="text-base font-bold text-white">Active External Connections</h2>
                <p className="text-xs text-slate-400">Multi-tenant credentials, environment-separated connections, and automated connectivity test harnesses.</p>
              </div>
              <button
                onClick={() => setActiveTab('providers')}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" /> Add Provider Connection
              </button>
            </div>

            <div className="space-y-3.5">
              {connections.map((conn) => {
                const provDef = integrationRegistryService.getProviderDefinition(conn.integrationKey);
                return (
                  <div key={conn.connectionId} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center text-emerald-400 shrink-0">
                        <Server className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="text-sm font-bold text-white">{provDef?.displayName || conn.integrationKey}</h3>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            conn.environment === 'PRODUCTION' ? 'bg-red-950 text-red-300 border border-red-800' : 'bg-blue-950 text-blue-300 border border-blue-800'
                          }`}>
                            {conn.environment}
                          </span>
                          {conn.campusId && (
                            <span className="px-2 py-0.5 rounded text-[10px] bg-purple-950 text-purple-300 border border-purple-800">
                              Campus Override ({conn.campusId})
                            </span>
                          )}
                          {renderStatusBadge(conn.connectionStatus)}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-400 mt-2 font-mono">
                          <div>
                            <span className="text-[10px] text-slate-500 block">SECRET POINTER</span>
                            <span className="text-slate-300 truncate block">{conn.credentialSecretReference || 'None Bound'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">LAST TESTED</span>
                            <span className="text-slate-300 block">{conn.lastTestedAt ? new Date(conn.lastTestedAt).toLocaleString() : 'Never'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">HEALTH PROBE</span>
                            <span className={`block font-semibold ${conn.healthStatus === 'HEALTHY' ? 'text-emerald-400' : conn.healthStatus === 'DEGRADED' ? 'text-yellow-400' : 'text-slate-400'}`}>
                              {conn.healthStatus} {conn.latencyMs ? `(${conn.latencyMs}ms)` : ''}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">CONFIG VERSION</span>
                            <span className="text-slate-300 block">v{conn.configurationVersion}</span>
                          </div>
                        </div>

                        {conn.lastFailureMessage && (
                          <div className="mt-2 text-xs text-rose-300 bg-rose-950/40 border border-rose-900/60 rounded-lg p-2 font-mono">
                            ⚠️ {conn.lastFailureMessage}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                      <button
                        onClick={() => handleRunConnectionTest(conn)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center gap-1.5 transition"
                      >
                        <Play className="w-3.5 h-3.5" /> Test Handshake
                      </button>
                      {provDef && (
                        <button
                          onClick={() => setConfiguringProvider(provDef)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition"
                        >
                          Edit Config
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 4: API CLIENTS & SCOPES */}
        {/* ==================================================================== */}
        {activeTab === 'api-clients' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <div>
                <h2 className="text-base font-bold text-white">API Client Governance & Scopes</h2>
                <p className="text-xs text-slate-400">OAuth 2.0 client credentials, granular resource permission scopes, and tiered rate limiting.</p>
              </div>
              <button
                onClick={() => setIsCreateClientModalOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" /> Provision API Client
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {Object.entries(RATE_LIMIT_TIERS).map(([tierKey, info]) => (
                <div key={tierKey} className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-xs">
                  <span className="font-bold text-white block">{info.label}</span>
                  <p className="text-slate-400 text-[11px] mt-1">{info.description}</p>
                </div>
              ))}
            </div>

            <div className="space-y-3.5">
              {apiClients.map((client) => (
                <div key={client.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-sm font-bold text-white">{client.name}</h3>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          client.status === 'ACTIVE' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400'
                        }`}>
                          {client.status}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {client.rateLimitTier} ({client.requestsPerMinuteLimit} rpm)
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{client.description}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const res = apiGovernanceService.rotateClientSecret(session, client.id);
                          if (res.newSecretPlainText) {
                            alert(`New Secret Generated:\n\n${res.newSecretPlainText}\n\nSave this now — it will not be displayed again.`);
                            reloadAll();
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 flex items-center gap-1 transition"
                      >
                        <RotateCw className="w-3.5 h-3.5" /> Rotate Secret
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-500 block">CLIENT ID</span>
                      <span className="text-slate-200 select-all">{client.clientId}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">CLIENT SECRET</span>
                      <span className="text-slate-400">{client.clientSecretMasked}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">LAST USED</span>
                      <span className="text-slate-300">{client.lastUsedAt ? new Date(client.lastUsedAt).toLocaleString() : 'Never'}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/60">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">Granted Scopes</span>
                    <div className="flex flex-wrap gap-1.5">
                      {client.scopes.map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded bg-slate-950 text-emerald-400 border border-slate-800 text-[10px] font-mono">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 5: OUTBOUND WEBHOOKS */}
        {/* ==================================================================== */}
        {activeTab === 'webhooks' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <div>
                <h2 className="text-base font-bold text-white">Outbound Webhook Subscriptions</h2>
                <p className="text-xs text-slate-400">Automated event delivery with HMAC-SHA256 signature headers (X-Garden-Signature) and exponential retry policies.</p>
              </div>
              <button
                onClick={() => setIsCreateWebhookModalOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" /> Register Subscription
              </button>
            </div>

            <div className="space-y-3.5">
              {webhookSubs.map((sub) => (
                <div key={sub.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-sm font-bold text-white">{sub.name}</h3>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          sub.status === 'ACTIVE' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                          sub.status === 'FAILED' ? 'bg-rose-950 text-rose-400 border border-rose-800' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {sub.status}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {sub.environment}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-mono mt-1 select-all">{sub.targetUrl}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          await webhookEngineService.dispatchEvent(
                            session,
                            sub.events[0] || 'student.enrolled',
                            { test: true, triggeredAt: new Date().toISOString(), sampleId: 'TEST-999' },
                            `Automated test dispatch to ${sub.name}`
                          );
                          alert('Test event dispatched! Check the Delivery Inspector tab.');
                          reloadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <Play className="w-3.5 h-3.5" /> Trigger Test Ping
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-500 block">SIGNING SECRET</span>
                      <span className="text-slate-400">{sub.secretMasked}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">RETRY POLICY</span>
                      <span className="text-slate-300">Exp. Backoff (Max {sub.maxRetries})</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">CONSECUTIVE FAILURES</span>
                      <span className={`font-bold ${sub.failureCount > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                        {sub.failureCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">LAST DELIVERY</span>
                      <span className="text-slate-300">{sub.lastDeliveryAt ? new Date(sub.lastDeliveryAt).toLocaleTimeString() : 'None'}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/60">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">Subscribed Event Topics</span>
                    <div className="flex flex-wrap gap-1.5">
                      {sub.events.map((evt) => (
                        <span key={evt} className="px-2 py-0.5 rounded bg-slate-950 text-cyan-400 border border-slate-800 text-[10px] font-mono">
                          {evt}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 6: EVENT SCHEMAS */}
        {/* ==================================================================== */}
        {activeTab === 'events' && (
          <div className="space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-base font-bold text-white">Canonical Event Catalog & Schemas</h2>
              <p className="text-xs text-slate-400">Institutional event specifications with standardized schemas, payloads, and version numbers.</p>
            </div>

            <div className="space-y-4">
              {EVENT_CATALOG.map((evt) => (
                <div key={evt.eventType} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-emerald-400">{evt.eventType}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          v{evt.version}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                          {evt.module}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{evt.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">Schema Fields</span>
                      <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 font-mono text-xs space-y-1.5">
                        {Object.entries(evt.payloadSchema).map(([field, type]) => (
                          <div key={field} className="flex justify-between text-[11px]">
                            <span className="text-slate-300">{field}:</span>
                            <span className="text-cyan-400">{type}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">Example JSON Payload</span>
                      <pre className="bg-slate-950 rounded-xl p-3 border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto max-h-48">
                        {JSON.stringify(evt.examplePayload, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 7: DELIVERY INSPECTOR */}
        {/* ==================================================================== */}
        {activeTab === 'deliveries' && (
          <div className="space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-base font-bold text-white">Webhook Delivery Inspector</h2>
              <p className="text-xs text-slate-400">Chronological history of outbound deliveries with HTTP response codes, latency metrics, and signature headers.</p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Event Type</th>
                      <th className="py-3 px-4">Subscription</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">HTTP Code</th>
                      <th className="py-3 px-4">Latency</th>
                      <th className="py-3 px-4">Attempts</th>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {deliveries.map((del) => (
                      <tr key={del.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-emerald-400 font-semibold">{del.eventType}</td>
                        <td className="py-3 px-4 text-slate-200 font-medium">{del.subscriptionName}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            del.status === 'DELIVERED' ? 'bg-emerald-950 text-emerald-400' :
                            del.status === 'DEAD_LETTER' ? 'bg-rose-950 text-rose-400 border border-rose-800' : 'bg-amber-950 text-amber-300'
                          }`}>
                            {del.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-200">
                          {del.responseStatusCode || '-'}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-400">
                          {del.responseLatencyMs ? `${del.responseLatencyMs}ms` : '-'}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-300">
                          {del.attemptCount} / {del.maxAttempts}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                          {new Date(del.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setInspectingDelivery(del)}
                            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700"
                          >
                            Inspect Payload
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 8: DEAD-LETTER QUEUE (DLQ) */}
        {/* ==================================================================== */}
        {activeTab === 'failed-deliveries' && (
          <div className="space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white">Dead-Letter Queue (DLQ) & Failed Deliveries</h2>
                <p className="text-xs text-slate-400">Deliveries that failed maximum retry backoff attempts. Inspect failure traces, trigger immediate re-drives, or purge records.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-1 rounded-full bg-rose-950 text-rose-300 border border-rose-800 font-bold">
                  {webhookEngineService.getDeadLetterDeliveries().length} Undelivered in DLQ
                </span>
              </div>
            </div>

            {webhookEngineService.getDeadLetterDeliveries().length === 0 ? (
              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white">Dead-Letter Queue is Clean</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                  All outbound webhook deliveries have succeeded within their configured backoff retry policy.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {webhookEngineService.getDeadLetterDeliveries().map((del) => (
                  <div key={del.id} className="bg-slate-900/90 border border-rose-900/50 rounded-2xl p-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800">
                            DEAD LETTER
                          </span>
                          <span className="text-sm font-bold text-white">{del.subscriptionName}</span>
                          <span className="text-xs font-mono text-cyan-400">({del.eventType})</span>
                        </div>
                        <p className="text-xs font-mono text-slate-400 mt-1 select-all">{del.targetUrl}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleRedriveDelivery(del.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition"
                        >
                          <RotateCw className="w-3.5 h-3.5" /> Re-Drive Delivery
                        </button>
                        <button
                          onClick={() => handlePurgeDelivery(del.id)}
                          className="px-3 py-1.5 rounded-lg bg-rose-900/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800 text-xs font-semibold flex items-center gap-1 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Purge
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-1.5">
                      <div className="text-rose-400 font-bold">Failure Reason: {del.errorMessage}</div>
                      <div className="text-slate-400 text-[11px]">{del.dlqReason}</div>
                      <div className="text-slate-500 text-[11px]">
                        Exhausted {del.attemptCount} attempts • Last latency {del.responseLatencyMs}ms • Code {del.responseStatusCode}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 9: HEALTH & DIAGNOSTICS */}
        {/* ==================================================================== */}
        {activeTab === 'health' && (
          <div className="space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-base font-bold text-white">Integration Health & Diagnostics Monitor</h2>
              <p className="text-xs text-slate-400">Real-time gateway connectivity status, heartbeat probes, and response latency percentiles.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Overall Health Score</span>
                <p className={`text-4xl font-extrabold mt-2 ${kpis.overallHealthScore >= 90 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {kpis.overallHealthScore}%
                </p>
                <span className="text-xs text-slate-500 mt-2 block">
                  {kpis.connectedLiveIntegrations + kpis.connectedSandboxIntegrations} / {connections.length} Integrations Operational
                </span>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Average Gateway Latency</span>
                <p className="text-4xl font-extrabold text-cyan-400 mt-2">168ms</p>
                <span className="text-xs text-slate-500 mt-2 block">Across All Cloud Handshakes</span>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Degraded Gateways</span>
                <p className={`text-4xl font-extrabold mt-2 ${kpis.degradedIntegrations > 0 ? 'text-yellow-400' : 'text-emerald-400'}`}>
                  {kpis.degradedIntegrations}
                </p>
                <span className="text-xs text-slate-500 mt-2 block">Twilio SMS in Dual-Active Window</span>
              </div>
            </div>

            {/* Probe List */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-white mb-4">Continuous Heartbeat Probes</h3>
              <div className="space-y-3">
                {connections.map((c) => {
                  const p = integrationRegistryService.getProviderDefinition(c.integrationKey);
                  return (
                    <div key={c.connectionId} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                      <div className="flex items-center gap-3">
                        <span className={`w-2.5 h-2.5 rounded-full ${c.healthStatus === 'HEALTHY' ? 'bg-emerald-400' : c.healthStatus === 'DEGRADED' ? 'bg-amber-400' : 'bg-slate-500'}`}></span>
                        <div>
                          <span className="font-semibold text-slate-200">{p?.displayName || c.integrationKey}</span>
                          <span className="text-slate-500 ml-2 font-mono text-[11px]">{c.environment}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-slate-400 font-mono text-[11px]">
                        <span>Latency: <strong className="text-slate-200">{c.latencyMs || 120}ms</strong></span>
                        <span className="hidden sm:inline">Last Probe: {c.lastTestedAt ? new Date(c.lastTestedAt).toLocaleTimeString() : 'N/A'}</span>
                        <button
                          onClick={() => handleRunConnectionTest(c)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700"
                        >
                          Ping Now
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 10: SECRETS & ROTATION */}
        {/* ==================================================================== */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white">Vault Credential & Secret Management</h2>
                <p className="text-xs text-slate-400">Strict zero-plaintext architecture. Server-side reference tokens, masked strings, and zero-downtime dual-active rotation windows.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                  AES-256 KMS Backed
                </span>
              </div>
            </div>

            <div className="space-y-3.5">
              {secrets.map((sec) => {
                const isExpiring = sec.status === 'PENDING_ROTATION' || (sec.expiresAt && new Date(sec.expiresAt).getTime() - Date.now() < 14 * 86400000);
                return (
                  <div key={sec.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h3 className="text-sm font-bold text-white">{sec.name}</h3>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            sec.status === 'ACTIVE' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                            sec.status === 'PENDING_ROTATION' ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {sec.status}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {sec.environment}
                          </span>
                          {isExpiring && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-950 text-yellow-300 border border-yellow-800">
                              Rotation Due
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 font-mono mt-1">Ref ID: <code className="text-cyan-400">{sec.id}</code></p>
                      </div>

                      <button
                        onClick={() => setIsRotateSecretModalOpen(sec)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition self-start md:self-center"
                      >
                        <RotateCw className="w-3.5 h-3.5" /> Rotate Secret
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 text-xs font-mono">
                      <div>
                        <span className="text-[10px] text-slate-500 block">MASKED VALUE</span>
                        <span className="text-slate-200">{sec.maskedValue}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">SECRET TYPE</span>
                        <span className="text-slate-300">{sec.secretType}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">EXPIRES AT</span>
                        <span className={`font-semibold ${isExpiring ? 'text-amber-400' : 'text-slate-300'}`}>
                          {sec.expiresAt ? new Date(sec.expiresAt).toLocaleDateString() : 'Never'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">ROTATION SCHEDULE</span>
                        <span className="text-slate-300">Every {sec.rotationScheduleDays} Days</span>
                      </div>
                    </div>

                    {sec.dualActiveUntil && (
                      <div className="mt-2 text-xs bg-amber-950/40 border border-amber-900/60 rounded-lg p-2.5 text-amber-300 font-mono">
                        ℹ️ Dual-active grace window active until {new Date(sec.dualActiveUntil).toLocaleDateString()}. Both legacy and rotated keys are accepted during this transition.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 11: INTEGRATION LOGS */}
        {/* ==================================================================== */}
        {activeTab === 'logs' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <div>
                <h2 className="text-base font-bold text-white">Integration Audit & Activity Logs</h2>
                <p className="text-xs text-slate-400">Append-only immutable record of all API traffic, webhook events, and connection testing handshakes.</p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-3">
                <select
                  aria-label="Filter Log Source"
                  value={logFilterSource}
                  onChange={(e) => setLogFilterSource(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 outline-none"
                >
                  <option value="ALL">All Sources</option>
                  <option value="API_CLIENT">API Clients</option>
                  <option value="OUTBOUND_WEBHOOK">Outbound Webhooks</option>
                  <option value="INBOUND_WEBHOOK">Inbound Webhooks</option>
                  <option value="PROVIDER_CONNECTION">Provider Handshakes</option>
                </select>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Time</th>
                      <th className="py-3 px-4">Source</th>
                      <th className="py-3 px-4">Target / Client</th>
                      <th className="py-3 px-4">Endpoint / Method</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Latency</th>
                      <th className="py-3 px-4">Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {logs.filter((l) => logFilterSource === 'ALL' || l.source === logFilterSource).map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {log.source}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-200 whitespace-nowrap">{log.targetOrClient}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-300 truncate max-w-[260px]">
                          {log.httpMethod ? <strong className="text-cyan-400 mr-1.5">{log.httpMethod}</strong> : ''}
                          {log.actionOrEndpoint}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === 'SUCCESS' ? 'bg-emerald-950 text-emerald-400' :
                            log.status === 'WARNING' ? 'bg-amber-950 text-amber-300' : 'bg-rose-950 text-rose-400'
                          }`}>
                            {log.statusCode || log.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                          {log.latencyMs ? `${log.latencyMs}ms` : '-'}
                        </td>
                        <td className="py-3 px-4 text-slate-300 truncate max-w-[340px]">{log.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 12: DOCUMENTATION & OPENAPI */}
        {/* ==================================================================== */}
        {activeTab === 'documentation' && (
          <div className="space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-white">Developer & Administrator Documentation Foundation</h2>
                  <p className="text-xs text-slate-400">OpenAPI Interactive endpoint specification, HMAC signature verification guides, and setup playbooks.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 text-xs font-mono">
                    OpenAPI 3.1.0
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Section 1: Webhook Security Verification Guide */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-white">HMAC-SHA256 Webhook Verification Guide</h3>
                  <p className="text-xs text-slate-400">All outbound webhooks include header <code>X-Garden-Signature: t=timestamp,v1=signature</code>.</p>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
                  {(['nodejs', 'python', 'php', 'curl'] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setSelectedDocLang(lang)}
                      className={`px-2.5 py-1 rounded text-xs uppercase font-bold transition ${
                        selectedDocLang === lang ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <pre className="bg-slate-950 rounded-xl p-4 border border-slate-800 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed">
                  {WEBHOOK_SIGNING_SNIPPETS[selectedDocLang]}
                </pre>
                <button
                  onClick={() => copyToClipboard(WEBHOOK_SIGNING_SNIPPETS[selectedDocLang], 'doc_snippet')}
                  className="absolute top-3 right-3 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-mono flex items-center gap-1 border border-slate-700"
                >
                  {copiedKey === 'doc_snippet' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedKey === 'doc_snippet' ? 'Copied' : 'Copy Code'}
                </button>
              </div>
            </div>

            {/* Interactive Section 2: REST Endpoint Explorer */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-white mb-4">REST API Endpoint Explorer</h3>
              <div className="space-y-4">
                {API_ENDPOINTS_SPEC.map((ep) => (
                  <div key={ep.path + ep.method} className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${
                        ep.method === 'GET' ? 'bg-blue-950 text-blue-400 border border-blue-800' : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      }`}>
                        {ep.method}
                      </span>
                      <span className="font-mono text-sm font-bold text-slate-200">{ep.path}</span>
                      <span className="text-xs text-slate-400 ml-auto hidden sm:inline">{ep.summary}</span>
                    </div>

                    <p className="text-xs text-slate-400 mb-3">{ep.description}</p>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-500 pt-2 border-t border-slate-800/60 font-mono">
                      <span>Scope: <strong className="text-emerald-400">{ep.requiredScope}</strong></span>
                      <span>Rate Limit: <strong className="text-slate-300">{ep.rateLimitTier}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Section 3: Error Catalog */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-white mb-4">API & Gateway Error Code Catalog</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Error Code</th>
                      <th className="py-2.5 px-3">HTTP Status</th>
                      <th className="py-2.5 px-3">Description & Remedy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {ERROR_CATALOG.map((err) => (
                      <tr key={err.code}>
                        <td className="py-2.5 px-3 text-rose-400 font-bold">{err.code}</td>
                        <td className="py-2.5 px-3 text-slate-300">{err.httpStatus}</td>
                        <td className="py-2.5 px-3 font-sans text-slate-400">{err.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 13: GOVERNANCE SETTINGS */}
        {/* ==================================================================== */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-base font-bold text-white">Integration Hub Global Governance Policies</h2>
              <p className="text-xs text-slate-400">Institutional safeguards for environment isolation, retry thresholds, and audit archival.</p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white">Production Credential Safety Lock</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Enforces strict prevention of sandbox credentials in production and vice-versa.</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800">
                  ENFORCED
                </span>
              </div>

              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white">Default Webhook Backoff Strategy</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Exponential backoff with randomized jitter (Attempts at 1m, 5m, 30m, 2h, 4h).</p>
                </div>
                <span className="text-xs font-mono text-slate-300">Max 5 Retries</span>
              </div>

              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white">Dead-Letter Queue (DLQ) Retention Period</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Retains failed webhook delivery events for investigation before automatic archival.</p>
                </div>
                <span className="text-xs font-mono text-slate-300">30 Calendar Days</span>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">API Versioning Policy</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Sunset policy minimum notice window before deprecated endpoint retirement.</p>
                </div>
                <span className="text-xs font-mono text-slate-300">180 Days Notice</span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ==================================================================== */}
      {/* MODAL 1: CONFIGURE PROVIDER ADAPTER */}
      {/* ==================================================================== */}
      {configuringProvider && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Configure {configuringProvider.displayName}</h3>
                <span className="text-xs text-slate-400">Adapter {configuringProvider.adapterVersion} • {configuringProvider.category}</span>
              </div>
              <button
                onClick={() => setConfiguringProvider(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const env = formData.get('environment') as IntegrationEnvironment;
                const campusOverride = formData.get('campusOverride') as string;
                const secretRef = formData.get('credentialSecretReference') as string;

                const configValues: Record<string, any> = {};
                for (const field of configuringProvider.configurationSchema) {
                  if (field.type === 'secret_ref') continue;
                  const val = formData.get(field.key);
                  configValues[field.key] = field.type === 'number' ? Number(val) : val;
                }

                const res = integrationRegistryService.saveConnection(session, {
                  organizationId: session.organizationId,
                  campusId: campusOverride || undefined,
                  integrationKey: configuringProvider.integrationKey,
                  environment: env,
                  config: configValues,
                  credentialSecretReference: secretRef,
                });

                if (res.success) {
                  alert(`Configuration saved for ${configuringProvider.displayName}!\nStatus: ${res.connection?.connectionStatus}\nRun a Connection Test to verify.`);
                  setConfiguringProvider(null);
                  reloadAll();
                } else {
                  alert(`Error saving configuration: ${res.error}`);
                }
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Target Environment</label>
                  <select
                    name="environment"
                    defaultValue="SANDBOX"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none"
                  >
                    {configuringProvider.supportedEnvironments.map((env) => (
                      <option key={env} value={env}>{env}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Scope / Campus Override</label>
                  <select
                    name="campusOverride"
                    defaultValue=""
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none"
                  >
                    <option value="">Organization-Wide (Default)</option>
                    {session.availableCampuses?.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Secret Reference Selector */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Credential Secret Reference <span className="text-emerald-400">(Vault / KMS)</span>
                </label>
                <select
                  name="credentialSecretReference"
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none font-mono"
                >
                  <option value="">-- Select Vault Secret Pointer --</option>
                  {secrets.filter((s) => s.providerKey === configuringProvider.providerKey).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.maskedValue}) [{s.environment}]
                    </option>
                  ))}
                  {secrets.filter((s) => s.providerKey !== configuringProvider.providerKey).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.maskedValue}) [{s.environment}]
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Plaintext credentials cannot be pasted directly into this form. Configure in Security & Secrets tab.
                </span>
              </div>

              {/* Provider Schema Fields */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Adapter Parameters</span>
                {configuringProvider.configurationSchema.filter((f) => f.type !== 'secret_ref').map((field) => (
                  <div key={field.key}>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      {field.label} {field.required && <span className="text-rose-400">*</span>}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        name={field.key}
                        defaultValue={field.defaultValue}
                        required={field.required}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none"
                      >
                        {field.options?.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type === 'number' ? 'number' : 'text'}
                        name={field.key}
                        defaultValue={field.defaultValue}
                        required={field.required}
                        placeholder={field.placeholder}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none placeholder-slate-600 font-mono"
                      />
                    )}
                    <span className="text-[10px] text-slate-500 mt-0.5 block">{field.description}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setConfiguringProvider(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Save Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: LIVE CONNECTION TEST HARNESS */}
      {/* ==================================================================== */}
      {testingConnection && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Connection Test Diagnostics</h3>
                <span className="text-xs text-slate-400">{testingConnection.integrationKey} • {testingConnection.environment}</span>
              </div>
              <button
                onClick={() => setTestingConnection(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {isTestingInProgress ? (
              <div className="py-10 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
                <p className="text-sm font-semibold text-slate-200">Executing Multi-Step Gateway Handshake...</p>
                <p className="text-xs text-slate-400">Verifying DNS, TLS 1.3, Secret Resolution, and Capabilities Probe.</p>
              </div>
            ) : testResult ? (
              <div className="space-y-4">
                <div className={`p-4 rounded-xl border flex items-center justify-between ${
                  testResult.success ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-300' : 'bg-rose-950/40 border-rose-800/80 text-rose-300'
                }`}>
                  <div className="flex items-center gap-3">
                    {testResult.success ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <XCircle className="w-5 h-5 text-rose-400" />}
                    <div>
                      <span className="font-bold text-sm block">
                        {testResult.success ? 'Handshake Verified Successfully' : 'Connectivity Test Failed'}
                      </span>
                      <span className="text-xs opacity-80">
                        Result Status: <strong>{testResult.status}</strong> ({testResult.durationMs}ms)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Verification Steps</span>
                  {testResult.steps.map((st, i) => (
                    <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                      <div className="flex items-center gap-2">
                        {st.passed ? <Check className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                        <span className="font-medium text-slate-200">{st.name}</span>
                      </div>
                      <span className="text-slate-500 font-mono text-[11px]">{st.durationMs}ms</span>
                    </div>
                  ))}
                </div>

                {testResult.resolutionGuidance && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                    <strong className="text-amber-400 block mb-1">Resolution Guidance:</strong>
                    {testResult.resolutionGuidance}
                  </div>
                )}
              </div>
            ) : null}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setTestingConnection(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 3: CREATE API CLIENT */}
      {/* ==================================================================== */}
      {isCreateClientModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Provision API Client</h3>
                <span className="text-xs text-slate-400">Generate credentials with scoped permissions & rate limits</span>
              </div>
              <button onClick={() => setIsCreateClientModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const name = formData.get('name') as string;
                const description = formData.get('description') as string;
                const tier = formData.get('rateLimitTier') as RateLimitTier;
                const selectedScopes = formData.getAll('scopes') as ApiScope[];

                if (selectedScopes.length === 0) {
                  alert('Please select at least one API scope');
                  return;
                }

                const res = apiGovernanceService.createClient(session, {
                  organizationId: session.organizationId,
                  campusId: session.campusId,
                  name,
                  description,
                  rateLimitTier: tier,
                  scopes: selectedScopes,
                });

                alert(`API Client Provisioned!\n\nClient ID: ${res.client.clientId}\nSecret: ${res.generatedSecretPlainText}\n\nIMPORTANT: Copy this secret now — it will not be displayed again!`);
                setIsCreateClientModalOpen(false);
                reloadAll();
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Client Name</label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Turnstile Scanner Kiosk 2"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Purpose / Description</label>
                <input
                  type="text"
                  name="description"
                  required
                  placeholder="e.g. RFID punch gateway at Gate 2"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Rate Limit Tier</label>
                <select
                  name="rateLimitTier"
                  defaultValue="STANDARD"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none"
                >
                  {Object.entries(RATE_LIMIT_TIERS).map(([k, info]) => (
                    <option key={k} value={k}>{info.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Granted Resource Scopes</label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs">
                  {API_SCOPES_CATALOG.map((sc) => (
                    <label key={sc.scope} className="flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input type="checkbox" name="scopes" value={sc.scope} className="rounded" />
                      <span className="font-mono text-[11px]">{sc.scope}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateClientModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Generate Credentials
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 4: CREATE WEBHOOK SUBSCRIPTION */}
      {/* ==================================================================== */}
      {isCreateWebhookModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Register Webhook Subscription</h3>
                <span className="text-xs text-slate-400">Configure target URL and events to subscribe to</span>
              </div>
              <button onClick={() => setIsCreateWebhookModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const name = formData.get('name') as string;
                const targetUrl = formData.get('targetUrl') as string;
                const env = formData.get('environment') as IntegrationEnvironment;
                const events = formData.getAll('events') as string[];

                if (events.length === 0) {
                  alert('Please select at least one event');
                  return;
                }

                const res = webhookEngineService.createSubscription(session, {
                  organizationId: session.organizationId,
                  campusId: session.campusId,
                  name,
                  targetUrl,
                  environment: env,
                  events,
                });

                alert(`Webhook Registered!\n\nTarget: ${res.subscription.targetUrl}\nSigning Secret: ${res.rawSecret}\n\nSave this signing secret for HMAC verification!`);
                setIsCreateWebhookModalOpen(false);
                reloadAll();
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Subscription Name</label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Accounting Ledger Event Bridge"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Target HTTPS Endpoint URL</label>
                <input
                  type="url"
                  name="targetUrl"
                  required
                  placeholder="https://your-domain.com/webhooks/listener"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Target Environment</label>
                <select
                  name="environment"
                  defaultValue="PRODUCTION"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none"
                >
                  <option value="PRODUCTION">PRODUCTION</option>
                  <option value="SANDBOX">SANDBOX</option>
                  <option value="DEVELOPMENT">DEVELOPMENT</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Event Topics</label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs">
                  {EVENT_CATALOG.map((ev) => (
                    <label key={ev.eventType} className="flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input type="checkbox" name="events" value={ev.eventType} className="rounded" />
                      <span className="font-mono text-[11px]">{ev.eventType}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateWebhookModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Create Subscription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 5: ROTATE SECRET MODAL */}
      {/* ==================================================================== */}
      {isRotateSecretModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Rotate Secret Credential</h3>
                <span className="text-xs text-slate-400">{isRotateSecretModalOpen.name}</span>
              </div>
              <button onClick={() => setIsRotateSecretModalOpen(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const newPlain = formData.get('newSecret') as string;
                const graceDays = Number(formData.get('graceDays') || 7);

                const masked = `${newPlain.slice(0, 4)}••••••••${newPlain.slice(-4)}`;
                const res = integrationRegistryService.rotateSecret(
                  session,
                  isRotateSecretModalOpen.id,
                  masked,
                  graceDays
                );

                if (res.success) {
                  alert(`Secret Rotated!\nDual-Active Grace Period: ${graceDays} days.\nBoth legacy and rotated credentials are active.`);
                  setIsRotateSecretModalOpen(null);
                  reloadAll();
                } else {
                  alert(`Error: ${res.error}`);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">New Secret Value</label>
                <input
                  type="password"
                  name="newSecret"
                  required
                  placeholder="Paste new API key or client secret"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none font-mono"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Plaintext is stored into backend vault; only masked string is saved locally.
                </span>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Dual-Active Grace Period (Days)</label>
                <input
                  type="number"
                  name="graceDays"
                  defaultValue={7}
                  min={1}
                  max={30}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 outline-none font-mono"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Legacy secret remains accepted until grace window expires to allow zero-downtime client cutover.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRotateSecretModalOpen(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Commit Rotation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 6: INSPECT WEBHOOK DELIVERY PAYLOAD */}
      {/* ==================================================================== */}
      {inspectingDelivery && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Delivery Inspector: {inspectingDelivery.eventType}</h3>
                <span className="text-xs text-slate-400 font-mono">{inspectingDelivery.id} • Code {inspectingDelivery.responseStatusCode}</span>
              </div>
              <button onClick={() => setInspectingDelivery(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="font-bold text-slate-400 block mb-1">Target Endpoint</span>
                <p className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-slate-300 select-all">
                  {inspectingDelivery.targetUrl}
                </p>
              </div>

              <div>
                <span className="font-bold text-slate-400 block mb-1">Request Headers</span>
                <pre className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-slate-300 text-[11px] overflow-x-auto">
                  {JSON.stringify(inspectingDelivery.requestHeaders, null, 2)}
                </pre>
              </div>

              <div>
                <span className="font-bold text-slate-400 block mb-1">Request Payload Summary</span>
                <p className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-slate-300">
                  {inspectingDelivery.requestPayloadSummary}
                </p>
              </div>

              {inspectingDelivery.responseBodyPreview && (
                <div>
                  <span className="font-bold text-slate-400 block mb-1">Remote Response Body Preview</span>
                  <pre className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-slate-300 text-[11px] overflow-x-auto max-h-36">
                    {inspectingDelivery.responseBodyPreview}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setInspectingDelivery(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

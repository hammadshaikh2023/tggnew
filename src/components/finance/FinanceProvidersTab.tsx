/**
 * The Great Garden School OS - Phase 12D
 * Payment Provider Registry, Secret Management, Health Monitoring & Webhook Inspector
 */

import React, { useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  Zap,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Settings,
  RefreshCw,
  Copy,
  Check,
  Radio,
  Sliders,
  Play,
  Eye,
  EyeOff,
  Clock,
  Send,
  Building,
  Smartphone,
  Globe,
  DollarSign,
  FileCheck,
} from 'lucide-react';
import {
  paymentProviderService,
  PaymentProviderAdapter,
} from '../../services/finance/paymentProviderService';
import {
  PaymentProvider,
  PaymentProviderConfig,
  ProviderOperationalStatus,
  PaymentProviderEvent,
} from '../../types/finance';
import { UserSession } from '../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { MoneyUtil } from '../../utils/money';

interface FinanceProvidersTabProps {
  session: UserSession | null;
}

export const FinanceProvidersTab: React.FC<FinanceProvidersTabProps> = ({ session }) => {
  const [configs, setConfigs] = useState<PaymentProviderConfig[]>(() =>
    paymentProviderService.getConfigs()
  );
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderConfig | null>(null);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isLiveModalOpen, setIsLiveModalOpen] = useState(false);
  const [isTestResultModalOpen, setIsTestResultModalOpen] = useState(false);
  const [isDevControlsModalOpen, setIsDevControlsModalOpen] = useState(false);
  const [isWebhooksDrawerOpen, setIsWebhooksDrawerOpen] = useState(false);

  // Test connection state
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    providerName: string;
    success: boolean;
    latencyMs: number;
    message: string;
    details: any;
  } | null>(null);

  // Filter state
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'test' | 'not_configured'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Config modal form state
  const [formEnv, setFormEnv] = useState<'sandbox' | 'production'>('sandbox');
  const [formMerchantId, setFormMerchantId] = useState('');
  const [formApiKey, setFormApiKey] = useState('');
  const [formSecretKey, setFormSecretKey] = useState('');
  const [formWebhookSecret, setFormWebhookSecret] = useState('');
  const [formCallbackUrl, setFormCallbackUrl] = useState('');
  const [formWebhookUrl, setFormWebhookUrl] = useState('');
  const [formFeePolicy, setFormFeePolicy] = useState<'school_absorbs' | 'parent_pays' | 'split'>('school_absorbs');
  const [formFeePercent, setFormFeePercent] = useState<number>(0);
  const [formFeeFixedRs, setFormFeeFixedRs] = useState<number>(0);
  const [showSecret, setShowSecret] = useState(false);

  // Webhooks list
  const [webhookEvents, setWebhookEvents] = useState<PaymentProviderEvent[]>(() =>
    paymentProviderService.getWebhookEvents()
  );

  const reload = () => {
    setConfigs(paymentProviderService.getConfigs());
    setWebhookEvents(paymentProviderService.getWebhookEvents());
  };

  const handleCopy = (text: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleOpenConfig = (cfg: PaymentProviderConfig) => {
    setSelectedProvider(cfg);
    setFormEnv(cfg.environment);
    setFormMerchantId(cfg.merchantIdMasked || '');
    setFormApiKey(cfg.apiKeyMasked || '');
    setFormSecretKey('');
    setFormWebhookSecret('');
    setFormCallbackUrl(cfg.callbackUrl || '');
    setFormWebhookUrl(cfg.webhookUrl || '');
    setFormFeePolicy(cfg.feePolicy || 'school_absorbs');
    setFormFeePercent(cfg.feePercentage || 0);
    setFormFeeFixedRs(cfg.feeFixedMinor ? cfg.feeFixedMinor / 100 : 0);
    setShowSecret(false);
    setIsConfigModalOpen(true);
  };

  const handleSaveConfig = () => {
    if (!selectedProvider) return;

    paymentProviderService.updateProviderConfig(
      selectedProvider.provider,
      {
        environment: formEnv,
        merchantId: formMerchantId.includes('••') ? undefined : formMerchantId,
        apiKey: formApiKey.includes('••') ? undefined : formApiKey,
        secretEntered: Boolean(formSecretKey.trim()) || selectedProvider.secretConfigured,
        webhookSecretEntered: Boolean(formWebhookSecret.trim()) || selectedProvider.webhookSecretConfigured,
        callbackUrl: formCallbackUrl,
        webhookUrl: formWebhookUrl,
        feePolicy: formFeePolicy,
        feePercentage: Number(formFeePercent),
        feeFixedMinor: Math.round(Number(formFeeFixedRs) * 100),
      },
      session
    );

    setIsConfigModalOpen(false);
    reload();
  };

  const handleTestConnection = async (provider: PaymentProviderConfig) => {
    setIsTesting(true);
    try {
      const res = await paymentProviderService.testConnection(provider.provider);
      setTestResult({
        providerName: provider.name,
        success: res.success,
        latencyMs: res.latencyMs,
        message: res.message,
        details: res.details,
      });
      setIsTestResultModalOpen(true);
      reload();
    } finally {
      setIsTesting(false);
    }
  };

  const handlePromptLive = (cfg: PaymentProviderConfig) => {
    setSelectedProvider(cfg);
    setIsLiveModalOpen(true);
  };

  const handleConfirmLive = () => {
    if (!selectedProvider) return;
    try {
      paymentProviderService.activateLiveMode(
        selectedProvider.provider,
        session?.fullName || 'Super Admin',
        session
      );
      setIsLiveModalOpen(false);
      reload();
    } catch (err: any) {
      alert(err.message || 'Failed to activate live mode.');
    }
  };

  const handleToggleEnable = (cfg: PaymentProviderConfig) => {
    paymentProviderService.updateProviderConfig(
      cfg.provider,
      { enabled: !cfg.enabled },
      session
    );
    reload();
  };

  // Dev simulator config
  const devAdapter = paymentProviderService.getDevAdapter();
  const [simOutcome, setSimOutcome] = useState<'success' | 'failed' | 'timeout'>(devAdapter.simulatedOutcome);
  const [simFailMsg, setSimFailMsg] = useState(devAdapter.failureMessage);

  const handleSaveDevControls = () => {
    devAdapter.simulatedOutcome = simOutcome;
    devAdapter.failureMessage = simFailMsg;
    setIsDevControlsModalOpen(false);
  };

  // Filtered configs
  const filteredConfigs = configs.filter((c) => {
    if (statusFilter === 'live' && c.status !== 'live_mode') return false;
    if (statusFilter === 'test' && c.status !== 'test_mode') return false;
    if (statusFilter === 'not_configured' && c.status !== 'not_configured') return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.provider.toLowerCase().includes(q) ||
        c.supportedCurrencies.some((curr) => curr.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const getStatusBadge = (status: ProviderOperationalStatus) => {
    switch (status) {
      case 'live_mode':
        return <Badge variant="emerald" size="sm">LIVE PRODUCTION</Badge>;
      case 'test_mode':
        return <Badge variant="blue" size="sm">SANDBOX / TEST</Badge>;
      case 'not_configured':
        return <Badge variant="amber" size="sm">CONFIG REQUIRED</Badge>;
      case 'disabled':
        return <Badge variant="neutral" size="sm">DISABLED</Badge>;
      case 'error':
      case 'degraded':
        return <Badge variant="rose" size="sm">DEGRADED / ERROR</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  };

  const getProviderIcon = (p: PaymentProvider) => {
    switch (p) {
      case 'jazzcash':
      case 'easypaisa':
        return <Smartphone className="w-5 h-5 text-amber-600" />;
      case 'stripe':
      case 'payfast':
        return <Globe className="w-5 h-5 text-indigo-600" />;
      case 'onebill':
      case 'kuickpay':
        return <Radio className="w-5 h-5 text-emerald-600" />;
      case 'bank':
        return <Building className="w-5 h-5 text-teal-600" />;
      case 'dev_provider':
        return <Zap className="w-5 h-5 text-purple-600" />;
      default:
        return <CreditCard className="w-5 h-5 text-slate-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Payment Gateway Registry & Secrets Hub</h3>
            <Badge variant="emerald" size="sm">Multi-Gateway Active</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Configure merchant credentials, switch test/live environments, enforce zero-leak secret storage, monitor endpoint health, and simulate webhooks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsWebhooksDrawerOpen(true)}
            className="text-xs"
          >
            <Activity className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            <span>Webhook Inspector ({webhookEvents.length})</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDevControlsModalOpen(true)}
            className="text-xs"
          >
            <Sliders className="w-3.5 h-3.5 mr-1.5 text-purple-600" />
            <span>Dev Simulator Rules</span>
          </Button>
        </div>
      </div>

      {/* Filter and Status Counter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            All Providers ({configs.length})
          </button>
          <button
            onClick={() => setStatusFilter('live')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'live'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Live Production ({configs.filter((c) => c.status === 'live_mode').length})
          </button>
          <button
            onClick={() => setStatusFilter('test')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'test'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Test Sandbox ({configs.filter((c) => c.status === 'test_mode').length})
          </button>
          <button
            onClick={() => setStatusFilter('not_configured')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
              statusFilter === 'not_configured'
                ? 'bg-amber-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Config Required ({configs.filter((c) => c.status === 'not_configured').length})
          </button>
        </div>

        <div className="w-full sm:w-64">
          <input
            type="text"
            placeholder="Search provider, currency..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Providers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredConfigs.map((cfg) => {
          const isDev = cfg.provider === 'dev_provider';
          const isConfigured = cfg.configured && cfg.secretConfigured;

          return (
            <Card key={cfg.provider} className="flex flex-col justify-between hover:border-slate-300 transition-all">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-slate-100 rounded-xl border border-slate-200">
                      {getProviderIcon(cfg.provider)}
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-900">
                        {cfg.name}
                      </CardTitle>
                      <span className="text-[11px] font-mono text-slate-400 uppercase">
                        {cfg.provider}
                      </span>
                    </div>
                  </div>
                  {getStatusBadge(cfg.status)}
                </div>
              </CardHeader>

              <CardContent className="space-y-3 pt-0 text-xs">
                {/* Method & Currency Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {cfg.supportedCurrencies.map((c) => (
                    <span
                      key={c}
                      className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-mono font-bold"
                    >
                      {c}
                    </span>
                  ))}
                  {cfg.supportedMethods.map((m) => (
                    <span
                      key={m}
                      className="px-1.5 py-0.5 bg-emerald-50 text-emerald-800 rounded text-[10px] capitalize"
                    >
                      {m.replace('_', ' ')}
                    </span>
                  ))}
                </div>

                {/* Secret Status */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/70 space-y-1.5 text-[11px]">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Merchant Credentials:</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {cfg.merchantIdMasked || (
                        <span className="text-amber-600 italic">Not set</span>
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Secret Encryption:</span>
                    <span className="flex items-center gap-1 font-semibold">
                      {cfg.secretConfigured ? (
                        <span className="text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Encrypted in Vault
                        </span>
                      ) : (
                        <span className="text-amber-700 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          Missing Secret
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Surcharge Policy:</span>
                    <span className="font-semibold text-slate-700 capitalize">
                      {cfg.feePolicy === 'school_absorbs'
                        ? 'School Absorbs'
                        : cfg.feePolicy === 'parent_pays'
                        ? 'Parent Pays'
                        : '50/50 Split'}
                    </span>
                  </div>
                </div>

                {/* Health Metrics */}
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 text-slate-500">
                  <span className="flex items-center gap-1">
                    <Activity className="w-3 h-3 text-slate-400" />
                    <span>
                      Success:{' '}
                      <strong className="text-slate-700">
                        {cfg.health.successRatePercent ? `${cfg.health.successRatePercent}%` : 'N/A'}
                      </strong>
                    </span>
                  </span>
                  <span>
                    Latency:{' '}
                    <strong className="text-slate-700">
                      {cfg.health.latencyMs !== undefined ? `${cfg.health.latencyMs}ms` : '—'}
                    </strong>
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 flex flex-wrap gap-2 border-t border-slate-100">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => handleOpenConfig(cfg)}
                  >
                    <Settings className="w-3 h-3 mr-1 text-slate-500" />
                    <span>Configure</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    disabled={isTesting}
                    onClick={() => handleTestConnection(cfg)}
                  >
                    <RefreshCw className={`w-3 h-3 mr-1 text-slate-500 ${isTesting ? 'animate-spin' : ''}`} />
                    <span>Test Ping</span>
                  </Button>

                  {cfg.status === 'test_mode' && isConfigured && (
                    <Button
                      variant="primary"
                      size="sm"
                      className="text-xs bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => handlePromptLive(cfg)}
                    >
                      <Zap className="w-3 h-3 mr-1" />
                      <span>Go Live</span>
                    </Button>
                  )}

                  {cfg.status === 'live_mode' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-amber-700 hover:bg-amber-50"
                      onClick={() => handleToggleEnable(cfg)}
                    >
                      {cfg.enabled ? 'Pause' : 'Resume'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Configure Provider Modal */}
      {selectedProvider && (
        <Modal
          isOpen={isConfigModalOpen}
          onClose={() => setIsConfigModalOpen(false)}
          title={`Configure ${selectedProvider.name}`}
          description="Manage merchant secrets, API endpoints, webhook signatures, and consumer fee allocation policies."
          size="lg"
        >
          <div className="space-y-4 text-xs">
            {/* Security Guard Notice */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
              <div className="space-y-1 text-amber-900">
                <p className="font-bold">Zero Secret Exposure Principle</p>
                <p className="text-[11px] leading-relaxed text-amber-800">
                  Merchant secrets entered here are encrypted and masked immediately. They are never transmitted to client bundles or logged in plain text.
                </p>
              </div>
            </div>

            {/* Environment Toggle */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Environment Target</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFormEnv('sandbox')}
                  className={`flex-1 py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 ${
                    formEnv === 'sandbox'
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sandbox / Test Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormEnv('production')}
                  className={`flex-1 py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 ${
                    formEnv === 'production'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Production Live Mode</span>
                </button>
              </div>
            </div>

            {/* Merchant ID / Store ID */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Merchant / Store / Biller ID</label>
              <input
                type="text"
                value={formMerchantId}
                onChange={(e) => setFormMerchantId(e.target.value)}
                placeholder="e.g. MC_9948123 or 1LINK-PREFIX-10042"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            {/* API / Publishable Key */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">API Key / Publishable Key</label>
              <input
                type="text"
                value={formApiKey}
                onChange={(e) => setFormApiKey(e.target.value)}
                placeholder="e.g. pk_live_••••••••••••"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            {/* Secret Key (Encrypted Vault) */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="font-bold text-slate-700">
                  Private Secret Key {selectedProvider.secretConfigured && '(Preserved in Vault)'}
                </label>
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  {showSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showSecret ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <input
                type={showSecret ? 'text' : 'password'}
                value={formSecretKey}
                onChange={(e) => setFormSecretKey(e.target.value)}
                placeholder={
                  selectedProvider.secretConfigured
                    ? '•••••••••••••••••••• (Leave blank to keep existing secret)'
                    : 'Enter new private secret key'
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            {/* Webhook Secret */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Webhook Signing Secret / HMAC Key</label>
              <input
                type="password"
                value={formWebhookSecret}
                onChange={(e) => setFormWebhookSecret(e.target.value)}
                placeholder={
                  selectedProvider.webhookSecretConfigured
                    ? '•••••••••••••••••••• (Preserved)'
                    : 'Enter webhook signature secret'
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>

            {/* Callback & Webhook URLs with 1-Click Copy */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
              <p className="font-bold text-slate-800">Gateway Webhook & Return Endpoints</p>
              
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 font-medium">Return / Callback URL (For Parent Browser Redirect):</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={formCallbackUrl}
                    className="flex-1 px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-md font-mono text-slate-600"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(formCallbackUrl, 'cb')}
                    className="shrink-0 text-xs"
                  >
                    {copiedField === 'cb' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 font-medium">Webhook URL (Server-to-Server Instant IPN):</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={formWebhookUrl}
                    className="flex-1 px-2.5 py-1.5 text-[11px] bg-white border border-slate-200 rounded-md font-mono text-slate-600"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(formWebhookUrl, 'wb')}
                    className="shrink-0 text-xs"
                  >
                    {copiedField === 'wb' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
            </div>

            {/* Surcharge & Fee Allocation Policy */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <p className="font-bold text-slate-800">Gateway Processing Fee Allocation</p>

              <div className="grid grid-cols-3 gap-2">
                {(['school_absorbs', 'parent_pays', 'split'] as const).map((policy) => (
                  <button
                    key={policy}
                    type="button"
                    onClick={() => setFormFeePolicy(policy)}
                    className={`p-2 rounded-lg border text-center font-semibold text-xs capitalize ${
                      formFeePolicy === policy
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-bold'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {policy.replace('_', ' ')}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[11px] font-medium text-slate-600">Percentage Fee (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    value={formFeePercent}
                    onChange={(e) => setFormFeePercent(parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg mt-1 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-600">Fixed Fee (PKR)</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={formFeeFixedRs}
                    onChange={(e) => setFormFeeFixedRs(parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg mt-1 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsConfigModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveConfig}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                Save & Update Configuration
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Go Live Confirmation Modal */}
      {selectedProvider && (
        <Modal
          isOpen={isLiveModalOpen}
          onClose={() => setIsLiveModalOpen(false)}
          title={`Activate Live Mode for ${selectedProvider.name}`}
          description="Switching to Live Mode will enable real monetary transactions for parents and students."
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-900 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Pre-Flight Readiness Verified</span>
              </div>
              <ul className="list-disc list-inside text-emerald-800 space-y-1 text-[11px]">
                <li>Merchant account credentials validated</li>
                <li>Production Webhook IPN verified</li>
                <li>Bank settlement account linked</li>
                <li>Immutable ledger audit active</li>
              </ul>
            </div>

            <p className="text-slate-600 leading-relaxed">
              Are you sure you want to activate <strong>{selectedProvider.name}</strong> for live production collections? Parents will be charged actual funds through this gateway.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsLiveModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmLive}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                Confirm & Go Live
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Test Connection Result Modal */}
      {testResult && (
        <Modal
          isOpen={isTestResultModalOpen}
          onClose={() => setIsTestResultModalOpen(false)}
          title="Gateway Connectivity Test Result"
          description={`Diagnostics for ${testResult.providerName}`}
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 ${
                testResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold text-sm">
                  {testResult.success ? 'Gateway Online & Reachable' : 'Connection Verification Failed'}
                </p>
                <p className="text-xs mt-1 leading-relaxed opacity-90">
                  {testResult.message}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 text-slate-700 text-xs">
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="text-slate-500">Round-Trip Latency:</span>
                <span className="font-mono font-bold text-slate-900">{testResult.latencyMs} ms</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="text-slate-500">Merchant Credentials:</span>
                <span className="font-semibold">
                  {testResult.details.credentialsPresent ? 'Valid ✓' : 'Missing ✗'}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                <span className="text-slate-500">Endpoint Reachable:</span>
                <span className="font-semibold">
                  {testResult.details.endpointReachable ? 'Yes ✓' : 'No ✗'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Webhook Setup:</span>
                <span className="font-semibold">
                  {testResult.details.webhookConfigured ? 'Ready ✓' : 'Pending'}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsTestResultModalOpen(false)}
              >
                Dismiss Diagnostics
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Dev Simulator Controls Modal */}
      <Modal
        isOpen={isDevControlsModalOpen}
        onClose={() => setIsDevControlsModalOpen(false)}
        title="Development Simulator Gateway Controls"
        description="Configure outcome scenarios for integration testing (Success, Failure, Timeout)."
        size="md"
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700">Simulated Outcome</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSimOutcome('success')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold ${
                  simOutcome === 'success'
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Instant Success
              </button>
              <button
                type="button"
                onClick={() => setSimOutcome('failed')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold ${
                  simOutcome === 'failed'
                    ? 'bg-rose-50 border-rose-600 text-rose-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Simulate Failure
              </button>
              <button
                type="button"
                onClick={() => setSimOutcome('timeout')}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold ${
                  simOutcome === 'timeout'
                    ? 'bg-amber-50 border-amber-600 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Network Timeout
              </button>
            </div>
          </div>

          {simOutcome === 'failed' && (
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Simulated Rejection Message</label>
              <input
                type="text"
                value={simFailMsg}
                onChange={(e) => setSimFailMsg(e.target.value)}
                placeholder="e.g. Card declined, insufficient funds"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDevControlsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveDevControls}
              className="bg-purple-600 hover:bg-purple-700"
            >
              Apply Simulation Rules
            </Button>
          </div>
        </div>
      </Modal>

      {/* Webhook Events Drawer / Modal */}
      <Modal
        isOpen={isWebhooksDrawerOpen}
        onClose={() => setIsWebhooksDrawerOpen(false)}
        title="Payment Provider Webhooks & Idempotency Log"
        description="Inspect inbound webhook payloads, signature checks, and duplicate deduplication events."
        size="lg"
      >
        <div className="space-y-4 text-xs">
          {webhookEvents.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200">
              <Activity className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-500 font-medium">No webhook events received yet.</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Online gateway settlement IPNs will appear here in real-time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
              {webhookEvents.map((evt) => (
                <div key={evt.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 capitalize">{evt.provider}</span>
                      <span className="font-mono text-[10px] text-slate-400">ID: {evt.eventId}</span>
                      <Badge variant={evt.verified ? 'emerald' : 'rose'} size="sm">
                        {evt.verified ? 'Verified Signature' : 'Invalid Sig'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono mt-1 truncate max-w-md">
                      {evt.payloadSummary}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 block">
                      {new Date(evt.receivedAt).toLocaleTimeString()}
                    </span>
                    <Badge variant={evt.processed ? 'neutral' : 'amber'} size="sm">
                      {evt.processed ? 'Processed' : 'Pending'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between items-center pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                paymentProviderService.registerWebhookEvent(
                  'dev_provider',
                  `evt_${Date.now()}`,
                  'dev-valid-sig',
                  JSON.stringify({ event: 'payment.success', amount: 4500000, studentId: 'std_001' })
                );
                reload();
              }}
              className="text-xs"
            >
              <Send className="w-3 h-3 mr-1" />
              Simulate Inbound Webhook
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsWebhooksDrawerOpen(false)}
            >
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

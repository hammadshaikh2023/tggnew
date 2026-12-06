import React from 'react';
import {
  Building2,
  Users,
  CreditCard,
  HardDrive,
  BellRing,
  Terminal,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  School,
  Sparkles,
  Layers,
  Calendar,
  Activity,
  CheckCircle2,
  DollarSign,
  Cpu,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { StatCard } from '../../ui/StatCard';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { schoolService } from '../../../services/saas/schoolService';
import { subscriptionService } from '../../../services/saas/subscriptionService';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';
import { securityService } from '../../../services/saas/securityService';
import { SuperAdminNavRoute } from '../SuperAdminSidebar';

interface SuperAdminDashboardViewProps {
  onNavigate: (route: SuperAdminNavRoute) => void;
}

export const SuperAdminDashboardView: React.FC<SuperAdminDashboardViewProps> = ({ onNavigate }) => {
  const schoolMetrics = schoolService.getMetrics();
  const revMetrics = subscriptionService.getRevenueMetrics();
  const aiSettings = saasPlatformService.getAiSettings();
  const alerts = securityService.getAlerts();
  const recentSchools = schoolService.getAll().slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-emerald-950 p-6 sm:p-8 rounded-3xl border border-slate-800 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-900/60 border border-emerald-700/80 text-emerald-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Multi-Tenant Cluster Operational</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              SaaS Super Admin Control Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
              Global infrastructure, multi-tenant school onboarding, subscription revenue billing, and enterprise feature entitlement engine.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigate('schools-add')}
              leftIcon={<Building2 className="w-4 h-4" />}
            >
              Onboard New School
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate('subs-plans')}
              className="bg-slate-800/80 text-white border-slate-700 hover:bg-slate-700"
            >
              Configure Plans
            </Button>
          </div>
        </div>
      </div>

      {/* Row 1: Primary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <StatCard
          title="Total Schools"
          value={schoolMetrics.total}
          icon={<Building2 className="w-5 h-5" />}
          variant="emerald"
          trend={{ value: `${schoolMetrics.active} Active`, direction: 'up' }}
          onClick={() => onNavigate('schools-all')}
        />
        <StatCard
          title="Total Campuses"
          value={schoolMetrics.totalCampuses}
          icon={<School className="w-5 h-5" />}
          variant="blue"
          trend={{ value: 'Multi-campus', direction: 'neutral' }}
          onClick={() => onNavigate('campuses')}
        />
        <StatCard
          title="Total Users"
          value={schoolMetrics.totalUsers.toLocaleString()}
          icon={<Users className="w-5 h-5" />}
          variant="purple"
          trend={{ value: `${schoolMetrics.totalStudents} Students`, direction: 'up' }}
          onClick={() => onNavigate('users-all')}
        />
        <StatCard
          title="Active Subscriptions"
          value={revMetrics.activeSubscriptions}
          icon={<CreditCard className="w-5 h-5" />}
          variant="emerald"
          trend={{ value: `${revMetrics.trialSubscriptions} in Trial`, direction: 'up' }}
          onClick={() => onNavigate('subs-active')}
        />
        <StatCard
          title="Monthly ARR"
          value={`$${(revMetrics.arr / 1000).toFixed(1)}k`}
          icon={<DollarSign className="w-5 h-5" />}
          variant="emerald"
          trend={{ value: `MRR: $${revMetrics.mrr.toLocaleString()}`, direction: 'up' }}
          onClick={() => onNavigate('reports')}
        />
        <StatCard
          title="Storage Used"
          value={`${schoolMetrics.totalStorageGb} GB`}
          icon={<HardDrive className="w-5 h-5" />}
          variant="slate"
          trend={{ value: 'Across Vaults', direction: 'neutral' }}
          onClick={() => onNavigate('storage')}
        />
      </div>

      {/* Row 2: Charts and Platform Pulse */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue & Growth Trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>SaaS Subscription & Tenant Growth</CardTitle>
                <CardDescription>Monthly recurring revenue (MRR) and active student seat expansion</CardDescription>
              </div>
              <Badge variant="emerald" size="sm">
                +28.4% YoY
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {/* SVG Visualized Chart */}
            <div className="h-64 w-full flex flex-col justify-end pt-4">
              <div className="flex-1 flex items-end justify-between gap-3 px-2">
                {[
                  { month: 'Mar', revenue: 18500, students: 3200 },
                  { month: 'Apr', revenue: 21000, students: 3800 },
                  { month: 'May', revenue: 24500, students: 4400 },
                  { month: 'Jun', revenue: 28000, students: 5100 },
                  { month: 'Jul', revenue: 32400, students: 5800 },
                  { month: 'Aug', revenue: 37579, students: 6660 },
                ].map((d) => (
                  <div key={d.month} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer">
                    <div className="text-[10px] font-mono text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      ${(d.revenue / 1000).toFixed(1)}k
                    </div>
                    <div className="w-full max-w-[42px] flex items-end justify-center gap-1 h-44">
                      {/* Revenue Bar */}
                      <div
                        style={{ height: `${(d.revenue / 40000) * 100}%` }}
                        className="w-1/2 bg-emerald-600 group-hover:bg-emerald-500 rounded-t-md transition-all shadow-xs"
                      />
                      {/* Student Seats Bar */}
                      <div
                        style={{ height: `${(d.students / 8000) * 100}%` }}
                        className="w-1/2 bg-blue-500 group-hover:bg-blue-400 rounded-t-md transition-all shadow-xs"
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-600">{d.month}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-center gap-6 pt-4 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-emerald-600" />
                  <span className="text-slate-600 font-medium">SaaS Subscription Revenue</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-blue-500" />
                  <span className="text-slate-600 font-medium">Active Enrolled Seats</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Real-Time Infrastructure Health & AI Quotas */}
        <Card>
          <CardHeader>
            <CardTitle>Infrastructure & AI Consumption</CardTitle>
            <CardDescription>Real-time cluster telemetry and Gemini quotas</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-purple-600" />
                  Gemini AI Tokens
                </span>
                <span className="font-mono text-slate-500">
                  {((aiSettings.totalTokensConsumedThisMonth / aiSettings.monthlyQuotaCap) * 100).toFixed(1)}% used
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-purple-600 h-2 rounded-full transition-all"
                  style={{ width: `${(aiSettings.totalTokensConsumedThisMonth / aiSettings.monthlyQuotaCap) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{(aiSettings.totalTokensConsumedThisMonth / 1000000).toFixed(2)}M consumed</span>
                <span>{(aiSettings.monthlyQuotaCap / 1000000).toFixed(0)}M pool cap</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50 text-emerald-950 border border-emerald-200">
                <span className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Primary PostgreSQL Database
                </span>
                <span className="font-mono text-[11px] font-bold text-emerald-700">Healthy (2ms)</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50 text-emerald-950 border border-emerald-200">
                <span className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  PWA Sync & Redis Cache
                </span>
                <span className="font-mono text-[11px] font-bold text-emerald-700">Operational</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50 text-emerald-950 border border-emerald-200">
                <span className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Notification Gateways (SMS/WhatsApp)
                </span>
                <span className="font-mono text-[11px] font-bold text-emerald-700">Connected</span>
              </div>
            </div>

            {alerts.filter((a) => !a.isResolved).length > 0 && (
              <div
                onClick={() => onNavigate('security')}
                className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-800 cursor-pointer hover:bg-rose-100 transition-colors"
              >
                <div className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{alerts.filter((a) => !a.isResolved).length} Security Incident Pending Review</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-rose-600" />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Onboarded Schools Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Registered Schools & Academies</CardTitle>
              <CardDescription>Overview of active tenants, campuses, and subscription status</CardDescription>
            </div>
            <Button
              variant="outline"
              size="xs"
              onClick={() => onNavigate('schools-all')}
              rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
            >
              View All {schoolMetrics.total} Schools
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3 px-4">School & Code</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Plan & Tier</th>
                  <th className="py-3 px-4 text-center">Campuses</th>
                  <th className="py-3 px-4 text-center">Students</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSchools.map((school) => (
                  <tr key={school.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                          {school.code}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{school.name}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{school.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {school.city}, {school.country}
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          school.subscriptionTier === 'enterprise'
                            ? 'purple'
                            : school.subscriptionTier === 'premium'
                            ? 'blue'
                            : 'slate'
                        }
                        size="sm"
                      >
                        {school.subscriptionPlanName}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-slate-800">
                      {school.campusCount}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-slate-800">
                      {school.totalStudents.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge
                        variant={
                          school.status === 'active'
                            ? 'emerald'
                            : school.status === 'trial'
                            ? 'blue'
                            : school.status === 'pending'
                            ? 'amber'
                            : 'rose'
                        }
                        size="sm"
                      >
                        {school.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => onNavigate('schools-all')}
                      >
                        Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

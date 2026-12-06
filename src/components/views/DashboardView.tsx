import React from 'react';
import {
  Users,
  GraduationCap,
  CalendarCheck,
  CreditCard,
  TrendingUp,
  ShieldCheck,
  ArrowUpRight,
  Activity,
  School,
  Clock,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { RoleBadge } from '../ui/RoleBadge';
import { StatusBadge } from '../ui/StatusBadge';
import { UserSession } from '../../types/auth';
import { SEED_CAMPUSES, SEED_AUDIT_LOGS, SEED_INVOICES } from '../../db/seeds';

interface DashboardViewProps {
  session: UserSession | null;
  onNavigate: (path: string) => void;
  onOpenRoleSwitcher: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  session,
  onNavigate,
  onOpenRoleSwitcher,
}) => {
  const userRole = session?.activeRole || 'super_admin';

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600/10 text-emerald-700 flex items-center justify-center border border-emerald-200 shrink-0">
            <School className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                Welcome back, {session?.fullName}
              </h2>
              {session?.activeRole && <RoleBadge role={session.activeRole} size="sm" />}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Current Workspace: <strong>{session?.organizationName}</strong> — {session?.campusName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenRoleSwitcher}
            leftIcon={<ShieldCheck className="w-4 h-4 text-emerald-600" />}
          >
            Simulate Another Role ({userRole})
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onNavigate('/architecture')}
            leftIcon={<Sparkles className="w-4 h-4" />}
          >
            System Blueprint
          </Button>
        </div>
      </div>

      {/* Phase 16A Admissions Intake Spotlight Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-5 border border-slate-800 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-white">Student Admissions & Applicant CRM (Phase 16A)</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Cycle Open
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Intake for 2027–2028 is active across all campuses. Pipeline, verification tasks, and duplicate detection online.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="bg-slate-800/90 border-slate-600 text-white hover:bg-slate-700 hover:border-slate-500 text-xs font-semibold"
            onClick={() => onNavigate('/admissions-prospects')}
          >
            Inquiries
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 text-xs font-bold"
            onClick={() => onNavigate('/admissions')}
          >
            Launch Admissions Hub
          </Button>
        </div>
      </div>

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverable className="cursor-pointer" onClick={() => onNavigate('/students')}>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Enrolled</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">2,760</h3>
              <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>+4.2% from last term</span>
              </div>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
              <Users className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverable className="cursor-pointer" onClick={() => onNavigate('/attendance')}>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Attendance</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">96.8%</h3>
              <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
                <CalendarCheck className="w-3.5 h-3.5" />
                <span>2,671 present today</span>
              </div>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
              <Activity className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverable className="cursor-pointer" onClick={() => onNavigate('/fees')}>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fees Collected</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">$1.42M</h3>
              <div className="flex items-center gap-1 text-[11px] text-amber-600 font-medium mt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>$84.5k pending balance</span>
              </div>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
              <CreditCard className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverable className="cursor-pointer" onClick={() => onNavigate('/roles-permissions')}>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Campuses</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{SEED_CAMPUSES.length}</h3>
              <div className="flex items-center gap-1 text-[11px] text-purple-600 font-medium mt-1">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>22 Managed Roles</span>
              </div>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl border border-purple-100">
              <School className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: 12-Column Campus & Real-Time Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Campuses Overview */}
        <div className="col-span-12 lg:col-span-5 xl:col-span-4 space-y-4">
          <Card className="h-full">
            <CardHeader>
              <div>
                <CardTitle>Campuses & Enrollment</CardTitle>
                <CardDescription>Multi-campus real-time utilization</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {SEED_CAMPUSES.map((campus) => (
                <div key={campus.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-bold text-slate-900">{campus.shortName}</h4>
                    <Badge variant={campus.isMainCampus ? 'emerald' : 'blue'} size="sm">
                      {campus.code}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-2">{campus.address}</p>
                  
                  {/* Capacity Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-600 font-medium">
                      <span>Enrollment</span>
                      <span className="font-mono">{campus.currentEnrollment} / {campus.capacity} ({Math.round((campus.currentEnrollment / campus.capacity) * 100)}%)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${(campus.currentEnrollment / campus.capacity) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right: Live Immutable Audit Trail */}
        <div className="col-span-12 lg:col-span-7 xl:col-span-8 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between w-full">
                <div>
                  <CardTitle>Live Immutable Audit Stream</CardTitle>
                  <CardDescription>Append-only record of system, academic, and financial operations</CardDescription>
                </div>
                <Button variant="outline" size="xs" onClick={() => onNavigate('/audit-logs')}>
                  View Full Trail
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {SEED_AUDIT_LOGS.map((log) => (
                  <div key={log.id} className="p-4 hover:bg-slate-50/70 transition-colors flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{log.actorName}</span>
                        <RoleBadge role={log.actorRole} size="sm" />
                        <Badge variant="slate" size="sm" className="font-mono">{log.action}</Badge>
                      </div>
                      <p className="text-slate-600">{log.changesSummary || `Modified ${log.entityType} (${log.entityId})`}</p>
                      <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono">
                        <span>Device: {log.deviceType}</span>
                        <span>IP: {log.ipAddress}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <StatusBadge status={log.status} size="sm" />
                      <p className="text-[10px] text-slate-400 mt-1 font-mono">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Row 3: Wider Analytics / Financial Invoicing Stream & Module Command Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Financial Invoicing Stream */}
        <div className="col-span-12 xl:col-span-8 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between w-full">
                <div>
                  <CardTitle>Financial Invoicing Stream & Fee Ledger</CardTitle>
                  <CardDescription>Verified student fee ledger, aging reconciliation, and billing transactions</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="xs" onClick={() => onNavigate('/reports')}>
                    Financial Reports
                  </Button>
                  <Button variant="primary" size="xs" onClick={() => onNavigate('/fees')}>
                    Manage Fees
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2.5 px-4">Invoice #</th>
                      <th className="py-2.5 px-4">Student</th>
                      <th className="py-2.5 px-4">Amount</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Due Date</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {SEED_INVOICES.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-2.5 px-4 font-mono font-medium text-slate-900">{inv.invoiceNumber}</td>
                        <td className="py-2.5 px-4 font-medium text-slate-800">{inv.studentName}</td>
                        <td className="py-2.5 px-4 font-semibold font-mono text-slate-900">${inv.totalPayable.toLocaleString()}</td>
                        <td className="py-2.5 px-4">
                          <StatusBadge status={inv.status} size="sm" />
                        </td>
                        <td className="py-2.5 px-4 text-slate-500 font-mono">{inv.dueDate}</td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => onNavigate('/fees')}
                            className="text-xs text-emerald-600 hover:text-emerald-800 font-semibold hover:underline cursor-pointer"
                          >
                            View Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Module Command Center */}
        <div className="col-span-12 xl:col-span-4 space-y-4">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>System & Operations Command Hub</CardTitle>
              <CardDescription>Instant routing to active enterprise school modules</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <button
                onClick={() => onNavigate('/academic-years')}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/50 text-xs font-semibold text-emerald-900 text-left transition-colors cursor-pointer"
              >
                <span>Academic Sessions, Terms & Calendar</span>
                <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              </button>
              <button
                onClick={() => onNavigate('/roles-permissions')}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left transition-colors cursor-pointer"
              >
                <span>22 RBAC Roles Matrix</span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                onClick={() => onNavigate('/audit-logs')}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left transition-colors cursor-pointer"
              >
                <span>Immutable Audit Trail</span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                onClick={() => onNavigate('/operations')}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left transition-colors cursor-pointer"
              >
                <span>Assets & Inventory Register</span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                onClick={() => onNavigate('/procurement')}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left transition-colors cursor-pointer"
              >
                <span>Procurement & Purchase Orders</span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                onClick={() => onNavigate('/offline-pwa')}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left transition-colors cursor-pointer"
              >
                <span>PWA & Offline Sync Manager</span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

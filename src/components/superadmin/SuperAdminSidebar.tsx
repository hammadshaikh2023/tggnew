import React, { useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  Clock,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  Archive,
  Ban,
  School,
  CreditCard,
  Layers,
  Users2,
  ToggleLeft,
  DollarSign,
  BellRing,
  HardDrive,
  Terminal,
  Cpu,
  BarChart3,
  ShieldCheck,
  FileText,
  HelpCircle,
  Megaphone,
  Palette,
  Settings,
  ShieldAlert,
  Database,
  Wrench,
  ChevronDown,
  ChevronRight,
  LogOut,
  ChevronLeft,
  Eye,
  Lock,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { schoolService } from '../../services/saas/schoolService';
import { subscriptionService } from '../../services/saas/subscriptionService';
import { securityService } from '../../services/saas/securityService';
import { useSidebarResize } from '../../hooks/useSidebarResize';

export type SuperAdminNavRoute =
  | 'dashboard'
  // Schools
  | 'schools-all'
  | 'schools-add'
  | 'schools-pending'
  | 'schools-active'
  | 'schools-trial'
  | 'schools-suspended'
  | 'schools-expired'
  | 'schools-archived'
  // Campuses
  | 'campuses'
  // Subscriptions
  | 'subs-plans'
  | 'subs-features'
  | 'subs-active'
  | 'subs-trials'
  | 'subs-invoices'
  | 'subs-payments'
  | 'subs-coupons'
  // Users
  | 'users-all'
  | 'users-school-admins'
  | 'users-principals'
  | 'users-teachers'
  | 'users-parents'
  | 'users-students'
  | 'users-staff'
  // Modules & Features
  | 'modules-feature-control'
  // Payments
  | 'payments'
  // Notifications
  | 'notifications'
  // Storage
  | 'storage'
  // API Management
  | 'api-mgmt'
  // AI Management
  | 'ai-mgmt'
  // Reports
  | 'reports'
  // Audit Logs
  | 'audit-logs'
  // System Logs
  | 'system-logs'
  // Support
  | 'support'
  // Announcements
  | 'announcements'
  // Branding
  | 'branding'
  // System Settings
  | 'system-settings'
  // Security
  | 'security'
  // Backup & Restore
  | 'backup-restore'
  // Maintenance
  | 'maintenance';

interface SuperAdminSidebarProps {
  currentRoute: SuperAdminNavRoute;
  onNavigate: (route: SuperAdminNavRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSwitchToSchoolView?: () => void;
}

export const SuperAdminSidebar: React.FC<SuperAdminSidebarProps> = ({
  currentRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  onSwitchToSchoolView,
}) => {
  const [schoolsOpen, setSchoolsOpen] = useState(true);
  const [subsOpen, setSubsOpen] = useState(true);
  const [usersOpen, setUsersOpen] = useState(false);

  const metrics = schoolService.getMetrics();
  const alerts = securityService.getAlerts().filter((a) => !a.isResolved).length;

  const { width, isResizing, handleProps } = useSidebarResize({
    storageKey: 'tgg_sa_sidebar_width_v1',
    defaultWidth: 288,
    minWidth: 210,
    maxWidth: 440,
    collapsed,
  });

  return (
    <aside
      style={!collapsed ? { width: `${width}px` } : undefined}
      className={cn(
        'hidden md:flex flex-col relative bg-slate-950 text-slate-300 border-r border-slate-800 select-none z-30 sticky top-0 h-screen shrink-0',
        isResizing ? 'transition-none' : 'transition-[width] duration-200',
        collapsed && 'w-20'
      )}
    >
      {/* SaaS Global Branding */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 shrink-0 bg-slate-950">
        <div
          onClick={() => onNavigate('dashboard')}
          className={cn(
            'flex items-center gap-3 cursor-pointer overflow-hidden',
            collapsed && 'justify-center w-full'
          )}
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-emerald-950 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm tracking-tight text-white truncate">
                TGG Control Center
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold tracking-wider uppercase flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Super Admin SaaS
              </span>
            </div>
          )}
        </div>

        {!collapsed && (
          <button
            onClick={onToggleCollapse}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Switch to School OS View Banner */}
      {!collapsed && onSwitchToSchoolView && (
        <div className="p-3 mx-3 my-2 rounded-xl bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-800/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <School className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="text-left">
              <p className="text-[11px] font-bold text-white leading-tight">School OS Portal</p>
              <p className="text-[9px] text-emerald-300">View School App Shell</p>
            </div>
          </div>
          <button
            onClick={onSwitchToSchoolView}
            className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-all shadow-xs cursor-pointer"
          >
            Open
          </button>
        </div>
      )}

      {/* Navigation Links Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1 scrollbar-thin scrollbar-thumb-slate-800">
        {/* Dashboard */}
        <button
          onClick={() => onNavigate('dashboard')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'dashboard'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Dashboard</span>}
        </button>

        {/* Schools Section with Submenu */}
        <div className="pt-2">
          {!collapsed ? (
            <button
              onClick={() => setSchoolsOpen(!schoolsOpen)}
              className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white rounded-lg hover:bg-slate-900/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Schools</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 font-mono">
                  {metrics.total}
                </span>
                <ChevronDown
                  className={cn('w-3.5 h-3.5 transition-transform text-slate-400', !schoolsOpen && '-rotate-90')}
                />
              </div>
            </button>
          ) : (
            <button
              onClick={() => onNavigate('schools-all')}
              title="Schools"
              className={cn(
                'w-full flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900',
                currentRoute.startsWith('schools') && 'bg-emerald-600 text-white'
              )}
            >
              <Building2 className="w-4 h-4" />
            </button>
          )}

          {schoolsOpen && !collapsed && (
            <div className="pl-4 pr-1 py-1 space-y-0.5 border-l border-slate-800 ml-5 mt-1">
              {[
                { route: 'schools-all', label: 'All Schools', count: metrics.total },
                { route: 'schools-add', label: 'Add School', isAction: true },
                { route: 'schools-pending', label: 'Pending Schools', count: metrics.pending, badgeColor: 'bg-amber-900/60 text-amber-300' },
                { route: 'schools-active', label: 'Active Schools', count: metrics.active, badgeColor: 'bg-emerald-900/60 text-emerald-300' },
                { route: 'schools-trial', label: 'Trial Schools', count: metrics.trial, badgeColor: 'bg-blue-900/60 text-blue-300' },
                { route: 'schools-suspended', label: 'Suspended Schools', count: metrics.suspended, badgeColor: 'bg-rose-900/60 text-rose-300' },
                { route: 'schools-expired', label: 'Expired Schools', count: metrics.expired, badgeColor: 'bg-slate-800 text-slate-400' },
                { route: 'schools-archived', label: 'Archived Schools', count: metrics.archived, badgeColor: 'bg-slate-800 text-slate-400' },
              ].map((item) => (
                <button
                  key={item.route}
                  onClick={() => onNavigate(item.route as SuperAdminNavRoute)}
                  className={cn(
                    'w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left cursor-pointer',
                    currentRoute === item.route
                      ? 'bg-emerald-950 text-emerald-300 font-semibold border border-emerald-800/80'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  )}
                >
                  <div className="flex items-center gap-2">
                    {item.isAction && <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />}
                    <span>{item.label}</span>
                  </div>
                  {item.count !== undefined && item.count > 0 && (
                    <span
                      className={cn(
                        'text-[10px] px-1.5 py-0.2 rounded-full font-mono',
                        item.badgeColor || 'bg-slate-800 text-slate-400'
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Campuses */}
        <button
          onClick={() => onNavigate('campuses')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'campuses'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <School className="w-4 h-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">Campuses</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 font-mono">
                {metrics.totalCampuses}
              </span>
            </>
          )}
        </button>

        {/* Subscriptions Section with Submenu */}
        <div className="pt-2">
          {!collapsed ? (
            <button
              onClick={() => setSubsOpen(!subsOpen)}
              className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white rounded-lg hover:bg-slate-900/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Subscriptions</span>
              </div>
              <ChevronDown
                className={cn('w-3.5 h-3.5 transition-transform text-slate-400', !subsOpen && '-rotate-90')}
              />
            </button>
          ) : (
            <button
              onClick={() => onNavigate('subs-plans')}
              title="Subscriptions"
              className={cn(
                'w-full flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900',
                currentRoute.startsWith('subs') && 'bg-emerald-600 text-white'
              )}
            >
              <CreditCard className="w-4 h-4" />
            </button>
          )}

          {subsOpen && !collapsed && (
            <div className="pl-4 pr-1 py-1 space-y-0.5 border-l border-slate-800 ml-5 mt-1">
              {[
                { route: 'subs-plans', label: 'Plans (4 Tiers)' },
                { route: 'subs-features', label: 'Features & Entitlements' },
                { route: 'subs-active', label: 'Subscriptions' },
                { route: 'subs-trials', label: 'Trials' },
                { route: 'subs-invoices', label: 'Invoices' },
                { route: 'subs-payments', label: 'Payments' },
                { route: 'subs-coupons', label: 'Coupons' },
              ].map((item) => (
                <button
                  key={item.route}
                  onClick={() => onNavigate(item.route as SuperAdminNavRoute)}
                  className={cn(
                    'w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left cursor-pointer',
                    currentRoute === item.route
                      ? 'bg-emerald-950 text-emerald-300 font-semibold border border-emerald-800/80'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  )}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Users Section with Submenu */}
        <div className="pt-2">
          {!collapsed ? (
            <button
              onClick={() => setUsersOpen(!usersOpen)}
              className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white rounded-lg hover:bg-slate-900/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Users2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Users</span>
              </div>
              <ChevronDown
                className={cn('w-3.5 h-3.5 transition-transform text-slate-400', !usersOpen && '-rotate-90')}
              />
            </button>
          ) : (
            <button
              onClick={() => onNavigate('users-all')}
              title="Users"
              className={cn(
                'w-full flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900',
                currentRoute.startsWith('users') && 'bg-emerald-600 text-white'
              )}
            >
              <Users2 className="w-4 h-4" />
            </button>
          )}

          {usersOpen && !collapsed && (
            <div className="pl-4 pr-1 py-1 space-y-0.5 border-l border-slate-800 ml-5 mt-1">
              {[
                { route: 'users-all', label: 'All Users' },
                { route: 'users-school-admins', label: 'School Admins' },
                { route: 'users-principals', label: 'Principals' },
                { route: 'users-teachers', label: 'Teachers' },
                { route: 'users-parents', label: 'Parents' },
                { route: 'users-students', label: 'Students' },
                { route: 'users-staff', label: 'Staff' },
              ].map((item) => (
                <button
                  key={item.route}
                  onClick={() => onNavigate(item.route as SuperAdminNavRoute)}
                  className={cn(
                    'w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left cursor-pointer',
                    currentRoute === item.route
                      ? 'bg-emerald-950 text-emerald-300 font-semibold border border-emerald-800/80'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  )}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Modules & Feature Control */}
        <button
          onClick={() => onNavigate('modules-feature-control')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'modules-feature-control'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <ToggleLeft className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Modules & Feature Control</span>}
        </button>

        {/* Payments */}
        <button
          onClick={() => onNavigate('payments')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'payments'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <DollarSign className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Payments</span>}
        </button>

        {/* Notifications */}
        <button
          onClick={() => onNavigate('notifications')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'notifications'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <BellRing className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Notifications</span>}
        </button>

        {/* Storage */}
        <button
          onClick={() => onNavigate('storage')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'storage'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <HardDrive className="w-4 h-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">Storage</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-400 font-mono">
                {metrics.totalStorageGb} GB
              </span>
            </>
          )}
        </button>

        {/* API Management */}
        <button
          onClick={() => onNavigate('api-mgmt')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'api-mgmt'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <Terminal className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">API Management</span>}
        </button>

        {/* AI Management */}
        <button
          onClick={() => onNavigate('ai-mgmt')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'ai-mgmt'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <Cpu className="w-4 h-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">AI Management</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
                Gemini
              </span>
            </>
          )}
        </button>

        {/* Reports */}
        <button
          onClick={() => onNavigate('reports')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'reports'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <BarChart3 className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Reports</span>}
        </button>

        {/* Audit Logs */}
        <button
          onClick={() => onNavigate('audit-logs')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'audit-logs'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Audit Logs</span>}
        </button>

        {/* System Logs */}
        <button
          onClick={() => onNavigate('system-logs')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'system-logs'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <FileText className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">System Logs</span>}
        </button>

        {/* Support */}
        <button
          onClick={() => onNavigate('support')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'support'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Support</span>}
        </button>

        {/* Announcements */}
        <button
          onClick={() => onNavigate('announcements')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'announcements'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <Megaphone className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Announcements</span>}
        </button>

        {/* Branding */}
        <button
          onClick={() => onNavigate('branding')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'branding'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <Palette className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Branding</span>}
        </button>

        {/* System Settings */}
        <button
          onClick={() => onNavigate('system-settings')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'system-settings'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <Settings className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">System Settings</span>}
        </button>

        {/* Security */}
        <button
          onClick={() => onNavigate('security')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'security'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <Lock className="w-4 h-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1">Security</span>
              {alerts > 0 && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-900 text-rose-300 font-bold animate-pulse">
                  {alerts} Alert{alerts > 1 ? 's' : ''}
                </span>
              )}
            </>
          )}
        </button>

        {/* Backup & Restore */}
        <button
          onClick={() => onNavigate('backup-restore')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'backup-restore'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <Database className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Backup & Restore</span>}
        </button>

        {/* Maintenance */}
        <button
          onClick={() => onNavigate('maintenance')}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
            currentRoute === 'maintenance'
              ? 'bg-emerald-600 text-white font-semibold shadow-xs'
              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
          )}
        >
          <Wrench className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="flex-1">Maintenance</span>}
        </button>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-slate-800 shrink-0 bg-slate-950 flex items-center justify-between text-[11px] text-slate-400">
        {!collapsed ? (
          <>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>SaaS Cluster Online</span>
            </div>
            <span className="font-mono text-[10px]">v2.0.0</span>
          </>
        ) : (
          <button
            onClick={onToggleCollapse}
            className="w-full flex items-center justify-center p-2 text-slate-400 hover:text-white"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mouse-Draggable Right Edge Resize Handle */}
      {!collapsed && (
        <div
          {...handleProps}
          className="absolute top-0 right-0 bottom-0 w-2 translate-x-1/2 cursor-col-resize z-40 group flex items-center justify-center"
        >
          <div
            className={cn(
              'w-0.5 h-full transition-colors',
              isResizing ? 'bg-emerald-400' : 'bg-transparent group-hover:bg-emerald-500/70'
            )}
          />
          <div
            className={cn(
              'absolute top-1/2 -translate-y-1/2 w-1.5 h-10 rounded-full transition-all shadow-sm',
              isResizing
                ? 'bg-emerald-400 opacity-100 scale-y-110'
                : 'bg-slate-600/80 opacity-0 group-hover:opacity-100 group-hover:bg-emerald-400'
            )}
          />
        </div>
      )}
    </aside>
  );
};

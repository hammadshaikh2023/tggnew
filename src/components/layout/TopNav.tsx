import React from 'react';
import {
  Menu,
  Building2,
  UserCheck2,
  Wifi,
  WifiOff,
  Bell,
  Search,
  LogOut,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { RoleBadge } from '../ui/RoleBadge';

interface TopNavProps {
  session: UserSession | null;
  onOpenRoleSwitcher: () => void;
  onOpenMobileMenu: () => void;
  onOpenNotifications: () => void;
  onOpenSearch: () => void;
  onLogout: () => void;
  onSwitchToSuperAdmin?: () => void;
  isOnline: boolean;
  pendingSyncCount: number;
}

export const TopNav: React.FC<TopNavProps> = ({
  session,
  onOpenRoleSwitcher,
  onOpenMobileMenu,
  onOpenNotifications,
  onOpenSearch,
  onLogout,
  onSwitchToSuperAdmin,
  isOnline,
  pendingSyncCount,
}) => {
  const isSuperAdmin = session?.activeRole === 'super_admin';

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20 shrink-0">
      {/* Mobile Toggle & Left Campus Context */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Tenant & Campus Indicator */}
        <div className="flex items-center gap-2 text-slate-800">
          <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-900 leading-tight">
                {session?.organizationName || 'The Great Garden'}
              </span>
              <span className="text-[10px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-semibold">
                Multi-Tenant
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-medium truncate max-w-[180px] sm:max-w-xs">
              {session?.campusName || 'Main Campus (Senior & Middle)'}
            </span>
          </div>
        </div>
      </div>

      {/* Center/Right Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Switch to Super Admin Control Center */}
        {onSwitchToSuperAdmin && (
          <button
            onClick={onSwitchToSuperAdmin}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-950 bg-gradient-to-r from-emerald-100 to-teal-100 hover:from-emerald-200 hover:to-teal-200 border border-emerald-300 rounded-xl transition-all cursor-pointer shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            <span>SaaS Control Center</span>
          </button>
        )}

        {/* Global Search Bar trigger */}
        <button
          onClick={onOpenSearch}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 rounded-lg transition-all w-40 lg:w-56"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <span className="truncate">Search records...</span>
          <kbd className="hidden lg:inline-block ml-auto text-[10px] bg-white border border-slate-200 rounded px-1 text-slate-400">
            ⌘K
          </kbd>
        </button>

        {/* Live Network & Offline Status */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
            isOnline
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}
          title={isOnline ? 'Online - Full Server Sync' : 'Offline Mode - Local PWA Cache active'}
        >
          {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600 animate-pulse" />}
          <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
          {pendingSyncCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px]">
              {pendingSyncCount}
            </span>
          )}
        </div>

        {/* 22-Role Switcher Demo Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenRoleSwitcher}
          leftIcon={<UserCheck2 className="w-3.5 h-3.5 text-emerald-600" />}
          className="font-semibold text-xs border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/60 text-emerald-900"
        >
          <span className="hidden md:inline">Switch Role</span>
          <span className="md:hidden">Role</span>
          {session?.activeRole && (
            <span className="ml-1 hidden xl:inline">
              (<RoleBadge role={session.activeRole} size="sm" />)
            </span>
          )}
        </Button>

        {/* Notification Bell */}
        <button
          onClick={onOpenNotifications}
          className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
        </button>

        {/* Logout / Reset session */}
        <button
          onClick={onLogout}
          title="Sign Out / Switch Account"
          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

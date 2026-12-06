import React, { useState } from 'react';
import {
  ShieldCheck,
  Search,
  BellRing,
  Globe2,
  Lock,
  ExternalLink,
  ChevronDown,
  Layers,
  School,
  Sparkles,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { schoolService } from '../../services/saas/schoolService';
import { subscriptionService } from '../../services/saas/subscriptionService';
import { securityService } from '../../services/saas/securityService';
import { Badge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';

interface SuperAdminTopNavProps {
  session: UserSession | null;
  onSwitchToSchoolView?: () => void;
  onOpenSearch?: () => void;
}

export const SuperAdminTopNav: React.FC<SuperAdminTopNavProps> = ({
  session,
  onSwitchToSchoolView,
  onOpenSearch,
}) => {
  const metrics = schoolService.getMetrics();
  const revenue = subscriptionService.getRevenueMetrics();
  const alerts = securityService.getAlerts().filter((a) => !a.isResolved).length;

  return (
    <header className="h-16 bg-slate-900 border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 text-white select-none">
      {/* Left: Quick System Pulse / Breadcrumb */}
      <div className="flex items-center gap-3">
        <div className="hidden lg:flex items-center gap-2 text-xs">
          <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Global Cluster Active
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400">
            Schools: <strong className="text-white">{metrics.active}</strong> Active / {metrics.total} Total
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400">
            MRR: <strong className="text-emerald-400">${revenue.mrr.toLocaleString()}</strong>
          </span>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3 ml-auto">
        {/* Switch View Button */}
        {onSwitchToSchoolView && (
          <button
            onClick={onSwitchToSchoolView}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-all cursor-pointer shadow-2xs"
          >
            <School className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Open School OS</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </button>
        )}

        {/* Security Alert Indicator */}
        {alerts > 0 && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs font-bold animate-pulse">
            <Lock className="w-3.5 h-3.5" />
            <span>{alerts} Alert{alerts > 1 ? 's' : ''}</span>
          </div>
        )}

        {/* Super Admin User Capsule */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
          <Avatar
            name={session?.fullName || 'Alexander Wright'}
            size="sm"
            src={session?.avatarUrl}
            status="online"
          />
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-bold text-white truncate max-w-[130px]">
              {session?.fullName || 'Super Admin'}
            </span>
            <span className="text-[10px] text-emerald-400 font-mono">SAAS SUPER ADMIN</span>
          </div>
        </div>
      </div>
    </header>
  );
};

import React, { useState, useEffect } from 'react';
import { ShieldAlert, LogOut, Lock, UserCheck, AlertTriangle } from 'lucide-react';
import { impersonationService } from '../../services/saas/impersonationService';
import { ImpersonationSession } from '../../types/saas';
import { Button } from '../ui/Button';

export const ImpersonationBanner: React.FC = () => {
  const [session, setSession] = useState<ImpersonationSession | null>(impersonationService.getSession());

  useEffect(() => {
    return impersonationService.subscribe((s) => setSession(s));
  }, []);

  if (!session || !session.isImpersonating) return null;

  return (
    <div className="sticky top-0 z-50 bg-gradient-to-r from-amber-600 via-rose-600 to-amber-700 text-white px-4 py-2.5 shadow-xl flex flex-wrap items-center justify-between gap-3 border-b-2 border-amber-300">
      <div className="flex items-center gap-3">
        <div className="p-1.5 rounded-lg bg-black/20 text-white">
          <ShieldAlert className="w-5 h-5 animate-pulse" />
        </div>
        <div className="text-xs">
          <div className="flex items-center gap-2 font-bold uppercase tracking-wider">
            <span>SECURE IMPERSONATION ACTIVE</span>
            <span className="px-1.5 py-0.2 rounded bg-black/30 text-[10px] font-mono">
              Audit ID: {session.auditLogId.substring(0, 14)}...
            </span>
          </div>
          <p className="text-[11px] opacity-95 mt-0.5">
            Logged in as <strong>{session.targetRole.toUpperCase()}</strong> at{' '}
            <strong>{session.targetSchoolName}</strong> on behalf of{' '}
            <span className="underline">{session.originalAdminName}</span>. Reason: "{session.reason}"
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[10px] bg-black/30 px-2 py-1 rounded font-mono hidden sm:inline-block">
          All actions immutable & audited
        </span>
        <button
          onClick={() => impersonationService.stopImpersonation()}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-rose-800 hover:bg-rose-50 text-xs font-bold rounded-lg shadow-md transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit Impersonation</span>
        </button>
      </div>
    </div>
  );
};

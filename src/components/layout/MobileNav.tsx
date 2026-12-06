import React from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CreditCard,
  Layers,
  X,
  School,
} from 'lucide-react';
import { MAIN_NAVIGATION } from '../../config/navigation.config';
import { UserSession } from '../../types/auth';
import { RoleBadge } from '../ui/RoleBadge';
import { cn } from '../../utils/cn';

interface MobileNavProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentPath,
  onNavigate,
  isOpen,
  onClose,
  session,
}) => {
  return (
    <>
      {/* Bottom Navigation Bar for Handheld Devices */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-200 z-30 flex items-center justify-around px-2 shadow-lg">
        <button
          onClick={() => onNavigate('/dashboard')}
          className={cn(
            'flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-medium transition-colors',
            currentPath === '/dashboard' ? 'text-emerald-700 font-bold' : 'text-slate-500'
          )}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span>Overview</span>
        </button>

        <button
          onClick={() => onNavigate('/students')}
          className={cn(
            'flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-medium transition-colors',
            currentPath === '/students' ? 'text-emerald-700 font-bold' : 'text-slate-500'
          )}
        >
          <Users className="w-5 h-5 mb-0.5" />
          <span>Students</span>
        </button>

        <button
          onClick={() => onNavigate('/attendance')}
          className={cn(
            'flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-medium transition-colors',
            currentPath === '/attendance' ? 'text-emerald-700 font-bold' : 'text-slate-500'
          )}
        >
          <CalendarCheck className="w-5 h-5 mb-0.5" />
          <span>Attendance</span>
        </button>

        <button
          onClick={() => onNavigate('/fees')}
          className={cn(
            'flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-medium transition-colors',
            currentPath === '/fees' ? 'text-emerald-700 font-bold' : 'text-slate-500'
          )}
        >
          <CreditCard className="w-5 h-5 mb-0.5" />
          <span>Fees</span>
        </button>

        <button
          onClick={onClose}
          className={cn(
            'flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-medium transition-colors',
            isOpen ? 'text-emerald-700 font-bold' : 'text-slate-500'
          )}
        >
          <Layers className="w-5 h-5 mb-0.5" />
          <span>Menu</span>
        </button>
      </nav>

      {/* Slide-out Drawer Menu */}
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onClose} />
          <div className="relative w-4/5 max-w-xs bg-slate-900 text-slate-200 h-full flex flex-col z-10 shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
                  <School className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white leading-tight">The Great Garden</h4>
                  <p className="text-[10px] text-emerald-400 font-medium">School OS Mobile</p>
                </div>
              </div>
              <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {session && (
              <div className="p-4 border-b border-slate-800 bg-slate-950/50">
                <p className="text-xs font-semibold text-white truncate">{session.fullName}</p>
                <p className="text-[11px] text-slate-400 truncate mb-1">{session.email}</p>
                <RoleBadge role={session.activeRole} size="sm" />
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {MAIN_NAVIGATION.map((sec, i) => (
                <div key={i} className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 mb-1">
                    {sec.title}
                  </p>
                  {sec.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        onNavigate(item.href);
                        onClose();
                      }}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-left',
                        currentPath === item.href
                          ? 'bg-emerald-600 text-white font-semibold'
                          : 'text-slate-300 hover:bg-slate-800'
                      )}
                    >
                      <span>{item.title}</span>
                      {item.badge && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

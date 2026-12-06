import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  CalendarCheck,
  BookOpen,
  FileSpreadsheet,
  Clock,
  Download,
  Award,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  Sparkles,
  ChevronRight,
  Shield,
  Briefcase,
  Home,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { authService } from '../../../services/auth/authService';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

export type TeacherPortalTab =
  | 'dashboard'
  | 'classes'
  | 'students'
  | 'attendance'
  | 'homework'
  | 'exams'
  | 'timetable'
  | 'materials'
  | 'library'
  | 'leave'
  | 'performance';

interface TeacherPortalLayoutProps {
  currentTab: TeacherPortalTab;
  onTabChange: (tab: TeacherPortalTab) => void;
  children: React.ReactNode;
  session: UserSession | null;
  onSwitchRole?: () => void;
}

export const TeacherPortalLayout: React.FC<TeacherPortalLayoutProps> = ({
  currentTab,
  onTabChange,
  children,
  session,
  onSwitchRole,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: TeacherPortalTab; label: string; icon: React.FC<{ className?: string }>; badge?: string }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'classes', label: 'My Classes', icon: Home, badge: '3 Classes' },
    { id: 'students', label: 'My Students', icon: Users },
    { id: 'attendance', label: 'Mark Attendance', icon: CalendarCheck, badge: 'Daily' },
    { id: 'homework', label: 'Homework & Tasks', icon: BookOpen, badge: '2 Active' },
    { id: 'exams', label: 'Tests & Exams', icon: FileSpreadsheet },
    { id: 'timetable', label: 'Weekly Schedule', icon: Clock },
    { id: 'materials', label: 'Study Materials', icon: Download },
    { id: 'library', label: 'Digital Library', icon: BookOpen, badge: '14C' },
    { id: 'leave', label: 'Leave & Absence', icon: Briefcase },
    { id: 'performance', label: 'My Evaluations', icon: Award },
  ];

  return (
    <div className="h-screen bg-slate-100 flex flex-col md:flex-row text-slate-900 font-sans antialiased overflow-hidden">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-emerald-900 text-white px-4 py-3 flex items-center justify-between shadow-md sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-700 flex items-center justify-center font-black text-sm">
            TG
          </div>
          <div>
            <span className="font-bold text-xs block leading-tight">The Great Garden</span>
            <span className="text-[10px] text-emerald-300 font-semibold tracking-wider uppercase">Teacher Portal</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg bg-emerald-800 text-white"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Desktop & Mobile Drawer Sidebar */}
      <aside
        className={`w-60 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 transition-all z-30 h-full ${
          mobileMenuOpen ? 'fixed inset-y-0 left-0 flex' : 'hidden md:flex'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-black shadow-md">
            TG
          </div>
          <div>
            <h2 className="font-bold text-sm text-white leading-tight">The Great Garden</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Faculty Portal</span>
            </div>
          </div>
        </div>

        {/* Current Educator Card */}
        <div className="p-3.5 mx-3 my-3 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center gap-3">
          <img
            src={session?.avatarUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'}
            alt="Educator"
            className="w-10 h-10 rounded-xl object-cover ring-2 ring-emerald-500/40"
          />
          <div className="overflow-hidden">
            <h4 className="font-bold text-xs text-white truncate">{session?.fullName || 'Educator Profile'}</h4>
            <p className="text-[10px] text-emerald-400 font-medium truncate">Lead Biology & STEM Faculty</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto py-2 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm font-bold'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-md font-bold ${
                      isActive ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Switch Role / Logout */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          {onSwitchRole && (
            <button
              onClick={onSwitchRole}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 text-xs font-semibold transition-colors"
            >
              <div className="flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>Switch Role</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
            </button>
          )}

          <div className="px-3 py-1 flex items-center justify-between text-[10px] text-slate-500">
            <span>The Great Garden v5.0</span>
            <span className="font-mono text-emerald-500">ONLINE</span>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto w-full">
        {/* Workspace Top Banner */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 2xl:px-10 py-3.5 hidden md:flex items-center justify-between sticky top-0 z-20 shadow-xs shrink-0 w-full">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold text-slate-800 capitalize">
              {navItems.find((n) => n.id === currentTab)?.label || 'Teacher Portal'}
            </h1>
            <Badge variant="emerald" size="sm">Main Campus</Badge>
            <Badge variant="slate" size="sm">AY 2026-2027</Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
              <CalendarCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
          </div>
        </header>

        {/* Dynamic Tab Body */}
        <div className="px-4 sm:px-6 lg:px-8 2xl:px-10 py-5 sm:py-6 flex-1 w-full min-w-0 max-w-none">
          {children}
        </div>
      </main>
    </div>
  );
};

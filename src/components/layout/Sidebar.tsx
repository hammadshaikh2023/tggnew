import React from 'react';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  CalendarCheck,
  CreditCard,
  Building2,
  FileCheck2,
  Settings,
  ShieldAlert,
  ClipboardList,
  Sparkles,
  Layers,
  ChevronLeft,
  ChevronRight,
  School,
  WifiOff,
  UserCog,
  FlaskConical,
  Briefcase,
  UserCheck,
  Shield,
  Package,
  ShoppingBag,
  Wrench,
  DollarSign,
  MessageSquare,
  ShieldCheck,
  Headphones,
  BookOpen,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import { MAIN_NAVIGATION } from '../../config/navigation.config';
import { UserSession } from '../../types/auth';
import { can } from '../../shared/authorization/can';
import { RoleBadge } from '../ui/RoleBadge';
import { cn } from '../../utils/cn';
import { useSidebarResize } from '../../hooks/useSidebarResize';

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  session: UserSession | null;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  LayoutDashboard: <LayoutDashboard className="w-4 h-4 shrink-0" />,
  Users: <Users className="w-4 h-4 shrink-0" />,
  GraduationCap: <GraduationCap className="w-4 h-4 shrink-0" />,
  CalendarCheck: <CalendarCheck className="w-4 h-4 shrink-0" />,
  CreditCard: <CreditCard className="w-4 h-4 shrink-0" />,
  Building2: <Building2 className="w-4 h-4 shrink-0" />,
  FileCheck2: <FileCheck2 className="w-4 h-4 shrink-0" />,
  Settings: <Settings className="w-4 h-4 shrink-0" />,
  ShieldAlert: <ShieldAlert className="w-4 h-4 shrink-0" />,
  ClipboardList: <ClipboardList className="w-4 h-4 shrink-0" />,
  Sparkles: <Sparkles className="w-4 h-4 shrink-0" />,
  Layers: <Layers className="w-4 h-4 shrink-0" />,
  WifiOff: <WifiOff className="w-4 h-4 shrink-0" />,
  UserCog: <UserCog className="w-4 h-4 shrink-0" />,
  FlaskConical: <FlaskConical className="w-4 h-4 shrink-0" />,
  Briefcase: <Briefcase className="w-4 h-4 shrink-0" />,
  UserCheck: <UserCheck className="w-4 h-4 shrink-0" />,
  Shield: <Shield className="w-4 h-4 shrink-0" />,
  Package: <Package className="w-4 h-4 shrink-0" />,
  ShoppingBag: <ShoppingBag className="w-4 h-4 shrink-0" />,
  Wrench: <Wrench className="w-4 h-4 shrink-0" />,
  DollarSign: <DollarSign className="w-4 h-4 shrink-0" />,
  MessageSquare: <MessageSquare className="w-4 h-4 shrink-0" />,
  ShieldCheck: <ShieldCheck className="w-4 h-4 shrink-0" />,
  Headphones: <Headphones className="w-4 h-4 shrink-0" />,
  BookOpen: <BookOpen className="w-4 h-4 shrink-0" />,
  UtensilsCrossed: <UtensilsCrossed className="w-4 h-4 shrink-0" />,
  Zap: <Zap className="w-4 h-4 shrink-0" />,
};

export const Sidebar: React.FC<SidebarProps> = ({
  currentPath,
  onNavigate,
  collapsed,
  onToggleCollapse,
  session,
}) => {
  const { width, isResizing, handleProps } = useSidebarResize({
    storageKey: 'tgg_main_sidebar_width_v1',
    defaultWidth: 268,
    minWidth: 200,
    maxWidth: 440,
    collapsed,
  });

  return (
    <aside
      style={!collapsed ? { width: `${width}px` } : undefined}
      className={cn(
        'hidden md:flex flex-col relative bg-slate-900 text-slate-300 border-r border-slate-800 select-none z-30 sticky top-0 h-screen shrink-0',
        isResizing ? 'transition-none' : 'transition-[width] duration-200',
        collapsed && 'w-16'
      )}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 shrink-0">
        <div
          onClick={() => onNavigate('/architecture')}
          className={cn(
            'flex items-center gap-3 cursor-pointer overflow-hidden transition-opacity',
            collapsed && 'justify-center w-full'
          )}
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-950 shrink-0">
            <School className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm tracking-tight text-white truncate">
                The Great Garden
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold tracking-wider uppercase">
                School OS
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

      {/* User Context Preview in Sidebar */}
      {session && !collapsed && (
        <div className="p-3 mx-3 my-2 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
            {session.fullName.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">{session.fullName}</p>
            <RoleBadge role={session.activeRole} size="sm" />
          </div>
        </div>
      )}

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-6">
        {MAIN_NAVIGATION.map((section, idx) => {
          // Filter items by user role authorization
          const visibleItems = section.items.filter((item) => {
            if (!item.requiredModule) return true;
            return can(session, item.requiredModule, item.requiredAction || 'view');
          });

          if (visibleItems.length === 0) return null;

          return (
            <div key={idx} className="space-y-1">
              {!collapsed && (
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1.5">
                  {section.title}
                </p>
              )}
              {visibleItems.map((item) => {
                const isActive =
                  currentPath === item.href ||
                  (item.href !== '/' && currentPath.startsWith(item.href + '/'));
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.href)}
                    title={item.title}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group cursor-pointer text-left',
                      isActive
                        ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/80'
                    )}
                  >
                    <span className={cn(isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200')}>
                      {ICON_MAP[item.icon] || <Layers className="w-4 h-4 shrink-0" />}
                    </span>
                    {!collapsed && <span className="truncate flex-1">{item.title}</span>}
                    {!collapsed && item.badge && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-slate-700 font-mono">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-slate-800 shrink-0">
        {collapsed ? (
          <button
            onClick={onToggleCollapse}
            className="w-full flex items-center justify-center p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between text-[10px] text-slate-400 px-2 font-mono">
            <span>TGG OS v1.0.0</span>
            <span className="text-emerald-400">PWA Ready</span>
          </div>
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

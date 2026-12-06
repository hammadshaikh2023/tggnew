import React from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  UserCheck,
  Users,
  Layers,
  BookOpen,
  CheckSquare,
  DollarSign,
  FileText,
  Calendar,
  CalendarCheck,
  Bell,
  MessageSquare,
  Library,
  Bus,
  Home,
  Briefcase,
  BarChart3,
  Sparkles,
  ShieldCheck,
  Shield,
  Settings,
  Award,
  HeartPulse,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileCheck2,
  Trophy,
  Package,
  ShoppingBag,
  Wrench,
  ShieldAlert,
  Headphones,
  Zap,
  Database,
  CheckCircle2,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { RoleBadge } from '../ui/RoleBadge';
import { useSidebarResize } from '../../hooks/useSidebarResize';

export type SchoolNavRoute =
  | 'dashboard'
  | 'admissions'
  | 'students'
  | 'official-records'
  | 'student-services'
  | 'student-life'
  | 'enrollment'
  | 'promotion'
  | 'teachers'
  | 'parents'
  | 'academic-years'
  | 'academic-calendar'
  | 'academic-assignments'
  | 'curriculum'
  | 'classes'
  | 'subjects'
  | 'attendance'
  | 'marks-entry'
  | 'fees'
  | 'health'
  | 'homework'
  | 'timetable'
  | 'exams'
  | 'exam-operations'
  | 'notices'
  | 'communication'
  | 'front-office'
  | 'safety'
  | 'it-service-desk'
  | 'lms'
  | 'library'
  | 'transport'
  | 'hostel'
  | 'operations'
  | 'procurement'
  | 'maintenance'
  | 'fixed-assets'
  | 'assets'
  | 'hr'
  | 'reports'
  | 'ai'
  | 'roles-permissions'
  | 'settings'
  | 'integrations'
  | 'store'
  | 'executive'
  | 'disaster-recovery'
  | 'release-readiness'
  | 'testing-suite'
  | 'architecture';

interface SchoolAdminSidebarProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
  activeRoute?: SchoolNavRoute;
  onRouteChange?: (route: SchoolNavRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  session: UserSession | null;
  onSwitchToSuperAdmin?: () => void;
}

interface NavItem {
  id: SchoolNavRoute;
  path: string;
  label: string;
  icon: React.ElementType;
  badge?: string;
  badgeVariant?: 'emerald' | 'blue' | 'amber' | 'purple';
  category: 'Core' | 'Academic' | 'Administration' | 'Operations' | 'System';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'executive', path: '/executive', label: 'Executive Command', icon: Sparkles, badge: 'Phase 22A', badgeVariant: 'emerald', category: 'Core' },
  { id: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, category: 'Core' },
  { id: 'admissions', path: '/admissions', label: 'Admissions & Intake', icon: UserCheck, badge: 'Phase 16A', badgeVariant: 'emerald', category: 'Core' },
  { id: 'students', path: '/students', label: 'Students', icon: GraduationCap, badge: '1,840', badgeVariant: 'emerald', category: 'Core' },
  { id: 'enrollment', path: '/enrollment', label: 'Student Enrollments', icon: UserCheck, badge: 'Phase 7D', badgeVariant: 'emerald', category: 'Core' },
  { id: 'promotion', path: '/promotion', label: 'Student Promotion & Repeat', icon: Sparkles, badge: 'Phase 7E', badgeVariant: 'emerald', category: 'Core' },
  { id: 'teachers', path: '/teachers', label: 'Teachers', icon: UserCheck, badge: '88', badgeVariant: 'blue', category: 'Core' },
  { id: 'parents', path: '/parents', label: 'Parents & Guardians', icon: Users, badge: '1,420', badgeVariant: 'purple', category: 'Core' },

  { id: 'classes', path: '/classes', label: 'Classes & Sections', icon: Layers, category: 'Academic' },
  { id: 'academic-assignments', path: '/academic-assignments', label: 'Teacher Assignments', icon: UserCheck, badge: 'Phase 7C', badgeVariant: 'purple', category: 'Academic' },
  { id: 'curriculum', path: '/curriculum', label: 'Curriculum & Syllabus', icon: BookOpen, badge: 'Phase 7C', badgeVariant: 'emerald', category: 'Academic' },
  { id: 'academic-years', path: '/academic-years', label: 'Academic Sessions & Terms', icon: Calendar, badge: 'Phase 7A', badgeVariant: 'emerald', category: 'Academic' },
  { id: 'academic-calendar', path: '/academic-calendar', label: 'Academic Calendar', icon: CalendarCheck, category: 'Academic' },
  { id: 'subjects', path: '/subjects', label: 'Subjects Catalog', icon: BookOpen, category: 'Academic' },
  { id: 'attendance', path: '/attendance', label: 'Attendance', icon: CheckSquare, badge: 'Live', badgeVariant: 'emerald', category: 'Academic' },
  { id: 'homework', path: '/homework', label: 'Homework', icon: FileText, category: 'Academic' },
  { id: 'timetable', path: '/timetable', label: 'Timetable', icon: Calendar, category: 'Academic' },
  { id: 'exams', path: '/exams', label: 'Tests & Exams', icon: Award, badge: 'Phase 11A', badgeVariant: 'purple', category: 'Academic' },
  { id: 'exam-operations', path: '/exam-operations', label: 'Exam Operations', icon: CalendarCheck, badge: 'Phase 11B', badgeVariant: 'emerald', category: 'Academic' },
  { id: 'marks-entry', path: '/marks-entry', label: 'Marks & Grading', icon: FileSpreadsheet, badge: 'Phase 11C', badgeVariant: 'emerald', category: 'Academic' },
  { id: 'lms', path: '/lms', label: 'LMS & Digital Classroom', icon: BookOpen, badge: 'Phase 20A', badgeVariant: 'emerald', category: 'Academic' },

  { id: 'fees', path: '/fees', label: 'Fees & Finance', icon: DollarSign, badge: '$124k', badgeVariant: 'amber', category: 'Administration' },
  { id: 'official-records', path: '/official-records', label: 'Official Records & Alumni', icon: FileCheck2, badge: 'Phase 17C', badgeVariant: 'emerald', category: 'Administration' },
  { id: 'student-life', path: '/student-life', label: 'Student Life & Houses', icon: Trophy, badge: 'Phase 17D', badgeVariant: 'emerald', category: 'Administration' },
  { id: 'student-services', path: '/student-services', label: 'Student Services & Safeguarding', icon: Shield, badge: 'Phase 17A', badgeVariant: 'emerald', category: 'Administration' },
  { id: 'health', path: '/health', label: 'School Health & Clinic', icon: HeartPulse, badge: 'Phase 17B', badgeVariant: 'emerald', category: 'Administration' },
  { id: 'hr', path: '/hr', label: 'HR & Workforce', icon: Briefcase, badge: 'Phase 15A', badgeVariant: 'emerald', category: 'Administration' },
  { id: 'notices', path: '/notice-board', label: 'Notice Board', icon: Bell, category: 'Administration' },
  { id: 'communication', path: '/communications', label: 'Communications Hub', icon: MessageSquare, badge: 'Phase 19A', badgeVariant: 'emerald', category: 'Administration' },
  { id: 'front-office', path: '/front-office', label: 'Front Office & Visitors', icon: UserCheck, badge: 'Phase 19B', badgeVariant: 'emerald', category: 'Administration' },
  { id: 'safety', path: '/safety', label: 'School Safety & Emergency', icon: ShieldAlert, badge: 'Phase 19C', badgeVariant: 'emerald', category: 'Administration' },
  { id: 'it-service-desk', path: '/it', label: 'IT Service Desk & Tech Ops', icon: Headphones, badge: 'Phase 19D', badgeVariant: 'emerald', category: 'Administration' },

  { id: 'operations', path: '/operations', label: 'Assets & Inventory', icon: Package, badge: 'Phase 18A', badgeVariant: 'emerald', category: 'Operations' },
  { id: 'procurement', path: '/procurement', label: 'Procurement & Purchasing', icon: ShoppingBag, badge: 'Phase 18B', badgeVariant: 'emerald', category: 'Operations' },
  { id: 'maintenance', path: '/maintenance', label: 'Facilities Maintenance', icon: Wrench, badge: 'Phase 18C', badgeVariant: 'emerald', category: 'Operations' },
  { id: 'fixed-assets', path: '/fixed-assets', label: 'Fixed Asset Accounting', icon: DollarSign, badge: 'Phase 18D', badgeVariant: 'emerald', category: 'Operations' },
  { id: 'library', path: '/library', label: 'Library', icon: Library, badge: 'Phase 14A', badgeVariant: 'emerald', category: 'Operations' },
  { id: 'transport', path: '/transport', label: 'Transport', icon: Bus, badge: 'Phase 13A', badgeVariant: 'emerald', category: 'Operations' },
  { id: 'hostel', path: '/hostel', label: 'Hostel', icon: Home, category: 'Operations' },
  { id: 'store', path: '/store', label: 'School Store & Uniforms', icon: ShoppingBag, badge: 'Phase 21B', badgeVariant: 'emerald', category: 'Operations' },
  { id: 'reports', path: '/reports', label: 'Reports', icon: BarChart3, category: 'Operations' },

  { id: 'ai', path: '/ai-assistant', label: 'AI Assistant', icon: Sparkles, badge: 'Gemini 2.5', badgeVariant: 'purple', category: 'System' },
  { id: 'roles-permissions', path: '/roles-permissions', label: 'Roles & Permissions', icon: ShieldCheck, category: 'System' },
  { id: 'integrations', path: '/integrations', label: 'Integration Hub & API', icon: Zap, badge: 'Phase 22B', badgeVariant: 'emerald', category: 'System' },
  { id: 'disaster-recovery', path: '/disaster-recovery', label: 'Disaster Recovery', icon: Database, badge: 'Phase 22E', badgeVariant: 'emerald', category: 'System' },
  { id: 'release-readiness', path: '/release-readiness', label: 'Release Readiness', icon: CheckCircle2, badge: 'Phase 22F', badgeVariant: 'emerald', category: 'System' },
  { id: 'settings', path: '/settings', label: 'Settings', icon: Settings, category: 'System' },
];

export const SchoolAdminSidebar: React.FC<SchoolAdminSidebarProps> = ({
  currentPath,
  onNavigate,
  activeRoute,
  onRouteChange,
  collapsed,
  onToggleCollapse,
  session,
  onSwitchToSuperAdmin,
}) => {
  const categories: ('Core' | 'Academic' | 'Administration' | 'Operations' | 'System')[] = [
    'Core',
    'Academic',
    'Administration',
    'Operations',
    'System',
  ];

  const { width, isResizing, handleProps } = useSidebarResize({
    storageKey: 'tgg_school_sidebar_width_v1',
    defaultWidth: 280,
    minWidth: 200,
    maxWidth: 440,
    collapsed,
  });

  const handleItemClick = (item: NavItem) => {
    if (onNavigate) {
      onNavigate(item.path);
    } else if (onRouteChange) {
      onRouteChange(item.id);
    }
  };

  const isCurrentActive = (item: NavItem) => {
    if (currentPath) {
      return currentPath === item.path || currentPath.startsWith(`${item.path}/`);
    }
    return activeRoute === item.id;
  };

  return (
    <aside
      style={!collapsed ? { width: `${width}px` } : undefined}
      className={`hidden md:flex flex-col relative bg-slate-900 border-r border-slate-800 text-slate-300 select-none z-30 shrink-0 h-full ${
        isResizing ? 'transition-none' : 'transition-[width] duration-200'
      } ${collapsed ? 'w-16' : ''}`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800 bg-slate-950/60">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-black text-lg shadow-md shrink-0 ring-2 ring-emerald-400/20">
            TG
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="font-extrabold text-sm text-white tracking-tight leading-none truncate">
                The Great Garden
              </span>
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                School OS
              </span>
            </div>
          )}
        </div>

        <button
          onClick={onToggleCollapse}
          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
        {categories.map((cat) => {
          const items = NAV_ITEMS.filter((item) => item.category === cat);
          if (items.length === 0) return null;

          return (
            <div key={cat} className="space-y-1">
              {!collapsed && (
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  {cat}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = isCurrentActive(item);

                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    title={item.label}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm font-bold ring-1 ring-emerald-400/40'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    {!collapsed && (
                      <span className="flex-1 text-left truncate">{item.label}</span>
                    )}
                    {!collapsed && item.badge && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold shrink-0 ${
                          isActive
                            ? 'bg-emerald-700 text-white'
                            : item.badgeVariant === 'emerald'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : item.badgeVariant === 'blue'
                            ? 'bg-blue-950 text-blue-300 border border-blue-800'
                            : item.badgeVariant === 'amber'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-purple-950 text-purple-300 border border-purple-800'
                        }`}
                      >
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

      {/* Footer Switch to Super Admin & Session Info */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/40 space-y-2">
        {onSwitchToSuperAdmin && (
          <button
            onClick={onSwitchToSuperAdmin}
            className={`w-full flex items-center gap-2 p-2 rounded-xl text-xs font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-800 hover:bg-emerald-900/60 transition-all cursor-pointer ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Switch to SaaS Control Center"
          >
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            {!collapsed && <span className="truncate">SaaS Control Center</span>}
          </button>
        )}

        {!collapsed && session && (
          <div className="px-2 pt-1 flex items-center justify-between text-[11px] text-slate-400">
            <span className="truncate font-semibold text-slate-300">{session.fullName}</span>
            <RoleBadge role={session.activeRole} size="sm" />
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
            className={`w-0.5 h-full transition-colors ${
              isResizing ? 'bg-emerald-400' : 'bg-transparent group-hover:bg-emerald-500/70'
            }`}
          />
          <div
            className={`absolute top-1/2 -translate-y-1/2 w-1.5 h-10 rounded-full transition-all shadow-sm ${
              isResizing
                ? 'bg-emerald-400 opacity-100 scale-y-110'
                : 'bg-slate-600/80 opacity-0 group-hover:opacity-100 group-hover:bg-emerald-400'
            }`}
          />
        </div>
      )}
    </aside>
  );
};

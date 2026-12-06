import React, { useState, useEffect } from 'react';
import {
  Home,
  Calendar,
  FileText,
  Award,
  DollarSign,
  Clock,
  Bell,
  MessageSquare,
  FileCheck,
  LifeBuoy,
  ShieldCheck,
  Smartphone,
  ChevronRight,
  Sparkles,
  LogOut,
  User,
  Shield,
  Layers,
  Bus,
  BookOpen,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { authService } from '../../../services/auth/authService';
import { parentPortalService } from '../../../services/parents/parentPortalService';
import { StudentSummaryForParent } from '../../../types/parent';
import { ChildSwitcher } from './ChildSwitcher';
import { ParentBottomNav, ParentPortalTab } from './ParentBottomNav';
import { ParentDashboardView } from './ParentDashboardView';
import { ParentAttendanceView } from './ParentAttendanceView';
import { ParentHomeworkView } from './ParentHomeworkView';
import { ParentExamsView } from './ParentExamsView';
import { ParentFeesView } from './ParentFeesView';
import { ParentTimetableView } from './ParentTimetableView';
import { ParentNoticesView } from './ParentNoticesView';
import { ParentCommunicationView } from './ParentCommunicationView';
import { ParentDocumentsView } from './ParentDocumentsView';
import { ParentRequestsView } from './ParentRequestsView';
import { ParentPickupView } from './ParentPickupView';
import { ParentNotificationsView } from './ParentNotificationsView';
import { ParentSecurityView } from './ParentSecurityView';
import { ParentTransportView } from './ParentTransportView';
import { ParentLibraryView } from './ParentLibraryView';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface ParentPortalViewProps {
  onSwitchToStaffRole?: () => void;
}

export const ParentPortalView: React.FC<ParentPortalViewProps> = ({
  onSwitchToStaffRole,
}) => {
  const session = authService.getSession();

  // Retrieve authorized children
  const [childrenList, setChildrenList] = useState<StudentSummaryForParent[]>(() =>
    parentPortalService.getAuthorizedChildren(session)
  );

  const [selectedChildId, setSelectedChildId] = useState<string>(() =>
    childrenList[0]?.id || 'std_001'
  );

  const [activeTab, setActiveTab] = useState<ParentPortalTab>('dashboard');

  const reload = () => {
    const list = parentPortalService.getAuthorizedChildren(session);
    setChildrenList(list);
    if (!list.some((c) => c.id === selectedChildId) && list[0]) {
      setSelectedChildId(list[0].id);
    }
  };

  useEffect(() => {
    const unsub = parentPortalService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [selectedChildId]);

  const selectedChild =
    childrenList.find((c) => c.id === selectedChildId) || childrenList[0];

  const unreadNoticesCount = parentPortalService
    .getNotices()
    .filter((n) => !n.isRead).length;

  interface NavTabItem {
    id: ParentPortalTab;
    label: string;
    icon: React.ElementType;
    badge?: number;
  }

  const NAV_TABS: NavTabItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'homework', label: 'Homework', icon: FileText },
    { id: 'exams', label: 'Results', icon: Award },
    { id: 'fees', label: 'Fees & Finance', icon: DollarSign },
    { id: 'timetable', label: 'Timetable', icon: Clock },
    { id: 'transport', label: 'Transport', icon: Bus },
    { id: 'library', label: 'E-Library', icon: BookOpen },
    { id: 'notices', label: 'Bulletins', icon: Bell, badge: unreadNoticesCount },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'documents', label: 'Documents', icon: FileCheck },
    { id: 'requests', label: 'Requests', icon: LifeBuoy },
    { id: 'pickups', label: 'Pickup Pass', icon: ShieldCheck },
    { id: 'notifications', label: 'Alerts Setup', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 md:pb-8 flex flex-col">
      {/* Top Mobile/Desktop App Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 2xl:px-10 py-3 shadow-xs">
        <div className="w-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-700 to-teal-600 flex items-center justify-center text-white font-black text-sm shadow-xs ring-2 ring-emerald-100">
              TG
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm text-slate-900 tracking-tight">
                  The Great Garden
                </span>
                <Badge variant="emerald" size="xs">
                  Parent Portal
                </Badge>
              </div>
              <p className="text-[10px] text-slate-400">
                {selectedChild?.campusName || 'Main Campus'} • {session?.fullName || 'Amanda Lawrence'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Direct Switch to Admin / Staff if applicable */}
            {session?.activeRole !== 'parent' || onSwitchToStaffRole ? (
              <Button
                variant="outline"
                size="xs"
                onClick={onSwitchToStaffRole}
                leftIcon={<Layers className="w-3.5 h-3.5 text-emerald-600" />}
                className="hidden sm:inline-flex"
              >
                Exit to Staff Console
              </Button>
            ) : null}

            {/* Notification Bell */}
            <button
              onClick={() => setActiveTab('notices')}
              className="relative p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
              title="Notices"
            >
              <Bell className="w-4 h-4" />
              {unreadNoticesCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {unreadNoticesCount}
                </span>
              )}
            </button>

            {/* Profile Avatar */}
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
              {session?.fullName ? session.fullName[0] : 'P'}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="w-full min-w-0 max-w-none px-4 sm:px-6 lg:px-8 2xl:px-10 py-5 sm:py-6 flex-1 space-y-4">
        {/* Sibling Child Switcher Bar */}
        {childrenList.length > 0 && (
          <div className="max-w-md">
            <ChildSwitcher
              childrenList={childrenList}
              selectedChildId={selectedChildId}
              onSelectChild={(id) => setSelectedChildId(id)}
            />
          </div>
        )}

        {/* Desktop Navigation Tabs */}
        <div className="hidden md:flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ParentPortalTab)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge && tab.badge > 0 ? (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-black ${
                      isActive ? 'bg-white text-emerald-800' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* View Dispatch */}
        {selectedChild ? (
          <div className="space-y-4">
            {activeTab === 'dashboard' && (
              <ParentDashboardView
                child={selectedChild}
                onNavigate={(t) => setActiveTab(t)}
                session={session}
              />
            )}

            {activeTab === 'attendance' && (
              <ParentAttendanceView
                child={selectedChild}
                onNavigateToLeaveRequest={() => setActiveTab('requests')}
                session={session}
              />
            )}

            {activeTab === 'homework' && (
              <ParentHomeworkView child={selectedChild} session={session} />
            )}

            {activeTab === 'exams' && (
              <ParentExamsView child={selectedChild} session={session} />
            )}

            {activeTab === 'fees' && (
              <ParentFeesView child={selectedChild} session={session} />
            )}

            {activeTab === 'timetable' && (
              <ParentTimetableView child={selectedChild} session={session} />
            )}

            {activeTab === 'transport' && (
              <ParentTransportView child={selectedChild} session={session} />
            )}

            {activeTab === 'library' && (
              <ParentLibraryView
                childId={selectedChild.id}
                childName={selectedChild.fullName}
                childGrade={selectedChild.grade}
              />
            )}

            {activeTab === 'notices' && <ParentNoticesView />}

            {activeTab === 'messages' && (
              <ParentCommunicationView child={selectedChild} session={session} />
            )}

            {activeTab === 'documents' && (
              <ParentDocumentsView child={selectedChild} session={session} />
            )}

            {activeTab === 'requests' && (
              <ParentRequestsView child={selectedChild} session={session} />
            )}

            {activeTab === 'pickups' && (
              <ParentPickupView child={selectedChild} session={session} />
            )}

            {activeTab === 'notifications' && <ParentNotificationsView />}

            {activeTab === 'security' && <ParentSecurityView session={session} />}
          </div>
        ) : (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
            <User className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No Authorized Student Found</h3>
            <p className="text-xs text-slate-500">
              Please contact the school admissions office to link your student profile.
            </p>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <ParentBottomNav
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        unreadNoticesCount={unreadNoticesCount}
      />
    </div>
  );
};

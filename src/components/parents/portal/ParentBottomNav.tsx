import React from 'react';
import {
  Home,
  Calendar,
  FileText,
  Award,
  DollarSign,
  Grid,
  Bell,
  MessageSquare,
} from 'lucide-react';

export type ParentPortalTab =
  | 'dashboard'
  | 'attendance'
  | 'homework'
  | 'exams'
  | 'fees'
  | 'timetable'
  | 'transport'
  | 'library'
  | 'notices'
  | 'messages'
  | 'documents'
  | 'requests'
  | 'pickups'
  | 'notifications'
  | 'security';

interface ParentBottomNavProps {
  activeTab: ParentPortalTab;
  onTabChange: (tab: ParentPortalTab) => void;
  unreadNoticesCount: number;
}

interface BottomNavItem {
  id: ParentPortalTab;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

export const ParentBottomNav: React.FC<ParentBottomNavProps> = ({
  activeTab,
  onTabChange,
  unreadNoticesCount,
}) => {
  const navItems: BottomNavItem[] = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'homework', label: 'Homework', icon: FileText },
    { id: 'exams', label: 'Results', icon: Award },
    { id: 'fees', label: 'Fees', icon: DollarSign },
    { id: 'notices', label: 'Notices', icon: Bell, badge: unreadNoticesCount },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 py-1.5 px-2 md:hidden">
      <div className="grid grid-cols-6 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id as ParentPortalTab)}
              className={`flex flex-col items-center justify-center py-1 transition-all relative cursor-pointer ${
                isActive ? 'text-emerald-600 font-bold' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'scale-110' : ''} transition-transform`} />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1 -right-2 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                    {item.badge}
                  </span>
                ) : null}
              </div>
              <span className="text-[10px] mt-0.5 leading-tight truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Shield,
  Users,
  Trophy,
  Calendar,
  Award,
  Heart,
  FileSpreadsheet,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { HouseSystemTab } from './tabs/HouseSystemTab';
import { ClubsSocietiesTab } from './tabs/ClubsSocietiesTab';
import { SportsAthleticsTab } from './tabs/SportsAthleticsTab';
import { EventsCalendarTab } from './tabs/EventsCalendarTab';
import { AchievementsAwardsTab } from './tabs/AchievementsAwardsTab';
import { ServiceVolunteeringTab } from './tabs/ServiceVolunteeringTab';
import { CoCurricularPortfoliosTab } from './tabs/CoCurricularPortfoliosTab';

export type StudentLifeTabKey =
  | 'houses'
  | 'clubs'
  | 'sports'
  | 'events'
  | 'achievements'
  | 'service'
  | 'portfolios';

interface StudentLifeHubProps {
  session?: UserSession | null;
  initialTab?: StudentLifeTabKey;
}

export const StudentLifeHub: React.FC<StudentLifeHubProps> = ({
  session,
  initialTab = 'houses',
}) => {
  const [activeTab, setActiveTab] = useState<StudentLifeTabKey>(initialTab);

  const TABS: { key: StudentLifeTabKey; label: string; icon: React.ElementType }[] = [
    { key: 'houses', label: 'House System & Merits', icon: Shield },
    { key: 'clubs', label: 'Clubs & Societies', icon: Users },
    { key: 'sports', label: 'Sports & Athletics', icon: Trophy },
    { key: 'events', label: 'Events & Calendar', icon: Calendar },
    { key: 'achievements', label: 'Honors & Awards', icon: Award },
    { key: 'service', label: 'Community Service', icon: Heart },
    { key: 'portfolios', label: 'Co-Curricular Portfolios', icon: FileSpreadsheet },
  ];

  return (
    <div className="space-y-6">
      {/* Navigation Header */}
      <div className="border-b border-slate-200 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Student Life, Houses & Co-Curricular Management
            </h1>
            <p className="text-xs text-slate-500">
              Phase 17D: Unified domain for student houses, clubs, athletics, events, honors, and civic service
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab View Content */}
      <div className="min-h-[500px]">
        {activeTab === 'houses' && <HouseSystemTab session={session} />}
        {activeTab === 'clubs' && <ClubsSocietiesTab session={session} />}
        {activeTab === 'sports' && <SportsAthleticsTab session={session} />}
        {activeTab === 'events' && <EventsCalendarTab session={session} />}
        {activeTab === 'achievements' && <AchievementsAwardsTab session={session} />}
        {activeTab === 'service' && <ServiceVolunteeringTab session={session} />}
        {activeTab === 'portfolios' && <CoCurricularPortfoliosTab />}
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Calendar,
  UserCheck,
  ShieldCheck,
  Clock,
  Building,
  Package,
  ClipboardList,
  BarChart3,
  ShieldAlert,
  Settings,
  QrCode,
  Plus,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { VisitorBadge } from '../../types/frontOffice';

// Tabs
import { ReceptionDashboardTab } from './tabs/ReceptionDashboardTab';
import { VisitorsDirectoryTab } from './tabs/VisitorsDirectoryTab';
import { AppointmentsTab } from './tabs/AppointmentsTab';
import { CheckInsPresenceTab } from './tabs/CheckInsPresenceTab';
import { BadgesTab } from './tabs/BadgesTab';
import { StudentPickupsTab } from './tabs/StudentPickupsTab';
import { GatesPerimeterTab } from './tabs/GatesPerimeterTab';
import { DeliveriesTab } from './tabs/DeliveriesTab';
import { ReceptionTasksTab } from './tabs/ReceptionTasksTab';
import { FrontOfficeReportsTab } from './tabs/FrontOfficeReportsTab';
import { FrontOfficeDataQualityTab } from './tabs/FrontOfficeDataQualityTab';
import { FrontOfficeSettingsTab } from './tabs/FrontOfficeSettingsTab';

// Modals
import { QuickCheckInModal } from './modals/QuickCheckInModal';
import { CreateAppointmentModal } from './modals/CreateAppointmentModal';
import { PrintBadgeModal } from './modals/PrintBadgeModal';
import { QrScannerValidatorModal } from './modals/QrScannerValidatorModal';
import { EarlyReleaseModal } from './modals/EarlyReleaseModal';
import { AuthorizePickupModal } from './modals/AuthorizePickupModal';
import { DeliveryArrivalModal } from './modals/DeliveryArrivalModal';
import { CreateTaskModal } from './modals/CreateTaskModal';

export type FrontOfficeTab =
  | 'reception'
  | 'visitors'
  | 'appointments'
  | 'checkins'
  | 'badges'
  | 'pickups'
  | 'gates'
  | 'deliveries'
  | 'tasks'
  | 'reports'
  | 'data-quality'
  | 'settings';

interface FrontOfficeHubProps {
  session: UserSession;
  initialTab?: FrontOfficeTab | string;
  onNavigate?: (path: string) => void;
}

export const FrontOfficeHub: React.FC<FrontOfficeHubProps> = ({
  session,
  initialTab = 'reception',
  onNavigate,
}) => {
  // Normalize initialTab
  const normalizeTab = (tab: string): FrontOfficeTab => {
    switch (tab) {
      case 'reception':
      case 'visitors':
      case 'appointments':
      case 'checkins':
      case 'check-ins':
      case 'check-outs':
        return tab === 'check-ins' || tab === 'check-outs' ? 'checkins' : (tab as FrontOfficeTab);
      case 'badges':
      case 'pickups':
      case 'student-pickup':
      case 'early-release':
      case 'gate-passes':
        return 'pickups';
      case 'gates':
        return 'gates';
      case 'deliveries':
        return 'deliveries';
      case 'tasks':
        return 'tasks';
      case 'reports':
        return 'reports';
      case 'alerts':
      case 'data-quality':
        return 'data-quality';
      case 'settings':
        return 'settings';
      default:
        return 'reception';
    }
  };

  const [activeTab, setActiveTab] = useState<FrontOfficeTab>(normalizeTab(initialTab));
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    setActiveTab(normalizeTab(initialTab));
  }, [initialTab]);

  const handleTabChange = (tab: FrontOfficeTab) => {
    setActiveTab(tab);
    if (onNavigate) {
      onNavigate(`/front-office/${tab}`);
    }
  };

  const triggerRefresh = () => {
    setDataVersion((v) => v + 1);
  };

  // Modals state
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [checkInVisitorId, setCheckInVisitorId] = useState<string | undefined>();
  const [checkInAppointmentId, setCheckInAppointmentId] = useState<string | undefined>();

  const [isAppointmentOpen, setIsAppointmentOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isEarlyReleaseOpen, setIsEarlyReleaseOpen] = useState(false);
  const [isAuthorizePickupOpen, setIsAuthorizePickupOpen] = useState(false);
  const [isDeliveryArrivalOpen, setIsDeliveryArrivalOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);

  const [selectedBadgeToPrint, setSelectedBadgeToPrint] = useState<VisitorBadge | null>(null);

  const openCheckIn = (visitorId?: string, appointmentId?: string) => {
    setCheckInVisitorId(visitorId);
    setCheckInAppointmentId(appointmentId);
    setIsCheckInOpen(true);
  };

  const navItems = [
    { id: 'reception', label: 'Reception Dashboard', icon: LayoutDashboard },
    { id: 'visitors', label: 'Visitor Directory', icon: Users },
    { id: 'appointments', label: 'Appointments & Pre-Reg', icon: Calendar },
    { id: 'checkins', label: 'Check-In & Presence', icon: UserCheck },
    { id: 'badges', label: 'Badges & Passes', icon: ShieldCheck },
    { id: 'pickups', label: 'Student Pickups & Releases', icon: Clock },
    { id: 'gates', label: 'Perimeter Gates & Logs', icon: Building },
    { id: 'deliveries', label: 'Receiving Dock & Deliveries', icon: Package },
    { id: 'tasks', label: 'Desk Tasks', icon: ClipboardList },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'data-quality', label: 'Data Quality & Integrity', icon: ShieldAlert },
    { id: 'settings', label: 'Settings & Zones', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 pb-16">
      {/* Top Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow-md">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-extrabold text-slate-900 tracking-tight">
                    Front Office & Visitor Management
                  </h1>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    Phase 19B
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Perimeter access control, student early releases, guest credentials, and loading bay logistics
                </p>
              </div>
            </div>

            {/* Top Quick Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsScannerOpen(true)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-300 transition-colors flex items-center gap-1.5"
              >
                <QrCode className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline">Verify QR Pass</span>
              </button>

              <button
                onClick={() => openCheckIn()}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <UserCheck className="w-4 h-4" />
                <span className="hidden sm:inline">Check In</span>
              </button>
            </div>
          </div>

          {/* Navigation Tab Bar */}
          <div className="flex space-x-1 overflow-x-auto no-scrollbar border-t border-slate-100 py-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id as FrontOfficeTab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                    isActive
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-200' : 'text-slate-400'}`} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Body View */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div key={dataVersion}>
          {activeTab === 'reception' && (
            <ReceptionDashboardTab
              session={session}
              onOpenCheckIn={openCheckIn}
              onOpenAppointment={() => setIsAppointmentOpen(true)}
              onOpenScanner={() => setIsScannerOpen(true)}
              onOpenRelease={() => setIsEarlyReleaseOpen(true)}
              onOpenDelivery={() => setIsDeliveryArrivalOpen(true)}
              onOpenTask={() => setIsCreateTaskOpen(true)}
              onSelectBadgeToPrint={(b) => setSelectedBadgeToPrint(b)}
              onNavigateTab={handleTabChange}
            />
          )}

          {activeTab === 'visitors' && (
            <VisitorsDirectoryTab
              session={session}
              onOpenCheckIn={openCheckIn}
            />
          )}

          {activeTab === 'appointments' && (
            <AppointmentsTab
              session={session}
              onOpenAppointment={() => setIsAppointmentOpen(true)}
              onOpenCheckIn={openCheckIn}
              onOpenScanner={() => setIsScannerOpen(true)}
            />
          )}

          {activeTab === 'checkins' && (
            <CheckInsPresenceTab
              session={session}
              onOpenCheckIn={() => openCheckIn()}
              onSelectBadgeToPrint={(b) => setSelectedBadgeToPrint(b)}
            />
          )}

          {activeTab === 'badges' && (
            <BadgesTab
              session={session}
              onSelectBadgeToPrint={(b) => setSelectedBadgeToPrint(b)}
              onOpenScanner={() => setIsScannerOpen(true)}
            />
          )}

          {activeTab === 'pickups' && (
            <StudentPickupsTab
              session={session}
              onOpenAuthorizePickup={() => setIsAuthorizePickupOpen(true)}
              onOpenEarlyRelease={() => setIsEarlyReleaseOpen(true)}
            />
          )}

          {activeTab === 'gates' && (
            <GatesPerimeterTab session={session} />
          )}

          {activeTab === 'deliveries' && (
            <DeliveriesTab
              session={session}
              onOpenDeliveryArrival={() => setIsDeliveryArrivalOpen(true)}
            />
          )}

          {activeTab === 'tasks' && (
            <ReceptionTasksTab
              session={session}
              onOpenCreateTask={() => setIsCreateTaskOpen(true)}
            />
          )}

          {activeTab === 'reports' && (
            <FrontOfficeReportsTab session={session} />
          )}

          {activeTab === 'data-quality' && (
            <FrontOfficeDataQualityTab session={session} />
          )}

          {activeTab === 'settings' && (
            <FrontOfficeSettingsTab session={session} />
          )}
        </div>
      </main>

      {/* Modals Container */}
      <QuickCheckInModal
        isOpen={isCheckInOpen}
        onClose={() => {
          setIsCheckInOpen(false);
          setCheckInVisitorId(undefined);
          setCheckInAppointmentId(undefined);
        }}
        session={session}
        onSuccess={triggerRefresh}
        preselectedVisitorId={checkInVisitorId}
        preselectedAppointmentId={checkInAppointmentId}
      />

      <CreateAppointmentModal
        isOpen={isAppointmentOpen}
        onClose={() => setIsAppointmentOpen(false)}
        session={session}
        onSuccess={triggerRefresh}
      />

      <PrintBadgeModal
        isOpen={!!selectedBadgeToPrint}
        onClose={() => setSelectedBadgeToPrint(null)}
        badge={selectedBadgeToPrint}
      />

      <QrScannerValidatorModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        session={session}
        onSuccess={triggerRefresh}
      />

      <EarlyReleaseModal
        isOpen={isEarlyReleaseOpen}
        onClose={() => setIsEarlyReleaseOpen(false)}
        session={session}
        onSuccess={triggerRefresh}
      />

      <AuthorizePickupModal
        isOpen={isAuthorizePickupOpen}
        onClose={() => setIsAuthorizePickupOpen(false)}
        session={session}
        onSuccess={triggerRefresh}
      />

      <DeliveryArrivalModal
        isOpen={isDeliveryArrivalOpen}
        onClose={() => setIsDeliveryArrivalOpen(false)}
        session={session}
        onSuccess={triggerRefresh}
      />

      <CreateTaskModal
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        session={session}
        onSuccess={triggerRefresh}
      />
    </div>
  );
};

import React, { useState } from 'react';
import { SuperAdminSidebar, SuperAdminNavRoute } from './SuperAdminSidebar';
import { SuperAdminTopNav } from './SuperAdminTopNav';
import { ImpersonationBanner } from './ImpersonationBanner';
import { SuperAdminDashboardView } from './views/SuperAdminDashboardView';
import { SchoolsManagementView } from './views/SchoolsManagementView';
import { CampusesManagementView } from './views/CampusesManagementView';
import { SubscriptionsView } from './views/SubscriptionsView';
import { UsersManagementView } from './views/UsersManagementView';
import { FeatureControlView } from './views/FeatureControlView';
import { StorageManagementView } from './views/StorageManagementView';
import { ApiManagementView } from './views/ApiManagementView';
import { AiManagementView } from './views/AiManagementView';
import { NotificationCenterView } from './views/NotificationCenterView';
import { ReportsView } from './views/ReportsView';
import { AuditLogsView } from './views/AuditLogsView';
import { SystemLogsView } from './views/SystemLogsView';
import { SupportTicketsView } from './views/SupportTicketsView';
import { AnnouncementsView } from './views/AnnouncementsView';
import { BrandingView } from './views/BrandingView';
import { SystemSettingsView } from './views/SystemSettingsView';
import { SecurityCenterView } from './views/SecurityCenterView';
import { BackupRestoreView } from './views/BackupRestoreView';
import { MaintenanceView } from './views/MaintenanceView';
import { UserSession } from '../../types/auth';

interface SuperAdminControlCenterProps {
  session: UserSession | null;
  onSwitchToSchoolView?: () => void;
  onLogout?: () => void;
}

export const SuperAdminControlCenter: React.FC<SuperAdminControlCenterProps> = ({
  session,
  onSwitchToSchoolView,
  onLogout,
}) => {
  const [activeRoute, setActiveRoute] = useState<SuperAdminNavRoute>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedSchoolIdForCampuses, setSelectedSchoolIdForCampuses] = useState<string | undefined>(undefined);

  const handleNavigateToCampuses = (schoolId: string) => {
    setSelectedSchoolIdForCampuses(schoolId);
    setActiveRoute('campuses');
  };

  const renderActiveView = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <SuperAdminDashboardView onNavigate={(route) => setActiveRoute(route)} />;

      case 'schools-all':
        return <SchoolsManagementView initialStatusFilter="all" onNavigateToCampuses={handleNavigateToCampuses} onImpersonationStarted={onSwitchToSchoolView} />;
      case 'schools-add':
        return <SchoolsManagementView initialStatusFilter="add" onNavigateToCampuses={handleNavigateToCampuses} onImpersonationStarted={onSwitchToSchoolView} />;
      case 'schools-pending':
        return <SchoolsManagementView initialStatusFilter="pending" onNavigateToCampuses={handleNavigateToCampuses} onImpersonationStarted={onSwitchToSchoolView} />;
      case 'schools-active':
        return <SchoolsManagementView initialStatusFilter="active" onNavigateToCampuses={handleNavigateToCampuses} onImpersonationStarted={onSwitchToSchoolView} />;
      case 'schools-trial':
        return <SchoolsManagementView initialStatusFilter="trial" onNavigateToCampuses={handleNavigateToCampuses} onImpersonationStarted={onSwitchToSchoolView} />;
      case 'schools-suspended':
        return <SchoolsManagementView initialStatusFilter="suspended" onNavigateToCampuses={handleNavigateToCampuses} onImpersonationStarted={onSwitchToSchoolView} />;
      case 'schools-expired':
        return <SchoolsManagementView initialStatusFilter="expired" onNavigateToCampuses={handleNavigateToCampuses} onImpersonationStarted={onSwitchToSchoolView} />;
      case 'schools-archived':
        return <SchoolsManagementView initialStatusFilter="archived" onNavigateToCampuses={handleNavigateToCampuses} onImpersonationStarted={onSwitchToSchoolView} />;

      case 'campuses':
        return <CampusesManagementView filterSchoolId={selectedSchoolIdForCampuses} />;

      case 'subs-plans':
        return <SubscriptionsView initialSubTab="plans" />;
      case 'subs-features':
        return <SubscriptionsView initialSubTab="features" />;
      case 'subs-active':
        return <SubscriptionsView initialSubTab="active" />;
      case 'subs-trials':
        return <SubscriptionsView initialSubTab="trials" />;
      case 'subs-invoices':
        return <SubscriptionsView initialSubTab="invoices" />;
      case 'subs-payments':
        return <SubscriptionsView initialSubTab="payments" />;
      case 'subs-coupons':
        return <SubscriptionsView initialSubTab="coupons" />;

      case 'users-all':
        return <UsersManagementView initialRoleFilter="all" />;
      case 'users-school-admins':
        return <UsersManagementView initialRoleFilter="school-admins" />;
      case 'users-principals':
        return <UsersManagementView initialRoleFilter="principals" />;
      case 'users-teachers':
        return <UsersManagementView initialRoleFilter="teachers" />;
      case 'users-parents':
        return <UsersManagementView initialRoleFilter="parents" />;
      case 'users-students':
        return <UsersManagementView initialRoleFilter="students" />;
      case 'users-staff':
        return <UsersManagementView initialRoleFilter="staff" />;

      case 'modules':
      case 'feature-control':
      case 'modules-feature-control':
        return <FeatureControlView />;

      case 'payments':
        return <SubscriptionsView initialSubTab="payments" />;

      case 'notifications':
        return <NotificationCenterView />;

      case 'storage':
        return <StorageManagementView />;

      case 'api-management':
      case 'api-mgmt':
        return <ApiManagementView />;

      case 'ai-management':
      case 'ai-mgmt':
        return <AiManagementView />;

      case 'reports':
        return <ReportsView />;

      case 'audit-logs':
        return <AuditLogsView />;

      case 'system-logs':
        return <SystemLogsView />;

      case 'support':
        return <SupportTicketsView />;

      case 'announcements':
        return <AnnouncementsView />;

      case 'branding':
        return <BrandingView />;

      case 'settings':
      case 'system-settings':
        return <SystemSettingsView />;

      case 'security':
        return <SecurityCenterView />;

      case 'backup-restore':
        return <BackupRestoreView />;

      case 'maintenance':
        return <MaintenanceView />;

      default:
        return <SuperAdminDashboardView onNavigate={(route) => setActiveRoute(route)} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans antialiased text-slate-900">
      {/* Sticky Top Impersonation Banner */}
      <ImpersonationBanner />

      <div className="flex-1 flex overflow-hidden">
        {/* Super Admin Specialized Sidebar */}
        <SuperAdminSidebar
          activeRoute={activeRoute}
          onRouteChange={(route) => setActiveRoute(route)}
          collapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />

        {/* Content Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-100/70 overflow-hidden">
          <SuperAdminTopNav
            session={session}
            onSwitchToSchoolView={onSwitchToSchoolView}
          />

          <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 2xl:px-10 py-5 sm:py-6">
            <div className="w-full min-w-0 max-w-none space-y-6">
              {renderActiveView()}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { SchoolAdminSidebar } from './SchoolAdminSidebar';
import { TopNav } from './TopNav';
import { MobileNav } from './MobileNav';
import { OfflineSyncBanner } from './OfflineSyncBanner';
import { RoleSwitcherModal } from '../common/RoleSwitcherModal';
import { GlobalSearchModal } from '../common/GlobalSearchModal';
import { NotificationDrawer } from '../common/NotificationDrawer';
import { ImpersonationBanner } from '../superadmin/ImpersonationBanner';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { SuperAdminControlCenter } from '../superadmin/SuperAdminControlCenter';
import { ArchitectureOverviewView } from '../views/ArchitectureOverviewView';
import { DashboardView } from '../views/DashboardView';
import { RolesPermissionsView } from '../views/RolesPermissionsView';
import { AuditLogView } from '../views/AuditLogView';
import { OfflinePwaView } from '../views/OfflinePwaView';
import { StudentsView } from '../views/StudentsView';
import { AttendanceView } from '../views/AttendanceView';
import { FeesView } from '../views/FeesView';
import { TeachersView } from '../views/TeachersView';
import { TeacherPortalView } from '../teachers/portal/TeacherPortalView';
import { ParentsView } from '../views/ParentsView';
import { ParentPortalView } from '../parents/portal/ParentPortalView';
import { StudentPortalView } from '../students/portal/StudentPortalView';
import { ClassesSectionsView } from '../views/ClassesSectionsView';
import { SubjectsView } from '../views/SubjectsView';
import { HomeworkView } from '../views/HomeworkView';
import { TimetableView } from '../views/TimetableView';
import { ExamsView } from '../views/ExamsView';
import { ExamOperationsView } from '../views/ExamOperationsView';
import { MarksGradingView } from '../views/MarksGradingView';
import { NoticeBoardView } from '../views/NoticeBoardView';
import { CommunicationView } from '../views/CommunicationView';
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 2,
  delayMs = 400
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
        }
      }
    }
    throw lastError;
  });
}

const CommunicationHub = lazyWithRetry(() => import('../communication/CommunicationHub').then((m) => ({ default: m.CommunicationHub })));
import { LibraryView } from '../views/LibraryView';
import { TransportView } from '../views/TransportView';
import { HostelView } from '../views/HostelView';
import { HrPayrollView } from '../views/HrPayrollView';
const HrEmployeeHub = lazyWithRetry(() => import('../hr/HrEmployeeHub').then((m) => ({ default: m.HrEmployeeHub })));
import { SchoolReportsView } from '../views/SchoolReportsView';
import { AiAssistantView } from '../views/AiAssistantView';
import { SchoolSettingsView } from '../views/SchoolSettingsView';
const TestingSuiteView = lazyWithRetry(() => import('../views/TestingSuiteView').then((m) => ({ default: m.TestingSuiteView })));
const AcademicHub = lazyWithRetry(() => import('../academic/AcademicHub').then((m) => ({ default: m.AcademicHub })));
const StudentAcademicEnrollmentHub = lazyWithRetry(() => import('../enrollment/StudentAcademicEnrollmentHub').then((m) => ({ default: m.StudentAcademicEnrollmentHub })));
const StudentPromotionHub = lazyWithRetry(() => import('../promotion/StudentPromotionHub').then((m) => ({ default: m.StudentPromotionHub })));
const AdmissionsHub = lazyWithRetry(() => import('../admissions/AdmissionsHub').then((m) => ({ default: m.AdmissionsHub })));
const StudentServicesHub = lazyWithRetry(() => import('../studentServices/StudentServicesHub').then((m) => ({ default: m.StudentServicesHub })));
import { HealthView } from '../views/HealthView';
const StudentOfficialRecordsHub = lazyWithRetry(() => import('../officialRecords/StudentOfficialRecordsHub').then((m) => ({ default: m.StudentOfficialRecordsHub })));
const StudentLifeHub = lazyWithRetry(() => import('../studentLife/StudentLifeHub').then((m) => ({ default: m.StudentLifeHub })));
const SchoolOperationsHub = lazyWithRetry(() => import('../operations/SchoolOperationsHub').then((m) => ({ default: m.SchoolOperationsHub })));
const ProcurementHub = lazyWithRetry(() => import('../procurement/ProcurementHub').then((m) => ({ default: m.ProcurementHub })));
const MaintenanceHub = lazyWithRetry(() => import('../maintenance/MaintenanceHub').then((m) => ({ default: m.MaintenanceHub })));
const FixedAssetsHub = lazyWithRetry(() => import('../fixedAssets/FixedAssetsHub').then((m) => ({ default: m.FixedAssetsHub })));
const FrontOfficeHub = lazyWithRetry(() => import('../frontOffice/FrontOfficeHub').then((m) => ({ default: m.FrontOfficeHub })));
const SchoolSafetyHub = lazyWithRetry(() => import('../safety/SchoolSafetyHub').then((m) => ({ default: m.SchoolSafetyHub })));
const ITServiceDeskHub = lazyWithRetry(() => import('../it/ITServiceDeskHub').then((m) => ({ default: m.ITServiceDeskHub })));
const LMSHub = lazyWithRetry(() => import('../lms/LMSHub').then((m) => ({ default: m.LMSHub })));
const CanteenHub = lazyWithRetry(() => import('../canteen/CanteenHub').then((m) => ({ default: m.CanteenHub })));
const SchoolStoreHub = lazyWithRetry(() => import('../store/SchoolStoreHub').then((m) => ({ default: m.SchoolStoreHub })));
const ExecutiveCommandCenter = lazyWithRetry(() => import('../executive/ExecutiveCommandCenter').then((m) => ({ default: m.ExecutiveCommandCenter })));
const IntegrationControlCenter = lazyWithRetry(() => import('../integrations/IntegrationControlCenter').then((m) => ({ default: m.IntegrationControlCenter })));
const DisasterRecoveryHub = lazyWithRetry(() => import('../disasterRecovery/DisasterRecoveryHub').then((m) => ({ default: m.DisasterRecoveryHub })));
const ReleaseReadinessDashboard = lazyWithRetry(() => import('../observability/ReleaseReadinessDashboard').then((m) => ({ default: m.ReleaseReadinessDashboard })));
import { AuthView } from '../views/AuthView';
import { ToastProvider } from '../ui/Toast';
import { authService } from '../../services/auth/authService';
import { impersonationService } from '../../services/saas/impersonationService';
import { offlineStorage } from '../../services/storage/indexedDB';
import { networkStatusService } from '../../services/attendance/offline/networkStatusService';
import { syncQueueService } from '../../services/attendance/offline/syncQueueService';
import { RoleType, UserSession } from '../../types/auth';

export const AppLayout: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string>('/dashboard');
  const [navVersion, setNavVersion] = useState<number>(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [session, setSession] = useState<UserSession | null>(authService.getSession());
  const [isSuperAdminMode, setIsSuperAdminMode] = useState<boolean>(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [showAuthScreen, setShowAuthScreen] = useState(false);

  const handleNavigate = (path: string) => {
    setCurrentPath(path);
    setNavVersion((v) => v + 1);
  };

  // Network & Offline states
  const [isOnline, setIsOnline] = useState<boolean>(networkStatusService.isOnline());
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    // Subscribe to auth updates
    const unsubscribeAuth = authService.subscribe((updatedSession) => {
      setSession(updatedSession);
      if (!updatedSession) {
        setShowAuthScreen(true);
      }
    });

    // Subscribe to impersonation updates
    const unsubscribeImpersonation = impersonationService.subscribe((impSession) => {
      if (impSession?.isImpersonating) {
        setIsSuperAdminMode(false);
      }
    });

    // Initialize IndexedDB & Sync Metrics
    const unsubscribeNetwork = networkStatusService.subscribe((_state, online) => {
      setIsOnline(online);
    });

    const unsubscribeSync = syncQueueService.subscribe((metrics) => {
      setPendingSyncCount(metrics.pendingCount);
      setIsSyncing(metrics.isSyncing);
      setIsOnline(metrics.isOnline);
    });

    const handleQueueUpdate = () => {
      syncQueueService.getSyncMetrics().then((m) => {
        setPendingSyncCount(m.pendingCount);
      });
    };

    window.addEventListener('tgg_offline_queue_updated', handleQueueUpdate);
    window.addEventListener('tgg_sync_state_updated', handleQueueUpdate);

    return () => {
      unsubscribeAuth();
      unsubscribeImpersonation();
      unsubscribeNetwork();
      unsubscribeSync();
      window.removeEventListener('tgg_offline_queue_updated', handleQueueUpdate);
      window.removeEventListener('tgg_sync_state_updated', handleQueueUpdate);
    };
  }, []);

  const handleRoleSelect = (role: RoleType) => {
    authService.switchRole(role);
    if (role === 'super_admin') {
      setIsSuperAdminMode(true);
    } else {
      setIsSuperAdminMode(false);
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await syncQueueService.syncNow();
    } finally {
      setIsSyncing(false);
    }
  };

  const renderActiveView = () => {
    switch (currentPath) {
      case '/architecture':
        return <ArchitectureOverviewView />;
      case '/dashboard':
        return (
          <DashboardView
            session={session}
            onNavigate={handleNavigate}
            onOpenRoleSwitcher={() => setIsRoleModalOpen(true)}
          />
        );
      case '/testing-suite':
        return <TestingSuiteView />;
      case '/roles-permissions':
        return <RolesPermissionsView onSelectRole={handleRoleSelect} />;
      case '/audit-logs':
        return <AuditLogView />;
      case '/offline-pwa':
        return <OfflinePwaView />;
      case '/admissions':
      case '/admissions-hub':
      case '/applicant-crm':
        return <AdmissionsHub session={session} />;
      case '/admissions-conversion':
      case '/enrollment-conversion':
      case '/student-intake':
        return <AdmissionsHub session={session} initialTab="conversion" />;
      case '/admissions-evaluations':
      case '/entrance-assessments':
        return <AdmissionsHub session={session} initialTab="evaluations" />;
      case '/admissions-decisions':
      case '/admission-offers':
        return <AdmissionsHub session={session} initialTab="decisions" />;
      case '/admissions-onboarding':
        return <AdmissionsHub session={session} initialTab="conversion" />;
      case '/admissions-prospects':
        return <AdmissionsHub session={session} initialTab="prospects" />;
      case '/admissions-applicants':
        return <AdmissionsHub session={session} initialTab="applicants" />;
      case '/admissions-applications':
        return <AdmissionsHub session={session} initialTab="applications" />;
      case '/admissions-cycles':
        return <AdmissionsHub session={session} initialTab="cycles" />;
      case '/admissions-tasks':
        return <AdmissionsHub session={session} initialTab="tasks" />;
      case '/admissions-reports':
        return <AdmissionsHub session={session} initialTab="reports" />;
      case '/admissions-data-quality':
        return <AdmissionsHub session={session} initialTab="data-quality" />;
      case '/admissions-portal-preview':
        return <AdmissionsHub session={session} initialTab="self-service" />;
      case '/student-services':
      case '/student-services-hub':
      case '/pastoral':
        return <StudentServicesHub session={session} initialTab="dashboard" />;
      case '/cases':
      case '/student-cases':
        return <StudentServicesHub session={session} initialTab="cases" />;
      case '/discipline':
      case '/incidents':
      case '/behavior-incidents':
        return <StudentServicesHub session={session} initialTab="discipline" />;
      case '/warnings':
      case '/discipline-actions':
      case '/restorative':
        return <StudentServicesHub session={session} initialTab="warnings" />;
      case '/observations':
      case '/behavior-observations':
        return <StudentServicesHub session={session} initialTab="observations" />;
      case '/referrals':
      case '/student-referrals':
        return <StudentServicesHub session={session} initialTab="referrals" />;
      case '/student-support':
      case '/support-plans':
        return <StudentServicesHub session={session} initialTab="support" />;
      case '/safeguarding':
      case '/safeguarding-vault':
        return <StudentServicesHub session={session} initialTab="safeguarding" />;
      case '/student-services-communication':
      case '/parent-discipline-notice':
        return <StudentServicesHub session={session} initialTab="communication" />;
      case '/student-services-reports':
        return <StudentServicesHub session={session} initialTab="reports" />;
      case '/student-services-alerts':
        return <StudentServicesHub session={session} initialTab="alerts" />;
      case '/health':
      case '/health-hub':
      case '/school-health':
        return <HealthView session={session} initialTab="dashboard" />;
      case '/clinic':
      case '/clinic-visits':
      case '/school-clinic':
        return <HealthView session={session} initialTab="clinic" />;
      case '/allergies':
      case '/allergy-alerts':
        return <HealthView session={session} initialTab="allergies" />;
      case '/medications':
      case '/medication-admin':
        return <HealthView session={session} initialTab="medications" />;
      case '/immunizations':
      case '/screenings':
      case '/vaccines':
        return <HealthView session={session} initialTab="immunizations" />;
      case '/health-action-plans':
      case '/action-plans':
        return <HealthView session={session} initialTab="action-plans" />;
      case '/health-documents':
      case '/medical-documents':
        return <HealthView session={session} initialTab="documents" />;
      case '/health-alerts':
        return <HealthView session={session} initialTab="alerts" />;
      case '/health-reports':
        return <HealthView session={session} initialTab="reports" />;
      case '/official-records':
      case '/student-documents':
        return <StudentOfficialRecordsHub session={session} initialTab="vault" />;
      case '/certificates':
        return <StudentOfficialRecordsHub session={session} initialTab="certificates" />;
      case '/id-cards':
      case '/student-id-cards':
        return <StudentOfficialRecordsHub session={session} initialTab="id-cards" />;
      case '/transfers':
      case '/student-transfers':
        return <StudentOfficialRecordsHub session={session} initialTab="transfers" />;
      case '/student-clearance':
      case '/withdrawals':
      case '/clearance':
        return <StudentOfficialRecordsHub session={session} initialTab="withdrawal" />;
      case '/alumni':
      case '/alumni-network':
        return <StudentOfficialRecordsHub session={session} initialTab="alumni" />;
      case '/records-analytics':
        return <StudentOfficialRecordsHub session={session} initialTab="analytics" />;
      case '/student-life':
      case '/houses':
        return <StudentLifeHub session={session} initialTab="houses" />;
      case '/clubs':
      case '/societies':
        return <StudentLifeHub session={session} initialTab="clubs" />;
      case '/sports':
      case '/athletics':
        return <StudentLifeHub session={session} initialTab="sports" />;
      case '/student-events':
      case '/campus-events':
        return <StudentLifeHub session={session} initialTab="events" />;
      case '/achievements':
      case '/honors':
        return <StudentLifeHub session={session} initialTab="achievements" />;
      case '/service-hours':
      case '/volunteering':
        return <StudentLifeHub session={session} initialTab="service" />;
      case '/student-portfolio':
      case '/co-curricular':
        return <StudentLifeHub session={session} initialTab="portfolios" />;
      case '/operations':
        return <SchoolOperationsHub session={session} initialTab="dashboard" onNavigate={setCurrentPath} />;
      case '/assets':
      case '/asset-register':
        return <SchoolOperationsHub session={session} initialTab="assets" onNavigate={setCurrentPath} />;
      case '/inventory':
      case '/consumables':
        return <SchoolOperationsHub session={session} initialTab="inventory" onNavigate={setCurrentPath} />;
      case '/asset-verification':
      case '/equipment-audit':
        return <SchoolOperationsHub session={session} initialTab="verification" onNavigate={setCurrentPath} />;
      case '/stocktakes':
      case '/stocktake':
        return <SchoolOperationsHub session={session} initialTab="stocktakes" onNavigate={setCurrentPath} />;
      case '/operations-alerts':
        return <SchoolOperationsHub session={session} initialTab="alerts" onNavigate={setCurrentPath} />;
      case '/operations-reports':
        return <SchoolOperationsHub session={session} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/procurement':
        return <ProcurementHub session={session} initialTab="dashboard" onNavigate={setCurrentPath} />;
      case '/vendors':
      case '/suppliers':
        return <ProcurementHub session={session} initialTab="vendors" onNavigate={setCurrentPath} />;
      case '/requisitions':
      case '/purchase-requisitions':
        return <ProcurementHub session={session} initialTab="requisitions" onNavigate={setCurrentPath} />;
      case '/rfq':
      case '/quotations':
        return <ProcurementHub session={session} initialTab="rfq" onNavigate={setCurrentPath} />;
      case '/purchase-orders':
      case '/orders':
      case '/pos':
        return <ProcurementHub session={session} initialTab="orders" onNavigate={setCurrentPath} />;
      case '/goods-receiving':
      case '/receiving':
      case '/grn':
        return <ProcurementHub session={session} initialTab="receiving" onNavigate={setCurrentPath} />;
      case '/returns':
      case '/vendor-returns':
        return <ProcurementHub session={session} initialTab="returns" onNavigate={setCurrentPath} />;
      case '/three-way-match':
      case '/matching':
        return <ProcurementHub session={session} initialTab="three-way-match" onNavigate={setCurrentPath} />;
      case '/procurement-alerts':
        return <ProcurementHub session={session} initialTab="alerts" onNavigate={setCurrentPath} />;
      case '/procurement-reports':
        return <ProcurementHub session={session} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/procurement-settings':
        return <ProcurementHub session={session} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/maintenance':
      case '/facilities':
        return <MaintenanceHub session={session} initialTab="overview" onNavigate={setCurrentPath} />;
      case '/maintenance-requests':
      case '/work-requests':
      case '/repair-requests':
        return <MaintenanceHub session={session} initialTab="requests" onNavigate={setCurrentPath} />;
      case '/work-orders':
      case '/maintenance-orders':
      case '/repairs':
        return <MaintenanceHub session={session} initialTab="orders" onNavigate={setCurrentPath} />;
      case '/preventive-maintenance':
      case '/preventive-schedules':
      case '/pm':
        return <MaintenanceHub session={session} initialTab="preventive" onNavigate={setCurrentPath} />;
      case '/inspections':
      case '/maintenance-inspections':
      case '/checklists':
        return <MaintenanceHub session={session} initialTab="inspections" onNavigate={setCurrentPath} />;
      case '/service-contracts':
      case '/amc':
      case '/vendor-contracts':
        return <MaintenanceHub session={session} initialTab="contracts" onNavigate={setCurrentPath} />;
      case '/maintenance-alerts':
      case '/facility-alerts':
        return <MaintenanceHub session={session} initialTab="alerts" onNavigate={setCurrentPath} />;
      case '/maintenance-analytics':
      case '/maintenance-reports':
        return <MaintenanceHub session={session} initialTab="analytics" onNavigate={setCurrentPath} />;
      case '/maintenance-settings':
        return <MaintenanceHub session={session} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/fixed-assets':
      case '/asset-accounting':
        return <FixedAssetsHub session={session} initialTab="overview" onNavigate={setCurrentPath} />;
      case '/fixed-asset-register':
        return <FixedAssetsHub session={session} initialTab="register" onNavigate={setCurrentPath} />;
      case '/capitalization':
      case '/asset-capitalization':
        return <FixedAssetsHub session={session} initialTab="capitalization" onNavigate={setCurrentPath} />;
      case '/depreciation':
      case '/depreciation-engine':
        return <FixedAssetsHub session={session} initialTab="depreciation" onNavigate={setCurrentPath} />;
      case '/cip':
      case '/cip-projects':
      case '/capital-wip':
        return <FixedAssetsHub session={session} initialTab="cip" onNavigate={setCurrentPath} />;
      case '/disposals':
      case '/asset-disposals':
        return <FixedAssetsHub session={session} initialTab="disposals" onNavigate={setCurrentPath} />;
      case '/adjustments':
      case '/asset-adjustments':
      case '/impairments':
        return <FixedAssetsHub session={session} initialTab="adjustments" onNavigate={setCurrentPath} />;
      case '/asset-journals':
      case '/fixed-asset-journals':
        return <FixedAssetsHub session={session} initialTab="journals" onNavigate={setCurrentPath} />;
      case '/asset-reconciliation':
      case '/fixed-asset-reconciliation':
        return <FixedAssetsHub session={session} initialTab="reconciliation" onNavigate={setCurrentPath} />;
      case '/fixed-asset-reports':
        return <FixedAssetsHub session={session} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/fixed-asset-settings':
        return <FixedAssetsHub session={session} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/students':
        return <StudentsView />;
      case '/enrollment':
      case '/student-enrollment':
      case '/rosters':
        return <StudentAcademicEnrollmentHub />;
      case '/promotion':
      case '/student-promotion':
        return <StudentPromotionHub initialTab="engine" />;
      case '/repeat':
        return <StudentPromotionHub initialTab="repeat" />;
      case '/graduation':
        return <StudentPromotionHub initialTab="graduation" />;
      case '/academic-closure':
        return <StudentPromotionHub initialTab="closure" />;
      case '/teachers':
        return <TeachersView />;
      case '/teacher-portal':
        return <TeacherPortalView session={session} onSwitchRole={() => setIsRoleModalOpen(true)} />;
      case '/parents':
        return <ParentsView />;
      case '/parent-portal':
        return <ParentPortalView onSwitchToStaffRole={() => setIsRoleModalOpen(true)} />;
      case '/academic-years':
      case '/academic':
        return <AcademicHub session={session!} initialTab="years" />;
      case '/academic-assignments':
        return <AcademicHub session={session!} initialTab="assignments" />;
      case '/curriculum':
        return <AcademicHub session={session!} initialTab="curriculum" />;
      case '/terms':
        return <AcademicHub session={session!} initialTab="terms" />;
      case '/academic-calendar':
        return <AcademicHub session={session!} initialTab="calendar" />;
      case '/holidays':
        return <AcademicHub session={session!} initialTab="holidays" />;
      case '/academic-levels':
        return <AcademicHub session={session!} initialTab="levels" />;
      case '/departments':
        return <AcademicHub session={session!} initialTab="departments" />;
      case '/classes':
        return <ClassesSectionsView />;
      case '/subjects':
        return <SubjectsView />;
      case '/attendance':
        return <AttendanceView session={session} />;
      case '/attendance-mark':
        return <AttendanceView session={session} initialTab="mark" />;
      case '/attendance-register':
        return <AttendanceView session={session} initialTab="register" />;
      case '/attendance-corrections':
        return <AttendanceView session={session} initialTab="corrections" />;
      case '/fees':
      case '/fee-structures':
      case '/fee-types':
      case '/student-fee-plans':
      case '/fee-discounts':
        return <FeesView session={session} />;
      case '/homework':
        return <HomeworkView />;
      case '/timetable':
        return <TimetableView session={session} onNavigate={setCurrentPath} />;
      case '/exams':
      case '/examinations':
        return <ExamsView session={session} onNavigate={setCurrentPath} />;
      case '/marks-entry':
      case '/marks':
      case '/gradebook':
        return <MarksGradingView session={session} />;
      case '/exam-operations':
      case '/exam-scheduling':
        return <ExamOperationsView session={session} />;
      case '/exam-types':
        return <ExamsView session={session} initialTab="exam_types" onNavigate={setCurrentPath} />;
      case '/grading-schemes':
        return <ExamsView session={session} initialTab="grading" onNavigate={setCurrentPath} />;
      case '/notice-board':
        return <NoticeBoardView />;
      case '/communications':
      case '/communication':
        return <CommunicationHub session={session!} initialTab="announcements" onNavigate={setCurrentPath} />;
      case '/communications/inbox':
      case '/communications/sent':
      case '/communications/messages':
      case '/messages':
        return <CommunicationHub session={session!} initialTab="messages" onNavigate={setCurrentPath} />;
      case '/communications/announcements':
      case '/announcements':
        return <CommunicationHub session={session!} initialTab="announcements" onNavigate={setCurrentPath} />;
      case '/communications/circulars':
      case '/circulars':
        return <CommunicationHub session={session!} initialTab="circulars" onNavigate={setCurrentPath} />;
      case '/communications/broadcasts':
      case '/communications/alerts':
      case '/emergency-broadcasts':
        return <CommunicationHub session={session!} initialTab="alerts" onNavigate={setCurrentPath} />;
      case '/communications/scheduled':
        return <CommunicationHub session={session!} initialTab="scheduled" onNavigate={setCurrentPath} />;
      case '/communications/templates':
        return <CommunicationHub session={session!} initialTab="templates" onNavigate={setCurrentPath} />;
      case '/communications/acknowledgements':
        return <CommunicationHub session={session!} initialTab="acknowledgements" onNavigate={setCurrentPath} />;
      case '/communications/analytics':
        return <CommunicationHub session={session!} initialTab="analytics" onNavigate={setCurrentPath} />;
      case '/communications/archive':
        return <CommunicationHub session={session!} initialTab="announcements" onNavigate={setCurrentPath} />;
      case '/communications/settings':
        return <CommunicationHub session={session!} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/front-office':
      case '/front-office/reception':
      case '/reception':
        return <FrontOfficeHub session={session!} initialTab="reception" onNavigate={setCurrentPath} />;
      case '/front-office/visitors':
      case '/visitors':
        return <FrontOfficeHub session={session!} initialTab="visitors" onNavigate={setCurrentPath} />;
      case '/front-office/appointments':
      case '/visitor-appointments':
        return <FrontOfficeHub session={session!} initialTab="appointments" onNavigate={setCurrentPath} />;
      case '/front-office/check-ins':
      case '/front-office/check-outs':
      case '/front-office/checkins':
      case '/visitor-checkin':
        return <FrontOfficeHub session={session!} initialTab="checkins" onNavigate={setCurrentPath} />;
      case '/front-office/badges':
      case '/visitor-badges':
        return <FrontOfficeHub session={session!} initialTab="badges" onNavigate={setCurrentPath} />;
      case '/front-office/student-pickup':
      case '/front-office/early-release':
      case '/front-office/gate-passes':
      case '/front-office/pickups':
        return <FrontOfficeHub session={session!} initialTab="pickups" onNavigate={setCurrentPath} />;
      case '/gate-operations':
      case '/front-office/gates':
      case '/campus-gates':
        return <FrontOfficeHub session={session!} initialTab="gates" onNavigate={setCurrentPath} />;
      case '/front-office/deliveries':
      case '/deliveries':
        return <FrontOfficeHub session={session!} initialTab="deliveries" onNavigate={setCurrentPath} />;
      case '/front-office/tasks':
      case '/reception-tasks':
        return <FrontOfficeHub session={session!} initialTab="tasks" onNavigate={setCurrentPath} />;
      case '/front-office/reports':
        return <FrontOfficeHub session={session!} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/front-office/alerts':
      case '/front-office/data-quality':
        return <FrontOfficeHub session={session!} initialTab="data-quality" onNavigate={setCurrentPath} />;
      case '/front-office/settings':
        return <FrontOfficeHub session={session!} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/safety':
      case '/safety/dashboard':
        return <SchoolSafetyHub session={session!} initialTab="dashboard" onNavigate={setCurrentPath} />;
      case '/safety/incidents':
      case '/emergency-incidents':
        return <SchoolSafetyHub session={session!} initialTab="incidents" onNavigate={setCurrentPath} />;
      case '/safety/plans':
      case '/emergency-plans':
        return <SchoolSafetyHub session={session!} initialTab="plans" onNavigate={setCurrentPath} />;
      case '/safety/drills':
      case '/fire-drills':
      case '/evacuation-drills':
        return <SchoolSafetyHub session={session!} initialTab="drills" onNavigate={setCurrentPath} />;
      case '/safety/evacuation':
      case '/safety/assembly-points':
      case '/safety/headcount':
      case '/safety/muster':
        return <SchoolSafetyHub session={session!} initialTab="evacuation" onNavigate={setCurrentPath} />;
      case '/safety/hazards':
      case '/safety-hazards':
        return <SchoolSafetyHub session={session!} initialTab="hazards" onNavigate={setCurrentPath} />;
      case '/safety/inspections':
      case '/safety-inspections':
        return <SchoolSafetyHub session={session!} initialTab="inspections" onNavigate={setCurrentPath} />;
      case '/safety/reunification':
      case '/student-reunification':
        return <SchoolSafetyHub session={session!} initialTab="reunification" onNavigate={setCurrentPath} />;
      case '/safety/response-teams':
      case '/emergency-teams':
        return <SchoolSafetyHub session={session!} initialTab="response-teams" onNavigate={setCurrentPath} />;
      case '/safety/emergency-contacts':
      case '/emergency-contacts':
        return <SchoolSafetyHub session={session!} initialTab="emergency-contacts" onNavigate={setCurrentPath} />;
      case '/safety/business-continuity':
      case '/safety/closures':
      case '/business-continuity':
        return <SchoolSafetyHub session={session!} initialTab="business-continuity" onNavigate={setCurrentPath} />;
      case '/safety/reports':
      case '/safety-reports':
        return <SchoolSafetyHub session={session!} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/safety/alerts':
      case '/safety/data-quality':
        return <SchoolSafetyHub session={session!} initialTab="alerts" onNavigate={setCurrentPath} />;
      case '/safety/settings':
        return <SchoolSafetyHub session={session!} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/it':
      case '/it/dashboard':
        return <ITServiceDeskHub session={session!} initialTab="dashboard" onNavigate={setCurrentPath} />;
      case '/it/tickets':
      case '/it-tickets':
        return <ITServiceDeskHub session={session!} initialTab="tickets" onNavigate={setCurrentPath} />;
      case '/it/requests':
      case '/it-requests':
      case '/service-requests':
        return <ITServiceDeskHub session={session!} initialTab="requests" onNavigate={setCurrentPath} />;
      case '/it/incidents':
      case '/it-incidents':
        return <ITServiceDeskHub session={session!} initialTab="incidents" onNavigate={setCurrentPath} />;
      case '/it/problems':
      case '/it-problems':
        return <ITServiceDeskHub session={session!} initialTab="problems" onNavigate={setCurrentPath} />;
      case '/it/changes':
      case '/it-changes':
        return <ITServiceDeskHub session={session!} initialTab="changes" onNavigate={setCurrentPath} />;
      case '/it/outages':
      case '/it-outages':
        return <ITServiceDeskHub session={session!} initialTab="outages" onNavigate={setCurrentPath} />;
      case '/it/services':
      case '/it-services':
        return <ITServiceDeskHub session={session!} initialTab="services" onNavigate={setCurrentPath} />;
      case '/it/assets':
      case '/it/contracts':
      case '/it-contracts':
        return <ITServiceDeskHub session={session!} initialTab="contracts" onNavigate={setCurrentPath} />;
      case '/it/licenses':
      case '/it-licenses':
      case '/software-licenses':
        return <ITServiceDeskHub session={session!} initialTab="licenses" onNavigate={setCurrentPath} />;
      case '/it/knowledge-base':
      case '/it-kb':
      case '/it-knowledge':
        return <ITServiceDeskHub session={session!} initialTab="knowledge-base" onNavigate={setCurrentPath} />;
      case '/it/sla':
      case '/it/reports':
      case '/it-reports':
        return <ITServiceDeskHub session={session!} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/it/alerts':
      case '/it/data-quality':
        return <ITServiceDeskHub session={session!} initialTab="alerts" onNavigate={setCurrentPath} />;
      case '/it/settings':
      case '/it-settings':
        return <ITServiceDeskHub session={session!} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/lms':
      case '/lms/dashboard':
        return <LMSHub session={session!} initialTab="dashboard" onNavigate={setCurrentPath} />;
      case '/lms/courses':
      case '/lms/my-courses':
        return <LMSHub session={session!} initialTab="courses" onNavigate={setCurrentPath} />;
      case '/lms/modules':
        return <LMSHub session={session!} initialTab="modules" onNavigate={setCurrentPath} />;
      case '/lms/lessons':
      case '/lms/subjects':
        return <LMSHub session={session!} initialTab="lessons" onNavigate={setCurrentPath} />;
      case '/lms/content':
        return <LMSHub session={session!} initialTab="content" onNavigate={setCurrentPath} />;
      case '/lms/activities':
        return <LMSHub session={session!} initialTab="activities" onNavigate={setCurrentPath} />;
      case '/lms/quizzes':
        return <LMSHub session={session!} initialTab="quizzes" onNavigate={setCurrentPath} />;
      case '/lms/question-bank':
        return <LMSHub session={session!} initialTab="question-bank" onNavigate={setCurrentPath} />;
      case '/lms/discussions':
        return <LMSHub session={session!} initialTab="discussions" onNavigate={setCurrentPath} />;
      case '/lms/lesson-plans':
        return <LMSHub session={session!} initialTab="lesson-plans" onNavigate={setCurrentPath} />;
      case '/lms/calendar':
        return <LMSHub session={session!} initialTab="calendar" onNavigate={setCurrentPath} />;
      case '/lms/virtual-classrooms':
        return <LMSHub session={session!} initialTab="virtual-classrooms" onNavigate={setCurrentPath} />;
      case '/lms/progress':
        return <LMSHub session={session!} initialTab="progress" onNavigate={setCurrentPath} />;
      case '/lms/outcomes':
      case '/lms/learning-outcomes':
        return <LMSHub session={session!} initialTab="outcomes" onNavigate={setCurrentPath} />;
      case '/lms/rubrics':
      case '/lms/rubric-templates':
        return <LMSHub session={session!} initialTab="rubrics" onNavigate={setCurrentPath} />;
      case '/lms/gradebook':
      case '/lms/formative-gradebook':
        return <LMSHub session={session!} initialTab="gradebook" onNavigate={setCurrentPath} />;
      case '/lms/evidence':
      case '/lms/competency-evidence':
        return <LMSHub session={session!} initialTab="evidence" onNavigate={setCurrentPath} />;
      case '/lms/portfolios':
      case '/lms/learning-portfolios':
        return <LMSHub session={session!} initialTab="portfolios" onNavigate={setCurrentPath} />;
      case '/lms/moderation':
      case '/lms/academic-moderation':
        return <LMSHub session={session!} initialTab="moderation" onNavigate={setCurrentPath} />;
      case '/lms/analytics':
        return <LMSHub session={session!} initialTab="analytics" onNavigate={setCurrentPath} />;
      case '/lms/reports':
        return <LMSHub session={session!} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/lms/alerts':
        return <LMSHub session={session!} initialTab="alerts" onNavigate={setCurrentPath} />;
      case '/lms/settings':
        return <LMSHub session={session!} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/canteen':
      case '/cafeteria':
        return <CanteenHub session={session!} initialTab="overview" onNavigate={setCurrentPath} />;
      case '/canteen-pos':
      case '/cafeteria-pos':
      case '/canteen/pos':
        return <CanteenHub session={session!} initialTab="pos" onNavigate={setCurrentPath} />;
      case '/canteen-portal':
      case '/meal-ordering':
      case '/canteen/portal':
        return <CanteenHub session={session!} initialTab="portal" onNavigate={setCurrentPath} />;
      case '/canteen-kitchen':
      case '/canteen/kitchen':
      case '/kds':
        return <CanteenHub session={session!} initialTab="kitchen" onNavigate={setCurrentPath} />;
      case '/canteen-menu':
      case '/canteen/menu':
      case '/canteen-recipes':
        return <CanteenHub session={session!} initialTab="menu" onNavigate={setCurrentPath} />;
      case '/meal-plans':
      case '/canteen-wallets':
      case '/canteen/meal-plans':
        return <CanteenHub session={session!} initialTab="meal-plans" onNavigate={setCurrentPath} />;
      case '/canteen-orders':
      case '/canteen-preorders':
      case '/canteen/orders':
        return <CanteenHub session={session!} initialTab="preorders" onNavigate={setCurrentPath} />;
      case '/canteen-inventory':
      case '/food-inventory':
      case '/canteen/inventory':
        return <CanteenHub session={session!} initialTab="inventory" onNavigate={setCurrentPath} />;
      case '/canteen-safety':
      case '/food-safety':
      case '/haccp':
      case '/canteen/safety':
        return <CanteenHub session={session!} initialTab="safety" onNavigate={setCurrentPath} />;
      case '/canteen-wastage':
      case '/food-wastage':
      case '/canteen/wastage':
        return <CanteenHub session={session!} initialTab="wastage" onNavigate={setCurrentPath} />;
      case '/canteen-reports':
      case '/canteen-analytics':
      case '/canteen/reports':
        return <CanteenHub session={session!} initialTab="reports" onNavigate={setCurrentPath} />;
      // Phase 21B — School Store, Uniform Shop, Bookshop, Stationery & Supplies
      case '/store':
      case '/school-store':
      case '/store/dashboard':
        return <SchoolStoreHub session={session!} initialTab="overview" onNavigate={setCurrentPath} />;
      case '/store/catalog':
        return <SchoolStoreHub session={session!} initialTab="catalog" onNavigate={setCurrentPath} />;
      case '/store/uniforms':
        return <SchoolStoreHub session={session!} initialTab="uniforms" onNavigate={setCurrentPath} />;
      case '/store/textbooks':
        return <SchoolStoreHub session={session!} initialTab="textbooks" onNavigate={setCurrentPath} />;
      case '/store/stationery':
        return <SchoolStoreHub session={session!} initialTab="stationery" onNavigate={setCurrentPath} />;
      case '/store/variants':
      case '/store/size-charts':
        return <SchoolStoreHub session={session!} initialTab="uniforms" onNavigate={setCurrentPath} />;
      case '/store/bundles':
        return <SchoolStoreHub session={session!} initialTab="bundles" onNavigate={setCurrentPath} />;
      case '/store/orders':
      case '/store/reservations':
        return <SchoolStoreHub session={session!} initialTab="orders" onNavigate={setCurrentPath} />;
      case '/store/pos':
      case '/store-pos':
        return <SchoolStoreHub session={session!} initialTab="pos" onNavigate={setCurrentPath} />;
      case '/store/parent-portal':
      case '/store/portal':
        return <SchoolStoreHub session={session!} initialTab="parent-portal" onNavigate={setCurrentPath} />;
      case '/store/student-portal':
        return <SchoolStoreHub session={session!} initialTab="student-portal" onNavigate={setCurrentPath} />;
      case '/store/picking':
      case '/store/collection':
      case '/store/fulfillment':
        return <SchoolStoreHub session={session!} initialTab="fulfillment" onNavigate={setCurrentPath} />;
      case '/store/returns':
      case '/store/exchanges':
        return <SchoolStoreHub session={session!} initialTab="returns" onNavigate={setCurrentPath} />;
      case '/store/pricing':
        return <SchoolStoreHub session={session!} initialTab="pricing" onNavigate={setCurrentPath} />;
      case '/store/inventory':
        return <SchoolStoreHub session={session!} initialTab="inventory" onNavigate={setCurrentPath} />;
      case '/store/procurement':
        return <SchoolStoreHub session={session!} initialTab="procurement" onNavigate={setCurrentPath} />;
      case '/store/reports':
      case '/store/alerts':
        return <SchoolStoreHub session={session!} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/store/data-quality':
        return <SchoolStoreHub session={session!} initialTab="data-quality" onNavigate={setCurrentPath} />;
      case '/store/settings':
        return <SchoolStoreHub session={session!} initialTab="settings" onNavigate={setCurrentPath} />;
      // Phase 22A — Unified Executive Command Center
      case '/executive':
      case '/executive-command-center':
      case '/executive/dashboard':
      case '/executive/overview':
        return <ExecutiveCommandCenter session={session!} initialTab="overview" onNavigate={setCurrentPath} />;
      case '/executive/academics':
        return <ExecutiveCommandCenter session={session!} initialTab="academics" onNavigate={setCurrentPath} />;
      case '/executive/admissions':
        return <ExecutiveCommandCenter session={session!} initialTab="admissions" onNavigate={setCurrentPath} />;
      case '/executive/finance':
        return <ExecutiveCommandCenter session={session!} initialTab="finance" onNavigate={setCurrentPath} />;
      case '/executive/people':
      case '/executive/workforce':
        return <ExecutiveCommandCenter session={session!} initialTab="people" onNavigate={setCurrentPath} />;
      case '/executive/operations':
        return <ExecutiveCommandCenter session={session!} initialTab="operations" onNavigate={setCurrentPath} />;
      case '/executive/canteen-store':
        return <ExecutiveCommandCenter session={session!} initialTab="canteen-store" onNavigate={setCurrentPath} />;
      case '/executive/safety-it':
        return <ExecutiveCommandCenter session={session!} initialTab="safety-it" onNavigate={setCurrentPath} />;
      case '/executive/alerts':
        return <ExecutiveCommandCenter session={session!} initialTab="alerts" onNavigate={setCurrentPath} />;
      case '/executive/data-quality':
        return <ExecutiveCommandCenter session={session!} initialTab="data-quality" onNavigate={setCurrentPath} />;
      case '/executive/reports':
        return <ExecutiveCommandCenter session={session!} initialTab="reports" onNavigate={setCurrentPath} />;
      case '/executive/inventory-procurement':
        return <ExecutiveCommandCenter session={session!} initialTab="inventory-procurement" onNavigate={setCurrentPath} />;
      case '/executive/student-services':
        return <ExecutiveCommandCenter session={session!} initialTab="student-services" onNavigate={setCurrentPath} />;
      case '/executive/digital-learning':
        return <ExecutiveCommandCenter session={session!} initialTab="digital-learning" onNavigate={setCurrentPath} />;
      case '/executive/settings':
        return <ExecutiveCommandCenter session={session!} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/library':
        return <LibraryView session={session} />;
      case '/transport':
        return <TransportView />;
      case '/hostel':
        return <HostelView />;
      case '/hr':
      case '/hr-payroll':
      case '/employees':
        return <HrEmployeeHub session={session} initialTab="overview" />;
      case '/hr-directory':
      case '/employee-directory':
        return <HrEmployeeHub session={session} initialTab="directory" />;
      case '/hr-lifecycle':
        return <HrEmployeeHub session={session} initialTab="lifecycle" />;
      case '/hr-attendance':
      case '/workforce-attendance':
        return <HrEmployeeHub session={session} initialTab="workforce_attendance" />;
      case '/hr-leave':
      case '/workforce-leave':
        return <HrEmployeeHub session={session} initialTab="workforce_leave" />;
      case '/timesheets':
      case '/hr-timesheets':
        return <HrEmployeeHub session={session} initialTab="timesheets" />;
      case '/hr-reconciliation':
      case '/workforce-reconciliation':
        return <HrEmployeeHub session={session} initialTab="reconciliation" />;
      case '/hr-schedules':
      case '/shifts':
        return <HrEmployeeHub session={session} initialTab="schedules_shifts" />;
      case '/hr-onboarding':
        return <HrEmployeeHub session={session} initialTab="onboarding" />;
      case '/hr-departments':
        return <HrEmployeeHub session={session} initialTab="departments" />;
      case '/hr-compliance':
        return <HrEmployeeHub session={session} initialTab="compliance" />;
      case '/reports':
        return <SchoolReportsView />;
      case '/ai-assistant':
        return <AiAssistantView />;
      case '/settings':
        return <SchoolSettingsView />;
      case '/integrations':
      case '/integrations/dashboard':
        return <IntegrationControlCenter session={session!} initialTab="dashboard" onNavigate={setCurrentPath} />;
      case '/integrations/providers':
        return <IntegrationControlCenter session={session!} initialTab="providers" onNavigate={setCurrentPath} />;
      case '/integrations/connections':
        return <IntegrationControlCenter session={session!} initialTab="connections" onNavigate={setCurrentPath} />;
      case '/integrations/api-clients':
        return <IntegrationControlCenter session={session!} initialTab="api-clients" onNavigate={setCurrentPath} />;
      case '/integrations/webhooks':
        return <IntegrationControlCenter session={session!} initialTab="webhooks" onNavigate={setCurrentPath} />;
      case '/integrations/events':
        return <IntegrationControlCenter session={session!} initialTab="events" onNavigate={setCurrentPath} />;
      case '/integrations/deliveries':
        return <IntegrationControlCenter session={session!} initialTab="deliveries" onNavigate={setCurrentPath} />;
      case '/integrations/failed-deliveries':
        return <IntegrationControlCenter session={session!} initialTab="failed-deliveries" onNavigate={setCurrentPath} />;
      case '/integrations/health':
        return <IntegrationControlCenter session={session!} initialTab="health" onNavigate={setCurrentPath} />;
      case '/integrations/security':
        return <IntegrationControlCenter session={session!} initialTab="security" onNavigate={setCurrentPath} />;
      case '/integrations/logs':
        return <IntegrationControlCenter session={session!} initialTab="logs" onNavigate={setCurrentPath} />;
      case '/integrations/documentation':
        return <IntegrationControlCenter session={session!} initialTab="documentation" onNavigate={setCurrentPath} />;
      case '/integrations/settings':
        return <IntegrationControlCenter session={session!} initialTab="settings" onNavigate={setCurrentPath} />;
      case '/disaster-recovery':
      case '/disaster-recovery/overview':
      case '/disaster-recovery/backups':
      case '/disaster-recovery/restore':
      case '/disaster-recovery/drills':
      case '/disaster-recovery/runbooks':
      case '/disaster-recovery/governance':
        return <DisasterRecoveryHub session={session!} initialTab="overview" onNavigate={setCurrentPath} />;
      case '/release-readiness':
      case '/production-readiness':
      case '/system-health':
      case '/observability':
        return <ReleaseReadinessDashboard session={session!} onNavigate={setCurrentPath} />;
      default:
        return <DashboardView session={session} onNavigate={setCurrentPath} onOpenRoleSwitcher={() => setIsRoleModalOpen(true)} />;
    }
  };

  if (showAuthScreen || !session) {
    return (
      <ToastProvider>
        <AuthView onSuccess={() => setShowAuthScreen(false)} />
      </ToastProvider>
    );
  }

  // If in Super Admin SaaS Control Center mode
  if (isSuperAdminMode) {
    return (
      <ToastProvider>
        <ErrorBoundary
          fallbackTitle="Super Admin Control Center Error"
          onReset={() => setIsSuperAdminMode(false)}
        >
          <SuperAdminControlCenter
            session={session}
            onSwitchToSchoolView={() => setIsSuperAdminMode(false)}
            onLogout={() => setShowAuthScreen(true)}
          />
        </ErrorBoundary>
      </ToastProvider>
    );
  }

  // If active role is teacher, render dedicated Teacher Portal
  if (session?.activeRole === 'teacher') {
    return (
      <ToastProvider>
        <ErrorBoundary fallbackTitle="Teacher Portal Error">
          <TeacherPortalView
            session={session}
            onSwitchRole={() => setIsRoleModalOpen(true)}
          />
        </ErrorBoundary>
        {/* 22-Role Switcher Modal */}
        <RoleSwitcherModal
          isOpen={isRoleModalOpen}
          onClose={() => setIsRoleModalOpen(false)}
          currentRole={session.activeRole}
          onSelectRole={handleRoleSelect}
        />
      </ToastProvider>
    );
  }

  // If active role is parent, render dedicated Parent Portal
  if (session?.activeRole === 'parent') {
    return (
      <ToastProvider>
        <ErrorBoundary fallbackTitle="Parent Portal Error">
          <ParentPortalView
            onSwitchToStaffRole={() => setIsRoleModalOpen(true)}
          />
        </ErrorBoundary>
        {/* 22-Role Switcher Modal */}
        <RoleSwitcherModal
          isOpen={isRoleModalOpen}
          onClose={() => setIsRoleModalOpen(false)}
          currentRole={session.activeRole}
          onSelectRole={handleRoleSelect}
        />
      </ToastProvider>
    );
  }

  // If active role is student, render dedicated Student Portal
  if (session?.activeRole === 'student') {
    return (
      <ToastProvider>
        <ErrorBoundary fallbackTitle="Student Portal Error">
          <StudentPortalView
            session={session}
            onSwitchRole={() => setIsRoleModalOpen(true)}
          />
        </ErrorBoundary>
        {/* 22-Role Switcher Modal */}
        <RoleSwitcherModal
          isOpen={isRoleModalOpen}
          onClose={() => setIsRoleModalOpen(false)}
          currentRole={session.activeRole}
          onSelectRole={handleRoleSelect}
        />
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <div className="flex flex-col h-screen overflow-hidden bg-slate-100 text-slate-900 font-sans antialiased selection:bg-emerald-500 selection:text-white">
        {/* Sticky Impersonation Security Banner */}
        <ImpersonationBanner />

        <div className="flex-1 flex min-h-0 overflow-hidden w-full">
          {/* Desktop Persistent School Admin Sidebar */}
          <SchoolAdminSidebar
            currentPath={currentPath}
            onNavigate={handleNavigate}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
            session={session}
          />

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto w-full pb-16 md:pb-6">
            <TopNav
              session={session}
              onOpenRoleSwitcher={() => setIsRoleModalOpen(true)}
              onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
              onOpenNotifications={() => setIsNotificationsOpen(true)}
              onOpenSearch={() => setIsSearchOpen(true)}
              onLogout={() => setShowAuthScreen(true)}
              onSwitchToSuperAdmin={() => setIsSuperAdminMode(true)}
              isOnline={isOnline}
              pendingSyncCount={pendingSyncCount}
            />

            <OfflineSyncBanner
              isOnline={isOnline}
              pendingCount={pendingSyncCount}
              onManualSync={handleManualSync}
              isSyncing={isSyncing}
            />

            {/* Dynamic Viewport */}
            <main className="flex-1 w-full min-w-0 max-w-none px-4 sm:px-6 lg:px-8 2xl:px-10 py-5 sm:py-6 animate-in fade-in duration-200">
              <ErrorBoundary
                resetKey={`${currentPath}-${navVersion}`}
                fallbackTitle="Module View Error"
                onReset={() => handleNavigate('/dashboard')}
              >
                <React.Suspense
                  fallback={
                    <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
                      <div className="w-9 h-9 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Loading Module...</span>
                    </div>
                  }
                >
                  <div key={`${currentPath}-${navVersion}`}>{renderActiveView()}</div>
                </React.Suspense>
              </ErrorBoundary>
            </main>
          </div>
        </div>

        {/* Responsive Mobile Drawer and Tab Bar */}
        <MobileNav
          currentPath={currentPath}
          onNavigate={handleNavigate}
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          session={session}
        />

        {/* 22-Role Switcher Modal */}
        {session && (
          <RoleSwitcherModal
            isOpen={isRoleModalOpen}
            onClose={() => setIsRoleModalOpen(false)}
            currentRole={session.activeRole}
            onSelectRole={handleRoleSelect}
          />
        )}

        {/* Global ⌘K Command Palette Modal */}
        <GlobalSearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onNavigate={handleNavigate}
        />

        {/* Notification Drawer */}
        <NotificationDrawer
          isOpen={isNotificationsOpen}
          onClose={() => setIsNotificationsOpen(false)}
        />
      </div>
    </ToastProvider>
  );
};

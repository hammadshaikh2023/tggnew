import React, { useState } from 'react';
import {
  LayoutDashboard,
  Wrench,
  Briefcase,
  Calendar,
  CheckSquare,
  FileText,
  AlertTriangle,
  TrendingUp,
  Settings,
  Package,
  ShoppingBag,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  MaintenanceWorkOrder,
  MaintenanceRequest,
  PreventiveMaintenanceSchedule,
  MaintenanceInspection,
} from '../../types/maintenance';
import {
  workOrderService,
  maintenanceRequestService,
  preventiveMaintenanceService,
  inspectionService,
  serviceContractService,
  maintenanceAlertService,
} from '../../services/maintenance';

// Tabs
import { MaintenanceOverviewTab } from './tabs/MaintenanceOverviewTab';
import { MaintenanceRequestsTab } from './tabs/MaintenanceRequestsTab';
import { WorkOrdersTab } from './tabs/WorkOrdersTab';
import { PreventiveMaintenanceTab } from './tabs/PreventiveMaintenanceTab';
import { InspectionsTab } from './tabs/InspectionsTab';
import { ServiceContractsTab } from './tabs/ServiceContractsTab';
import { MaintenanceAlertCenterTab } from './tabs/MaintenanceAlertCenterTab';
import { MaintenanceAnalyticsTab } from './tabs/MaintenanceAnalyticsTab';
import { MaintenanceSettingsTab } from './tabs/MaintenanceSettingsTab';

// Detail Views
import { WorkOrderDetailView } from './details/WorkOrderDetailView';
import { MaintenanceRequestDetailView } from './details/MaintenanceRequestDetailView';
import { PreventiveScheduleDetailView } from './details/PreventiveScheduleDetailView';
import { InspectionDetailView } from './details/InspectionDetailView';

// Modals
import { RequestCreateModal } from './modals/RequestCreateModal';
import { WorkOrderCreateModal } from './modals/WorkOrderCreateModal';
import { PreventiveScheduleCreateModal } from './modals/PreventiveScheduleCreateModal';
import { InspectionCreateModal } from './modals/InspectionCreateModal';
import { ServiceContractCreateModal } from './modals/ServiceContractCreateModal';
import { TriageRequestModal } from './modals/TriageRequestModal';

export type MaintenanceTabKey =
  | 'overview'
  | 'requests'
  | 'orders'
  | 'preventive'
  | 'inspections'
  | 'contracts'
  | 'alerts'
  | 'analytics'
  | 'settings';

interface MaintenanceHubProps {
  session?: UserSession | null;
  initialTab?: MaintenanceTabKey;
  onNavigate?: (path: string) => void;
}

export const MaintenanceHub: React.FC<MaintenanceHubProps> = ({
  session,
  initialTab = 'overview',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<MaintenanceTabKey>(initialTab);

  // Entities Data
  const [workOrders, setWorkOrders] = useState(() =>
    workOrderService.getAllWorkOrders({
      organizationId: session?.organizationId,
      campusId: session?.campusId,
    })
  );
  const [requests, setRequests] = useState(() =>
    maintenanceRequestService.getAllRequests({
      organizationId: session?.organizationId,
      campusId: session?.campusId,
    })
  );
  const [schedules, setSchedules] = useState(() =>
    preventiveMaintenanceService.getAllSchedules({
      organizationId: session?.organizationId,
      campusId: session?.campusId,
    })
  );
  const [inspections, setInspections] = useState(() =>
    inspectionService.getAllInspections({
      organizationId: session?.organizationId,
      campusId: session?.campusId,
    })
  );
  const [contracts, setContracts] = useState(() =>
    serviceContractService.getAllContracts({
      organizationId: session?.organizationId,
      campusId: session?.campusId,
    })
  );
  const [visits, setVisits] = useState(() =>
    serviceContractService.getAllVisits({
      organizationId: session?.organizationId,
      campusId: session?.campusId,
    })
  );
  const [alerts, setAlerts] = useState(() =>
    maintenanceAlertService.getAllAlerts({
      organizationId: session?.organizationId,
      campusId: session?.campusId,
    })
  );

  // Selected Entities for Detail Views
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<MaintenanceWorkOrder | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<MaintenanceRequest | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState<PreventiveMaintenanceSchedule | null>(null);
  const [selectedInspection, setSelectedInspection] = useState<MaintenanceInspection | null>(null);

  // Modals
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isWorkOrderModalOpen, setIsWorkOrderModalOpen] = useState(false);
  const [isPreventiveModalOpen, setIsPreventiveModalOpen] = useState(false);
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [triageRequestTarget, setTriageRequestTarget] = useState<MaintenanceRequest | null>(null);

  const refreshAll = () => {
    setWorkOrders(
      workOrderService.getAllWorkOrders({
        organizationId: session?.organizationId,
        campusId: session?.campusId,
      })
    );
    setRequests(
      maintenanceRequestService.getAllRequests({
        organizationId: session?.organizationId,
        campusId: session?.campusId,
      })
    );
    setSchedules(
      preventiveMaintenanceService.getAllSchedules({
        organizationId: session?.organizationId,
        campusId: session?.campusId,
      })
    );
    setInspections(
      inspectionService.getAllInspections({
        organizationId: session?.organizationId,
        campusId: session?.campusId,
      })
    );
    setContracts(
      serviceContractService.getAllContracts({
        organizationId: session?.organizationId,
        campusId: session?.campusId,
      })
    );
    setVisits(
      serviceContractService.getAllVisits({
        organizationId: session?.organizationId,
        campusId: session?.campusId,
      })
    );
    setAlerts(
      maintenanceAlertService.getAllAlerts({
        organizationId: session?.organizationId,
        campusId: session?.campusId,
      })
    );

    // Refresh selected entity if any
    if (selectedWorkOrder) {
      setSelectedWorkOrder(workOrderService.getWorkOrderById(selectedWorkOrder.id) || null);
    }
    if (selectedRequest) {
      setSelectedRequest(maintenanceRequestService.getRequestById(selectedRequest.id) || null);
    }
    if (selectedSchedule) {
      setSelectedSchedule(preventiveMaintenanceService.getScheduleById(selectedSchedule.id) || null);
    }
    if (selectedInspection) {
      setSelectedInspection(inspectionService.getInspectionById(selectedInspection.id) || null);
    }
  };

  const handleViewWorkOrderById = (woId: string) => {
    const wo = workOrderService.getWorkOrderById(woId);
    if (wo) {
      setSelectedRequest(null);
      setSelectedSchedule(null);
      setSelectedInspection(null);
      setSelectedWorkOrder(wo);
      setActiveTab('orders');
    }
  };

  const pendingRequestsCount = requests.filter(
    (r) => r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW'
  ).length;

  const openOrdersCount = workOrders.filter(
    (w) => w.status !== 'CLOSED' && w.status !== 'CANCELLED' && w.status !== 'COMPLETED' && w.status !== 'VERIFIED'
  ).length;

  const criticalAlertsCount = alerts.filter(
    (a) => !a.isResolved && (a.severity === 'CRITICAL' || a.severity === 'HIGH')
  ).length;

  const TABS: {
    key: MaintenanceTabKey;
    label: string;
    icon: React.ElementType;
    badge?: number;
    badgeVariant?: 'red' | 'amber' | 'slate' | 'emerald';
  }[] = [
    { key: 'overview', label: 'Facilities Command', icon: LayoutDashboard },
    {
      key: 'requests',
      label: 'Staff Requests',
      icon: Wrench,
      badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
      badgeVariant: 'amber',
    },
    {
      key: 'orders',
      label: 'Work Orders',
      icon: Briefcase,
      badge: openOrdersCount > 0 ? openOrdersCount : undefined,
      badgeVariant: 'slate',
    },
    { key: 'preventive', label: 'Preventive Schedules', icon: Calendar },
    { key: 'inspections', label: 'Safety Inspections', icon: CheckSquare },
    { key: 'contracts', label: 'Service Contracts', icon: FileText },
    {
      key: 'alerts',
      label: 'Alerts',
      icon: AlertTriangle,
      badge: criticalAlertsCount > 0 ? criticalAlertsCount : undefined,
      badgeVariant: 'red',
    },
    { key: 'analytics', label: 'Analytics & DQ', icon: TrendingUp },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="border-b border-slate-200 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-100 text-emerald-800">
                Phase 18C
              </span>
              <span className="text-xs text-slate-500">The Great Garden School OS</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Facilities Maintenance, Work Orders & Operations
            </h1>
            <p className="text-xs text-slate-500">
              Campus building upkeep, preventive routines, safety inspections, vendor warranties & asset downtime tracking
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onNavigate && (
              <>
                <button
                  onClick={() => onNavigate('/operations')}
                  className="px-3 py-1.5 border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <Package className="w-3.5 h-3.5 text-emerald-700" />
                  Assets & Inventory
                </button>
                <button
                  onClick={() => onNavigate('/procurement')}
                  className="px-3 py-1.5 border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-indigo-700" />
                  Procurement
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key && !selectedWorkOrder && !selectedRequest && !selectedSchedule && !selectedInspection;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setSelectedWorkOrder(null);
                  setSelectedRequest(null);
                  setSelectedSchedule(null);
                  setSelectedInspection(null);
                  setActiveTab(tab.key);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      tab.badgeVariant === 'red'
                        ? 'bg-rose-500 text-white'
                        : tab.badgeVariant === 'amber'
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div>
        {/* Detail Views */}
        {selectedWorkOrder ? (
          <WorkOrderDetailView
            workOrder={selectedWorkOrder}
            onBack={() => setSelectedWorkOrder(null)}
            onRefresh={refreshAll}
            session={session}
          />
        ) : selectedRequest ? (
          <MaintenanceRequestDetailView
            request={selectedRequest}
            onBack={() => setSelectedRequest(null)}
            onRefresh={refreshAll}
            onViewWorkOrder={handleViewWorkOrderById}
            session={session}
          />
        ) : selectedSchedule ? (
          <PreventiveScheduleDetailView
            schedule={selectedSchedule}
            onBack={() => setSelectedSchedule(null)}
            onRefresh={refreshAll}
            onViewWorkOrder={handleViewWorkOrderById}
            session={session}
          />
        ) : selectedInspection ? (
          <InspectionDetailView
            inspection={selectedInspection}
            onBack={() => setSelectedInspection(null)}
            onRefresh={refreshAll}
            onViewWorkOrder={handleViewWorkOrderById}
            session={session}
          />
        ) : (
          /* Active Tab View */
          <>
            {activeTab === 'overview' && (
              <MaintenanceOverviewTab
                workOrders={workOrders}
                requests={requests}
                alerts={alerts}
                onSelectWorkOrder={(wo) => setSelectedWorkOrder(wo)}
                onSelectRequest={(req) => setSelectedRequest(req)}
                onOpenRequestModal={() => setIsRequestModalOpen(true)}
                onOpenWorkOrderModal={() => setIsWorkOrderModalOpen(true)}
                onOpenPreventiveModal={() => setIsPreventiveModalOpen(true)}
                onOpenInspectionModal={() => setIsInspectionModalOpen(true)}
                session={session}
              />
            )}

            {activeTab === 'requests' && (
              <MaintenanceRequestsTab
                requests={requests}
                onSelectRequest={(req) => setSelectedRequest(req)}
                onOpenCreateModal={() => setIsRequestModalOpen(true)}
                onTriageRequest={(req) => setTriageRequestTarget(req)}
                session={session}
              />
            )}

            {activeTab === 'orders' && (
              <WorkOrdersTab
                workOrders={workOrders}
                onSelectWorkOrder={(wo) => setSelectedWorkOrder(wo)}
                onOpenCreateModal={() => setIsWorkOrderModalOpen(true)}
                session={session}
              />
            )}

            {activeTab === 'preventive' && (
              <PreventiveMaintenanceTab
                schedules={schedules}
                onSelectSchedule={(s) => setSelectedSchedule(s)}
                onOpenCreateModal={() => setIsPreventiveModalOpen(true)}
                onRefresh={refreshAll}
                session={session}
              />
            )}

            {activeTab === 'inspections' && (
              <InspectionsTab
                inspections={inspections}
                onSelectInspection={(i) => setSelectedInspection(i)}
                onOpenCreateModal={() => setIsInspectionModalOpen(true)}
                onViewWorkOrder={handleViewWorkOrderById}
                session={session}
              />
            )}

            {activeTab === 'contracts' && (
              <ServiceContractsTab
                contracts={contracts}
                visits={visits}
                onOpenCreateModal={() => setIsContractModalOpen(true)}
                onRefresh={refreshAll}
                session={session}
              />
            )}

            {activeTab === 'alerts' && (
              <MaintenanceAlertCenterTab
                alerts={alerts}
                onRefresh={refreshAll}
                session={session}
              />
            )}

            {activeTab === 'analytics' && (
              <MaintenanceAnalyticsTab session={session} />
            )}

            {activeTab === 'settings' && (
              <MaintenanceSettingsTab session={session} />
            )}
          </>
        )}
      </div>

      {/* Global Modals */}
      <RequestCreateModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSuccess={refreshAll}
        session={session}
      />

      <WorkOrderCreateModal
        isOpen={isWorkOrderModalOpen}
        onClose={() => setIsWorkOrderModalOpen(false)}
        onSuccess={refreshAll}
        session={session}
      />

      <PreventiveScheduleCreateModal
        isOpen={isPreventiveModalOpen}
        onClose={() => setIsPreventiveModalOpen(false)}
        onSuccess={refreshAll}
        session={session}
      />

      <InspectionCreateModal
        isOpen={isInspectionModalOpen}
        onClose={() => setIsInspectionModalOpen(false)}
        onSuccess={refreshAll}
        session={session}
      />

      <ServiceContractCreateModal
        isOpen={isContractModalOpen}
        onClose={() => setIsContractModalOpen(false)}
        onSuccess={refreshAll}
        session={session}
      />

      <TriageRequestModal
        isOpen={!!triageRequestTarget}
        request={triageRequestTarget}
        onClose={() => setTriageRequestTarget(null)}
        onSuccess={refreshAll}
        session={session}
      />
    </div>
  );
};

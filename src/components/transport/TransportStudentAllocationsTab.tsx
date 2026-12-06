/**
 * The Great Garden School OS - Student Transport Allocations Master Tab (Phase 13B)
 * Integrates student transport directories, bulk allocation wizards, parent requests,
 * change requests, operational overrides, route/stop rosters, capacity analytics,
 * and multi-format CSV exports.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Bus,
  MapPin,
  Clock,
  Search,
  Filter,
  Download,
  Plus,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  Navigation,
  Layers,
  ChevronRight,
  UserCheck,
  UserX,
  Phone,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  StudentTransportPlan,
  StudentTransportRequest,
  StudentTransportChangeRequest,
  TransportRoute,
  TransportStop,
  TransportPlanType,
} from '../../types/transport';
import { studentTransportService } from '../../services/transport/studentTransportService';
import { transportService } from '../../services/transport/transportService';
import { studentService } from '../../services/students/studentService';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';

import { CreateStudentPlanModal } from './CreateStudentPlanModal';
import { StudentPlanDetailsDrawer } from './StudentPlanDetailsDrawer';
import { BulkAllocationModal } from './BulkAllocationModal';
import { NearestStopLocatorModal } from './NearestStopLocatorModal';

interface TransportStudentAllocationsTabProps {
  campusId?: string;
}

export const TransportStudentAllocationsTab: React.FC<TransportStudentAllocationsTabProps> = ({
  campusId,
}) => {
  // State
  const [activeSubTab, setActiveSubTab] = useState<
    'directory' | 'requests' | 'changes' | 'manifests' | 'analytics'
  >('directory');

  const [plans, setPlans] = useState<StudentTransportPlan[]>([]);
  const [requests, setRequests] = useState<StudentTransportRequest[]>([]);
  const [changeRequests, setChangeRequests] = useState<StudentTransportChangeRequest[]>([]);
  const [kpis, setKpis] = useState(() => studentTransportService.getStudentTransportKPIs(campusId));

  // Filters for Directory
  const [searchQuery, setSearchQuery] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Modals & Drawers
  const [selectedPlan, setSelectedPlan] = useState<StudentTransportPlan | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showLocatorModal, setShowLocatorModal] = useState(false);

  // Manifest Sub-view Selection
  const [selectedManifestRouteId, setSelectedManifestRouteId] = useState('');
  const [selectedManifestStopId, setSelectedManifestStopId] = useState('');
  const [manifestViewType, setManifestViewType] = useState<'ROUTE' | 'STOP'>('ROUTE');

  const { success } = useToast();

  // Request Approval Modal State
  const [approvingRequestId, setApprovingRequestId] = useState<string | null>(null);
  const [approvalRouteId, setApprovalRouteId] = useState('');
  const [approvalStopId, setApprovalStopId] = useState('');

  // Decline Reason Modal State
  const [declineModal, setDeclineModal] = useState<{ type: 'REQUEST' | 'CHANGE'; id: string } | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  // Routes and Stops Master
  const routes = useMemo(() => transportService.getRoutesByCampus(campusId), [campusId]);
  const stops = useMemo(() => transportService.getStopsByCampus(campusId), [campusId]);

  const reloadData = () => {
    setPlans(studentTransportService.getPlansByCampus(campusId));
    setRequests(studentTransportService.getParentRequests(campusId));
    setChangeRequests(studentTransportService.getChangeRequests(campusId));
    setKpis(studentTransportService.getStudentTransportKPIs(campusId));
  };

  useEffect(() => {
    reloadData();
    const unsub = studentTransportService.subscribe(reloadData);
    return unsub;
  }, [campusId]);

  // Set default manifest route if empty
  useEffect(() => {
    if (!selectedManifestRouteId && routes.length > 0) {
      setSelectedManifestRouteId(routes[0].id);
    }
    if (!selectedManifestStopId && stops.length > 0) {
      setSelectedManifestStopId(stops[0].id);
    }
  }, [routes, stops]);

  // Filtered Plans
  const filteredPlans = useMemo(() => {
    return plans.filter((p) => {
      if (routeFilter && p.pickupRouteId !== routeFilter && p.dropoffRouteId !== routeFilter) return false;
      if (statusFilter && p.status !== statusFilter) return false;
      if (typeFilter && p.transportType !== typeFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.studentName.toLowerCase().includes(q);
        const matchesAdm = p.studentAdmissionNumber.toLowerCase().includes(q);
        const matchesClass = (p.className || '').toLowerCase().includes(q);
        const matchesStop = (p.pickupStopName || '').toLowerCase().includes(q);
        if (!matchesName && !matchesAdm && !matchesClass && !matchesStop) return false;
      }
      return true;
    });
  }, [plans, routeFilter, statusFilter, typeFilter, searchQuery]);

  // Export handlers
  const handleExportRegister = () => {
    const csv = studentTransportService.generateStudentRegisterCsv(campusId);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Student_Transport_Register_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const handleExportManifest = () => {
    let csv = '';
    let filename = '';
    if (manifestViewType === 'ROUTE' && selectedManifestRouteId) {
      csv = studentTransportService.generateRouteRosterCsv(selectedManifestRouteId);
      const r = transportService.getRouteById(selectedManifestRouteId);
      filename = `Roster_${r?.routeCode || 'Route'}_${new Date().toISOString().split('T')[0]}.csv`;
    } else if (manifestViewType === 'STOP' && selectedManifestStopId) {
      csv = studentTransportService.generateStopRosterCsv(selectedManifestStopId);
      const s = transportService.getStopById(selectedManifestStopId);
      filename = `Stop_Manifest_${s?.stopCode || 'Stop'}_${new Date().toISOString().split('T')[0]}.csv`;
    }
    if (csv) {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
    }
  };

  // Approval Handlers
  const handleConfirmApproval = () => {
    if (!approvingRequestId || !approvalRouteId) return;
    studentTransportService.approveParentRequest(approvingRequestId, {
      pickupRouteId: approvalRouteId,
      pickupStopId: approvalStopId || undefined,
      dropoffRouteId: approvalRouteId,
      dropoffStopId: approvalStopId || undefined,
    });
    setApprovingRequestId(null);
    reloadData();
    success('Allocation Approved', 'Student transport plan has been activated.');
  };

  const handleRejectRequest = (reqId: string) => {
    setDeclineReason('Route capacity full');
    setDeclineModal({ type: 'REQUEST', id: reqId });
  };

  const handleApproveChange = (chgId: string) => {
    studentTransportService.approveChangeRequest(chgId);
    reloadData();
    success('Change Approved', 'Route/stop change request applied.');
  };

  const handleRejectChange = (chgId: string) => {
    setDeclineReason('Alternate stop unavailable');
    setDeclineModal({ type: 'CHANGE', id: chgId });
  };

  const handleConfirmDecline = () => {
    if (!declineModal) return;
    const reason = declineReason.trim() || (declineModal.type === 'REQUEST' ? 'Route capacity full' : 'Alternate stop unavailable');
    if (declineModal.type === 'REQUEST') {
      studentTransportService.rejectParentRequest(declineModal.id, reason);
      success('Request Declined', 'Parent application status updated.');
    } else {
      studentTransportService.rejectChangeRequest(declineModal.id, reason);
      success('Change Declined', 'Change request declined.');
    }
    setDeclineModal(null);
    setDeclineReason('');
    reloadData();
  };

  // Route & Stop Roster Data
  const currentRouteRoster = useMemo(() => {
    if (!selectedManifestRouteId) return [];
    return studentTransportService.getRouteStudentRoster(selectedManifestRouteId);
  }, [selectedManifestRouteId, plans]);

  const currentStopRoster = useMemo(() => {
    if (!selectedManifestStopId) return null;
    return studentTransportService.getStopRoster(selectedManifestStopId);
  }, [selectedManifestStopId, plans]);

  // Analytics Data
  const runUtils = useMemo(() => studentTransportService.getRunUtilization(campusId), [campusId, plans]);
  const classSummary = useMemo(() => studentTransportService.getClassTransportSummary(campusId), [campusId, plans]);
  const unassignedStudents = useMemo(() => studentTransportService.getUnassignedStudents(campusId), [campusId, plans]);

  return (
    <div className="space-y-4">
      {/* Executive Metric Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
            Active Allocations
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-slate-900">
              {kpis.activeAllocations}
            </span>
            <span className="text-[11px] text-slate-500">
              / {kpis.totalTransportStudents} plans
            </span>
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
            Pending Requests
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-amber-600">
              {kpis.pendingRequests}
            </span>
            <span className="text-[11px] text-slate-500">
              awaiting review
            </span>
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
            Capacity Alerts
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className={`text-xl font-black ${kpis.overallocatedRoutesCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {kpis.overallocatedRoutesCount}
            </span>
            <span className="text-[11px] text-slate-500">
              over capacity
            </span>
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
            Unassigned Stops
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-amber-600">
              {kpis.studentsWithoutStop}
            </span>
            <span className="text-[11px] text-slate-500">
              require stop
            </span>
          </div>
        </div>

        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
            Upcoming Changes
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-sky-600">
              {kpis.upcomingChangesCount}
            </span>
            <span className="text-[11px] text-slate-500">
              change requests
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Tabs & Action Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Navigation buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
          <button
            onClick={() => setActiveSubTab('directory')}
            className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors cursor-pointer ${
              activeSubTab === 'directory'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            All Allocations ({plans.length})
          </button>

          <button
            onClick={() => setActiveSubTab('requests')}
            className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'requests'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Parent Requests
            {requests.filter((r) => r.status === 'REQUESTED').length > 0 && (
              <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] flex items-center justify-center font-bold">
                {requests.filter((r) => r.status === 'REQUESTED').length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('changes')}
            className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'changes'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Change Requests
            {changeRequests.filter((c) => c.status === 'REQUESTED').length > 0 && (
              <span className="w-4 h-4 rounded-full bg-sky-500 text-white text-[10px] flex items-center justify-center font-bold">
                {changeRequests.filter((c) => c.status === 'REQUESTED').length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('manifests')}
            className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'manifests'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Route & Stop Rosters
          </button>

          <button
            onClick={() => setActiveSubTab('analytics')}
            className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'analytics'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Capacity & Adoption
          </button>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="xs"
            onClick={() => setShowLocatorModal(true)}
            leftIcon={<Navigation className="w-3.5 h-3.5 text-sky-600" />}
          >
            Find Nearest Stop
          </Button>

          <Button
            variant="outline"
            size="xs"
            onClick={handleExportRegister}
            leftIcon={<Download className="w-3.5 h-3.5 text-slate-500" />}
          >
            Export Register
          </Button>

          <Button
            variant="outline"
            size="xs"
            onClick={() => setShowBulkModal(true)}
            leftIcon={<Layers className="w-3.5 h-3.5 text-emerald-600" />}
          >
            Bulk Allocation
          </Button>

          <Button
            variant="primary"
            size="xs"
            onClick={() => setShowCreateModal(true)}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            New Allocation
          </Button>
        </div>
      </div>

      {/* ========================================== */}
      {/* SUB-VIEW 1: DIRECTORY TABLE                */}
      {/* ========================================== */}
      {activeSubTab === 'directory' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-3 p-4">
          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search student or admission #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
              />
            </div>

            <select
              value={routeFilter}
              onChange={(e) => setRouteFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
            >
              <option value="">All Operational Routes</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.routeCode} — {r.routeName}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
            >
              <option value="">All Allocation Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="TEMPORARY">TEMPORARY OVERRIDE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="WITHDRAWN">WITHDRAWN</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
            >
              <option value="">All Transport Types</option>
              <option value="FULL_ROUND_TRIP">Full Round-Trip</option>
              <option value="PICKUP_ONLY">Morning Pickup Only</option>
              <option value="DROPOFF_ONLY">Afternoon Drop-off Only</option>
            </select>
          </div>

          {/* Directory Table */}
          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Student & Class</th>
                  <th className="p-3">Morning Pickup</th>
                  <th className="p-3">Afternoon Drop-off</th>
                  <th className="p-3">Type & Status</th>
                  <th className="p-3">Fleet Bus</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPlans.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      No student transport allocations match the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredPlans.map((plan) => (
                    <tr
                      key={plan.id}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      onClick={() => setSelectedPlan(plan)}
                    >
                      <td className="p-3">
                        <div className="font-bold text-slate-900">
                          {plan.studentName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {plan.studentAdmissionNumber} • {plan.className} ({plan.classSectionName || 'Main'})
                        </div>
                        {plan.reassignmentRequired && (
                          <span className="inline-block mt-0.5 text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-sm">
                            Reassignment Required
                          </span>
                        )}
                      </td>

                      <td className="p-3">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <Badge variant="blue" size="xs">
                            {plan.pickupRouteCode || 'N/A'}
                          </Badge>
                          <span>{plan.pickupTime || '07:15'}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">
                          {plan.pickupStopName || 'Not designated'}
                        </div>
                      </td>

                      <td className="p-3">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <Badge variant="purple" size="xs">
                            {plan.dropoffRouteCode || 'N/A'}
                          </Badge>
                          <span>{plan.dropoffTime || '15:45'}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">
                          {plan.dropoffStopName || 'Not designated'}
                        </div>
                      </td>

                      <td className="p-3">
                        <div className="space-y-1">
                          <Badge
                            variant={
                              plan.status === 'ACTIVE'
                                ? 'emerald'
                                : plan.status === 'TEMPORARY'
                                ? 'amber'
                                : plan.status === 'SUSPENDED'
                                ? 'rose'
                                : 'slate'
                            }
                            size="xs"
                          >
                            {plan.status}
                          </Badge>
                          <div className="text-[10px] text-slate-400">
                            {plan.transportType.replace(/_/g, ' ')}
                          </div>
                        </div>
                      </td>

                      <td className="p-3 font-bold text-slate-700">
                        {plan.pickupVehicleFleetNumber || 'BUS-001'}
                      </td>

                      <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setSelectedPlan(plan)}
                        >
                          View Plan
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* SUB-VIEW 2: PARENT ENROLLMENT REQUESTS     */}
      {/* ========================================== */}
      {activeSubTab === 'requests' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Parent Transport Applications ({requests.length})
            </h3>
            <span className="text-xs text-slate-500">
              Applications submitted by parents through the parent portal.
            </span>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
            {requests.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No parent transport applications recorded.
              </div>
            ) : (
              requests.map((req) => (
                <div key={req.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {req.studentName}
                      </span>
                      <span className="text-slate-400">({req.studentAdmissionNumber})</span>
                      <Badge
                        variant={
                          req.status === 'APPROVED'
                            ? 'emerald'
                            : req.status === 'REJECTED'
                            ? 'rose'
                            : 'amber'
                        }
                        size="xs"
                      >
                        {req.status}
                      </Badge>
                    </div>

                    <div className="text-slate-600 text-[11px] flex flex-wrap items-center gap-3">
                      <span>Pickup Address: <strong>{req.pickupAddress}</strong></span>
                      <span>Guardian: <strong>{req.parentName}</strong> ({req.parentPhone})</span>
                      <span>Requested Effective: <strong>{req.requestedEffectiveDate}</strong></span>
                    </div>

                    {req.specialInstructions && (
                      <p className="text-[11px] text-slate-500 bg-slate-50 p-1.5 rounded-md">
                        Note: {req.specialInstructions}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {req.status === 'REQUESTED' && (
                      <>
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => {
                            setApprovingRequestId(req.id);
                            if (routes.length > 0) setApprovalRouteId(routes[0].id);
                          }}
                          leftIcon={<UserCheck className="w-3.5 h-3.5" />}
                        >
                          Approve Allocation
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleRejectRequest(req.id)}
                          leftIcon={<UserX className="w-3.5 h-3.5 text-rose-600" />}
                        >
                          Decline
                        </Button>
                      </>
                    )}
                    {req.status === 'APPROVED' && (
                      <span className="text-emerald-700 font-bold text-[11px]">
                        Allocated: Plan #{req.createdPlanId}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* SUB-VIEW 3: CHANGE REQUESTS                */}
      {/* ========================================== */}
      {activeSubTab === 'changes' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Transport Route & Stop Change Requests ({changeRequests.length})
            </h3>
            <span className="text-xs text-slate-500">
              Requests for stop reassignment or temporary deviations.
            </span>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
            {changeRequests.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No change requests on file.
              </div>
            ) : (
              changeRequests.map((chg) => (
                <div key={chg.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {chg.studentName}
                      </span>
                      <Badge
                        variant={
                          chg.status === 'APPLIED'
                            ? 'emerald'
                            : chg.status === 'REJECTED'
                            ? 'rose'
                            : 'amber'
                        }
                        size="xs"
                      >
                        {chg.status}
                      </Badge>
                      <span className="text-[10px] text-slate-400">
                        {chg.requestType}
                      </span>
                    </div>

                    <p className="text-slate-700 text-xs font-medium">
                      Justification: {chg.proposedChanges.reason}
                    </p>

                    <div className="text-slate-500 text-[11px] flex items-center gap-3">
                      <span>Requested by: {chg.requesterName} ({chg.requesterRole})</span>
                      <span>Effective: {chg.proposedChanges.effectiveFrom || 'Immediate'}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {chg.status === 'REQUESTED' && (
                      <>
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => handleApproveChange(chg.id)}
                          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        >
                          Approve & Apply
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleRejectChange(chg.id)}
                          leftIcon={<XCircle className="w-3.5 h-3.5 text-rose-600" />}
                        >
                          Decline
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* SUB-VIEW 4: ROUTE & STOP MANIFESTS         */}
      {/* ========================================== */}
      {activeSubTab === 'manifests' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-slate-100 p-1 rounded-lg text-xs font-bold">
                <button
                  onClick={() => setManifestViewType('ROUTE')}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    manifestViewType === 'ROUTE' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'
                  }`}
                >
                  By Corridor Route
                </button>
                <button
                  onClick={() => setManifestViewType('STOP')}
                  className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    manifestViewType === 'STOP' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600'
                  }`}
                >
                  By Bus Stop
                </button>
              </div>

              {manifestViewType === 'ROUTE' ? (
                <select
                  value={selectedManifestRouteId}
                  onChange={(e) => setSelectedManifestRouteId(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden"
                >
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.routeCode} — {r.routeName}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={selectedManifestStopId}
                  onChange={(e) => setSelectedManifestStopId(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-hidden"
                >
                  {stops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.stopCode} — {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="xs"
                onClick={handleExportManifest}
                leftIcon={<Download className="w-3.5 h-3.5 text-slate-500" />}
              >
                Export CSV Manifest
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => window.print()}
                leftIcon={<Printer className="w-3.5 h-3.5 text-slate-500" />}
              >
                Print Manifest
              </Button>
            </div>
          </div>

          {/* Table display */}
          {manifestViewType === 'ROUTE' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Passenger Roster ({currentRouteRoster.length} students assigned)</span>
              </div>
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">Student Name</th>
                      <th className="p-3">Admission #</th>
                      <th className="p-3">Class & Section</th>
                      <th className="p-3">Pickup Stop & Time</th>
                      <th className="p-3">Drop-off Stop & Time</th>
                      <th className="p-3">Primary Guardian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentRouteRoster.map((item) => (
                      <tr key={item.planId} className="hover:bg-slate-50/70">
                        <td className="p-3 font-bold text-slate-900">{item.studentName}</td>
                        <td className="p-3 text-slate-500">{item.admissionNumber}</td>
                        <td className="p-3">{item.className} ({item.sectionName})</td>
                        <td className="p-3">
                          <span className="font-bold block">{item.pickupStopName}</span>
                          <span className="text-[10px] text-slate-400">{item.pickupTime}</span>
                        </td>
                        <td className="p-3">
                          <span className="font-bold block">{item.dropoffStopName}</span>
                          <span className="text-[10px] text-slate-400">{item.dropoffTime}</span>
                        </td>
                        <td className="p-3">
                          <span className="block font-medium">{item.primaryGuardianName}</span>
                          <span className="text-[10px] text-slate-400">{item.primaryGuardianPhone}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            currentStopRoster && (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 text-sm block">
                      {currentStopRoster.stopName} ({currentStopRoster.stopCode})
                    </span>
                    <span className="text-slate-500">{currentStopRoster.address}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-slate-800 text-sm block">
                      {currentStopRoster.totalUniqueStudents} Students
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      {currentStopRoster.pickupCount} AM Pickups • {currentStopRoster.dropoffCount} PM Drop-offs
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Student Name</th>
                        <th className="p-3">Admission #</th>
                        <th className="p-3">Class</th>
                        <th className="p-3">Route Code</th>
                        <th className="p-3">Direction</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {currentStopRoster.students.map((std) => (
                        <tr key={std.studentId} className="hover:bg-slate-50/70">
                          <td className="p-3 font-bold text-slate-900">{std.studentName}</td>
                          <td className="p-3 text-slate-500">{std.admissionNumber}</td>
                          <td className="p-3">{std.className}</td>
                          <td className="p-3">
                            <Badge variant="blue" size="xs">{std.routeCode}</Badge>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-1">
                              {std.isPickup && <Badge variant="emerald" size="xs">Pickup</Badge>}
                              {std.isDropoff && <Badge variant="purple" size="xs">Dropoff</Badge>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* SUB-VIEW 5: CAPACITY & ANALYTICS           */}
      {/* ========================================== */}
      {activeSubTab === 'analytics' && (
        <div className="space-y-4">
          {/* Run Utilization Section */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Fleet Run Capacity Utilization
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {runUtils.map((run) => (
                <div key={run.scheduleId} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 text-sm block">
                        {run.scheduleName}
                      </span>
                      <span className="text-slate-500 text-[11px]">
                        {run.routeCode} • {run.fleetNumber} ({run.driverName})
                      </span>
                    </div>
                    <Badge
                      variant={
                        run.status === 'CAPACITY_EXCEEDED'
                          ? 'rose'
                          : run.status === 'NEAR_CAPACITY'
                          ? 'amber'
                          : 'emerald'
                      }
                      size="xs"
                    >
                      {run.utilizationPercent}% Occupied
                    </Badge>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        run.status === 'CAPACITY_EXCEEDED'
                          ? 'bg-rose-600'
                          : run.status === 'NEAR_CAPACITY'
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.min(100, run.utilizationPercent)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Assigned: <strong>{run.assignedCount}</strong> students</span>
                    <span>Capacity: <strong>{run.operationalCapacity}</strong> seats</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Class Transport Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Transport Enrollment Adoption by Class / Grade
            </h3>
            <div className="overflow-x-auto border border-slate-100 rounded-xl text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Class / Grade</th>
                    <th className="p-3">Enrolled in Transport</th>
                    <th className="p-3">Round-Trip</th>
                    <th className="p-3">One-Way Only</th>
                    <th className="p-3">Unassigned Students</th>
                    <th className="p-3">Adoption Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classSummary.map((cls) => (
                    <tr key={cls.classId} className="hover:bg-slate-50/70">
                      <td className="p-3 font-bold text-slate-900">{cls.className}</td>
                      <td className="p-3 font-bold text-emerald-700">
                        {cls.transportEnrolledCount} / {cls.totalStudents}
                      </td>
                      <td className="p-3">{cls.roundTripCount}</td>
                      <td className="p-3">{cls.pickupOnlyCount + cls.dropoffOnlyCount}</td>
                      <td className="p-3 text-slate-500">{cls.unassignedCount}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-600 h-full"
                              style={{ width: `${cls.utilizationRatePercent}%` }}
                            />
                          </div>
                          <span className="font-bold">{cls.utilizationRatePercent}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Unassigned Students Section */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Unassigned Students ({unassignedStudents.length})
              </h3>
              <span className="text-xs text-slate-500">
                Enrolled students without an active transport allocation.
              </span>
            </div>

            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto border border-slate-100 rounded-xl">
              {unassignedStudents.slice(0, 20).map((std) => (
                <div key={std.studentId} className="p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800">{std.studentName}</span>
                    <span className="text-slate-400 ml-1">({std.admissionNumber})</span>
                    <span className="text-[11px] text-slate-500 block">
                      {std.className} • {std.sectionName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        std.unassignedReason === 'PENDING_REQUEST'
                          ? 'amber'
                          : std.unassignedReason === 'WITHDRAWN'
                          ? 'slate'
                          : 'slate'
                      }
                      size="xs"
                    >
                      {std.unassignedReason}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MODALS & DRAWERS HOOKUPS                   */}
      {/* ========================================== */}

      {/* Create Modal */}
      {showCreateModal && (
        <CreateStudentPlanModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            reloadData();
          }}
        />
      )}

      {/* Details Drawer */}
      {selectedPlan && (
        <StudentPlanDetailsDrawer
          plan={selectedPlan}
          onClose={() => setSelectedPlan(null)}
          onRefresh={() => {
            setSelectedPlan(null);
            reloadData();
          }}
        />
      )}

      {/* Bulk Allocation Modal */}
      {showBulkModal && (
        <BulkAllocationModal
          onClose={() => setShowBulkModal(false)}
          onSuccess={() => {
            setShowBulkModal(false);
            reloadData();
          }}
        />
      )}

      {/* Nearest Stop Finder */}
      {showLocatorModal && (
        <NearestStopLocatorModal
          onClose={() => setShowLocatorModal(false)}
        />
      )}

      {/* Parent Request Approval Modal */}
      {approvingRequestId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs">
            <h3 className="text-sm font-bold text-slate-900">
              Approve Transport Application & Assign Route
            </h3>
            <div>
              <label className="block font-bold text-slate-800 mb-1">Target Route *</label>
              <select
                value={approvalRouteId}
                onChange={(e) => {
                  setApprovalRouteId(e.target.value);
                  setApprovalStopId('');
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden"
              >
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.routeCode} — {r.routeName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Designated Stop</label>
              <select
                value={approvalStopId}
                onChange={(e) => setApprovalStopId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden"
              >
                <option value="">-- Nearest Sequenced Stop --</option>
                {stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.stopCode} - {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button variant="outline" size="xs" onClick={() => setApprovingRequestId(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="xs" onClick={handleConfirmApproval}>
                Confirm Allocation
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Decline Request Modal */}
      {declineModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl text-xs">
            <h3 className="text-sm font-bold text-slate-900">
              {declineModal.type === 'REQUEST' ? 'Decline Transport Application' : 'Decline Route/Stop Change Request'}
            </h3>
            <div>
              <label className="block font-bold text-slate-800 mb-1">Reason for Declining</label>
              <textarea
                rows={3}
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="Enter reason to share with parent/student..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden"
              />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <Button variant="outline" size="xs" onClick={() => setDeclineModal(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="xs" onClick={handleConfirmDecline}>
                Confirm Decline
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

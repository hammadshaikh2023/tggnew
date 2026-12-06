import React, { useState, useEffect } from 'react';
import {
  Wrench,
  Plus,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building,
  DollarSign,
  FileText,
  Search,
  Filter,
  Check,
  ChevronRight,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  VehicleMaintenanceRecord,
  VehicleMaintenanceSchedule,
  MaintenanceVendor,
  MaintenanceStatus,
  MaintenanceType,
} from '../../types/transportPhase13D';
import { transportFinanceMaintenanceService } from '../../services/transport/transportFinanceMaintenanceService';
import { transportService } from '../../services/transport/transportService';
import { authService } from '../../services/auth/authService';
import { MoneyUtil } from '../../utils/money';

export const TransportMaintenanceTab: React.FC = () => {
  const currentSession = authService.getSession();

  const [activeSubTab, setActiveSubTab] = useState<'records' | 'schedules' | 'vendors'>('records');
  const [records, setRecords] = useState<VehicleMaintenanceRecord[]>([]);
  const [schedules, setSchedules] = useState<VehicleMaintenanceSchedule[]>([]);
  const [vendors, setVendors] = useState<MaintenanceVendor[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<VehicleMaintenanceRecord | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [vehicleFilter, setVehicleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showLogRecordModal, setShowLogRecordModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [statusChangeModal, setStatusChangeModal] = useState<{
    recordId: string;
    fleetNumber: string;
    currentStatus: MaintenanceStatus;
    targetStatus: MaintenanceStatus;
    notes: string;
  } | null>(null);

  // Form states
  const [recordForm, setRecordForm] = useState({
    vehicleId: '',
    vendorId: '',
    maintenanceType: 'SCHEDULED' as MaintenanceType,
    date: new Date().toISOString().split('T')[0],
    odometerKm: 45000,
    description: '',
    partsCost: 350,
    laborCost: 200,
    otherCost: 0,
    currency: 'AED',
    status: 'IN_PROGRESS' as MaintenanceStatus,
    partsUsed: 'Oil Filter, Synthetic Engine Oil 15W-40',
  });

  const [scheduleForm, setScheduleForm] = useState({
    vehicleId: '',
    title: '',
    serviceType: 'OIL_CHANGE',
    frequencyMonths: 3,
    frequencyKm: 10000,
    dueDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0],
    dueKm: 55000,
  });

  const [vendorForm, setVendorForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    specialty: 'Heavy Bus Mechanical & Hydraulics',
    rating: 4.8,
  });

  const vehicles = transportService.getAllVehicles();

  const loadData = () => {
    setRecords(transportFinanceMaintenanceService.getAllMaintenanceRecords());
    setSchedules(transportFinanceMaintenanceService.getAllSchedules());
    setVendors(transportFinanceMaintenanceService.getAllVendors());
  };

  useEffect(() => {
    loadData();
    const unsub = transportFinanceMaintenanceService.subscribe(loadData);
    return unsub;
  }, []);

  const filteredRecords = records.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (vehicleFilter !== 'all' && r.vehicleId !== vehicleFilter) return false;
    if (
      searchQuery &&
      !r.fleetNumber.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !r.description.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !r.vendorName.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const totalSpentMinor = records
    .filter((r) => r.status === 'COMPLETED' || r.status === 'IN_PROGRESS')
    .reduce((sum, r) => sum + r.totalCostMinor, 0);

  const activeRepairsCount = records.filter((r) => r.status === 'IN_PROGRESS').length;

  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === recordForm.vehicleId);
    if (!veh) return;

    const ven = vendors.find((v) => v.id === recordForm.vendorId);

    transportFinanceMaintenanceService.createMaintenanceRecord(
      {
        organizationId: veh.organizationId,
        campusId: veh.campusId,
        vehicleId: veh.id,
        fleetNumber: veh.fleetNumber,
        vehicleRegistration: veh.registrationNumber,
        maintenanceType: recordForm.maintenanceType,
        date: recordForm.date,
        odometerKm: recordForm.odometerKm,
        vendorId: ven?.id,
        vendorName: ven?.name || 'In-House Fleet Workshop',
        technicianName: ven?.name || 'Senior Fleet Mechanic',
        description: recordForm.description,
        partsCostMinor: recordForm.partsCost * 100,
        laborCostMinor: recordForm.laborCost * 100,
        otherCostMinor: recordForm.otherCost * 100,
        currency: recordForm.currency,
        status: recordForm.status,
        downtimeHours: 0,
        createdById: currentSession?.userId || 'usr_mgr',
        createdByName: currentSession?.fullName || 'Fleet Lead',
        parts: [
          {
            id: `part_${Date.now()}`,
            partName: recordForm.partsUsed || 'Standard Service Components',
            quantity: 1,
            unitCostMinor: recordForm.partsCost * 100,
            totalCostMinor: recordForm.partsCost * 100,
          },
        ],
      },
      currentSession
    );

    setShowLogRecordModal(false);
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === scheduleForm.vehicleId);
    if (!veh) return;

    transportFinanceMaintenanceService.createSchedule(
      {
        organizationId: veh.organizationId,
        campusId: veh.campusId,
        vehicleId: veh.id,
        vehicleRegistration: veh.registrationNumber,
        fleetNumber: veh.fleetNumber,
        title: scheduleForm.title,
        maintenanceType: (scheduleForm.serviceType === 'ANNUAL_RTA_TEST' ? 'RTA_PASSING_TEST' : 'PREVENTIVE_SERVICE') as any,
        intervalType: 'DATE_INTERVAL',
        intervalDays: scheduleForm.frequencyMonths * 30,
        intervalKm: scheduleForm.frequencyKm,
        nextDueDate: scheduleForm.dueDate,
        nextDueKm: scheduleForm.dueKm,
        status: 'ACTIVE',
      },
      currentSession
    );

    setShowScheduleModal(false);
  };

  const handleCreateVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorForm.name) return;

    transportFinanceMaintenanceService.createVendor(
      {
        organizationId: currentSession?.organizationId || 'org_the_great_garden',
        campusId: 'campus_tgg_main',
        name: vendorForm.name,
        contactPerson: vendorForm.contactPerson,
        phone: vendorForm.phone,
        email: vendorForm.email,
        address: vendorForm.address,
        specialization: [vendorForm.specialty],
        status: 'ACTIVE',
        notes: `Quality Rating: ${vendorForm.rating}/5.0 SLA Verified`,
      },
      currentSession
    );

    setShowVendorModal(false);
  };

  const handleConfirmStatusChange = () => {
    if (!statusChangeModal) return;
    transportFinanceMaintenanceService.updateMaintenanceStatus(
      statusChangeModal.recordId,
      statusChangeModal.targetStatus,
      statusChangeModal.notes || 'Status updated via Fleet Maintenance terminal',
      currentSession
    );
    setStatusChangeModal(null);
  };

  return (
    <div className="space-y-6" id="transport-maintenance-tab-root">
      {/* Top Banner & KPI Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-lg bg-amber-50 text-amber-700">
                <Wrench className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Fleet Maintenance & Workshop Work Orders
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              Preventive maintenance schedules, mechanical repair tickets, certified external workshop vendors,
              and strict vehicle availability lockouts during active service.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowVendorModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Building className="w-3.5 h-3.5" />
              Add Vendor
            </button>
            <button
              onClick={() => setShowScheduleModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              Plan Schedule
            </button>
            <button
              onClick={() => setShowLogRecordModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Log Maintenance Record
            </button>
          </div>
        </div>

        {/* Metric Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Work Orders</span>
            <div className="text-2xl font-bold text-amber-600 mt-0.5">{activeRepairsCount}</div>
            <span className="text-[11px] text-amber-700 font-medium mt-1 inline-block">
              Vehicles locked under maintenance
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Completed Repairs</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {records.filter((r) => r.status === 'COMPLETED').length}
            </div>
            <span className="text-[11px] text-emerald-700 font-medium mt-1 inline-block">All certified passed</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Fleet Spend</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {MoneyUtil.format(totalSpentMinor, 'AED')}
            </div>
            <span className="text-[11px] text-slate-500 font-medium mt-1 inline-block">Parts, Labor & Fluids</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Preventive Triggers</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{schedules.length}</div>
            <span className="text-[11px] text-emerald-700 font-medium mt-1 inline-block">Mileage & date tracked</span>
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          onClick={() => setActiveSubTab('records')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeSubTab === 'records'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Maintenance Records & Orders ({records.length})
        </button>
        <button
          onClick={() => setActiveSubTab('schedules')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeSubTab === 'schedules'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Preventive Schedules ({schedules.length})
        </button>
        <button
          onClick={() => setActiveSubTab('vendors')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeSubTab === 'vendors'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Approved Workshop Vendors ({vendors.length})
        </button>
      </div>

      {/* SUBTAB 1: RECORDS */}
      {activeSubTab === 'records' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by fleet number, description, or vendor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-xs focus:outline-hidden focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-hidden"
              >
                <option value="all">All Statuses</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="APPROVED">Approved</option>
                <option value="DRAFT">Draft</option>
              </select>

              <select
                value={vehicleFilter}
                onChange={(e) => setVehicleFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-hidden"
              >
                <option value="all">All Vehicles</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.fleetNumber} ({v.registrationNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Records Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-3 px-3.5">Vehicle</th>
                    <th className="py-3 px-3.5">Type & Date</th>
                    <th className="py-3 px-3.5">Odometer</th>
                    <th className="py-3 px-3.5">Workshop / Vendor</th>
                    <th className="py-3 px-3.5">Cost Breakdown</th>
                    <th className="py-3 px-3.5">Status</th>
                    <th className="py-3 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No maintenance records found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((record) => {
                      const isSelected = selectedRecord?.id === record.id;
                      return (
                        <tr
                          key={record.id}
                          onClick={() => setSelectedRecord(record)}
                          className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                            isSelected ? 'bg-amber-50/40' : ''
                          }`}
                        >
                          <td className="py-3 px-3.5">
                            <div className="font-bold text-slate-900">{record.fleetNumber}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{record.registrationNumber}</div>
                          </td>
                          <td className="py-3 px-3.5">
                            <span className="font-semibold text-slate-800">{record.maintenanceType}</span>
                            <div className="text-[11px] text-slate-500">{record.date}</div>
                          </td>
                          <td className="py-3 px-3.5 font-mono text-slate-700">
                            {record.odometerKm.toLocaleString()} km
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-medium text-slate-900">{record.vendorName}</div>
                            <div className="text-[11px] text-slate-500 truncate max-w-xs">{record.description}</div>
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-bold text-slate-900">
                              {MoneyUtil.format(record.totalCostMinor, record.currency)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Parts: {MoneyUtil.format(record.partsCostMinor, record.currency)} | Labor:{' '}
                              {MoneyUtil.format(record.laborCostMinor, record.currency)}
                            </div>
                          </td>
                          <td className="py-3 px-3.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                record.status === 'COMPLETED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : record.status === 'IN_PROGRESS'
                                  ? 'bg-amber-100 text-amber-800 animate-pulse'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {record.status}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 text-right">
                            {record.status === 'IN_PROGRESS' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setStatusChangeModal({
                                    recordId: record.id,
                                    fleetNumber: record.fleetNumber,
                                    currentStatus: record.status,
                                    targetStatus: 'COMPLETED',
                                    notes: 'Service work completed and passed inspection.',
                                  });
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold cursor-pointer shadow-xs mr-2"
                              >
                                Mark Done
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRecord(record);
                              }}
                              className="text-amber-700 font-semibold hover:underline"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Record Detail Drawer */}
          {selectedRecord && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Maintenance Order: {selectedRecord.fleetNumber} ({selectedRecord.id})
                  </h3>
                  <p className="text-slate-500">{selectedRecord.description}</p>
                </div>
                <button
                  onClick={() => setSelectedRecord(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <span className="text-slate-400 block uppercase font-medium text-[10px]">Service Type</span>
                  <span className="font-bold text-slate-900">{selectedRecord.maintenanceType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase font-medium text-[10px]">Odometer</span>
                  <span className="font-bold text-slate-900">{selectedRecord.odometerKm.toLocaleString()} km</span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase font-medium text-[10px]">Total Cost</span>
                  <span className="font-bold text-amber-600">
                    {MoneyUtil.format(selectedRecord.totalCostMinor, selectedRecord.currency)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase font-medium text-[10px]">Workshop</span>
                  <span className="font-bold text-slate-900">{selectedRecord.vendorName}</span>
                </div>
              </div>

              {/* Parts Breakdown Table */}
              <div className="border border-slate-100 rounded-lg overflow-hidden">
                <div className="bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 text-[11px]">Parts Utilized</div>
                <table className="w-full text-left">
                  <thead className="bg-slate-100 text-[10px] text-slate-500">
                    <tr>
                      <th className="py-1 px-3">Part Name</th>
                      <th className="py-1 px-3">Qty</th>
                      <th className="py-1 px-3">Unit Cost</th>
                      <th className="py-1 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRecord.parts.map((p, idx) => (
                      <tr key={idx} className="border-t border-slate-100">
                        <td className="py-1.5 px-3 font-medium text-slate-800">{p.partName}</td>
                        <td className="py-1.5 px-3">{p.quantity}</td>
                        <td className="py-1.5 px-3">{MoneyUtil.format(p.unitCostMinor, selectedRecord.currency)}</td>
                        <td className="py-1.5 px-3 text-right font-semibold">
                          {MoneyUtil.format(p.totalCostMinor, selectedRecord.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Status History Timeline */}
              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] uppercase font-bold text-slate-400">Lifecycle Audit Trail</span>
                <div className="space-y-1">
                  {selectedRecord.statusHistory.map((h, i) => (
                    <div key={i} className="flex items-center gap-2 text-slate-600 text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      <span className="font-mono text-slate-400">{new Date(h.timestamp).toLocaleTimeString()}</span>
                      <span className="font-semibold text-slate-800">{h.toStatus}:</span>
                      <span>{h.notes}</span>
                      <span className="text-slate-400">({h.actor})</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: PREVENTIVE SCHEDULES */}
      {activeSubTab === 'schedules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {schedules.map((sched) => (
            <div key={sched.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{sched.fleetNumber}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[10px]">
                  {sched.status}
                </span>
              </div>

              <div className="font-semibold text-slate-800 text-xs">{sched.title}</div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Service Trigger:</span>
                  <span className="font-semibold text-slate-800">{sched.maintenanceType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mileage Interval:</span>
                  <span className="font-medium text-slate-800">Every {(sched.intervalKm || 10000).toLocaleString()} km</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Calendar Due:</span>
                  <span className="font-medium text-slate-800">{sched.nextDueDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Target Odometer:</span>
                  <span className="font-mono font-medium text-slate-800">{(sched.nextDueKm || 0).toLocaleString()} km</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-slate-400 text-[11px]">
                <span>Registered: {sched.createdAt.split('T')[0]}</span>
                <button className="text-amber-700 font-semibold hover:underline">Edit Routine</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 3: VENDORS */}
      {activeSubTab === 'vendors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendors.map((vendor) => (
            <div key={vendor.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm">{vendor.name}</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[10px]">
                  {vendor.status}
                </span>
              </div>

              <p className="text-slate-600 font-medium">{vendor.specialization?.join(', ') || 'Certified Fleet Workshop'}</p>

              <div className="space-y-1 text-slate-500">
                <div>Contact: <span className="text-slate-800">{vendor.contactPerson}</span></div>
                <div>Phone: <span className="font-mono text-slate-800">{vendor.phone}</span></div>
                <div>Email: <span className="text-slate-800">{vendor.email}</span></div>
                <div>Location: <span className="text-slate-800">{vendor.address}</span></div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-slate-500">
                <span className="flex items-center gap-1 font-semibold text-amber-600">
                  ★ {vendor.notes || '5.0 / 5.0 SLA Partner'}
                </span>
                <span className="text-[11px] text-slate-400">Official Partner</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Log Maintenance Record Modal */}
      {showLogRecordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Log Fleet Maintenance Work Order</h3>
              <button onClick={() => setShowLogRecordModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRecord} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Fleet Vehicle</label>
                <select
                  required
                  value={recordForm.vehicleId}
                  onChange={(e) => setRecordForm({ ...recordForm, vehicleId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                >
                  <option value="">Select bus from fleet...</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.fleetNumber} ({v.registrationNumber}) — Capacity {v.seatingCapacity}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Maintenance Type</label>
                  <select
                    value={recordForm.maintenanceType}
                    onChange={(e) => setRecordForm({ ...recordForm, maintenanceType: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="SCHEDULED">Scheduled Routine Service</option>
                    <option value="CORRECTIVE">Corrective Mechanical Repair</option>
                    <option value="EMERGENCY_BREAKDOWN">Emergency Breakdown</option>
                    <option value="TIRE_REPLACEMENT">Tire Replacement</option>
                    <option value="BRAKE_OVERHAUL">Brake Overhaul</option>
                    <option value="AC_ELECTRICAL">AC / Electrical Systems</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Workshop Vendor</label>
                  <select
                    value={recordForm.vendorId}
                    onChange={(e) => setRecordForm({ ...recordForm, vendorId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="">Select workshop...</option>
                    {vendors.map((ven) => (
                      <option key={ven.id} value={ven.id}>
                        {ven.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Service Date</label>
                  <input
                    type="date"
                    required
                    value={recordForm.date}
                    onChange={(e) => setRecordForm({ ...recordForm, date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Odometer Reading (km)</label>
                  <input
                    type="number"
                    required
                    value={recordForm.odometerKm}
                    onChange={(e) => setRecordForm({ ...recordForm, odometerKm: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Work Description</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Details of service performed or issue diagnosed..."
                  value={recordForm.description}
                  onChange={(e) => setRecordForm({ ...recordForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parts Utilized</label>
                <input
                  type="text"
                  placeholder="e.g. Brake Pads, Front Rotors, Brake Fluid"
                  value={recordForm.partsUsed}
                  onChange={(e) => setRecordForm({ ...recordForm, partsUsed: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parts Cost (AED)</label>
                  <input
                    type="number"
                    min={0}
                    value={recordForm.partsCost}
                    onChange={(e) => setRecordForm({ ...recordForm, partsCost: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Labor Cost (AED)</label>
                  <input
                    type="number"
                    min={0}
                    value={recordForm.laborCost}
                    onChange={(e) => setRecordForm({ ...recordForm, laborCost: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Other / Fluids (AED)</label>
                  <input
                    type="number"
                    min={0}
                    value={recordForm.otherCost}
                    onChange={(e) => setRecordForm({ ...recordForm, otherCost: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200/60 text-amber-900 text-[11px] flex items-center justify-between">
                <span>Calculated Minor Unit Sum:</span>
                <span className="font-bold text-sm">
                  {((recordForm.partsCost + recordForm.laborCost + recordForm.otherCost) || 0).toLocaleString()} AED
                </span>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogRecordModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Save & Lock Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Change Confirmation Modal */}
      {statusChangeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-5 space-y-4 text-xs">
            <h3 className="font-bold text-slate-900 text-sm">
              Complete Maintenance: {statusChangeModal.fleetNumber}
            </h3>
            <p className="text-slate-600">
              Marking this maintenance order as <strong>COMPLETED</strong> will certify the repairs and automatically restore the vehicle operational status to <strong>AVAILABLE</strong> for trip dispatch.
            </p>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Completion Notes / Inspection Sign-off</label>
              <textarea
                rows={2}
                value={statusChangeModal.notes}
                onChange={(e) => setStatusChangeModal({ ...statusChangeModal, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setStatusChangeModal(null)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmStatusChange}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold cursor-pointer shadow-xs"
              >
                Confirm Release to Fleet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Plan Schedule Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Create Preventive Service Schedule</h3>
              <button onClick={() => setShowScheduleModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSchedule} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Bus</label>
                <select
                  required
                  value={scheduleForm.vehicleId}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, vehicleId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                >
                  <option value="">Select bus...</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.fleetNumber} ({v.registrationNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Routine Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10,000 KM Engine & Transmission Overhaul"
                  value={scheduleForm.title}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Calendar Due Date</label>
                  <input
                    type="date"
                    required
                    value={scheduleForm.dueDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Odometer (km)</label>
                  <input
                    type="number"
                    required
                    value={scheduleForm.dueKm}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, dueKm: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Vendor Modal */}
      {showVendorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Add Approved Maintenance Vendor</h3>
              <button onClick={() => setShowVendorModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateVendor} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Workshop / Vendor Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Al-Mansoor Heavy Vehicle Workshop"
                  value={vendorForm.name}
                  onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    required
                    placeholder="Workshop Manager"
                    value={vendorForm.contactPerson}
                    onChange={(e) => setVendorForm({ ...vendorForm, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    placeholder="+971 4 888 1234"
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Specialty</label>
                <input
                  type="text"
                  required
                  value={vendorForm.specialty}
                  onChange={(e) => setVendorForm({ ...vendorForm, specialty: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Facility Address</label>
                <input
                  type="text"
                  required
                  placeholder="Industrial Area 2, Al Quoz, Dubai"
                  value={vendorForm.address}
                  onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowVendorModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Register Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

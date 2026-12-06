import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  FileCheck,
  Plus,
  Lock,
  Unlock,
  UserCheck,
  Search,
  Filter,
  Flame,
  Award,
  Calendar,
  Check,
  X,
  Clock,
} from 'lucide-react';
import {
  VehicleDailyPreTripCheck,
  VehicleSafetyIssue,
  VehicleSafetyHold,
  DriverTrainingRecord,
  VehicleSafetyCheckItem,
} from '../../types/transportPhase13D';
import { transportFinanceMaintenanceService } from '../../services/transport/transportFinanceMaintenanceService';
import { transportService } from '../../services/transport/transportService';
import { authService } from '../../services/auth/authService';

export const TransportSafetyTab: React.FC = () => {
  const currentSession = authService.getSession();

  const [activeSubTab, setActiveSubTab] = useState<'inspections' | 'holds_issues' | 'driver_compliance'>('inspections');

  const [preTripChecks, setPreTripChecks] = useState<VehicleDailyPreTripCheck[]>([]);
  const [safetyIssues, setSafetyIssues] = useState<VehicleSafetyIssue[]>([]);
  const [safetyHolds, setSafetyHolds] = useState<VehicleSafetyHold[]>([]);
  const [trainingRecords, setTrainingRecords] = useState<DriverTrainingRecord[]>([]);
  const [driverCompliance, setDriverCompliance] = useState<any>(null);

  // Modals
  const [showPreTripModal, setShowPreTripModal] = useState(false);
  const [showReportIssueModal, setShowReportIssueModal] = useState(false);
  const [showPlaceHoldModal, setShowPlaceHoldModal] = useState(false);
  const [showReleaseHoldModal, setShowReleaseHoldModal] = useState<VehicleSafetyHold | null>(null);
  const [showRecordTrainingModal, setShowRecordTrainingModal] = useState(false);

  // Forms
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [preTripItems, setPreTripItems] = useState<VehicleSafetyCheckItem[]>([
    { id: 'pti_1', category: 'BRAKES', name: 'Service Brakes & Air Pressure', isMandatory: true, passed: true },
    { id: 'pti_2', category: 'TYRES', name: 'Tire Pressure & Tread Depth (>3mm)', isMandatory: true, passed: true },
    { id: 'pti_3', category: 'DOORS', name: 'Emergency Exit Door Alarm & Latch', isMandatory: true, passed: true },
    { id: 'pti_4', category: 'SAFETY_EQUIPMENT', name: 'First Aid Kit Sealed & Stocked', isMandatory: true, passed: true },
    { id: 'pti_5', category: 'SAFETY_EQUIPMENT', name: 'Fire Extinguisher Charged & Tagged', isMandatory: true, passed: true },
    { id: 'pti_6', category: 'SAFETY_EQUIPMENT', name: 'Passenger Seatbelts Operational', isMandatory: true, passed: true },
    { id: 'pti_7', category: 'LIGHTS', name: 'Headlights, Blinkers & Stop Arm Lights', isMandatory: true, passed: true },
    { id: 'pti_8', category: 'SAFETY_EQUIPMENT', name: 'CCTV & Backup Reversing Sensors', isMandatory: false, passed: true },
    { id: 'pti_9', category: 'BODY', name: 'Cabin Air Conditioning (<24°C)', isMandatory: true, passed: true },
  ]);
  const [preTripOdometer, setPreTripOdometer] = useState(48200);

  const [issueForm, setIssueForm] = useState({
    vehicleId: '',
    category: 'BRAKES' as VehicleSafetyIssue['category'],
    severity: 'HIGH' as VehicleSafetyIssue['severity'],
    description: '',
  });

  const [holdForm, setHoldForm] = useState({
    vehicleId: '',
    reason: '',
  });

  const [releaseNotes, setReleaseNotes] = useState('');
  const [inspectionRef, setInspectionRef] = useState('');

  const [trainingForm, setTrainingForm] = useState({
    driverId: '',
    title: 'School Bus Defensive Driving & Student Safeguarding',
    trainingType: 'DEFENSIVE_DRIVING',
    provider: 'Emirates Driving Institute / RTA Certified',
    completionDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split('T')[0],
    score: 95,
  });

  const vehicles = transportService.getAllVehicles();
  const drivers = transportService.getAllDrivers();

  const loadData = () => {
    setPreTripChecks(transportFinanceMaintenanceService.getDailyPreTripChecks());
    setSafetyIssues(transportFinanceMaintenanceService.getAllSafetyIssues());
    setSafetyHolds(transportFinanceMaintenanceService.getAllSafetyHolds());
    setTrainingRecords(transportFinanceMaintenanceService.getDriverTrainingRecords());
    setDriverCompliance(transportFinanceMaintenanceService.getDriverComplianceSummary());
  };

  useEffect(() => {
    loadData();
    const unsub = transportFinanceMaintenanceService.subscribe(loadData);
    return unsub;
  }, []);

  const activeHolds = safetyHolds.filter((h) => h.status === 'ACTIVE');
  const openCriticalIssues = safetyIssues.filter((i) => i.severity === 'CRITICAL' && i.status !== 'CLOSED');

  const handlePreTripItemToggle = (itemId: string) => {
    setPreTripItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, passed: !item.passed } : item))
    );
  };

  const handleSubmitPreTripCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === selectedVehicleId);
    if (!veh) return;

    transportFinanceMaintenanceService.recordDailyPreTripCheck(
      {
        organizationId: veh.organizationId,
        campusId: veh.campusId,
        vehicleId: veh.id,
        fleetNumber: veh.fleetNumber,
        vehicleRegistration: veh.registrationNumber,
        checkDate: new Date().toISOString().split('T')[0],
        driverId: currentSession?.userId || 'drv_default',
        driverName: currentSession?.fullName || 'Driver Assigned',
        odometerKm: preTripOdometer,
        items: preTripItems,
        overallStatus: preTripItems.some((i) => i.isMandatory && !i.passed) ? 'BLOCKED' : 'READY',
        notes: 'Conducted on morning shift departure.',
      },
      currentSession
    );

    setShowPreTripModal(false);
  };

  const handleReportIssue = (e: React.FormEvent) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === issueForm.vehicleId);
    if (!veh) return;

    transportFinanceMaintenanceService.createSafetyIssue(
      {
        organizationId: veh.organizationId,
        campusId: veh.campusId,
        vehicleId: veh.id,
        fleetNumber: veh.fleetNumber,
        vehicleRegistration: veh.registrationNumber,
        category: issueForm.category,
        severity: issueForm.severity,
        description: issueForm.description,
        reportedBy: currentSession?.userId || 'usr_reporter',
        reportedByName: currentSession?.fullName || 'Safety Inspector',
        status: 'OPEN',
      },
      currentSession
    );

    setShowReportIssueModal(false);
    setIssueForm({
      vehicleId: '',
      category: 'BRAKES',
      severity: 'HIGH',
      description: '',
    });
  };

  const handlePlaceHold = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holdForm.vehicleId || !holdForm.reason) return;

    transportFinanceMaintenanceService.placeVehicleOnSafetyHold(
      holdForm.vehicleId,
      holdForm.reason,
      currentSession
    );

    setShowPlaceHoldModal(false);
    setHoldForm({ vehicleId: '', reason: '' });
  };

  const handleReleaseHold = () => {
    if (!showReleaseHoldModal || !releaseNotes) return;

    transportFinanceMaintenanceService.releaseVehicleSafetyHold(
      showReleaseHoldModal.id,
      releaseNotes,
      currentSession,
      inspectionRef || undefined
    );

    setShowReleaseHoldModal(null);
    setReleaseNotes('');
    setInspectionRef('');
  };

  const handleRecordTraining = (e: React.FormEvent) => {
    e.preventDefault();
    const drv = drivers.find((d) => d.id === trainingForm.driverId);
    if (!drv) return;

    transportFinanceMaintenanceService.recordDriverTraining(
      {
        organizationId: drv.organizationId,
        campusId: drv.campusId,
        driverId: drv.id,
        driverName: drv.fullName,
        title: trainingForm.title,
        trainingType: trainingForm.trainingType as any,
        institutionOrProvider: trainingForm.provider,
        completionDate: trainingForm.completionDate,
        expiryDate: trainingForm.expiryDate,
        certificateUrl: 'https://documents.tgg.edu/driver_cert_sample.pdf',
        status: 'VALID',
      },
      currentSession
    );

    setShowRecordTrainingModal(false);
  };

  return (
    <div className="space-y-6" id="transport-safety-tab-root">
      {/* Top Banner & KPI Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-lg bg-rose-50 text-rose-700">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Fleet Safety, Pre-Trip Audits & Driver Safeguarding
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              Mandatory pre-trip departure checklists, strict vehicle safety holds, critical issue tracking, and
              certified driver safeguarding compliance standards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowReportIssueModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              Report Safety Issue
            </button>
            <button
              onClick={() => setShowPlaceHoldModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Place Safety Hold
            </button>
            <button
              onClick={() => setShowPreTripModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <FileCheck className="w-4 h-4 text-emerald-400" />
              Conduct Pre-Trip Check
            </button>
          </div>
        </div>

        {/* Safety KPI Metric Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Safety Holds</span>
            <div className={`text-2xl font-bold mt-0.5 ${activeHolds.length > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {activeHolds.length}
            </div>
            <span className="text-[11px] text-slate-500 font-medium mt-1 inline-block">
              {activeHolds.length > 0 ? 'Vehicles barred from dispatch' : 'Full fleet cleared'}
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pre-Trip Audits Today</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{preTripChecks.length}</div>
            <span className="text-[11px] text-emerald-700 font-medium mt-1 inline-block">
              {preTripChecks.filter((c) => c.overallStatus === 'READY').length} Cleared for route
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Open Safety Defects</span>
            <div className={`text-2xl font-bold mt-0.5 ${openCriticalIssues.length > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
              {safetyIssues.filter((i) => i.status !== 'CLOSED').length}
            </div>
            <span className="text-[11px] text-slate-500 font-medium mt-1 inline-block">
              {openCriticalIssues.length} Critical severity
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Driver Safeguarding</span>
            <div className="text-2xl font-bold text-emerald-700 mt-0.5">
              {driverCompliance ? `${driverCompliance.fullyCompliant} / ${driverCompliance.totalDrivers}` : '...'}
            </div>
            <span className="text-[11px] text-slate-500 font-medium mt-1 inline-block">
              {driverCompliance?.expiringSoon || 0} Expiring within 30d
            </span>
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          onClick={() => setActiveSubTab('inspections')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeSubTab === 'inspections'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Daily Pre-Trip Inspections ({preTripChecks.length})
        </button>
        <button
          onClick={() => setActiveSubTab('holds_issues')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === 'holds_issues'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Safety Holds & Defect Issues
          {activeHolds.length > 0 && (
            <span className="w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px]">
              {activeHolds.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveSubTab('driver_compliance')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeSubTab === 'driver_compliance'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Driver Compliance & Safeguarding ({drivers.length})
        </button>
      </div>

      {/* SUBTAB 1: INSPECTIONS */}
      {activeSubTab === 'inspections' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                Digital Pre-Trip Departure Log
              </span>
              <span className="text-xs text-slate-500">Logged on-device prior to terminal departure</span>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Vehicle</th>
                  <th className="py-3 px-3.5">Conducted By</th>
                  <th className="py-3 px-3.5">Date & Shift</th>
                  <th className="py-3 px-3.5">Odometer</th>
                  <th className="py-3 px-3.5">Checklist Result</th>
                  <th className="py-3 px-3.5">Departure Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preTripChecks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No pre-trip audits logged for today yet.
                    </td>
                  </tr>
                ) : (
                  preTripChecks.map((check) => {
                    const passedCount = check.items.filter((i) => i.passed).length;
                    const totalCount = check.items.length;
                    return (
                      <tr key={check.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-slate-900">{check.fleetNumber}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{check.vehicleRegistration}</div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="font-medium text-slate-800">{check.driverName}</div>
                          <div className="text-[10px] text-slate-400">ID: {check.driverId}</div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div>{check.checkDate}</div>
                          <div className="text-[10px] text-slate-500">{check.shift} SHIFT</div>
                        </td>
                        <td className="py-3 px-3.5 font-mono text-slate-700">
                          {check.odometerKm.toLocaleString()} km
                        </td>
                        <td className="py-3 px-3.5">
                          <span className="font-semibold text-slate-800">
                            {passedCount} / {totalCount} Items Passed
                          </span>
                          {passedCount < totalCount && (
                            <div className="text-[10px] text-rose-600 font-medium">
                              Defects: {check.items.filter((i) => !i.passed).map((i) => i.name).join(', ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              check.overallStatus === 'READY'
                                ? 'bg-emerald-100 text-emerald-800'
                                : check.overallStatus === 'BLOCKED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {check.overallStatus === 'READY' && <Check className="w-3 h-3" />}
                            {check.overallStatus === 'BLOCKED' && <X className="w-3 h-3" />}
                            {check.overallStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: SAFETY HOLDS & DEFECT ISSUES */}
      {activeSubTab === 'holds_issues' && (
        <div className="space-y-6">
          {/* Active Safety Holds Section */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded bg-rose-100 text-rose-800">
                  <Lock className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-slate-900 text-sm">Active Vehicle Safety Holds</h3>
              </div>
              <span className="text-xs text-rose-600 font-semibold">
                {activeHolds.length} Vehicles Currently Locked Out
              </span>
            </div>

            {activeHolds.length === 0 ? (
              <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-lg text-xs">
                No fleet vehicles currently on safety hold. All active vehicles are cleared for dispatch.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeHolds.map((hold) => (
                  <div key={hold.id} className="p-4 rounded-xl border border-rose-200 bg-rose-50/50 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold text-[11px]">
                          HOLD ACTIVE
                        </span>
                        <span className="font-bold text-slate-900 text-sm">{hold.fleetNumber}</span>
                      </div>
                      <span className="font-mono text-slate-500 text-[11px]">{hold.vehicleRegistration}</span>
                    </div>

                    <p className="text-rose-950 font-medium">{hold.reason}</p>

                    <div className="pt-2 border-t border-rose-200/80 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Held By: {hold.heldByName}</span>
                      <span>{new Date(hold.heldAt).toLocaleDateString()}</span>
                    </div>

                    <button
                      onClick={() => setShowReleaseHoldModal(hold)}
                      className="w-full mt-2 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      Certify Inspection & Release Hold
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Safety Defect Tickets */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                Vehicle Safety Defect Log ({safetyIssues.length})
              </span>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Vehicle</th>
                  <th className="py-3 px-3.5">Category</th>
                  <th className="py-3 px-3.5">Severity</th>
                  <th className="py-3 px-3.5">Description</th>
                  <th className="py-3 px-3.5">Reported By</th>
                  <th className="py-3 px-3.5">Status</th>
                  <th className="py-3 px-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {safetyIssues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3.5">
                      <div className="font-bold text-slate-900">{issue.fleetNumber}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{issue.vehicleRegistration}</div>
                    </td>
                    <td className="py-3 px-3.5 font-semibold text-slate-800">{issue.category}</td>
                    <td className="py-3 px-3.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          issue.severity === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-800'
                            : issue.severity === 'HIGH'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {issue.severity}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 max-w-sm text-slate-700">{issue.description}</td>
                    <td className="py-3 px-3.5 text-slate-600">{issue.reportedByName}</td>
                    <td className="py-3 px-3.5">
                      <span className="font-semibold text-slate-800">{issue.status}</span>
                    </td>
                    <td className="py-3 px-3.5 text-right">
                      {issue.status !== 'CLOSED' && (
                        <button
                          onClick={() => {
                            transportFinanceMaintenanceService.updateSafetyIssueStatus(
                              issue.id,
                              'RESOLVED',
                              currentSession,
                              'Defect remediated and tested.'
                            );
                          }}
                          className="text-emerald-700 font-semibold hover:underline"
                        >
                          Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 3: DRIVER COMPLIANCE */}
      {activeSubTab === 'driver_compliance' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Commercial Driver Compliance Roster</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tracks heavy vehicle licensing, RTA permit validations, and mandatory child protection training.
                </p>
              </div>
              <button
                onClick={() => setShowRecordTrainingModal(true)}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Award className="w-3.5 h-3.5" />
                Record Driver Certification
              </button>
            </div>

            <table className="w-full text-left border-collapse text-xs mt-4">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Driver</th>
                  <th className="py-3 px-3.5">Heavy Vehicle License</th>
                  <th className="py-3 px-3.5">Valid Certifications</th>
                  <th className="py-3 px-3.5">Expiring within 30d</th>
                  <th className="py-3 px-3.5">Safeguarding Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {driverCompliance?.list.map((driverItem: any) => (
                  <tr key={driverItem.driverId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3.5">
                      <div className="font-bold text-slate-900">{driverItem.driverName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">ID: {driverItem.driverId}</div>
                    </td>
                    <td className="py-3 px-3.5">
                      <span className="font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified Valid
                      </span>
                    </td>
                    <td className="py-3 px-3.5 font-bold text-slate-800">{driverItem.validCertificatesCount} Active</td>
                    <td className="py-3 px-3.5 font-semibold text-amber-600">
                      {driverItem.expiringCertificatesCount > 0 ? `${driverItem.expiringCertificatesCount} Expiring` : '0'}
                    </td>
                    <td className="py-3 px-3.5">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-bold text-[11px] ${
                          driverItem.status === 'COMPLIANT'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {driverItem.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CONDUCT PRE-TRIP CHECK MODAL */}
      {showPreTripModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Conduct Daily Pre-Trip Safety Audit</h3>
              <button onClick={() => setShowPreTripModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitPreTripCheck} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vehicle</label>
                  <select
                    required
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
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
                  <label className="block font-semibold text-slate-700 mb-1">Odometer (km)</label>
                  <input
                    type="number"
                    required
                    value={preTripOdometer}
                    onChange={(e) => setPreTripOdometer(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Mandatory Checklist items */}
              <div className="space-y-2 pt-2">
                <span className="font-semibold text-slate-700 block">Critical Inspection Points:</span>
                <div className="space-y-1.5 border border-slate-200 rounded-lg p-3 bg-slate-50">
                  {preTripItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handlePreTripItemToggle(item.id)}
                      className="flex items-center justify-between p-2 rounded bg-white border border-slate-200/60 hover:border-slate-300 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold text-white ${
                            item.passed ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        >
                          {item.passed ? '✓' : '✕'}
                        </span>
                        <span className="font-medium text-slate-800">{item.name}</span>
                      </div>
                      {item.isMandatory && (
                        <span className="text-[10px] uppercase font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                          Mandatory
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreTripModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Submit Inspection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PLACE SAFETY HOLD MODAL */}
      {showPlaceHoldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 text-rose-700">
                <Lock className="w-4 h-4" /> Place Fleet Vehicle on Safety Hold
              </h3>
              <button onClick={() => setShowPlaceHoldModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <p className="text-slate-600">
              Placing a vehicle on Safety Hold immediately updates its operational status to{' '}
              <strong className="text-rose-700">OUT_OF_SERVICE</strong>. The vehicle will be strictly blocked from trip
              dispatch until formally released by a safety officer.
            </p>

            <form onSubmit={handlePlaceHold} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Bus</label>
                <select
                  required
                  value={holdForm.vehicleId}
                  onChange={(e) => setHoldForm({ ...holdForm, vehicleId: e.target.value })}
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
                <label className="block font-semibold text-slate-700 mb-1">Grounding Reason / Defect Summary</label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Brake air-pressure leak detected during morning pre-trip run. Unsafe for passenger transport."
                  value={holdForm.reason}
                  onChange={(e) => setHoldForm({ ...holdForm, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPlaceHoldModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Enforce Safety Hold
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RELEASE HOLD MODAL */}
      {showReleaseHoldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 text-emerald-700">
                <Unlock className="w-4 h-4" /> Release Vehicle Safety Hold: {showReleaseHoldModal.fleetNumber}
              </h3>
              <button onClick={() => setShowReleaseHoldModal(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <p className="text-slate-600">
              Certify that mechanical repairs or compliance audits have been satisfactorily passed. This will restore
              the vehicle status to <strong>AVAILABLE</strong>.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Inspection Reference / Work Order #</label>
                <input
                  type="text"
                  placeholder="e.g. WO-2026-098-ALM"
                  value={inspectionRef}
                  onChange={(e) => setInspectionRef(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Release Sign-off Notes</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Brake lines fully replaced and pressure holds steady at 120 PSI. Road-test approved."
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReleaseHoldModal(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReleaseHold}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Release to Fleet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REPORT ISSUE MODAL */}
      {showReportIssueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Report Vehicle Safety Defect</h3>
              <button onClick={() => setShowReportIssueModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleReportIssue} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Bus</label>
                <select
                  required
                  value={issueForm.vehicleId}
                  onChange={(e) => setIssueForm({ ...issueForm, vehicleId: e.target.value })}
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={issueForm.category}
                    onChange={(e) => setIssueForm({ ...issueForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="BRAKES">Brakes & Hydraulics</option>
                    <option value="TIRES">Tires & Suspension</option>
                    <option value="EMERGENCY_DOOR">Emergency Exits</option>
                    <option value="FIRE_EXTINGUISHER">Fire Equipment</option>
                    <option value="CAMERAS_SENSORS">CCTV & Sensors</option>
                    <option value="AC_VENTILATION">AC & Ventilation</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Severity</label>
                  <select
                    value={issueForm.severity}
                    onChange={(e) => setIssueForm({ ...issueForm, severity: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="CRITICAL">Critical (Immediate Hazard)</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Defect Description</label>
                <textarea
                  rows={3}
                  required
                  value={issueForm.description}
                  onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReportIssueModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Submit Defect Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD DRIVER TRAINING MODAL */}
      {showRecordTrainingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Record Driver Certification</h3>
              <button onClick={() => setShowRecordTrainingModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordTraining} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Driver</label>
                <select
                  required
                  value={trainingForm.driverId}
                  onChange={(e) => setTrainingForm({ ...trainingForm, driverId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                >
                  <option value="">Select driver...</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} (Emp #{d.employeeCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  value={trainingForm.title}
                  onChange={(e) => setTrainingForm({ ...trainingForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Training Type</label>
                  <select
                    value={trainingForm.trainingType}
                    onChange={(e) => setTrainingForm({ ...trainingForm, trainingType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="DEFENSIVE_DRIVING">Defensive Driving</option>
                    <option value="STUDENT_SAFEGUARDING">Student Safeguarding</option>
                    <option value="FIRST_AID_CPR">First Aid & CPR</option>
                    <option value="EMERGENCY_EVACUATION">Bus Evacuation</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Training Provider</label>
                  <input
                    type="text"
                    required
                    value={trainingForm.provider}
                    onChange={(e) => setTrainingForm({ ...trainingForm, provider: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Completion Date</label>
                  <input
                    type="date"
                    required
                    value={trainingForm.completionDate}
                    onChange={(e) => setTrainingForm({ ...trainingForm, completionDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={trainingForm.expiryDate}
                    onChange={(e) => setTrainingForm({ ...trainingForm, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRecordTrainingModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Save Certificate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

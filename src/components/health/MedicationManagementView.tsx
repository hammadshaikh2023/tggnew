import React, { useState, useEffect } from 'react';
import {
  Pill,
  Plus,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  X,
  ShieldCheck,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentHealthService } from '../../services/health/studentHealthService';
import { studentService } from '../../services/students/studentService';
import {
  StudentMedication,
  MedicationAdministrationLog,
  MedicationRoute,
  MedicationAdminStatus,
} from '../../types/health';

interface MedicationManagementViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const MedicationManagementView: React.FC<MedicationManagementViewProps> = ({
  session,
  campusId,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'authorizations' | 'adminLogs'>('authorizations');
  const [medications, setMedications] = useState<StudentMedication[]>([]);
  const [adminLogs, setAdminLogs] = useState<MedicationAdministrationLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [selectedMedForAdmin, setSelectedMedForAdmin] = useState<StudentMedication | null>(null);

  // New Authorization form
  const availableStudents = studentService.getStudents({
    campusId: campusId === 'all' ? undefined : campusId,
  }).students;
  const [authStudentId, setAuthStudentId] = useState(availableStudents[0]?.id || '');
  const [medName, setMedName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [route, setRoute] = useState<MedicationRoute>('ORAL');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [prescribingRef, setPrescribingRef] = useState('');
  const [storageInst, setStorageInst] = useState('Clinic Lockbox #2');
  const [requiresNurse, setRequiresNurse] = useState(true);

  // Administer Form
  const [amountGiven, setAmountGiven] = useState('');
  const [adminReason, setAdminReason] = useState('Scheduled daily dose');
  const [adminObservation, setAdminObservation] = useState('Tolerated well without adverse reaction.');
  const [adminStatus, setAdminStatus] = useState<MedicationAdminStatus>('ADMINISTERED');

  const loadData = () => {
    setMedications(studentHealthService.getMedications());
    setAdminLogs(studentHealthService.getMedicationAdminLogs());
  };

  useEffect(() => {
    loadData();
    const unsub = studentHealthService.subscribe(loadData);
    return unsub;
  }, []);

  const handleCreateAuth = (e: React.FormEvent) => {
    e.preventDefault();
    const student = availableStudents.find((s) => s.id === authStudentId);
    if (!student || !medName || !dosage || !frequency) return;

    studentHealthService.recordMedication(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: student.campusId || session?.campusId || 'campus_tgg_main',
        studentId: student.id,
        studentName: student.fullName,
        medicationName: medName,
        purposeReference: purpose,
        dosage,
        frequency,
        route,
        startDate,
        endDate: endDate || undefined,
        prescribingAuthorizingReference: prescribingRef || 'Authorized Physician Order on file',
        storageInstructions: storageInst,
        administrationPermitted: true,
        requiresNurseAdmin: requiresNurse,
        isActive: true,
      },
      session
    );

    setIsAuthModalOpen(false);
    setMedName('');
    setPurpose('');
    setDosage('');
  };

  const handleLogAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMedForAdmin || !amountGiven) return;

    studentHealthService.recordMedicationAdministration(
      {
        organizationId: selectedMedForAdmin.organizationId,
        campusId: selectedMedForAdmin.campusId,
        studentId: selectedMedForAdmin.studentId,
        studentName: selectedMedForAdmin.studentName,
        medicationId: selectedMedForAdmin.id,
        medicationName: selectedMedForAdmin.medicationName,
        administeredAt: new Date().toISOString(),
        administeredByUserId: session?.userId || 'usr_nurse_01',
        administeredByUserName: session?.fullName || 'Nurse Rachel Adams, RN',
        administeredByUserRole: session?.activeRole || 'medical_nurse',
        amountRecorded: amountGiven,
        routeReference: selectedMedForAdmin.route,
        status: adminStatus,
        reasonOrContext: adminReason,
        resultObservation: adminObservation,
      },
      session
    );

    setIsAdminModalOpen(false);
    setSelectedMedForAdmin(null);
    setAmountGiven('');
  };

  const filteredMeds = medications.filter((m) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        m.studentName.toLowerCase().includes(q) ||
        m.medicationName.toLowerCase().includes(q) ||
        m.purposeReference.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredLogs = adminLogs.filter((l) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        l.studentName.toLowerCase().includes(q) ||
        l.medicationName.toLowerCase().includes(q) ||
        l.reasonOrContext.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header & Quick Action */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Pill className="w-4 h-4 text-blue-600" />
            Controlled Medication Authorizations & Administration Logs
          </h3>
          <p className="text-xs text-slate-500">
            Physician-authorized student medications, cold-chain lockbox storage, and nurse-administered timestamped dosing
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Prescription Auth
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('authorizations')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeSubTab === 'authorizations'
              ? 'bg-blue-100 text-blue-900'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Authorized Prescriptions ({medications.length})
        </button>
        <button
          onClick={() => setActiveSubTab('adminLogs')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeSubTab === 'adminLogs'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Administration History ({adminLogs.length})
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter by student, medication, or administration details..."
          className="w-full text-xs pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
        />
      </div>

      {activeSubTab === 'authorizations' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredMeds.map((med) => (
            <div
              key={med.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{med.studentName}</span>
                  <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md">
                    {med.route}
                  </span>
                </div>

                <h4 className="font-bold text-slate-900 text-xs text-blue-900">
                  {med.medicationName}
                </h4>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl text-slate-600">
                  <div><strong>Dose:</strong> {med.dosage}</div>
                  <div><strong>Frequency:</strong> {med.frequency}</div>
                  <div className="col-span-2">
                    <strong>Storage:</strong> {med.storageInstructions}
                  </div>
                  <div className="col-span-2">
                    <strong>Order Ref:</strong> {med.prescribingAuthorizingReference}
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  <strong>Indication:</strong> {med.purposeReference}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-400">
                  Valid: {med.startDate} to {med.endDate || 'Ongoing'}
                </span>
                <button
                  onClick={() => {
                    setSelectedMedForAdmin(med);
                    setAmountGiven(med.dosage);
                    setIsAdminModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs transition cursor-pointer"
                >
                  Administer Dose
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No administration logs recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {filteredLogs.map((log) => (
                <div key={log.id} className="p-4 hover:bg-slate-50/50 transition space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{log.studentName}</span>
                      <span className="font-semibold text-blue-900 bg-blue-50 px-2 py-0.5 rounded">
                        {log.medicationName} ({log.amountRecorded})
                      </span>
                      <span className="text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                        {log.status}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {new Date(log.administeredAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-slate-600">
                    <strong>Context / Reason:</strong> {log.reasonOrContext}
                  </p>
                  {log.resultObservation && (
                    <p className="text-slate-500 text-[11px] italic">
                      <strong>Observation:</strong> {log.resultObservation}
                    </p>
                  )}

                  <div className="text-[11px] text-slate-400 pt-1">
                    Signoff: {log.administeredByUserName} ({log.administeredByUserRole})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: New Medication Authorization */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Pill className="w-5 h-5 text-blue-600" />
                Add Medication Authorization Order
              </h3>
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAuth} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student *</label>
                <select
                  value={authStudentId}
                  onChange={(e) => setAuthStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                >
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.admissionNumber}) - {s.gradeLevel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Medication Name & Strength *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Albuterol Inhaler (90mcg) or Ritalin 10mg"
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dosage *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2 puffs or 1 tablet"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Frequency *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Daily at 12:00 PM or PRN"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Route</label>
                  <select
                    value={route}
                    onChange={(e) => setRoute(e.target.value as MedicationRoute)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="ORAL">Oral</option>
                    <option value="INHALATION">Inhalation</option>
                    <option value="INJECTION">Injection (SubQ/IM)</option>
                    <option value="TOPICAL">Topical</option>
                    <option value="OPHTHALMIC">Ophthalmic</option>
                    <option value="NASAL">Nasal</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Storage Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Clinic Lockbox #1 or Refrigerator"
                    value={storageInst}
                    onChange={(e) => setStorageInst(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Prescribing Physician & Order Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dr. House, MD - Order #RX-9910"
                  value={prescribingRef}
                  onChange={(e) => setPrescribingRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Purpose</label>
                <input
                  type="text"
                  placeholder="e.g. Bronchospasm relief or ADHD attention support"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl"
                >
                  Authorize Medication
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Administer Medication */}
      {isAdminModalOpen && selectedMedForAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                Record Medication Administration
              </h3>
              <button
                onClick={() => setIsAdminModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-200 text-xs text-blue-900 space-y-1">
              <div><strong>Student:</strong> {selectedMedForAdmin.studentName}</div>
              <div><strong>Medication:</strong> {selectedMedForAdmin.medicationName}</div>
              <div><strong>Authorized Dose:</strong> {selectedMedForAdmin.dosage}</div>
              <div><strong>Route:</strong> {selectedMedForAdmin.route}</div>
            </div>

            <form onSubmit={handleLogAdmin} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Amount / Dose Given *
                </label>
                <input
                  type="text"
                  required
                  value={amountGiven}
                  onChange={(e) => setAmountGiven(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={adminStatus}
                  onChange={(e) => setAdminStatus(e.target.value as MedicationAdminStatus)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="ADMINISTERED">Administered (Completed)</option>
                  <option value="REFUSED">Refused by Student</option>
                  <option value="HELD">Held by Staff Discretion</option>
                  <option value="MISSED">Missed / Student Absent</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason / Context</label>
                <input
                  type="text"
                  value={adminReason}
                  onChange={(e) => setAdminReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Result & Post-Admin Observation
                </label>
                <textarea
                  rows={2}
                  value={adminObservation}
                  onChange={(e) => setAdminObservation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl"
                >
                  Confirm Administration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

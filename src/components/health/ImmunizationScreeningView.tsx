import React, { useState, useEffect } from 'react';
import {
  Syringe,
  Activity,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
  X,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentHealthService } from '../../services/health/studentHealthService';
import { studentService } from '../../services/students/studentService';
import {
  StudentImmunization,
  StudentHealthScreening,
  ImmunizationStatus,
  ScreeningType,
} from '../../types/health';

interface ImmunizationScreeningViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const ImmunizationScreeningView: React.FC<ImmunizationScreeningViewProps> = ({
  session,
  campusId,
}) => {
  const [activeTab, setActiveTab] = useState<'immunizations' | 'screenings'>('immunizations');
  const [immunizations, setImmunizations] = useState<StudentImmunization[]>([]);
  const [screenings, setScreenings] = useState<StudentHealthScreening[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isImmModalOpen, setIsImmModalOpen] = useState(false);
  const [isScrModalOpen, setIsScrModalOpen] = useState(false);

  const availableStudents = studentService.getStudents({
    campusId: campusId === 'all' ? undefined : campusId,
  }).students;

  // New Imm Form
  const [immStudentId, setImmStudentId] = useState(availableStudents[0]?.id || '');
  const [vaccineName, setVaccineName] = useState('');
  const [doseNumber, setDoseNumber] = useState(1);
  const [adminDate, setAdminDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [providerRef, setProviderRef] = useState('');
  const [immStatus, setImmStatus] = useState<ImmunizationStatus>('RECORDED');

  // New Screening Form
  const [scrStudentId, setScrStudentId] = useState(availableStudents[0]?.id || '');
  const [screeningType, setScreeningType] = useState<ScreeningType>('VISION');
  const [scrDate, setScrDate] = useState(new Date().toISOString().split('T')[0]);
  const [scrResult, setScrResult] = useState('Pass (20/20 bilateral)');
  const [scrNotes, setScrNotes] = useState('Standard school screening protocol applied.');
  const [scrFollowUp, setScrFollowUp] = useState(false);

  const loadData = () => {
    setImmunizations(studentHealthService.getImmunizations());
    setScreenings(studentHealthService.getScreenings());
  };

  useEffect(() => {
    loadData();
    const unsub = studentHealthService.subscribe(loadData);
    return unsub;
  }, []);

  const handleCreateImm = (e: React.FormEvent) => {
    e.preventDefault();
    const student = availableStudents.find((s) => s.id === immStudentId);
    if (!student || !vaccineName) return;

    studentHealthService.recordImmunization(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: student.campusId || session?.campusId || 'campus_tgg_main',
        studentId: student.id,
        studentName: student.fullName,
        vaccineName,
        doseNumber,
        administrationDate: adminDate || undefined,
        dueDate: dueDate || undefined,
        status: immStatus,
        providerOrClinicReference: providerRef,
        isVerified: true,
        verifiedBy: session?.fullName || 'Nurse Rachel Adams, RN',
        verifiedAt: new Date().toISOString(),
      },
      session
    );

    setIsImmModalOpen(false);
    setVaccineName('');
  };

  const handleCreateScr = (e: React.FormEvent) => {
    e.preventDefault();
    const student = availableStudents.find((s) => s.id === scrStudentId);
    if (!student || !scrResult) return;

    studentHealthService.recordScreening(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: student.campusId || session?.campusId || 'campus_tgg_main',
        studentId: student.id,
        studentName: student.fullName,
        screeningType,
        screeningDate: scrDate,
        performedByUserId: session?.userId || 'usr_nurse_01',
        performedByUserName: session?.fullName || 'Nurse Rachel Adams, RN',
        performedByUserRole: session?.activeRole || 'medical_nurse',
        resultReference: scrResult,
        observationsNotes: scrNotes,
        followUpRequired: scrFollowUp,
      },
      session
    );

    setIsScrModalOpen(false);
  };

  const filteredImms = immunizations.filter((i) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        i.studentName.toLowerCase().includes(q) ||
        i.vaccineName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredScrs = screenings.filter((s) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.screeningType.toLowerCase().includes(q) ||
        s.resultReference.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Syringe className="w-4 h-4 text-purple-600" />
            Immunization Compliance & School Health Screenings
          </h3>
          <p className="text-xs text-slate-500">
            Mandated vaccination records, verification status, and periodic vision, hearing, and growth screenings
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'immunizations' ? (
            <button
              onClick={() => setIsImmModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Vaccine Record
            </button>
          ) : (
            <button
              onClick={() => setIsScrModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Log Screening
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('immunizations')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'immunizations'
              ? 'bg-purple-100 text-purple-900'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Syringe className="w-3.5 h-3.5" />
          Vaccinations & Immunizations ({immunizations.length})
        </button>
        <button
          onClick={() => setActiveTab('screenings')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'screenings'
              ? 'bg-blue-100 text-blue-900'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Health Screenings ({screenings.length})
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter records..."
          className="w-full text-xs pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
        />
      </div>

      {activeTab === 'immunizations' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredImms.map((imm) => (
            <div
              key={imm.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{imm.studentName}</span>
                  <span
                    className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                      imm.status === 'RECORDED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : imm.status === 'DUE'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {imm.status}
                  </span>
                </div>

                <h4 className="font-bold text-slate-900 text-xs text-purple-900">
                  {imm.vaccineName} (Dose #{imm.doseNumber})
                </h4>

                <div className="text-xs text-slate-600 space-y-0.5">
                  <div><strong>Administered:</strong> {imm.administrationDate || 'Pending'}</div>
                  {imm.dueDate && <div><strong>Next Due:</strong> {imm.dueDate}</div>}
                  <div><strong>Clinic:</strong> {imm.providerOrClinicReference || 'Verified Provider'}</div>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 flex items-center justify-between">
                <span>Verified: {imm.isVerified ? 'YES' : 'PENDING'}</span>
                <span>{imm.verifiedBy || ''}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredScrs.map((scr) => (
            <div
              key={scr.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{scr.studentName}</span>
                  <span className="font-mono text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold">
                    {scr.screeningType}
                  </span>
                </div>

                <div className="p-2.5 bg-slate-50 rounded-xl text-xs space-y-1">
                  <div><strong>Result:</strong> {scr.resultReference}</div>
                  <div className="text-slate-500">{scr.observationsNotes}</div>
                </div>

                {scr.followUpRequired && (
                  <div className="p-2 bg-amber-50 rounded-lg text-xs text-amber-800 font-semibold">
                    Follow-up clinical referral required.
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 flex items-center justify-between">
                <span>Conducted by: {scr.performedByUserName}</span>
                <span>{scr.screeningDate}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Add Vaccine */}
      {isImmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Syringe className="w-5 h-5 text-purple-600" />
                Add Vaccine Record
              </h3>
              <button
                onClick={() => setIsImmModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateImm} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student *</label>
                <select
                  value={immStudentId}
                  onChange={(e) => setImmStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                >
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.admissionNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vaccine Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MMR Boost or Tdap"
                  value={vaccineName}
                  onChange={(e) => setVaccineName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dose Number *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={doseNumber}
                    onChange={(e) => setDoseNumber(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={immStatus}
                    onChange={(e) => setImmStatus(e.target.value as ImmunizationStatus)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="RECORDED">Recorded (Administered)</option>
                    <option value="DUE">Due Soon</option>
                    <option value="OVERDUE">Overdue</option>
                    <option value="EXEMPT">Exempt (Medical/Religious)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date Administered</label>
                  <input
                    type="date"
                    value={adminDate}
                    onChange={(e) => setAdminDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Next Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Provider / Clinic</label>
                <input
                  type="text"
                  placeholder="e.g. County Health Department"
                  value={providerRef}
                  onChange={(e) => setProviderRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsImmModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Log Screening */}
      {isScrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                Log Health Screening
              </h3>
              <button
                onClick={() => setIsScrModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateScr} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student *</label>
                <select
                  value={scrStudentId}
                  onChange={(e) => setScrStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                >
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.admissionNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Screening Type</label>
                  <select
                    value={screeningType}
                    onChange={(e) => setScreeningType(e.target.value as ScreeningType)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="VISION">Vision (Snellen Chart)</option>
                    <option value="HEARING">Hearing (Audiometry)</option>
                    <option value="GROWTH_HEIGHT_WEIGHT">Growth / Height & Weight</option>
                    <option value="DENTAL_ORAL">Dental / Oral</option>
                    <option value="POSTURE_SCOLIOSIS">Posture / Scoliosis</option>
                    <option value="GENERAL_PHYSICAL">General Physical</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date Conducted</label>
                  <input
                    type="date"
                    value={scrDate}
                    onChange={(e) => setScrDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Result / Observation Reference *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Left 20/20, Right 20/20 (Pass)"
                  value={scrResult}
                  onChange={(e) => setScrResult(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clinical Notes</label>
                <textarea
                  rows={2}
                  value={scrNotes}
                  onChange={(e) => setScrNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="scrFu"
                  checked={scrFollowUp}
                  onChange={(e) => setScrFollowUp(e.target.checked)}
                  className="rounded text-slate-900"
                />
                <label htmlFor="scrFu" className="text-slate-700 font-semibold">
                  Follow-up specialist referral required
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsScrModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl"
                >
                  Save Screening
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Search,
  Filter,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  User,
  X,
  Eye,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentHealthService } from '../../services/health/studentHealthService';
import { studentService } from '../../services/students/studentService';
import { StudentHealthActionPlan, HealthActionPlanStatus } from '../../types/health';

interface HealthActionPlanViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const HealthActionPlanView: React.FC<HealthActionPlanViewProps> = ({
  session,
  campusId,
}) => {
  const [plans, setPlans] = useState<StudentHealthActionPlan[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedPlan, setSelectedPlan] = useState<StudentHealthActionPlan | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New plan form
  const availableStudents = studentService.getStudents({
    campusId: campusId === 'all' ? undefined : campusId,
  }).students;
  const [studentId, setStudentId] = useState(availableStudents[0]?.id || '');
  const [planTitle, setPlanTitle] = useState('');
  const [conditionRef, setConditionRef] = useState('');
  const [triggers, setTriggers] = useState('');
  const [signs, setSigns] = useState('');
  const [protocol, setProtocol] = useState('');
  const [escalation, setEscalation] = useState('Call 911 immediately if unresponsive.');
  const [medLocation, setMedLocation] = useState('Clinic Lockbox #1 & Backpack');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [reviewDate, setReviewDate] = useState('');
  const [physicianRef, setPhysicianRef] = useState('');

  const loadData = () => {
    setPlans(studentHealthService.getActionPlans());
  };

  useEffect(() => {
    loadData();
    const unsub = studentHealthService.subscribe(loadData);
    return unsub;
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const student = availableStudents.find((s) => s.id === studentId);
    if (!student || !planTitle || !conditionRef || !protocol) return;

    studentHealthService.recordActionPlan(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: student.campusId || session?.campusId || 'campus_tgg_main',
        studentId: student.id,
        studentName: student.fullName,
        admissionNumber: student.admissionNumber,
        planTitle,
        conditionReference: conditionRef,
        triggers: triggers.split(',').map((t) => t.trim()).filter(Boolean),
        signsAndObservations: signs.split(',').map((s) => s.trim()).filter(Boolean),
        authorizedResponseProtocol: protocol,
        responsibleStaffRoles: ['Classroom Teacher', 'School Nurse', 'Duty Teacher'],
        emergencyEscalationInstructions: escalation,
        emergencyMedicationLocation: medLocation,
        startDate,
        endDate: endDate || '2027-06-30',
        reviewDate: reviewDate || '2027-01-15',
        status: 'ACTIVE',
        authorizingPhysicianReference: physicianRef,
        createdByUserId: session?.userId || 'usr_nurse_01',
        createdByUserName: session?.fullName || 'Nurse Rachel Adams, RN',
        verifiedByUserId: session?.userId,
        verifiedByUserName: session?.fullName,
        verifiedAt: new Date().toISOString(),
      },
      session
    );

    setIsModalOpen(false);
    setPlanTitle('');
    setConditionRef('');
    setTriggers('');
    setSigns('');
    setProtocol('');
  };

  const filtered = plans.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        p.studentName.toLowerCase().includes(q) ||
        p.planTitle.toLowerCase().includes(q) ||
        p.conditionReference.toLowerCase().includes(q)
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
            <FileText className="w-4 h-4 text-emerald-600" />
            Individualized Student Health Action Plans (HAP)
          </h3>
          <p className="text-xs text-slate-500">
            Emergency care protocols for chronic conditions (Anaphylaxis, Asthma, Type 1 Diabetes, Seizures)
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Action Plan
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search action plans, condition, or student..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 transition"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active Protocols</option>
          <option value="REVIEW_REQUIRED">Review Required</option>
          <option value="DRAFT">Draft</option>
          <option value="EXPIRED">Expired</option>
        </select>
      </div>

      {/* Action Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((plan) => (
          <div
            key={plan.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{plan.studentName}</span>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                  {plan.status}
                </span>
              </div>

              <h4 className="font-bold text-slate-900 text-xs text-emerald-950">
                {plan.planTitle}
              </h4>

              <div className="p-2.5 bg-slate-50 rounded-xl text-xs space-y-1">
                <div><strong>Condition:</strong> {plan.conditionReference}</div>
                <div><strong>Medication Location:</strong> {plan.emergencyMedicationLocation}</div>
                <div><strong>Review Scheduled:</strong> {plan.reviewDate}</div>
              </div>

              <div className="text-xs text-slate-600">
                <strong className="block mb-0.5 text-slate-800">Authorized Response Summary:</strong>
                <p className="line-clamp-2 italic bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
                  {plan.authorizedResponseProtocol}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
              <span>Physician: {plan.authorizingPhysicianReference || 'Verified Order'}</span>
              <button
                onClick={() => setSelectedPlan(plan)}
                className="flex items-center gap-1 text-slate-900 font-semibold hover:underline cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Full Protocol
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Full Plan Detail Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="font-mono text-xs font-bold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded">
                  v{selectedPlan.version} Protocol
                </span>
                <h3 className="font-bold text-slate-900 text-base mt-1">
                  {selectedPlan.planTitle}
                </h3>
                <p className="text-xs text-slate-500">Student: {selectedPlan.studentName} ({selectedPlan.admissionNumber})</p>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl">
                <div><strong>Effective Period:</strong> {selectedPlan.startDate} to {selectedPlan.endDate}</div>
                <div><strong>Next Review Date:</strong> {selectedPlan.reviewDate}</div>
                <div className="col-span-2"><strong>Medication Storage:</strong> {selectedPlan.emergencyMedicationLocation}</div>
                <div className="col-span-2"><strong>Authorizing Physician:</strong> {selectedPlan.authorizingPhysicianReference}</div>
              </div>

              <div>
                <strong className="block text-slate-900 mb-1">Triggers:</strong>
                <ul className="list-disc pl-5 space-y-0.5 text-slate-600">
                  {selectedPlan.triggers.map((t, idx) => (
                    <li key={idx}>{t}</li>
                  ))}
                </ul>
              </div>

              <div>
                <strong className="block text-slate-900 mb-1">Observable Signs & Symptoms:</strong>
                <ul className="list-disc pl-5 space-y-0.5 text-slate-600">
                  {selectedPlan.signsAndObservations.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              <div>
                <strong className="block text-slate-900 mb-1">Authorized Response Protocol:</strong>
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl whitespace-pre-line text-emerald-950 font-medium leading-relaxed">
                  {selectedPlan.authorizedResponseProtocol}
                </div>
              </div>

              <div>
                <strong className="block text-slate-900 mb-1">Emergency Escalation Instructions:</strong>
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900">
                  {selectedPlan.emergencyEscalationInstructions}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedPlan(null)}
                className="px-4 py-2 bg-slate-900 text-white font-semibold rounded-xl text-xs"
              >
                Close Protocol
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Action Plan */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                Create Student Health Action Plan
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student *</label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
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
                <label className="block font-semibold text-slate-700 mb-1">Plan Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Individualized Severe Asthma Emergency Action Plan"
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Condition Reference *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Exercise-Induced Asthma"
                    value={conditionRef}
                    onChange={(e) => setConditionRef(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Authorizing Physician</label>
                  <input
                    type="text"
                    placeholder="e.g. Dr. House, MD"
                    value={physicianRef}
                    onChange={(e) => setPhysicianRef(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Triggers (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="Cold air, vigorous sprinting, smoke, dust"
                  value={triggers}
                  onChange={(e) => setTriggers(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Signs & Symptoms (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="Wheezing, persistent coughing, chest tightness"
                  value={signs}
                  onChange={(e) => setSigns(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Authorized Response Protocol *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="1. Administer 2 puffs Albuterol via spacer. 2. Rest in upright position. 3. Re-evaluate in 10 minutes..."
                  value={protocol}
                  onChange={(e) => setProtocol(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Medication Storage</label>
                  <input
                    type="text"
                    value={medLocation}
                    onChange={(e) => setMedLocation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Next Review Date</label>
                  <input
                    type="date"
                    value={reviewDate}
                    onChange={(e) => setReviewDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl"
                >
                  Save Action Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

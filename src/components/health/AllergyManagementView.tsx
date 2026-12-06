import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Plus,
  Search,
  Filter,
  ShieldAlert,
  CheckCircle2,
  X,
  FileText,
  User,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentHealthService } from '../../services/health/studentHealthService';
import { studentService } from '../../services/students/studentService';
import { StudentAllergy, AllergySeverity, AllergyCategory } from '../../types/health';

interface AllergyManagementViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const AllergyManagementView: React.FC<AllergyManagementViewProps> = ({
  session,
  campusId,
}) => {
  const [allergies, setAllergies] = useState<StudentAllergy[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New allergy form
  const availableStudents = studentService.getStudents({
    campusId: campusId === 'all' ? undefined : campusId,
  }).students;
  const [studentId, setStudentId] = useState(availableStudents[0]?.id || '');
  const [allergen, setAllergen] = useState('');
  const [category, setCategory] = useState<AllergyCategory>('FOOD');
  const [reactionSummary, setReactionSummary] = useState('');
  const [severity, setSeverity] = useState<AllergySeverity>('CRITICAL_ALERT');
  const [emergencyAction, setEmergencyAction] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = () => {
    setAllergies(studentHealthService.getAllergies());
  };

  useEffect(() => {
    loadData();
    const unsub = studentHealthService.subscribe(loadData);
    return unsub;
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const student = availableStudents.find((s) => s.id === studentId);
    if (!student || !allergen || !reactionSummary) return;

    studentHealthService.recordAllergy(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: student.campusId || session?.campusId || 'campus_tgg_main',
        studentId: student.id,
        studentName: student.fullName,
        allergen,
        category,
        reactionSummary,
        severity,
        isConfirmed: true,
        emergencyActionReference: emergencyAction || undefined,
        isActive: true,
        notes: notes || undefined,
        verifiedBy: session?.fullName || 'Nurse Rachel Adams, RN',
        verifiedByRole: session?.activeRole || 'medical_nurse',
        verifiedAt: new Date().toISOString(),
      },
      session
    );

    setIsModalOpen(false);
    setAllergen('');
    setReactionSummary('');
    setEmergencyAction('');
    setNotes('');
  };

  const filtered = allergies.filter((a) => {
    if (selectedSeverity !== 'ALL' && a.severity !== selectedSeverity) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        a.studentName.toLowerCase().includes(q) ||
        a.allergen.toLowerCase().includes(q) ||
        a.reactionSummary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header & Action */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Verified Allergy Registry & Critical Safety Alerts
          </h3>
          <p className="text-xs text-slate-500">
            Authoritative documentation of verified allergens, anaphylactic reactions, and emergency auto-injector protocols
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Log Allergy Record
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
            placeholder="Search by student name, allergen (e.g. Peanut, Penicillin), or reaction..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 transition"
          />
        </div>

        <select
          value={selectedSeverity}
          onChange={(e) => setSelectedSeverity(e.target.value)}
          className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
        >
          <option value="ALL">All Severity Levels</option>
          <option value="CRITICAL_ALERT">Critical Safety Alert</option>
          <option value="SEVERE">Severe</option>
          <option value="MODERATE">Moderate</option>
          <option value="MILD">Mild</option>
        </select>
      </div>

      {/* Allergies List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className={`p-4 rounded-2xl border bg-white shadow-xs space-y-2.5 flex flex-col justify-between ${
              item.severity === 'CRITICAL_ALERT'
                ? 'border-rose-300 ring-1 ring-rose-200'
                : 'border-slate-200'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{item.studentName}</span>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                    item.severity === 'CRITICAL_ALERT'
                      ? 'bg-rose-100 text-rose-800'
                      : item.severity === 'SEVERE'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {item.severity.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                  {item.allergen}
                </span>
                <span className="text-[10px] bg-slate-50 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200">
                  {item.category}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>Reaction:</strong> {item.reactionSummary}
              </p>

              {item.emergencyActionReference && (
                <div className="p-2.5 bg-rose-50/70 border border-rose-200 rounded-xl text-xs text-rose-900">
                  <strong>Emergency Response:</strong> {item.emergencyActionReference}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
              <span>Verified: {item.verifiedBy || 'Pending'}</span>
              <span>Logged: {new Date(item.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Log Allergy Record */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Log Verified Allergy Record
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
                      {s.fullName} ({s.admissionNumber}) - {s.gradeLevel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Allergen *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Peanuts, Penicillin, Bee Venom"
                    value={allergen}
                    onChange={(e) => setAllergen(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AllergyCategory)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="FOOD">Food Allergy</option>
                    <option value="MEDICATION">Medication / Drug</option>
                    <option value="ENVIRONMENTAL">Environmental</option>
                    <option value="INSECT_STING">Insect Sting</option>
                    <option value="LATEX">Latex</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Severity Rating *</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as AllergySeverity)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                >
                  <option value="CRITICAL_ALERT">Critical Safety Alert (Anaphylaxis Risk)</option>
                  <option value="SEVERE">Severe Reaction</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="MILD">Mild (Localized)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reaction Summary *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Facial angioedema, wheezing, and throat tightness..."
                  value={reactionSummary}
                  onChange={(e) => setReactionSummary(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Emergency Action / Protocol Reference
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Administer EpiPen auto-injector immediately into outer thigh and dial 911."
                  value={emergencyAction}
                  onChange={(e) => setEmergencyAction(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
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
                  Save Allergy Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import {
  X,
  Users,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Sparkles,
  Search,
  CheckSquare,
  Square,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { studentService } from '../../services/students/studentService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { authService } from '../../services/auth/authService';

interface BulkEnrollmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const BulkEnrollmentModal: React.FC<BulkEnrollmentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const session = authService.getSession();
  const allStudents = useMemo(() => studentService.getStudents({ page: 1, pageSize: 300 }, session).students, [session]);
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);
  const classes = useMemo(() => classSectionService.getClasses(session), [session]);
  const sections = useMemo(() => classSectionService.getSections(session), [session]);

  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [filterGrade, setFilterGrade] = useState('all');
  const [academicYearId, setAcademicYearId] = useState<string>(currentYear?.id || 'ay_2026_2027');
  const [campusId, setCampusId] = useState<string>(session?.campusId || 'campus_tgg_main');
  const [classId, setClassId] = useState<string>(classes[0]?.id || 'cls_g10');
  const [sectionId, setSectionId] = useState<string>('');
  const [autoRoll, setAutoRoll] = useState(true);
  const [startingRoll, setStartingRoll] = useState<number>(1);
  const [rollPrefix, setRollPrefix] = useState('');
  const [reason, setReason] = useState('Batch cohort academic placement');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sections for target class
  const targetSections = useMemo(() => {
    return sections.filter((s) => s.classId === classId && (!campusId || s.campusId === campusId));
  }, [sections, classId, campusId]);

  // Filter students
  const filteredStudents = useMemo(() => {
    let list = [...allStudents];
    if (filterGrade !== 'all') {
      list = list.filter((s) => s.gradeLevel === filterGrade);
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.admissionNumber.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allStudents, filterGrade, search]);

  if (!isOpen) return null;

  const toggleSelectAll = () => {
    if (selectedStudentIds.length === filteredStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((s) => s.id));
    }
  };

  const toggleStudent = (id: string) => {
    if (selectedStudentIds.includes(id)) {
      setSelectedStudentIds(selectedStudentIds.filter((sid) => sid !== id));
    } else {
      setSelectedStudentIds([...selectedStudentIds, id]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (selectedStudentIds.length === 0) {
      setErrorMsg('Please select at least one student for bulk enrollment.');
      return;
    }

    if (!sectionId) {
      setErrorMsg('Please select target Section.');
      return;
    }

    try {
      const result = studentEnrollmentService.bulkEnrollStudents(
        {
          studentIds: selectedStudentIds,
          academicYearId,
          campusId,
          classId,
          sectionId,
          autoAssignRollNumbers: autoRoll,
          startingRollNumber: startingRoll,
          rollNumberPrefix: rollPrefix || undefined,
          reason,
        },
        session
      );

      if (result.errors.length > 0 && result.enrolledCount === 0) {
        setErrorMsg(result.errors.join(' | '));
        return;
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to bulk enroll students.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Bulk Student Enrollment & Section Assignment</h2>
              <p className="text-xs text-slate-400">Batch place multiple students with automated roll sequencing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Top Configuration Grid */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              1. Target Academic Placement Destination
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Academic Session</label>
                <Select
                  value={academicYearId}
                  onChange={(e) => setAcademicYearId(e.target.value)}
                  options={academicYears.map((ay) => ({
                    value: ay.id,
                    label: ay.name,
                  }))}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Target Class</label>
                <Select
                  value={classId}
                  onChange={(e) => {
                    setClassId(e.target.value);
                    setSectionId('');
                  }}
                  options={classes.map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Target Section *</label>
                <Select
                  value={sectionId}
                  onChange={(e) => setSectionId(e.target.value)}
                  options={[
                    { value: '', label: '-- Select Section --' },
                    ...targetSections.map((s) => ({
                      value: s.id,
                      label: `${s.name} (${s.enrolledCount}/${s.capacity})`,
                    })),
                  ]}
                />
              </div>
            </div>

            {/* Roll Number Batch Sequencing Options */}
            <div className="pt-2 border-t border-slate-200/60 grid grid-cols-3 gap-3 items-center">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="bulkAutoRoll"
                  checked={autoRoll}
                  onChange={(e) => setAutoRoll(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="bulkAutoRoll" className="text-xs text-slate-800 font-semibold cursor-pointer">
                  Auto-generate roll numbers
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Prefix (Optional)</label>
                <Input
                  placeholder="e.g. 10A-"
                  value={rollPrefix}
                  onChange={(e) => setRollPrefix(e.target.value)}
                  disabled={!autoRoll}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Starting Number</label>
                <Input
                  type="number"
                  min="1"
                  value={startingRoll}
                  onChange={(e) => setStartingRoll(parseInt(e.target.value) || 1)}
                  disabled={!autoRoll}
                />
              </div>
            </div>
          </div>

          {/* Student Selector Area */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                2. Select Students to Enroll ({selectedStudentIds.length} selected)
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  type="button"
                  onClick={toggleSelectAll}
                  leftIcon={
                    selectedStudentIds.length === filteredStudents.length ? (
                      <CheckSquare className="w-3.5 h-3.5" />
                    ) : (
                      <Square className="w-3.5 h-3.5" />
                    )
                  }
                >
                  {selectedStudentIds.length === filteredStudents.length ? 'Deselect All' : 'Select All Filtered'}
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <div className="flex-1">
                <Input
                  placeholder="Search students by name or admission ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  leftIcon={<Search className="w-3.5 h-3.5 text-slate-400" />}
                />
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl max-h-56 overflow-y-auto divide-y divide-slate-100">
              {filteredStudents.map((st) => {
                const isSelected = selectedStudentIds.includes(st.id);
                const activeEnr = studentEnrollmentService.getActiveEnrollmentForStudent(st.id);
                return (
                  <div
                    key={st.id}
                    onClick={() => toggleStudent(st.id)}
                    className={`p-2.5 flex items-center justify-between cursor-pointer transition ${
                      isSelected ? 'bg-blue-50/70 font-semibold' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <img
                        src={st.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={st.fullName}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-900">{st.fullName}</p>
                        <p className="text-[11px] text-slate-500 font-mono">Adm: {st.admissionNumber}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      {activeEnr ? (
                        <span className="text-[11px] text-slate-500">
                          Current: {activeEnr.className} ({activeEnr.sectionName})
                        </span>
                      ) : (
                        <Badge variant="emerald" size="xs">
                          Unplaced
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={selectedStudentIds.length === 0 || !sectionId}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              Enroll {selectedStudentIds.length} Students
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

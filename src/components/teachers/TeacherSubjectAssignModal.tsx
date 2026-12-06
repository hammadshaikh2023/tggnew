import React, { useState } from 'react';
import { BookOpen, CheckCircle, AlertCircle, Calendar } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Teacher } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { authService } from '../../services/auth/authService';

interface TeacherSubjectAssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacher: Teacher | null;
  onSuccess: () => void;
}

export const TeacherSubjectAssignModal: React.FC<TeacherSubjectAssignModalProps> = ({
  isOpen,
  onClose,
  teacher,
  onSuccess,
}) => {
  const session = authService.getSession();
  const [subjectName, setSubjectName] = useState('Advanced Biology');
  const [subjectCode, setSubjectCode] = useState('BIO-201');
  const [gradeLevel, setGradeLevel] = useState('Grade 10');
  const [classSectionName, setClassSectionName] = useState('Section 10-A (Honors)');
  const [classSectionId, setClassSectionId] = useState('sec_10a');
  const [academicYearName, setAcademicYearName] = useState('2026-2027');
  const [academicYearId, setAcademicYearId] = useState('ay_2026_2027');
  const [periodsPerWeek, setPeriodsPerWeek] = useState(5);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!teacher) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      teacherService.assignSubjectToTeacher(
        {
          teacherId: teacher.id,
          subjectId: `sub_${subjectCode.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          subjectName,
          subjectCode,
          gradeLevel,
          classSectionId,
          classSectionName,
          academicYearId,
          academicYearName,
          periodsPerWeek: Number(periodsPerWeek),
        },
        session
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to allocate subject.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Allocate Subject — ${teacher.fullName}`}
      description="Assign curriculum subjects, grade cohorts, and weekly period limits to this educator."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Subject Name"
            required
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="e.g. AP Biology, Calculus"
          />
          <Input
            label="Subject Code"
            required
            value={subjectCode}
            onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
            placeholder="e.g. BIO-201"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Grade Level"
            value={gradeLevel}
            onChange={(e) => {
              setGradeLevel(e.target.value);
              if (e.target.value === 'Grade 10') {
                setClassSectionId('sec_10a');
                setClassSectionName('Section 10-A (Honors)');
              } else if (e.target.value === 'Grade 11') {
                setClassSectionId('sec_11adv');
                setClassSectionName('Section 11-Advanced');
              } else {
                setClassSectionId('sec_12ap');
                setClassSectionName('Section 12-AP');
              }
            }}
            options={[
              { value: 'Grade 9', label: 'Grade 9' },
              { value: 'Grade 10', label: 'Grade 10' },
              { value: 'Grade 11', label: 'Grade 11' },
              { value: 'Grade 12', label: 'Grade 12' },
            ]}
          />
          <Select
            label="Class Section"
            value={classSectionId}
            onChange={(e) => {
              setClassSectionId(e.target.value);
              if (e.target.value === 'sec_10a') setClassSectionName('Section 10-A (Honors)');
              else if (e.target.value === 'sec_10b') setClassSectionName('Section 10-B');
              else if (e.target.value === 'sec_11adv') setClassSectionName('Section 11-Advanced');
            }}
            options={[
              { value: 'sec_10a', label: 'Section 10-A (Honors)' },
              { value: 'sec_10b', label: 'Section 10-B' },
              { value: 'sec_11adv', label: 'Section 11-Advanced' },
              { value: 'sec_12ap', label: 'Section 12-AP' },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Academic Year"
            value={academicYearId}
            onChange={(e) => {
              setAcademicYearId(e.target.value);
              setAcademicYearName(e.target.value === 'ay_2026_2027' ? '2026-2027' : '2025-2026');
            }}
            options={[
              { value: 'ay_2026_2027', label: 'Academic Year 2026-2027 (Active)' },
              { value: 'ay_2025_2026', label: 'Academic Year 2025-2026 (Past)' },
            ]}
          />
          <Input
            label="Periods Per Week"
            type="number"
            min="1"
            max="30"
            required
            value={periodsPerWeek}
            onChange={(e) => setPeriodsPerWeek(Number(e.target.value))}
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" leftIcon={<CheckCircle className="w-4 h-4" />}>
            Confirm Allocation
          </Button>
        </div>
      </form>
    </Modal>
  );
};

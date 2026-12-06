import React, { useState } from 'react';
import { Users, CheckCircle, AlertCircle, ShieldAlert } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Teacher, TeacherRoleInClass } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { authService } from '../../services/auth/authService';

interface TeacherClassAssignModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacher: Teacher | null;
  onSuccess: () => void;
}

export const TeacherClassAssignModal: React.FC<TeacherClassAssignModalProps> = ({
  isOpen,
  onClose,
  teacher,
  onSuccess,
}) => {
  const session = authService.getSession();
  const [classSectionId, setClassSectionId] = useState('sec_10a');
  const [classSectionName, setClassSectionName] = useState('Section 10-A (Honors)');
  const [gradeLevel, setGradeLevel] = useState('Grade 10');
  const [role, setRole] = useState<TeacherRoleInClass>('Class Teacher');
  const [isPrimaryClassTeacher, setIsPrimaryClassTeacher] = useState(true);
  const [roomNumber, setRoomNumber] = useState('BioLab-301');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!teacher) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      teacherService.assignClassToTeacher(
        {
          teacherId: teacher.id,
          classSectionId,
          classSectionName,
          gradeLevel,
          academicYearId: 'ay_2026_2027',
          academicYearName: '2026-2027',
          role,
          isPrimaryClassTeacher,
          roomNumber,
        },
        session
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to assign class.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Class Assignment — ${teacher.fullName}`}
      description="Designate class cohort responsibilities, homeroom duties, and primary class teacher status."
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
            label="Class Cohort / Section"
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
            label="Class Role"
            value={role}
            onChange={(e) => {
              const val = e.target.value as TeacherRoleInClass;
              setRole(val);
              setIsPrimaryClassTeacher(val === 'Class Teacher');
            }}
            options={[
              { value: 'Class Teacher', label: 'Class Teacher / Homeroom Lead' },
              { value: 'Subject Teacher', label: 'Subject Teacher' },
              { value: 'Assistant Teacher', label: 'Assistant Teacher' },
              { value: 'Coordinator', label: 'Grade Level Coordinator' },
              { value: 'Substitute Teacher', label: 'Substitute Teacher' },
            ]}
          />
          <Input
            label="Assigned Homeroom / Lab"
            value={roomNumber}
            onChange={(e) => setRoomNumber(e.target.value)}
            placeholder="e.g. BioLab-301, Room 104"
          />
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isPrimaryClassTeacher}
              onChange={(e) => setIsPrimaryClassTeacher(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
            />
            <span className="font-semibold text-slate-800">
              Primary Class Teacher (In Charge of Official Attendance & Gradebook)
            </span>
          </label>
          <p className="text-[10px] text-slate-500 pl-6">
            Only one Primary Class Teacher is authorized per section per academic year. Assigning will replace any prior primary designation.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" leftIcon={<CheckCircle className="w-4 h-4" />}>
            Save Class Allocation
          </Button>
        </div>
      </form>
    </Modal>
  );
};

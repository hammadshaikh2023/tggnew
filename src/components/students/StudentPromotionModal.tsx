import React, { useState } from 'react';
import {
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Student } from '../../types/student';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';

interface StudentPromotionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStudents: Student[];
  onSuccess?: () => void;
}

export const StudentPromotionModal: React.FC<StudentPromotionModalProps> = ({
  isOpen,
  onClose,
  selectedStudents,
  onSuccess,
}) => {
  const [targetYear, setTargetYear] = useState('2027-2028');
  const [targetGrade, setTargetGrade] = useState('Grade 11');
  const [targetSection, setTargetSection] = useState('Section 11-A');
  const [promotionAction, setPromotionAction] = useState<'Promote' | 'Retain' | 'Graduate'>('Promote');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState('Annual academic advancement.');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePromote = () => {
    setIsSubmitting(true);
    const session = authService.getSession();
    studentService.promoteStudents(
      {
        studentIds: selectedStudents.map((s) => s.id),
        targetAcademicYear: targetYear,
        targetGradeLevel: targetGrade,
        targetClassSectionId: `sec_${targetGrade.replace('Grade ', '')}a`,
        targetClassSectionName: targetSection,
        promotionAction,
        effectiveDate,
        remarks,
      },
      session
    );

    setTimeout(() => {
      setIsSubmitting(false);
      onSuccess?.();
      onClose();
    }, 400);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Student Cohort Promotion & Graduation"
      description="Advance students to subsequent grade levels while immutably archiving historical academic transcripts."
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handlePromote}
            disabled={isSubmitting || selectedStudents.length === 0}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            {isSubmitting ? 'Promoting Cohort...' : `Execute Promotion (${selectedStudents.length} Students)`}
          </Button>
        </div>
      }
    >
      <div className="space-y-5 text-xs">
        {/* Banner */}
        <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950 space-y-1">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-emerald-700" />
            <h4 className="font-bold text-sm">Academic Advancement Protocol</h4>
          </div>
          <p className="text-emerald-900 leading-relaxed">
            All historic terms, attendance marks, and GPAs for these {selectedStudents.length} selected students will be permanently preserved in their enrollment ledger.
          </p>
        </div>

        {/* Selected Students Preview */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Selected Candidates ({selectedStudents.length})
          </span>
          <div className="max-h-32 overflow-y-auto space-y-1.5 p-2 bg-slate-50 border border-slate-200 rounded-xl">
            {selectedStudents.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-xs py-1 px-2 bg-white rounded-lg border border-slate-100">
                <span className="font-bold text-slate-800">{s.fullName}</span>
                <span className="text-slate-500 font-mono">{s.admissionNumber} ({s.gradeLevel})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Transition Configuration */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Promotion Action"
            value={promotionAction}
            onChange={(e) => setPromotionAction(e.target.value as any)}
            options={[
              { value: 'Promote', label: 'Promote to Next Grade' },
              { value: 'Retain', label: 'Retain in Current Grade' },
              { value: 'Graduate', label: 'Graduate & Alumni Transition' },
            ]}
          />

          <Input
            label="Target Academic Year"
            value={targetYear}
            onChange={(e) => setTargetYear(e.target.value)}
          />
        </div>

        {promotionAction !== 'Graduate' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Target Grade Level"
              value={targetGrade}
              onChange={(e) => setTargetGrade(e.target.value)}
              options={[
                { value: 'Grade 10', label: 'Grade 10' },
                { value: 'Grade 11', label: 'Grade 11' },
                { value: 'Grade 12', label: 'Grade 12' },
              ]}
            />
            <Select
              label="Target Class & Section"
              value={targetSection}
              onChange={(e) => setTargetSection(e.target.value)}
              options={[
                { value: 'Section 11-A', label: 'Section 11-A (Honors STEM)' },
                { value: 'Section 11-B', label: 'Section 11-B (Humanities)' },
                { value: 'Section 12-A', label: 'Section 12-A (AP Capstone)' },
              ]}
            />
          </div>
        )}

        <Input
          label="Effective Promotion Date"
          type="date"
          value={effectiveDate}
          onChange={(e) => setEffectiveDate(e.target.value)}
        />
      </div>
    </Modal>
  );
};

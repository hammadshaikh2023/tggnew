import React, { useState } from 'react';
import {
  Share2,
  CheckCircle2,
  Building,
  GraduationCap,
  FileCheck,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { Student } from '../../types/student';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';

interface StudentTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  onSuccess?: () => void;
}

export const StudentTransferModal: React.FC<StudentTransferModalProps> = ({
  isOpen,
  onClose,
  student,
  onSuccess,
}) => {
  const [transferType, setTransferType] = useState<'internal_campus' | 'class_section' | 'external_school'>('external_school');
  const [targetCampus, setTargetCampus] = useState('West Wing Campus');
  const [targetSection, setTargetSection] = useState('Section 10-B');
  const [destinationSchool, setDestinationSchool] = useState('');
  const [reason, setReason] = useState('Family relocation and parental transfer request.');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [issueTc, setIssueTc] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!student) return null;

  const handleTransfer = () => {
    setIsSubmitting(true);
    const session = authService.getSession();
    studentService.transferStudent(
      {
        studentId: student.id,
        transferType,
        targetCampusName: targetCampus,
        targetClassSectionName: targetSection,
        destinationSchoolName: destinationSchool,
        reason,
        effectiveDate,
        issueTransferCertificate: issueTc,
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
      title={`Transfer Protocol: ${student.fullName}`}
      description="Manage internal campus reassignment, section transfers, or formal school departures."
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleTransfer}
            disabled={isSubmitting}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            {isSubmitting ? 'Processing Transfer...' : 'Finalize & Execute Transfer'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <Select
          label="Transfer Scope & Mechanism"
          value={transferType}
          onChange={(e) => setTransferType(e.target.value as any)}
          options={[
            { value: 'external_school', label: 'External School Departure (Issue Transfer Certificate)' },
            { value: 'internal_campus', label: 'Internal Campus Relocation (Multi-Campus Transfer)' },
            { value: 'class_section', label: 'Internal Section Reassignment' },
          ]}
        />

        {transferType === 'external_school' && (
          <div className="space-y-3">
            <Input
              label="Destination School & Institution"
              placeholder="e.g. St. Andrews International Academy"
              value={destinationSchool}
              onChange={(e) => setDestinationSchool(e.target.value)}
            />
            <label className="flex items-center gap-2 cursor-pointer p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <input
                type="checkbox"
                checked={issueTc}
                onChange={(e) => setIssueTc(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span className="font-bold text-emerald-950">
                Automatically generate and certify official Transfer Certificate (TC)
              </span>
            </label>
          </div>
        )}

        {transferType === 'internal_campus' && (
          <Select
            label="Target Campus Destination"
            value={targetCampus}
            onChange={(e) => setTargetCampus(e.target.value)}
            options={[
              { value: 'West Wing Campus', label: 'West Wing Campus' },
              { value: 'East Botanical Campus', label: 'East Botanical Campus' },
              { value: 'Main Campus', label: 'Main Campus (Metropolis)' },
            ]}
          />
        )}

        {transferType === 'class_section' && (
          <Select
            label="Target Class & Section"
            value={targetSection}
            onChange={(e) => setTargetSection(e.target.value)}
            options={[
              { value: 'Section 10-A', label: 'Section 10-A (Honors STEM)' },
              { value: 'Section 10-B', label: 'Section 10-B (Humanities)' },
            ]}
          />
        )}

        <Input
          label="Effective Transfer Date"
          type="date"
          value={effectiveDate}
          onChange={(e) => setEffectiveDate(e.target.value)}
        />

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Transfer Justification & Administrative Remarks
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 outline-none focus:border-emerald-600"
          />
        </div>
      </div>
    </Modal>
  );
};

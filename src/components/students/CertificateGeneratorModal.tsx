import React, { useState } from 'react';
import {
  Award,
  Printer,
  Download,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { Student, CertificateType } from '../../types/student';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';

interface CertificateGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  onSuccess?: () => void;
}

export const CertificateGeneratorModal: React.FC<CertificateGeneratorModalProps> = ({
  isOpen,
  onClose,
  student,
  onSuccess,
}) => {
  const [certType, setCertType] = useState<CertificateType>('bonafide');
  const [title, setTitle] = useState('Bonafide Student Certificate');
  const [signatoryName, setSignatoryName] = useState('Dr. Evelyn Hawthorne');
  const [signatoryDesignation, setSignatoryDesignation] = useState('Principal & Head of School');
  const [templateTheme, setTemplateTheme] = useState<'gold_crest' | 'modern' | 'classic'>('gold_crest');
  const [remarks, setRemarks] = useState('Issued upon request for official validation purposes.');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!student) return null;

  const handleGenerate = () => {
    setIsSubmitting(true);
    const session = authService.getSession();
    studentService.generateCertificate(
      student.id,
      certType,
      title,
      signatoryName,
      signatoryDesignation,
      templateTheme as any,
      remarks,
      session
    );

    setTimeout(() => {
      setIsSubmitting(false);
      onSuccess?.();
      onClose();
    }, 400);
  };

  const handleTypeChange = (val: CertificateType) => {
    setCertType(val);
    if (val === 'bonafide') setTitle('Bonafide Student Certificate');
    if (val === 'character') setTitle('Conduct & Character Certificate');
    if (val === 'enrollment') setTitle('Institutional Enrollment Certificate');
    if (val === 'transfer_certificate') setTitle('Official School Transfer Certificate (TC)');
    if (val === 'graduation') setTitle('Diploma of High School Graduation');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Issue Certificate: ${student.fullName}`}
      description="Author and certify verifiable institutional documents with cryptographic hash and signature stamps."
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleGenerate}
            disabled={isSubmitting}
            leftIcon={<Award className="w-4 h-4" />}
          >
            {isSubmitting ? 'Certifying Document...' : 'Generate & Issue Certificate'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Certificate Type"
            value={certType}
            onChange={(e) => handleTypeChange(e.target.value as CertificateType)}
            options={[
              { value: 'bonafide', label: 'Bonafide Student Certificate' },
              { value: 'character', label: 'Conduct & Character Certificate' },
              { value: 'enrollment', label: 'Enrollment Verification' },
              { value: 'transfer_certificate', label: 'Transfer Certificate (TC)' },
              { value: 'graduation', label: 'Graduation Diploma' },
            ]}
          />

          <Select
            label="Template Styling Theme"
            value={templateTheme}
            onChange={(e) => setTemplateTheme(e.target.value as any)}
            options={[
              { value: 'gold_crest', label: 'Gold Crest Executive Border' },
              { value: 'modern', label: 'Modern Emerald Minimalist' },
              { value: 'classic', label: 'Classic Formal Academic' },
            ]}
          />
        </div>

        <Input
          label="Certificate Document Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Authorized Signatory Name"
            value={signatoryName}
            onChange={(e) => setSignatoryName(e.target.value)}
          />
          <Input
            label="Signatory Official Title"
            value={signatoryDesignation}
            onChange={(e) => setSignatoryDesignation(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Custom Administrative Endorsements & Remarks
          </label>
          <textarea
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 outline-none focus:border-emerald-600"
          />
        </div>
      </div>
    </Modal>
  );
};

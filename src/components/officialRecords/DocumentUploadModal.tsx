import React, { useState } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { studentOfficialDocumentService } from '../../services/students/studentOfficialDocumentService';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';
import {
  DocumentVisibilityScope,
  DocumentSourceDomain,
} from '../../types/studentOfficialRecords';

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedStudentId?: string;
  onSuccess?: () => void;
}

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  isOpen,
  onClose,
  preselectedStudentId,
  onSuccess,
}) => {
  const allStudents = studentService.getAllStudents();
  const docTypes = studentOfficialDocumentService.getDocumentTypes();

  const [studentId, setStudentId] = useState(preselectedStudentId || allStudents[0]?.id || '');
  const [docTypeId, setDocTypeId] = useState(docTypes[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(1024 * 750); // ~750 KB
  const [issuedDate, setIssuedDate] = useState(new Date().toISOString().split('T')[0]);
  const [expiryDate, setExpiryDate] = useState('');
  const [visibilityScope, setVisibilityScope] = useState<DocumentVisibilityScope>('restricted');
  const [sourceDomain, setSourceDomain] = useState<DocumentSourceDomain>('STUDENT');
  const [changeSummary, setChangeSummary] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync title when type changes
  const handleTypeChange = (typeId: string) => {
    setDocTypeId(typeId);
    const selected = docTypes.find((t) => t.id === typeId);
    if (selected && !title) {
      const student = allStudents.find((s) => s.id === studentId);
      setTitle(`${selected.name} - ${student?.fullName || 'Student'}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !docTypeId) return;

    setIsSubmitting(true);
    const session = authService.getSession();
    const finalFileName = fileName.trim() || `official_document_${Date.now()}.pdf`;

    try {
      studentOfficialDocumentService.uploadDocument(
        {
          studentId,
          documentTypeId: docTypeId,
          title: title.trim() || 'Official Student Document',
          description,
          fileName: finalFileName,
          mimeType: finalFileName.endsWith('.png') ? 'image/png' : 'application/pdf',
          fileSize,
          issuedDate,
          expiryDate: expiryDate || undefined,
          visibilityScope,
          sourceDomain,
          changeSummary: changeSummary || undefined,
        },
        session
      );

      setIsSubmitting(false);
      onSuccess?.();
      onClose();
    } catch (err: any) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Official Student Document"
      description="Store, categorize, and submit verified credentials into the encrypted institutional student records vault."
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            disabled={isSubmitting || !studentId || !docTypeId}
            leftIcon={<Upload className="w-4 h-4" />}
          >
            {isSubmitting ? 'Uploading Document...' : 'Upload & Submit for Verification'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Target Student"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            disabled={!!preselectedStudentId}
            options={allStudents.map((s) => ({
              value: s.id,
              label: `${s.fullName} (${s.admissionNumber} · ${s.classSectionName})`,
            }))}
          />

          <Select
            label="Official Document Type"
            value={docTypeId}
            onChange={(e) => handleTypeChange(e.target.value)}
            options={docTypes.map((t) => ({
              value: t.id,
              label: `${t.name} (${t.category})`,
            }))}
          />
        </div>

        <Input
          label="Document Title"
          placeholder="e.g. Certified Birth Certificate - Lucas Lawrence"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="File Name (with extension)"
            placeholder="e.g. birth_record_scan.pdf"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
          />

          <Select
            label="Visibility & Security Classification"
            value={visibilityScope}
            onChange={(e) => setVisibilityScope(e.target.value as any)}
            options={[
              { value: 'public_internal', label: 'Public Internal (General Staff & Student)' },
              { value: 'restricted', label: 'Restricted (Authorized Academic Staff & Parents)' },
              { value: 'confidential', label: 'Confidential (Registrar & School Admins)' },
              { value: 'highly_confidential', label: 'Highly Confidential (Executive Admin Only)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Document Issue Date"
            type="date"
            value={issuedDate}
            onChange={(e) => setIssuedDate(e.target.value)}
          />

          <Input
            label="Expiry Date (Optional)"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Version Notes / Upload Change Summary
          </label>
          <textarea
            rows={2}
            placeholder="If updating an existing document, summarize the change (e.g. Renewed passport scan)..."
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 outline-none focus:border-slate-900"
          />
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-[11px] text-slate-600">
          <AlertCircle className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
          <span>
            <strong>Audit & Privacy Guarantee:</strong> Uploaded documents are saved under immutably versioned references in the vault. Health and safeguarding items are compartmentalized in their respective protected domains and never cross-exposed.
          </span>
        </div>
      </form>
    </Modal>
  );
};

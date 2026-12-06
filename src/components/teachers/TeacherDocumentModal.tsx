import React, { useState } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Trash2, Eye } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Teacher, TeacherDocument, TeacherDocumentType } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { authService } from '../../services/auth/authService';

interface TeacherDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacher: Teacher | null;
  onSuccess: () => void;
}

export const TeacherDocumentModal: React.FC<TeacherDocumentModalProps> = ({
  isOpen,
  onClose,
  teacher,
  onSuccess,
}) => {
  const session = authService.getSession();
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState<TeacherDocumentType>('degree');
  const [expiryDate, setExpiryDate] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!teacher) return null;

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Document title is required.');
      return;
    }

    try {
      const fileName = `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`;
      teacherService.uploadTeacherDocument(
        teacher.id,
        {
          title: title.trim(),
          documentType,
          fileName,
          fileSize: 1850000,
          fileUrl: `/documents/secure/teachers/${teacher.id}/${fileName}`,
          mimeType: 'application/pdf',
          expiryDate: expiryDate || undefined,
        },
        session
      );
      setTitle('');
      setExpiryDate('');
      onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload document.');
    }
  };

  const handleDelete = (docId: string) => {
    try {
      teacherService.deleteTeacherDocument(teacher.id, docId, session);
      onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to remove document.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`HR Document Vault — ${teacher.fullName}`}
      description="Manage certified credentials, degrees, employment contracts, and compliance records."
      size="lg"
    >
      <div className="space-y-5 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Upload Form */}
        <form onSubmit={handleUpload} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <h4 className="font-bold text-slate-800 text-xs">Upload New Verified Document</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Input
              label="Document Title"
              required
              placeholder="e.g. Master Degree (Stanford)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Select
              label="Document Category"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as any)}
              options={[
                { value: 'degree', label: 'Academic Degree / Diploma' },
                { value: 'certificate', label: 'Teaching Certificate / License' },
                { value: 'contract', label: 'Signed Employment Contract' },
                { value: 'id_card', label: 'National ID Card / CNIC' },
                { value: 'passport', label: 'International Passport' },
                { value: 'experience_letter', label: 'Experience Letter' },
                { value: 'resume', label: 'Curriculum Vitae / Resume' },
                { value: 'other', label: 'Other Document' },
              ]}
            />
            <Input
              label="Expiry Date (If applicable)"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>

          <div className="flex justify-end pt-1">
            <Button variant="primary" size="sm" type="submit" leftIcon={<Upload className="w-4 h-4" />}>
              Save Document Record
            </Button>
          </div>
        </form>

        {/* Existing Documents List */}
        <div>
          <h4 className="font-bold text-slate-800 text-xs mb-2">Stored Verified Documents ({teacher.documents?.length || 0})</h4>
          <div className="space-y-2">
            {teacher.documents && teacher.documents.length > 0 ? (
              teacher.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl hover:border-emerald-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{doc.title}</span>
                        <Badge variant="emerald" size="sm">Verified</Badge>
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {doc.fileName} • {(doc.fileSize / 1024 / 1024).toFixed(2)} MB • Uploaded on {new Date(doc.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button variant="ghost" size="sm" leftIcon={<Eye className="w-3.5 h-3.5" />}>
                      View
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-slate-400 italic bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No HR documents stored for this educator.
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

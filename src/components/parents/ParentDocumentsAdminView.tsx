import React, { useState } from 'react';
import {
  FileCheck,
  Search,
  Plus,
  Download,
  CheckCircle2,
  ShieldCheck,
  Lock,
  User,
  GraduationCap,
  Calendar,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { ParentDocument, ParentDocumentType } from '../../types/parent';
import { parentService } from '../../services/parents/parentService';
import { UserSession } from '../../types/auth';

interface ParentDocumentsAdminViewProps {
  session: UserSession | null;
}

export const ParentDocumentsAdminView: React.FC<ParentDocumentsAdminViewProps> = ({ session }) => {
  const [documents, setDocuments] = useState<ParentDocument[]>(() =>
    parentService.getAllDocuments(session)
  );
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newDocType, setNewDocType] = useState<ParentDocumentType>('report_card');

  const reload = () => {
    setDocuments(parentService.getAllDocuments(session));
  };

  const filtered = documents.filter((d) => {
    const matchSearch =
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      (d.studentName && d.studentName.toLowerCase().includes(search.toLowerCase()));
    const matchType = typeFilter === 'all' || d.documentType === typeFilter;
    return matchSearch && matchType;
  });

  const handleUpload = () => {
    if (!newTitle.trim()) return;
    parentService.uploadDocument(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: session?.campusId || 'campus_tgg_main',
        parentId: 'usr_parent_01',
        studentId: 'std_001',
        studentName: 'Lucas Lawrence',
        title: newTitle.trim(),
        documentType: newDocType,
        fileName: `${newTitle.toLowerCase().replace(/\s+/g, '_')}.pdf`,
        fileSize: 1540000,
        mimeType: 'application/pdf',
        uploadedByUserId: session?.userId || 'usr_admin_01',
        uploadedByUserName: session?.fullName || 'Staff Administrator',
        isVerified: true,
        verifiedBy: session?.fullName || 'Staff Administrator',
        verifiedAt: new Date().toISOString(),
        securityLevel: 'parent_student',
        downloadUrl: '/api/documents/download',
      },
      session
    );
    setIsUploadOpen(false);
    setNewTitle('');
    reload();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck className="w-6 h-6 text-emerald-600" />
            Verified Parent & Guardian Documents
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Central repository for verified student report cards, enrollment agreements, fee receipts, and custody decrees.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsUploadOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Upload Official File
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents by title or student name..."
              className="w-full text-xs bg-transparent outline-none text-slate-800"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
            {['all', 'report_card', 'admission_document', 'fee_invoice', 'custody_order'].map((tp) => (
              <button
                key={tp}
                onClick={() => setTypeFilter(tp)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  typeFilter === tp
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tp === 'all' ? 'All Files' : tp.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((doc) => (
          <Card key={doc.id} className="hover:border-emerald-300 transition-all">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                    PDF
                  </div>
                  <div>
                    <h3 className="font-bold text-xs text-slate-900 leading-snug">{doc.title}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Student: {doc.studentName || 'School-wide'}
                    </p>
                  </div>
                </div>

                <Badge variant="emerald" size="xs" dot>
                  Verified
                </Badge>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                <span>{(doc.fileSize / 1024 / 1024).toFixed(2)} MB • {doc.documentType}</span>
                <Button variant="outline" size="xs" leftIcon={<Download className="w-3.5 h-3.5" />}>
                  Download
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Upload Modal */}
      <Modal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        title="Upload Verified Document"
        description="Attach PDF files to parent & student repositories."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsUploadOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleUpload}>
              Upload File
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Document Title"
            placeholder="e.g. Official Progress Report Card 2026"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />

          <div>
            <label className="block font-bold text-slate-700 mb-1">Document Category</label>
            <select
              value={newDocType}
              onChange={(e) => setNewDocType(e.target.value as ParentDocumentType)}
              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
            >
              <option value="report_card">Progress Report Card</option>
              <option value="admission_document">Admission Agreement</option>
              <option value="fee_invoice">Fee Receipt / Invoice</option>
              <option value="custody_order">Legal Custody Order</option>
              <option value="certificate">Bonafide Certificate</option>
              <option value="other">Other Official File</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};

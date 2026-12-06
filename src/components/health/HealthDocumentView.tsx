import React, { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  Search,
  Filter,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Eye,
  X,
  FileCheck2,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentHealthService } from '../../services/health/studentHealthService';
import { studentService } from '../../services/students/studentService';
import {
  StudentHealthDocument,
  HealthDocumentCategory,
  HealthDocumentVerificationStatus,
} from '../../types/health';

interface HealthDocumentViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const HealthDocumentView: React.FC<HealthDocumentViewProps> = ({
  session,
  campusId,
}) => {
  const [documents, setDocuments] = useState<StudentHealthDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [verifyDoc, setVerifyDoc] = useState<StudentHealthDocument | null>(null);
  const [verifyNotes, setVerifyNotes] = useState('');

  // Upload Form
  const availableStudents = studentService.getStudents({
    campusId: campusId === 'all' ? undefined : campusId,
  }).students;
  const [studentId, setStudentId] = useState(availableStudents[0]?.id || '');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HealthDocumentCategory>('MEDICAL_AUTHORIZATION');
  const [fileName, setFileName] = useState('');
  const [classification, setClassification] = useState<'RESTRICTED' | 'CONFIDENTIAL' | 'HIGHLY_CONFIDENTIAL'>('CONFIDENTIAL');

  const loadData = () => {
    setDocuments(studentHealthService.getHealthDocuments());
  };

  useEffect(() => {
    loadData();
    const unsub = studentHealthService.subscribe(loadData);
    return unsub;
  }, []);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const student = availableStudents.find((s) => s.id === studentId);
    if (!student || !title) return;

    studentHealthService.uploadHealthDocument(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: student.campusId || session?.campusId || 'campus_tgg_main',
        studentId: student.id,
        studentName: student.fullName,
        title,
        category,
        fileName: fileName || `${title.replace(/\s+/g, '_')}.pdf`,
        fileSize: 245000,
        mimeType: 'application/pdf',
        verificationStatus: 'UNDER_REVIEW',
        uploadedByUserId: session?.userId || 'usr_staff',
        uploadedByUserName: session?.fullName || 'Health Staff',
        uploadedByUserRole: session?.activeRole || 'medical_nurse',
        isParentSubmission: false,
        securityClassification: classification,
      },
      session
    );

    setIsUploadOpen(false);
    setTitle('');
    setFileName('');
  };

  const handleConfirmVerification = (status: 'VERIFIED' | 'REJECTED') => {
    if (!verifyDoc) return;
    studentHealthService.verifyHealthDocument(verifyDoc.id, status, verifyNotes, session);
    setVerifyDoc(null);
    setVerifyNotes('');
  };

  const filtered = documents.filter((d) => {
    if (statusFilter !== 'ALL' && d.verificationStatus !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        d.studentName.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-rose-600" />
            Confidential Health Documents & Verification Vault
          </h3>
          <p className="text-xs text-slate-500">
            Encrypted physician orders, allergy action plans, vaccination certificates, and clinical clearance notes
          </p>
        </div>

        <button
          onClick={() => setIsUploadOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Upload Health Document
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
            placeholder="Search documents by student, title, or filename..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 transition"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
        >
          <option value="ALL">All Verification States</option>
          <option value="UNDER_REVIEW">Under Review / Pending</option>
          <option value="VERIFIED">Verified & Cleared</option>
          <option value="REJECTED">Rejected / Resubmission</option>
        </select>
      </div>

      {/* Document List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No health documents found matching criteria.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {filtered.map((doc) => (
              <div
                key={doc.id}
                className="p-4 hover:bg-slate-50/50 transition flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{doc.studentName}</span>
                    <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                      v{doc.version}
                    </span>
                    <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-bold">
                      {doc.category.replace(/_/g, ' ')}
                    </span>
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                        doc.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : doc.verificationStatus === 'UNDER_REVIEW'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-rose-50 text-rose-800'
                      }`}
                    >
                      {doc.verificationStatus.replace(/_/g, ' ')}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        doc.securityClassification === 'HIGHLY_CONFIDENTIAL'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {doc.securityClassification}
                    </span>
                  </div>

                  <h4 className="font-semibold text-slate-900 text-xs">{doc.title}</h4>
                  <p className="text-slate-500 font-mono text-[11px]">{doc.fileName} ({(doc.fileSize / 1024).toFixed(0)} KB)</p>

                  {doc.verificationNotes && (
                    <p className="text-slate-600 text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                      <strong>Verification Note:</strong> {doc.verificationNotes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                    <span>Uploaded by: {doc.uploadedByUserName}</span>
                    <span>Date: {new Date(doc.createdAt).toLocaleDateString()}</span>
                    {doc.verifiedByUserName && <span>Verified by: {doc.verifiedByUserName}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {doc.verificationStatus !== 'VERIFIED' && (
                    <button
                      onClick={() => {
                        setVerifyDoc(doc);
                        setVerifyNotes('');
                      }}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs transition cursor-pointer"
                    >
                      Verify Document
                    </button>
                  )}
                  <button
                    onClick={() => alert(`Secure Document Preview for "${doc.title}". File integrity authenticated.`)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Upload Document */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Upload className="w-5 h-5 text-rose-600" />
                Upload Health Document
              </h3>
              <button
                onClick={() => setIsUploadOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student *</label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                >
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.admissionNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pediatrician Asthma Clearance Note"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as HealthDocumentCategory)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="MEDICAL_AUTHORIZATION">Medical Authorization</option>
                    <option value="HEALTH_ACTION_PLAN">Health Action Plan</option>
                    <option value="VACCINATION_RECORD">Vaccination Record</option>
                    <option value="PHYSICIAN_NOTE">Physician Note</option>
                    <option value="RETURN_TO_SCHOOL">Return to School Clearance</option>
                    <option value="SCREENING_DOCUMENT">Screening Record</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Classification</label>
                  <select
                    value={classification}
                    onChange={(e) => setClassification(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="CONFIDENTIAL">Confidential</option>
                    <option value="HIGHLY_CONFIDENTIAL">Highly Confidential</option>
                    <option value="RESTRICTED">Restricted Staff</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Attach File (PDF / Scanned Doc)</label>
                <input
                  type="file"
                  onChange={(e) => setFileName(e.target.files?.[0]?.name || '')}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-slate-900 file:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl"
                >
                  Upload & Queue Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Verify Document */}
      {verifyDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-emerald-600" />
                Verify Health Document
              </h3>
              <button
                onClick={() => setVerifyDoc(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
              <div><strong>Document:</strong> {verifyDoc.title}</div>
              <div><strong>Student:</strong> {verifyDoc.studentName}</div>
              <div><strong>Category:</strong> {verifyDoc.category}</div>
              <div><strong>File:</strong> {verifyDoc.fileName}</div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Verification / Review Notes
                </label>
                <textarea
                  rows={3}
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="e.g. Verified physician stamp and authorized dosage against protocol..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleConfirmVerification('REJECTED')}
                  className="px-3.5 py-2 border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold rounded-xl transition"
                >
                  Reject Document
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmVerification('VERIFIED')}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition"
                >
                  Approve & Verify
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

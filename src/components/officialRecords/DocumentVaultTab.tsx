import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Download,
  History,
  AlertCircle,
  Filter,
  Shield,
  Clock,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import {
  StudentOfficialDocument,
  DocumentVerificationStatus,
} from '../../types/studentOfficialRecords';
import { studentOfficialDocumentService } from '../../services/students/studentOfficialDocumentService';
import { authService } from '../../services/auth/authService';
import { DocumentUploadModal } from './DocumentUploadModal';

export const DocumentVaultTab: React.FC = () => {
  const [documents, setDocuments] = useState<StudentOfficialDocument[]>([]);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedDocForHistory, setSelectedDocForHistory] = useState<StudentOfficialDocument | null>(null);

  const docTypes = studentOfficialDocumentService.getDocumentTypes();
  const session = authService.getSession();

  const reload = () => {
    const list = studentOfficialDocumentService.getDocuments(
      {
        documentTypeId: selectedType !== 'all' ? selectedType : undefined,
        verificationStatus: selectedStatus !== 'all' ? (selectedStatus as DocumentVerificationStatus) : undefined,
        search: search.trim() || undefined,
      },
      session
    );
    setDocuments(list);
  };

  useEffect(() => {
    reload();
    const unsub = studentOfficialDocumentService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [search, selectedType, selectedStatus]);

  const handleVerify = (docId: string) => {
    studentOfficialDocumentService.verifyDocument(docId, 'Verified in Document Vault review', session);
    reload();
  };

  const handleReject = (docId: string) => {
    const reason = window.prompt('Enter document rejection reason (e.g. illegible scan, expired passport):', 'Illegible document scan; please re-upload clear copy.');
    if (reason) {
      studentOfficialDocumentService.rejectDocument(docId, reason, true, session);
      reload();
    }
  };

  const getStatusBadge = (status: DocumentVerificationStatus) => {
    switch (status) {
      case 'verified':
        return <Badge variant="emerald" size="xs">VERIFIED</Badge>;
      case 'under_review':
        return <Badge variant="amber" size="xs">UNDER REVIEW</Badge>;
      case 'uploaded':
        return <Badge variant="blue" size="xs">UPLOADED</Badge>;
      case 'resubmission_required':
        return <Badge variant="rose" size="xs">RESUBMISSION</Badge>;
      case 'rejected':
        return <Badge variant="rose" size="xs">REJECTED</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student name, admission number, title, or filename..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-slate-900"
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">All Document Types</option>
            {docTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">All Verification Statuses</option>
            <option value="verified">Verified Only</option>
            <option value="under_review">Under Review</option>
            <option value="resubmission_required">Resubmission Required</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsUploadModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Upload Document
        </Button>
      </div>

      {/* Main Table */}
      <Card className="overflow-hidden">
        <CardHeader className="py-4 px-6 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold">Encrypted Institutional Student Document Vault</CardTitle>
            <CardDescription className="text-xs">
              Showing {documents.length} verified and pending records with multi-version lineage and retention governance.
            </CardDescription>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            {documents.filter((d) => d.verificationStatus === 'verified').length} / {documents.length} Verified
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3 px-4">Document Title & File</th>
                  <th className="py-3 px-4">Student & Admission</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4">Classification</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.length > 0 ? (
                  documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-2.5">
                          <FileText className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-slate-900 block">{doc.title}</span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              {doc.fileName} · {(doc.fileSize / 1024).toFixed(0)} KB
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono">
                        <span className="font-bold text-slate-800 block">{doc.studentName}</span>
                        <span className="text-[11px] text-slate-500">{doc.admissionNumber}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-slate-700">{doc.documentTypeName}</span>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          Src: {doc.sourceDomain}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-mono">
                          <span className="font-bold text-slate-800">v{doc.version}</span>
                          {doc.versionHistory && doc.versionHistory.length > 0 && (
                            <button
                              onClick={() => setSelectedDocForHistory(doc)}
                              className="text-[10px] text-slate-500 hover:text-slate-900 underline cursor-pointer"
                              title="View historical revisions"
                            >
                              ({doc.versionHistory.length} prior)
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-[11px] font-mono text-slate-600 capitalize">
                          {doc.visibilityScope.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {getStatusBadge(doc.verificationStatus)}
                        {doc.rejectionReason && (
                          <span className="text-[10px] text-rose-600 block mt-0.5 italic max-w-xs truncate" title={doc.rejectionReason}>
                            Reason: {doc.rejectionReason}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {doc.verificationStatus !== 'verified' && (
                            <button
                              onClick={() => handleVerify(doc.id)}
                              className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              title="Approve & Verify"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}

                          {doc.verificationStatus !== 'rejected' && doc.verificationStatus !== 'resubmission_required' && (
                            <button
                              onClick={() => handleReject(doc.id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Reject / Request Resubmission"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => setSelectedDocForHistory(doc)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                            title="Audit Lineage & Versions"
                          >
                            <History className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No student official records matching the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Version History Drawer Modal */}
      {selectedDocForHistory && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Document Lineage & Version History</h3>
                <p className="text-xs text-slate-500">{selectedDocForHistory.title}</p>
              </div>
              <button
                onClick={() => setSelectedDocForHistory(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs max-h-80 overflow-y-auto pr-1">
              {/* Current Active Version */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
                <div className="flex justify-between items-center font-bold">
                  <span className="text-emerald-950 font-mono">Version {selectedDocForHistory.version} (Active Current)</span>
                  <Badge variant="emerald" size="xs">CURRENT</Badge>
                </div>
                <p className="text-slate-700 font-mono text-[11px]">{selectedDocForHistory.fileName}</p>
                <p className="text-slate-500 text-[10px]">
                  Uploaded by: {selectedDocForHistory.uploadedByUserName} on {selectedDocForHistory.updatedAt.split('T')[0]}
                </p>
              </div>

              {/* Historical snapshots */}
              {selectedDocForHistory.versionHistory && selectedDocForHistory.versionHistory.length > 0 ? (
                selectedDocForHistory.versionHistory.map((v) => (
                  <div key={v.versionNumber} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-slate-800 font-mono">Version {v.versionNumber}</span>
                      <span className="text-[10px] text-slate-400 uppercase font-mono">{v.verificationStatus}</span>
                    </div>
                    <p className="text-slate-700 font-mono text-[11px]">{v.fileName}</p>
                    {v.changeSummary && (
                      <p className="text-slate-600 text-[11px] italic">"{v.changeSummary}"</p>
                    )}
                    <p className="text-slate-400 text-[10px]">
                      Uploaded by: {v.uploadedByUserName} on {v.uploadedAt.split('T')[0]}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-center text-slate-400 text-xs py-3">
                  This document is currently on its initial version (v1).
                </p>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setSelectedDocForHistory(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={reload}
      />
    </div>
  );
};

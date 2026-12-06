/**
 * The Great Garden School OS - Employee Documents Management Tab
 * Master document register, version history, expiration monitoring, and verification controls.
 */

import React, { useState, useEffect } from 'react';
import { HRDocument, DocumentVerificationStatus } from '../../../types/hrIntelligence';
import { hrDocumentService } from '../../../services/hr/hrDocumentService';
import { employeeService } from '../../../services/hr/employeeService';
import { DocumentUploadModal } from './DocumentUploadModal';
import { DocumentVerificationModal } from './DocumentVerificationModal';
import {
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Download,
  Eye,
  History,
  ShieldCheck,
  Search,
  Filter,
} from 'lucide-react';

export const EmployeeDocumentsTab: React.FC = () => {
  const [documents, setDocuments] = useState<HRDocument[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState<DocumentVerificationStatus | 'ALL'>('ALL');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('ALL');

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTargetEmployee, setUploadTargetEmployee] = useState<{ id: string; name: string } | null>(null);
  const [versionTargetDoc, setVersionTargetDoc] = useState<HRDocument | null>(null);
  const [verificationDoc, setVerificationDoc] = useState<HRDocument | null>(null);
  const [historyDoc, setHistoryDoc] = useState<HRDocument | null>(null);
  const [previewNotification, setPreviewNotification] = useState<string | null>(null);

  const docTypes = hrDocumentService.getDocumentTypes();
  const allEmployees = employeeService.getAllEmployees();

  const loadData = () => {
    const list = hrDocumentService.getDocuments({
      documentTypeId: selectedType,
      status: selectedStatus,
      employeeId: selectedEmployeeId !== 'ALL' ? selectedEmployeeId : undefined,
      searchTerm,
    });
    setDocuments(list);
  };

  useEffect(() => {
    loadData();
    const unsub = hrDocumentService.subscribe(loadData);
    return unsub;
  }, [searchTerm, selectedType, selectedStatus, selectedEmployeeId]);

  const handleOpenUpload = (empId?: string) => {
    const emp = empId ? allEmployees.find((e) => e.id === empId) : allEmployees[0];
    if (emp) {
      setUploadTargetEmployee({ id: emp.id, name: emp.fullName });
      setVersionTargetDoc(null);
      setIsUploadOpen(true);
    }
  };

  const handleUploadVersion = (doc: HRDocument) => {
    setUploadTargetEmployee({ id: doc.employeeId, name: doc.employeeName });
    setVersionTargetDoc(doc);
    setIsUploadOpen(true);
  };

  const handleDownload = (doc: HRDocument) => {
    try {
      const fileInfo = hrDocumentService.getSecureFileUrl(doc.id);
      setPreviewNotification(`Simulated download for: ${fileInfo.fileName} (Token expires in 15 mins)`);
      setTimeout(() => setPreviewNotification(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Download failed');
    }
  };

  // KPIs
  const totalDocs = documents.length;
  const pendingCount = documents.filter((d) => d.verificationStatus === 'UNDER_REVIEW').length;
  const expiringCount = hrDocumentService.getExpiringDocuments(30).length;
  const verifiedCount = documents.filter((d) => d.verificationStatus === 'VERIFIED').length;

  return (
    <div id="hr_documents_tab" className="space-y-6">
      {/* Top Banner & KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Total Documents</p>
            <p className="text-2xl font-bold text-stone-900 mt-1">{totalDocs}</p>
            <p className="text-xs text-stone-400 mt-0.5">Active institutional records</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Under Review</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{pendingCount}</p>
            <p className="text-xs text-amber-600/80 mt-0.5">Pending HR verification</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-rose-600 uppercase tracking-wider">Expiring / Overdue</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">{expiringCount}</p>
            <p className="text-xs text-rose-600/80 mt-0.5">Requires renewal action</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Verified & Valid</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{verifiedCount}</p>
            <p className="text-xs text-emerald-600/80 mt-0.5">Regulatory compliant</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {previewNotification && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-lg text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{previewNotification}</span>
        </div>
      )}

      {/* Action & Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              id="search_documents"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search title, employee or code..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Doc Type Filter */}
          <select
            id="filter_doc_type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Document Types</option>
            {docTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.name}
              </option>
            ))}
          </select>

          {/* Verification Status Filter */}
          <select
            id="filter_verification_status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as any)}
            className="px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="VERIFIED">Verified</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="REJECTED">Rejected</option>
            <option value="RESUBMISSION_REQUIRED">Resubmission Required</option>
          </select>

          {/* Employee Filter */}
          <select
            id="filter_employee"
            value={selectedEmployeeId}
            onChange={(e) => setSelectedEmployeeId(e.target.value)}
            className="px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Employees</option>
            {allEmployees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.fullName} ({emp.employeeCode})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          id="btn_open_upload_modal"
          onClick={() => handleOpenUpload()}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
        >
          <Upload className="w-4 h-4" />
          <span>Upload HR Document</span>
        </button>
      </div>

      {/* Documents Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Document Title & Type</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Validity & Expiry</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Scope</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-stone-400">
                    No documents matching criteria found.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => {
                  const now = new Date();
                  let expiryBadge = null;
                  if (doc.expiryDate) {
                    const diffDays = Math.ceil(
                      (new Date(doc.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
                    );
                    if (diffDays < 0) {
                      expiryBadge = (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                          Expired ({Math.abs(diffDays)}d ago)
                        </span>
                      );
                    } else if (diffDays <= 30) {
                      expiryBadge = (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          Expiring ({diffDays}d)
                        </span>
                      );
                    } else {
                      expiryBadge = (
                        <span className="text-[11px] text-stone-500">Expires {doc.expiryDate}</span>
                      );
                    }
                  } else {
                    expiryBadge = <span className="text-[11px] text-stone-400">Permanent / No Expiry</span>;
                  }

                  let statusBadge = null;
                  if (doc.verificationStatus === 'VERIFIED') {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    );
                  } else if (doc.verificationStatus === 'UNDER_REVIEW') {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                        <Clock className="w-3.5 h-3.5" />
                        Under Review
                      </span>
                    );
                  } else if (doc.verificationStatus === 'REJECTED') {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                        <XCircle className="w-3.5 h-3.5" />
                        Rejected
                      </span>
                    );
                  } else {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
                        Resubmission
                      </span>
                    );
                  }

                  return (
                    <tr key={doc.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-stone-900">{doc.title}</div>
                        <div className="text-[11px] text-stone-500">{doc.documentTypeCode}</div>
                        <div className="text-[11px] text-stone-400">{doc.fileName}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-stone-900">{doc.employeeName}</div>
                        <div className="text-[11px] text-stone-500 font-mono">{doc.employeeCode}</div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setHistoryDoc(doc)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium cursor-pointer transition-colors"
                          title="View Version History"
                        >
                          <History className="w-3 h-3 text-stone-500" />
                          <span>v{doc.currentVersion}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        {expiryBadge}
                        {doc.issuedDate && (
                          <div className="text-[10px] text-stone-400 mt-0.5">Issued: {doc.issuedDate}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {statusBadge}
                        {doc.verifiedByName && (
                          <div className="text-[10px] text-stone-400 mt-0.5">By: {doc.verifiedByName}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[11px] font-medium text-stone-600">{doc.visibilityScope}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            className="p-1.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-md transition-colors"
                            title="Download Secure File"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUploadVersion(doc)}
                            className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-md transition-colors"
                            title="Upload New Version"
                          >
                            <Upload className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setVerificationDoc(doc)}
                            className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-md text-xs font-medium transition-colors"
                          >
                            Verify
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Version History Modal */}
      {historyDoc && (
        <div id="version_history_modal_backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-stone-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-stone-50 border-b border-stone-200">
              <div>
                <h3 className="text-base font-semibold text-stone-900">Version History: {historyDoc.title}</h3>
                <p className="text-xs text-stone-500">Employee: {historyDoc.employeeName}</p>
              </div>
              <button
                onClick={() => setHistoryDoc(null)}
                className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200"
              >
                &times;
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3">
              {historyDoc.versions.map((ver) => (
                <div key={ver.version} className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900">Version {ver.version}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                      {ver.verificationStatus}
                    </span>
                  </div>
                  <div className="text-stone-600">File: {ver.fileName} ({(ver.fileSize / 1024).toFixed(0)} KB)</div>
                  <div className="text-stone-500">Uploaded by: {ver.uploadedByName} on {new Date(ver.uploadedAt).toLocaleString()}</div>
                  {ver.notes && <div className="text-stone-700 italic mt-1 bg-white p-2 rounded-sm border border-stone-100">{ver.notes}</div>}
                  {ver.verificationNote && <div className="text-emerald-700 mt-1">Verification Note: {ver.verificationNote}</div>}
                </div>
              ))}
            </div>
            <div className="p-4 bg-stone-50 border-t border-stone-200 text-right">
              <button
                onClick={() => setHistoryDoc(null)}
                className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {isUploadOpen && uploadTargetEmployee && (
        <DocumentUploadModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          onSuccess={() => loadData()}
          employeeId={uploadTargetEmployee.id}
          employeeName={uploadTargetEmployee.name}
          existingDocForVersion={versionTargetDoc || undefined}
        />
      )}

      {/* Verification Drawer Modal */}
      {verificationDoc && (
        <DocumentVerificationModal
          isOpen={!!verificationDoc}
          document={verificationDoc}
          onClose={() => setVerificationDoc(null)}
          onVerified={() => loadData()}
        />
      )}
    </div>
  );
};

/**
 * The Great Garden School OS - Document Upload Modal
 * Handles initial upload as well as new version uploads with size/type validation.
 */

import React, { useState } from 'react';
import { HRDocument, DocumentTypeConfig, DocumentVisibilityScope } from '../../../types/hrIntelligence';
import { hrDocumentService } from '../../../services/hr/hrDocumentService';
import { useAuth } from '../../../context/AuthContext';
import { Upload, X, AlertCircle, FileText, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (doc: HRDocument) => void;
  employeeId: string;
  employeeName: string;
  existingDocForVersion?: HRDocument; // If provided, uploading a new version
}

export const DocumentUploadModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  employeeId,
  employeeName,
  existingDocForVersion,
}) => {
  const { user } = useAuth();
  const docTypes = hrDocumentService.getDocumentTypes();

  const [documentTypeId, setDocumentTypeId] = useState(
    existingDocForVersion ? existingDocForVersion.documentTypeId : docTypes[0]?.id || ''
  );
  const [title, setTitle] = useState(existingDocForVersion ? existingDocForVersion.title : '');
  const [description, setDescription] = useState(existingDocForVersion?.description || '');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(350000); // 350KB simulated
  const [mimeType, setMimeType] = useState('application/pdf');
  const [issuedDate, setIssuedDate] = useState(
    existingDocForVersion?.issuedDate || new Date().toISOString().split('T')[0]
  );
  const [expiryDate, setExpiryDate] = useState(existingDocForVersion?.expiryDate || '');
  const [visibilityScope, setVisibilityScope] = useState<DocumentVisibilityScope>(
    existingDocForVersion?.visibilityScope || 'EMPLOYEE'
  );
  const [versionNotes, setVersionNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSimulatedFileDrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileName(file.name);
      setFileSize(file.size);
      setMimeType(file.type || 'application/pdf');
      if (!title && !existingDocForVersion) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '));
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const currentFileName = fileName || `${title.replace(/\s+/g, '_') || 'document'}.pdf`;

      if (existingDocForVersion) {
        // Upload new version
        const updated = hrDocumentService.uploadNewVersion(
          existingDocForVersion.id,
          {
            fileName: currentFileName,
            mimeType,
            fileSize,
            notes: versionNotes || `Uploaded version ${existingDocForVersion.currentVersion + 1}`,
            effectiveDate: issuedDate,
            expiryDate: expiryDate || undefined,
          },
          user
        );
        onSuccess(updated);
      } else {
        // Upload new document
        if (!title.trim()) {
          throw new Error('Document title is required.');
        }
        const created = hrDocumentService.uploadDocument(
          {
            employeeId,
            documentTypeId,
            title: title.trim(),
            description: description.trim(),
            fileName: currentFileName,
            mimeType,
            fileSize,
            issuedDate,
            expiryDate: expiryDate || undefined,
            visibilityScope,
          },
          user
        );
        onSuccess(created);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to upload document.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedType = docTypes.find((t) => t.id === documentTypeId);

  return (
    <div id="document_upload_modal_backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="document_upload_modal" className="bg-white rounded-xl shadow-2xl max-w-xl w-full border border-stone-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-stone-50 border-b border-stone-200">
          <div>
            <h3 className="text-lg font-semibold text-stone-900">
              {existingDocForVersion
                ? `Upload Version ${existingDocForVersion.currentVersion + 1}: ${existingDocForVersion.title}`
                : 'Upload Employee HR Document'}
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Employee: <span className="font-medium text-stone-700">{employeeName}</span>
            </p>
          </div>
          <button
            id="btn_close_doc_upload"
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-rose-800 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {!existingDocForVersion && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Document Type <span className="text-rose-500">*</span>
              </label>
              <select
                id="select_doc_type"
                value={documentTypeId}
                onChange={(e) => setDocumentTypeId(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                required
              >
                {docTypes.map((dt) => (
                  <option key={dt.id} value={dt.id}>
                    {dt.name} ({dt.category})
                  </option>
                ))}
              </select>
              {selectedType && (
                <p className="text-xs text-stone-500 mt-1">{selectedType.description}</p>
              )}
            </div>
          )}

          {!existingDocForVersion && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Document Title <span className="text-rose-500">*</span>
              </label>
              <input
                id="input_doc_title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Master of Science Official Degree Certificate"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          )}

          {/* File Selector */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
              Select File <span className="text-rose-500">*</span>
            </label>
            <div className="border-2 border-dashed border-stone-300 rounded-lg p-5 text-center hover:bg-stone-50 transition-colors">
              <input
                type="file"
                id="file_input"
                onChange={handleSimulatedFileDrop}
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg"
              />
              <label htmlFor="file_input" className="cursor-pointer flex flex-col items-center">
                <Upload className="w-8 h-8 text-emerald-600 mb-2" />
                <span className="text-sm font-medium text-stone-800">
                  {fileName ? fileName : 'Click to select or drag and drop document'}
                </span>
                <span className="text-xs text-stone-400 mt-1">PDF, JPG, PNG up to 10MB</span>
              </label>
            </div>
            {fileName && (
              <div className="flex items-center gap-2 mt-2 text-xs text-emerald-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Selected: {fileName} ({(fileSize / 1024).toFixed(0)} KB)</span>
              </div>
            )}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Issue / Effective Date
              </label>
              <input
                id="input_issued_date"
                type="date"
                value={issuedDate}
                onChange={(e) => setIssuedDate(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Expiration Date (if applicable)
              </label>
              <input
                id="input_expiry_date"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Visibility Scope */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
              Confidentiality / Visibility Scope
            </label>
            <select
              id="select_visibility_scope"
              value={visibilityScope}
              onChange={(e) => setVisibilityScope(e.target.value as DocumentVisibilityScope)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            >
              <option value="EMPLOYEE">Employee & HR (Standard)</option>
              <option value="MANAGER">Manager, Employee & HR</option>
              <option value="HR_ONLY">HR & School Leadership Only (Confidential Background / Grievance)</option>
              <option value="FINANCE">Finance & HR Only</option>
            </select>
          </div>

          {existingDocForVersion && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Version Change Notes
              </label>
              <textarea
                id="input_version_notes"
                value={versionNotes}
                onChange={(e) => setVersionNotes(e.target.value)}
                placeholder="Reason for renewal or replacement..."
                rows={2}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200">
            <button
              type="button"
              id="btn_cancel_doc_upload"
              onClick={onClose}
              className="px-4 py-2 text-stone-600 hover:text-stone-800 font-medium text-sm rounded-lg hover:bg-stone-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="btn_submit_doc_upload"
              disabled={isSubmitting}
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-sm rounded-lg shadow-xs transition-colors flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>{existingDocForVersion ? 'Save Version' : 'Upload Document'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

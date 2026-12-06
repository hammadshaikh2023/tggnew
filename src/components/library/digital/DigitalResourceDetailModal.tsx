/**
 * The Great Garden School OS - Digital Resource Detail Modal (Phase 14C)
 * Deep inspection modal surfacing institutional copyright, curriculum alignment,
 * concurrent seat availability, cryptographic checksums, and access policies.
 */

import React, { useState } from 'react';
import {
  X,
  BookOpen,
  ShieldCheck,
  Calendar,
  Layers,
  FileCheck,
  Download,
  Printer,
  Users,
  Building2,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Clock,
  Sparkles,
  Link2,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { LibraryDigitalResource } from '../../../types/digitalLibrary';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';

interface DigitalResourceDetailModalProps {
  resource: LibraryDigitalResource;
  session?: UserSession | null;
  onClose: () => void;
  onOpenReader: (resource: LibraryDigitalResource) => void;
}

export const DigitalResourceDetailModal: React.FC<DigitalResourceDetailModalProps> = ({
  resource,
  session,
  onClose,
  onOpenReader,
}) => {
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const license = resource.license;
  const policy = resource.accessPolicy;
  const isLicenseExpired = license && new Date(license.endDate) < new Date();
  const activeSessions = libraryDigitalService.getActiveSessions(resource.id);

  const handleDownload = () => {
    const userId = session?.userId || 'usr_stud_lucas';
    const userName = session?.fullName || 'Lucas Lawrence';
    const userRole = (session?.role as any) || 'student';

    const res = libraryDigitalService.authorizeSecureDownload(resource.id, {
      id: userId,
      name: userName,
      role: userRole,
      campusId: session?.campusId,
    });

    if (res.authorized) {
      setDownloadNotice(
        `Authorized download token generated (${res.downloadToken}). Simulated download initiated for "${res.fileName}".`
      );
      setTimeout(() => setDownloadNotice(null), 5000);
    } else {
      alert(res.error || 'Download authorization failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-5 flex items-start justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-2xl shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-white">{resource.title}</h2>
                <Badge variant="emerald" size="xs">
                  {resource.resourceType}
                </Badge>
                <Badge
                  variant={resource.status === 'PUBLISHED' ? 'emerald' : 'amber'}
                  size="xs"
                >
                  {resource.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {resource.author} • {resource.publisher || 'Institutional Repository'} ({resource.publicationYear})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Download Success Notice */}
        {downloadNotice && (
          <div className="bg-emerald-700 text-white px-6 py-2.5 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{downloadNotice}</span>
            </div>
            <button onClick={() => setDownloadNotice(null)} className="text-white hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700 text-xs sm:text-sm">
          {/* Main Description */}
          <div>
            <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2">
              Overview & Abstract
            </h4>
            <p className="text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-200">
              {resource.description}
            </p>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Target Grades
              </span>
              <span className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 block">
                {resource.targetGrades.join(', ')}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Language
              </span>
              <span className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 block">
                {resource.language}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Length / Size
              </span>
              <span className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 block">
                {resource.pageCount
                  ? `${resource.pageCount} Pages`
                  : resource.durationSeconds
                  ? `${Math.round(resource.durationSeconds / 60)} Mins`
                  : 'Digital Web Resource'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Concurrent Seats
              </span>
              <span className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 block">
                {license ? `${activeSessions.length} / ${license.maxConcurrentUsers}` : 'Unlimited'}
              </span>
            </div>
          </div>

          {/* Curricular Alignment Card */}
          {resource.curriculumRelevance && (
            <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <h4 className="font-bold text-emerald-900 text-xs uppercase tracking-wider">
                  Curricular Relevance & Learning Objectives
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 font-medium">Curriculum Standards Version:</span>
                  <p className="font-semibold text-slate-800">
                    {resource.curriculumRelevance.curriculumVersion}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 font-medium">Aligned Subject:</span>
                  <p className="font-semibold text-slate-800">
                    {resource.subjectId || 'Core Academic Subject'}
                  </p>
                </div>
              </div>

              {resource.curriculumRelevance.learningObjectives && (
                <div>
                  <span className="text-slate-500 font-medium block mb-1 text-xs">
                    Mapped Objectives:
                  </span>
                  <ul className="space-y-1">
                    {resource.curriculumRelevance.learningObjectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-slate-700 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Institutional License & Compliance */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Institutional Licensing & Copyright
                </h4>
              </div>
              <Badge
                variant={isLicenseExpired ? 'rose' : 'indigo'}
                size="xs"
              >
                {license?.licenseType || 'INSTITUTIONAL_PURCHASE'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 font-medium">Licensor / Copyright Holder:</span>
                <p className="font-semibold text-slate-800">
                  {license?.licensor || resource.publisher || 'The Great Garden School'}
                </p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">License Reference Number:</span>
                <p className="font-mono text-slate-700 font-semibold">
                  {license?.licenseRefNumber || 'LIC-INTERNAL-2026'}
                </p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Validity Period:</span>
                <p className="font-semibold text-slate-800">
                  {license?.startDate} — {license?.endDate || 'Perpetual'}
                </p>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Permissions Governed:</span>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={license?.allowDownload ? 'emerald' : 'slate'} size="xs">
                    {license?.allowDownload ? 'Download Allowed' : 'Download Restricted'}
                  </Badge>
                  <Badge variant={license?.allowPrint ? 'emerald' : 'slate'} size="xs">
                    {license?.allowPrint ? 'Print Allowed' : 'Print Restricted'}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Cryptographic Asset Integrity & Storage Details */}
          {resource.primaryAsset && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-600" />
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  File Asset Verification & Integrity
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400">File Name:</span>
                  <p className="font-mono text-slate-700 truncate">
                    {resource.primaryAsset.originalFileName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">File Size:</span>
                  <p className="font-mono text-slate-700">
                    {(resource.primaryAsset.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400">Cryptographic SHA-256 Checksum:</span>
                  <p className="font-mono text-[11px] text-slate-700 bg-white p-1.5 rounded border border-slate-200 break-all select-all">
                    {resource.primaryAsset.checksumSha256}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Physical Counterpart Link */}
          {resource.linkedBookId && (
            <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-indigo-900">
                <Link2 className="w-4 h-4 text-indigo-600" />
                <span>
                  Physical counterpart exists in Central Library accession catalog (ID: {resource.linkedBookId}).
                </span>
              </div>
              <Badge variant="indigo" size="xs">
                Hybrid Item
              </Badge>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>

          <div className="flex items-center gap-2">
            {policy?.allowDownload && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                className="gap-1.5 text-slate-700"
              >
                <Download className="w-4 h-4" />
                <span>Download Asset</span>
              </Button>
            )}

            <Button
              variant="emerald"
              size="sm"
              disabled={isLicenseExpired}
              onClick={() => {
                onClose();
                onOpenReader(resource);
              }}
              className="gap-1.5 font-bold shadow-xs"
            >
              <BookOpen className="w-4 h-4" />
              <span>Launch Reader</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

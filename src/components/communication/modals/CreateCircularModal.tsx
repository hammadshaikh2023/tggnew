import React, { useState } from 'react';
import {
  X,
  FileCheck2,
  Calendar,
  Users,
  Building,
  AlertTriangle,
  FileText,
  Clock,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import {
  SchoolCircular,
  AudienceScopeType,
} from '../../../types/communication';
import { RoleType, UserSession } from '../../../types/auth';
import { audienceResolutionService } from '../../../services/communication/audienceResolutionService';
import { circularService } from '../../../services/communication/circularService';

interface CreateCircularModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onCreated: (circular: SchoolCircular) => void;
}

export const CreateCircularModal: React.FC<CreateCircularModalProps> = ({
  isOpen,
  onClose,
  session,
  onCreated,
}) => {
  const currentYear = new Date().getFullYear();
  const [referenceCode, setReferenceCode] = useState(`TGG/CIR/${currentYear}/ACAD-${Math.floor(100 + Math.random() * 900)}`);
  const [subject, setSubject] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [issuerName, setIssuerName] = useState(session.name);
  const [issuerTitle, setIssuerTitle] = useState(
    session.role === 'principal'
      ? 'Principal & Chief Academic Officer'
      : session.role === 'school_admin'
      ? 'Director of School Administration'
      : 'Head of Academic Affairs'
  );
  const [campusId, setCampusId] = useState<'all' | 'campus_tgg_main' | 'campus_tgg_north'>('all');
  const [targetRoles, setTargetRoles] = useState<RoleType[]>(['parent', 'student', 'teacher']);
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(true);
  const [acknowledgementDeadline, setAcknowledgementDeadline] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [enableUrdu, setEnableUrdu] = useState(false);
  const [urduSubject, setUrduSubject] = useState('');
  const [urduBody, setUrduBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const audienceRule = {
    scopeType: (campusId === 'all' ? 'ALL_ORGANIZATION' : 'CAMPUS') as AudienceScopeType,
    campusId: campusId === 'all' ? undefined : campusId,
    campusName: campusId === 'campus_tgg_main' ? 'Main Campus' : campusId === 'campus_tgg_north' ? 'North Campus' : 'All Campuses',
    targetRoles,
  };

  const estimatedRecipients = audienceResolutionService.resolveRecipients(
    session.organizationId,
    audienceRule
  );

  const toggleRole = (role: RoleType) => {
    if (targetRoles.includes(role)) {
      if (targetRoles.length > 1) {
        setTargetRoles(targetRoles.filter((r) => r !== role));
      }
    } else {
      setTargetRoles([...targetRoles, role]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setError('Please provide a subject for the circular.');
      return;
    }
    if (!body.trim()) {
      setError('Please enter the circular text body.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const multilingualVariants = enableUrdu && urduSubject
        ? [
            {
              language: 'ur' as const,
              languageName: 'Urdu',
              title: urduSubject,
              body: urduBody || body,
              reviewStatus: 'APPROVED' as const,
              reviewedBy: issuerName,
            },
          ]
        : [];

      const canDirectPublish = session.role === 'principal' || session.role === 'school_admin';
      const initialStatus = publishImmediately && canDirectPublish ? 'PUBLISHED' : 'DRAFT';
      const initialApproval = canDirectPublish ? 'APPROVED' : 'SUBMITTED';

      const newCircular = circularService.createCircular(
        {
          referenceCode,
          organizationId: session.organizationId,
          campusId,
          campusName: campusId === 'campus_tgg_main' ? 'Main Campus' : campusId === 'campus_tgg_north' ? 'North Campus' : 'All Campuses',
          subject,
          summary: summary || subject,
          body,
          effectiveDate,
          issueDate,
          issuerName,
          issuerTitle,
          approvalStatus: initialApproval,
          approvedBy: canDirectPublish ? session.name : undefined,
          approvedAt: canDirectPublish ? new Date().toISOString() : undefined,
          audienceRule,
          attachments: [],
          requiresAcknowledgement,
          acknowledgementDeadline: requiresAcknowledgement && acknowledgementDeadline ? `${acknowledgementDeadline}T23:59:59Z` : undefined,
          status: initialStatus,
          multilingualVariants,
        },
        session
      );

      // If directly published, dispatch
      if (initialStatus === 'PUBLISHED') {
        circularService.publishCircular(newCircular.id, session);
      }

      onCreated(newCircular);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create circular');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Issue Institutional Circular</h2>
              <p className="text-xs text-slate-500">
                Official regulatory and policy communication with mandatory acknowledgement slips
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Reference Code & Subject */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Official Reference Code *</label>
              <input
                type="text"
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-purple-50/50 border border-purple-200 text-purple-900 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                required
              />
              <span className="text-[10px] text-slate-400">Institutional archival reference</span>
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-slate-700">Circular Subject / Title *</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Revised Academic Assessment Policy & Laboratory Code of Conduct"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* Signatory Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Authorized Signatory Name *</label>
              <input
                type="text"
                value={issuerName}
                onChange={(e) => setIssuerName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Signatory Official Title *</label>
              <input
                type="text"
                value={issuerTitle}
                onChange={(e) => setIssuerTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white"
                required
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Issue Date *</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Effective Date *</label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Campus Jurisdiction</label>
              <select
                value={campusId}
                onChange={(e) => setCampusId(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white"
              >
                <option value="all">All Campuses (Institutional)</option>
                <option value="campus_tgg_main">Main Campus Only</option>
                <option value="campus_tgg_north">North Campus Only</option>
              </select>
            </div>
          </div>

          {/* Body Content */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Circular Directive & Text Body *</label>
            <textarea
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="State the regulatory directives, rationale, compliance deadlines, and operational guidelines..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-hidden font-serif"
              required
            />
          </div>

          {/* Audience & Acknowledgement Controls */}
          <div className="p-4 bg-purple-50/40 rounded-xl border border-purple-100 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-900 uppercase tracking-wider">
                Audience & Mandatory Acknowledgement Slip
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-semibold">
                Targeted Recipients: {estimatedRecipients.length}
              </span>
            </div>

            {/* Role Pills */}
            <div className="flex flex-wrap gap-2">
              {(['parent', 'student', 'teacher', 'school_admin'] as RoleType[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors border ${
                    targetRoles.includes(role)
                      ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {role === 'parent' && 'Parents / Guardians'}
                  {role === 'student' && 'Students'}
                  {role === 'teacher' && 'Teachers & Faculty'}
                  {role === 'school_admin' && 'School Administration'}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiresAcknowledgement}
                  onChange={(e) => setRequiresAcknowledgement(e.target.checked)}
                  className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
                />
                <span className="text-xs font-semibold text-purple-950">
                  Enforce Mandatory Digital Return Slip / Acknowledgement
                </span>
              </label>

              {requiresAcknowledgement && (
                <div className="flex items-center space-x-2 text-xs text-purple-900">
                  <Clock className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Return By:</span>
                  <input
                    type="date"
                    value={acknowledgementDeadline}
                    onChange={(e) => setAcknowledgementDeadline(e.target.value)}
                    className="px-2 py-1 text-xs border border-purple-300 rounded bg-white"
                    required={requiresAcknowledgement}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Multilingual Variant */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={enableUrdu}
                onChange={(e) => setEnableUrdu(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
              <Globe className="w-4 h-4 text-slate-600" />
              <span className="text-xs font-semibold text-slate-800">
                Attach Urdu Official Circular Translation (اردو ترجمہ سرکلر)
              </span>
            </label>
            {enableUrdu && (
              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={urduSubject}
                  onChange={(e) => setUrduSubject(e.target.value)}
                  placeholder="سرکلر کا عنوان (اردو)"
                  dir="rtl"
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-right"
                />
                <textarea
                  rows={2}
                  value={urduBody}
                  onChange={(e) => setUrduBody(e.target.value)}
                  placeholder="سرکلر کے احکامات اور ہدایات (اردو)"
                  dir="rtl"
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-right"
                />
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                setPublishImmediately(false);
                handleSubmit({ preventDefault: () => {} } as any);
              }}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Save as Draft Circular
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-700 shadow-xs flex items-center space-x-1.5 transition-colors disabled:opacity-50"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {session.role === 'principal' || session.role === 'school_admin'
                  ? 'Sign & Publish Circular'
                  : 'Submit for Directorate Approval'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

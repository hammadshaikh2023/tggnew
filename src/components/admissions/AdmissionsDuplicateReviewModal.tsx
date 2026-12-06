import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  UserCheck,
  Building,
  Calendar,
  Phone,
  Mail,
  X,
} from 'lucide-react';
import {
  Applicant,
  DuplicateCheckResult,
} from '../../types/admissions';
import { admissionDuplicateService } from '../../services/admissions/admissionDuplicateService';
import { UserSession } from '../../types/auth';

interface AdmissionsDuplicateReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: DuplicateCheckResult | null;
  existingApplicants: Applicant[];
  session: UserSession | null;
  onResolved?: () => void;
}

export const AdmissionsDuplicateReviewModal: React.FC<AdmissionsDuplicateReviewModalProps> = ({
  isOpen,
  onClose,
  result,
  existingApplicants,
  session,
  onResolved,
}) => {
  const [resolutionNote, setResolutionNote] = useState('');
  const [selectedAction, setSelectedAction] = useState<'CONFIRMED_SEPARATE_PERSON' | 'LINKED_EXISTING_APPLICANT'>('CONFIRMED_SEPARATE_PERSON');
  const [targetApplicantId, setTargetApplicantId] = useState<string>('');

  if (!isOpen || !result) return null;

  const handleResolve = () => {
    if (!result.candidateApplicantId && selectedAction === 'CONFIRMED_SEPARATE_PERSON') {
      // If evaluating prospect or new draft
      onClose();
      return;
    }

    if (result.candidateApplicantId) {
      admissionDuplicateService.recordResolution(
        {
          organizationId: session?.organizationId || 'org_the_great_garden',
          applicantId: result.candidateApplicantId,
          action: selectedAction,
          targetExistingApplicantId: selectedAction === 'LINKED_EXISTING_APPLICANT' ? targetApplicantId : undefined,
          resolutionNotes: resolutionNote || 'Staff reviewed and confirmed resolution in compliance with admissions policy.',
          resolvedByUserId: session?.userId || 'staff_01',
          resolvedByUserName: session?.fullName || 'Admissions Officer',
        },
        session
      );
    }

    if (onResolved) onResolved();
    onClose();
  };

  const getConfidenceBadge = (confidence: string) => {
    switch (confidence) {
      case 'EXACT_MATCH':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            Exact Match Detected
          </span>
        );
      case 'LIKELY_MATCH':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Likely Duplicate Candidate
          </span>
        );
      case 'POSSIBLE_MATCH':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-700 border border-blue-200">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            Possible Similar Record
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            No Duplicates Found
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold text-slate-900">
                Admissions Duplicate Detection Engine
              </h3>
              {getConfidenceBadge(result.confidence)}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Candidate: <span className="font-semibold text-slate-800">{result.candidateName}</span> — Audited against canonical applicant and guardian repository.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {result.matches.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-semibold text-slate-900">Clean Record</h4>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
                No matching names, dates of birth, or guardian phone/email records found in the database. Safe to proceed with intake.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Review Requirement Notice</p>
                  <p className="mt-0.5 text-amber-700">
                    To maintain strict data integrity, please verify whether the candidate is an existing student/applicant or a new distinct family member. Destructive automated merging is disabled by default.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Potential Matches ({result.matches.length})
                </h4>
                {result.matches.map((m, idx) => {
                  const fullMatchApplicant = existingApplicants.find((a) => a.id === m.matchedApplicantId);
                  return (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-4 bg-white hover:border-slate-300 transition shadow-xs"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">
                              {m.matchedApplicantName}
                            </span>
                            <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-mono">
                              {m.matchedApplicantNumber}
                            </span>
                            {getConfidenceBadge(m.confidence)}
                          </div>
                          <div className="flex flex-wrap items-center gap-y-1 gap-x-4 mt-2 text-xs text-slate-600">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              DOB: {m.matchedDateOfBirth}
                            </span>
                            <span className="flex items-center gap-1">
                              <Building className="w-3.5 h-3.5 text-slate-400" />
                              Campus: {m.matchedCampusName}
                            </span>
                            {m.guardianPhoneMatch && (
                              <span className="flex items-center gap-1 font-medium text-slate-700">
                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                Guardian Phone: {m.guardianPhoneMatch}
                              </span>
                            )}
                            {m.guardianEmailMatch && (
                              <span className="flex items-center gap-1 font-medium text-slate-700">
                                <Mail className="w-3.5 h-3.5 text-slate-400" />
                                Guardian Email: {m.guardianEmailMatch}
                              </span>
                            )}
                          </div>
                        </div>

                        {fullMatchApplicant && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAction('LINKED_EXISTING_APPLICANT');
                              setTargetApplicantId(fullMatchApplicant.id);
                            }}
                            className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition"
                          >
                            Select as Target
                          </button>
                        )}
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                        {m.matchReasons.map((r, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2 py-0.5 rounded-md text-[11px] bg-slate-100 text-slate-700 font-medium"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Resolution Form */}
              <div className="border-t border-slate-200 pt-5 space-y-4">
                <h4 className="text-sm font-bold text-slate-900">
                  Staff Resolution & Audit Sign-off
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                      selectedAction === 'CONFIRMED_SEPARATE_PERSON'
                        ? 'border-emerald-500 bg-emerald-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="dupAction"
                      checked={selectedAction === 'CONFIRMED_SEPARATE_PERSON'}
                      onChange={() => setSelectedAction('CONFIRMED_SEPARATE_PERSON')}
                      className="mt-1 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        Confirm as Separate Distinct Person
                      </span>
                      <span className="text-xs text-slate-500">
                        Candidate has been verified by phone/interview as an independent individual (e.g. twin, common name).
                      </span>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                      selectedAction === 'LINKED_EXISTING_APPLICANT'
                        ? 'border-blue-500 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="dupAction"
                      checked={selectedAction === 'LINKED_EXISTING_APPLICANT'}
                      onChange={() => setSelectedAction('LINKED_EXISTING_APPLICANT')}
                      className="mt-1 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        Link to Existing Applicant
                      </span>
                      <span className="text-xs text-slate-500">
                        Attach this inquiry/application to the existing verified applicant profile without generating duplicate records.
                      </span>
                    </div>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Audit Resolution Notes (Mandatory for Compliance)
                  </label>
                  <textarea
                    rows={2}
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder="Document identity verification step (e.g. Verified parent national ID via phone, candidate is younger sibling of same household)..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            All duplicate resolutions are logged into the immutable audit trail.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            {result.matches.length > 0 && (
              <button
                type="button"
                onClick={handleResolve}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                Record Resolution
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

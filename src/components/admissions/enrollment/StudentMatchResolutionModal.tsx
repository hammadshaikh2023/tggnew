/**
 * The Great Garden School OS - Student Identity Match & Duplicate Resolution Modal
 * Provides side-by-side comparison between applicant details and potential existing student matches.
 */

import React, { useState, useEffect } from 'react';
import {
  Applicant,
  StudentMatchCandidate,
  IdentityResolutionAction,
} from '../../../types/admissions';
import { studentIdentityResolutionService } from '../../../services/admissions/studentIdentityResolutionService';
import { useAuth } from '../../../context/AuthContext';
import {
  Users,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  UserCheck,
  UserPlus,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';

interface StudentMatchResolutionModalProps {
  applicant: Applicant;
  applicationId: string;
  isOpen: boolean;
  onClose: () => void;
  onResolved: () => void;
}

export const StudentMatchResolutionModal: React.FC<StudentMatchResolutionModalProps> = ({
  applicant,
  applicationId,
  isOpen,
  onClose,
  onResolved,
}) => {
  const { session } = useAuth();
  const [candidates, setCandidates] = useState<StudentMatchCandidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<StudentMatchCandidate | null>(null);
  const [resolutionAction, setResolutionAction] = useState<IdentityResolutionAction>('CONFIRM_NEW_STUDENT');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && applicant) {
      const matches = studentIdentityResolutionService.findPotentialMatches(applicant);
      setCandidates(matches);

      const existingResolution = studentIdentityResolutionService.getResolution(applicationId);
      if (existingResolution) {
        setResolutionAction(existingResolution.action);
        setNotes(existingResolution.resolutionNotes || '');
        if (existingResolution.matchedStudentId) {
          const matched = matches.find((m) => m.studentId === existingResolution.matchedStudentId);
          if (matched) setSelectedCandidate(matched);
        }
      } else if (matches.length > 0) {
        setSelectedCandidate(matches[0]);
        if (matches[0].confidence === 'EXACT_MATCH' || matches[0].confidence === 'LIKELY_MATCH') {
          setResolutionAction('CONFIRM_MATCH');
        } else {
          setResolutionAction('CONFIRM_NEW_STUDENT');
        }
      } else {
        setResolutionAction('CONFIRM_NEW_STUDENT');
      }
    }
  }, [isOpen, applicant, applicationId]);

  if (!isOpen) return null;

  const handleSaveResolution = () => {
    setIsSubmitting(true);
    try {
      studentIdentityResolutionService.recordResolution(
        applicationId,
        applicant.id,
        resolutionAction,
        resolutionAction === 'CONFIRM_MATCH' ? selectedCandidate?.studentId : undefined,
        notes,
        session
      );
      onResolved();
      onClose();
    } catch (err) {
      alert(`Error saving student resolution: ${(err as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 to-teal-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <Users className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Student Identity & Duplicate Review</h2>
              <p className="text-xs text-emerald-200">
                Authoritative check against existing school student records to prevent duplicate identities
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-gray-700">
          {/* Top Banner Alert */}
          {candidates.length > 0 ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-amber-900">
                  {candidates.length} Potential Existing Student Record(s) Detected
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Review matched fields carefully. If this applicant was previously enrolled at The Great Garden School,
                  confirm the match to retain academic history. Otherwise, explicitly confirm as a new student.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-emerald-900">No Conflicting Student Records Found</p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  No matching names, dates of birth, or guardian phone numbers were found in active or past student rosters.
                </p>
              </div>
            </div>
          )}

          {/* Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Applicant Information */}
            <div className="border border-emerald-200 rounded-xl p-4 bg-emerald-50/40">
              <div className="flex items-center justify-between border-b border-emerald-200 pb-2 mb-3">
                <span className="font-semibold text-emerald-900 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-emerald-700" />
                  Intake Applicant
                </span>
                <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-mono font-medium">
                  {applicant.applicantNumber}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-gray-500 block">Full Legal Name:</span>
                  <span className="font-semibold text-gray-900 text-sm">{applicant.fullName}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-gray-500 block">Date of Birth:</span>
                    <span className="font-medium text-gray-900">{applicant.dateOfBirth?.split('T')[0] || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Gender:</span>
                    <span className="font-medium text-gray-900">{applicant.gender || 'N/A'}</span>
                  </div>
                </div>
                <div>
                  <span className="text-gray-500 block">Primary Guardian:</span>
                  <span className="font-medium text-gray-900">
                    {applicant.primaryGuardianName} ({applicant.primaryGuardianRelationship || 'Guardian'})
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Guardian Phone:</span>
                  <span className="font-medium text-gray-900">{applicant.primaryGuardianPhone || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Prior School:</span>
                  <span className="font-medium text-gray-900">{applicant.previousSchool || 'None specified'}</span>
                </div>
              </div>
            </div>

            {/* Right: Selected Candidate Record */}
            <div className="border border-gray-200 rounded-xl p-4 bg-gray-50">
              <div className="flex items-center justify-between border-b border-gray-200 pb-2 mb-3">
                <span className="font-semibold text-gray-900 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  Authoritative Student Record
                </span>
                {selectedCandidate && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      selectedCandidate.confidence === 'EXACT_MATCH'
                        ? 'bg-rose-100 text-rose-800'
                        : selectedCandidate.confidence === 'LIKELY_MATCH'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {selectedCandidate.confidence.replace('_', ' ')} ({selectedCandidate.score}%)
                  </span>
                )}
              </div>

              {selectedCandidate ? (
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-gray-500 block">Student Name:</span>
                    <span className="font-semibold text-gray-900 text-sm">{selectedCandidate.studentName}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-gray-500 block">Admission Number:</span>
                      <span className="font-mono font-medium text-blue-700">{selectedCandidate.admissionNumber}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Current Grade:</span>
                      <span className="font-medium text-gray-900">{selectedCandidate.currentGrade}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-gray-500 block">DOB on Record:</span>
                      <span className="font-medium text-gray-900">{selectedCandidate.dob}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Campus:</span>
                      <span className="font-medium text-gray-900">{selectedCandidate.campusName}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Matched Attributes:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedCandidate.matchedFields.map((f, i) => (
                        <span key={i} className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md text-[11px] font-medium">
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-40 flex flex-col items-center justify-center text-gray-400">
                  <UserPlus className="w-8 h-8 mb-2 opacity-40" />
                  <p className="text-xs">No matching record selected.</p>
                </div>
              )}
            </div>
          </div>

          {/* Multiple Candidates List if > 1 */}
          {candidates.length > 1 && (
            <div>
              <p className="text-xs font-semibold text-gray-700 mb-2">Multiple Matches Found. Select candidate to inspect:</p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {candidates.map((c) => (
                  <div
                    key={c.studentId}
                    onClick={() => setSelectedCandidate(c)}
                    className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition ${
                      selectedCandidate?.studentId === c.studentId
                        ? 'border-emerald-500 bg-emerald-50/60 font-medium'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-gray-900">{c.studentName}</span>
                      <span className="text-gray-500 font-mono">({c.admissionNumber})</span>
                      <span className="text-gray-500">• {c.currentGrade}</span>
                    </div>
                    <span className="text-xs font-semibold text-gray-600">
                      Score: {c.score}% ({c.confidence})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Resolution Decisions */}
          <div className="border-t border-gray-200 pt-4 space-y-3">
            <h3 className="font-semibold text-gray-900 text-sm">Resolution Decision</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label
                className={`p-3 rounded-xl border cursor-pointer flex flex-col transition ${
                  resolutionAction === 'CONFIRM_NEW_STUDENT'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="studentAction"
                    value="CONFIRM_NEW_STUDENT"
                    checked={resolutionAction === 'CONFIRM_NEW_STUDENT'}
                    onChange={() => setResolutionAction('CONFIRM_NEW_STUDENT')}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="font-bold text-xs">Confirm as New Student</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1 pl-5">
                  Generate new Student Admission Number and fresh profile.
                </p>
              </label>

              <label
                className={`p-3 rounded-xl border cursor-pointer flex flex-col transition ${
                  resolutionAction === 'CONFIRM_MATCH'
                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                    : 'border-gray-200 hover:bg-gray-50'
                } ${!selectedCandidate ? 'opacity-50 pointer-events-none' : ''}`}
              >
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="studentAction"
                    value="CONFIRM_MATCH"
                    checked={resolutionAction === 'CONFIRM_MATCH'}
                    disabled={!selectedCandidate}
                    onChange={() => setResolutionAction('CONFIRM_MATCH')}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-bold text-xs">Link Existing Student</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1 pl-5">
                  Re-enroll or reactivate candidate {selectedCandidate?.admissionNumber}.
                </p>
              </label>

              <label
                className={`p-3 rounded-xl border cursor-pointer flex flex-col transition ${
                  resolutionAction === 'FLAG_FOR_REVIEW'
                    ? 'border-rose-500 bg-rose-50 text-rose-900'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="studentAction"
                    value="FLAG_FOR_REVIEW"
                    checked={resolutionAction === 'FLAG_FOR_REVIEW'}
                    onChange={() => setResolutionAction('FLAG_FOR_REVIEW')}
                    className="text-rose-600 focus:ring-rose-500"
                  />
                  <span className="font-bold text-xs">Flag for Investigation</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1 pl-5">
                  Block conversion pending registrar verification.
                </p>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Resolution Notes & Justification (Recorded to Audit Trail)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Verified with parents that candidate is a first-time applicant; no duplicate history."
                rows={2}
                className="w-full text-xs p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-100 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveResolution}
            disabled={isSubmitting}
            className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center space-x-1.5"
          >
            <UserCheck className="w-4 h-4" />
            <span>Save & Confirm Identity Resolution</span>
          </button>
        </div>
      </div>
    </div>
  );
};

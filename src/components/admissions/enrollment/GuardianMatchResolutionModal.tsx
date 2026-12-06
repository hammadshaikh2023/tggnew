/**
 * The Great Garden School OS - Guardian Identity Resolution Modal
 * Resolves applicant guardian identities against parentService to consolidate households and prevent duplicate accounts.
 */

import React, { useState, useEffect } from 'react';
import {
  Applicant,
  GuardianMatchCandidate,
  GuardianResolutionAction,
} from '../../../types/admissions';
import { guardianIdentityResolutionService } from '../../../services/admissions/guardianIdentityResolutionService';
import { useAuth } from '../../../context/AuthContext';
import {
  Users2,
  AlertTriangle,
  CheckCircle2,
  UserCheck,
  UserPlus,
  Home,
} from 'lucide-react';

interface GuardianMatchResolutionModalProps {
  applicant: Applicant;
  applicationId: string;
  guardianIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  onResolved: () => void;
}

export const GuardianMatchResolutionModal: React.FC<GuardianMatchResolutionModalProps> = ({
  applicant,
  applicationId,
  guardianIndex = 0,
  isOpen,
  onClose,
  onResolved,
}) => {
  const { session } = useAuth();
  const [candidates, setCandidates] = useState<GuardianMatchCandidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<GuardianMatchCandidate | null>(null);
  const [resolutionAction, setResolutionAction] = useState<GuardianResolutionAction>('CREATE_NEW');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && applicant) {
      const gName = applicant.primaryGuardianName || '';
      const gEmail = applicant.primaryGuardianEmail;
      const gPhone = applicant.primaryGuardianPhone;

      const matches = guardianIdentityResolutionService.findPotentialGuardianMatches(
        gName,
        gEmail,
        gPhone
      );
      setCandidates(matches);

      const existingRes = guardianIdentityResolutionService.getResolution(applicationId, guardianIndex);
      if (existingRes) {
        setResolutionAction(existingRes.action);
        setNotes(existingRes.resolutionNotes || '');
        if (existingRes.matchedGuardianId) {
          const matched = matches.find((m) => m.guardianId === existingRes.matchedGuardianId);
          if (matched) setSelectedCandidate(matched);
        }
      } else if (matches.length > 0) {
        setSelectedCandidate(matches[0]);
        if (matches[0].confidence === 'EXACT_MATCH' || matches[0].confidence === 'LIKELY_MATCH') {
          setResolutionAction('MATCH_EXISTING');
        } else {
          setResolutionAction('CREATE_NEW');
        }
      } else {
        setResolutionAction('CREATE_NEW');
      }
    }
  }, [isOpen, applicant, applicationId, guardianIndex]);

  if (!isOpen) return null;

  const handleSaveResolution = () => {
    setIsSubmitting(true);
    try {
      guardianIdentityResolutionService.recordResolution(
        applicationId,
        applicant.id,
        guardianIndex,
        resolutionAction,
        resolutionAction === 'MATCH_EXISTING' ? selectedCandidate?.guardianId : undefined,
        notes,
        session
      );
      onResolved();
      onClose();
    } catch (err) {
      alert(`Error saving guardian resolution: ${(err as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-800 to-indigo-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <Users2 className="w-6 h-6 text-blue-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Guardian & Household Resolution</h2>
              <p className="text-xs text-blue-200">
                Consolidate sibling households or create verified parent profiles
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-gray-700">
          {candidates.length > 0 ? (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start space-x-3">
              <Home className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-blue-900">
                  {candidates.length} Existing Parent Profile(s) Found in Database
                </p>
                <p className="text-xs text-blue-800 mt-0.5">
                  Matching on phone/email allows connecting this applicant into an existing household without creating
                  confusing duplicate parent accounts.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-emerald-900">No Existing Parent Profile Conflict</p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  This guardian will be provisioned as a new Parent Profile upon student conversion.
                </p>
              </div>
            </div>
          )}

          {/* Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Applicant Guardian */}
            <div className="border border-blue-200 rounded-xl p-4 bg-blue-50/40">
              <div className="flex items-center justify-between border-b border-blue-200 pb-2 mb-3">
                <span className="font-semibold text-blue-900 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-blue-700" />
                  Applicant Guardian
                </span>
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-medium">
                  {applicant.primaryGuardianRelationship || 'Guardian'}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-gray-500 block">Full Name:</span>
                  <span className="font-semibold text-gray-900 text-sm">{applicant.primaryGuardianName}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Email Address:</span>
                  <span className="font-medium text-gray-900">{applicant.primaryGuardianEmail || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Phone:</span>
                  <span className="font-medium text-gray-900">{applicant.primaryGuardianPhone || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Residential Address:</span>
                  <span className="font-medium text-gray-900">{applicant.address || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Right: Existing Parent */}
            <div className="border border-gray-200 rounded-xl p-4 bg-gray-50">
              <div className="flex items-center justify-between border-b border-gray-200 pb-2 mb-3">
                <span className="font-semibold text-gray-900 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  Existing System Parent Profile
                </span>
                {selectedCandidate && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      selectedCandidate.confidence === 'EXACT_MATCH'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-indigo-100 text-indigo-800'
                    }`}
                  >
                    Match: {selectedCandidate.score}%
                  </span>
                )}
              </div>

              {selectedCandidate ? (
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-gray-500 block">Parent Name:</span>
                    <span className="font-semibold text-gray-900 text-sm">{selectedCandidate.fullName}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-gray-500 block">Email:</span>
                      <span className="font-medium text-gray-900">{selectedCandidate.email}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Phone:</span>
                      <span className="font-medium text-gray-900">{selectedCandidate.phone}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Existing Children in School ({selectedCandidate.existingChildCount}):</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedCandidate.existingChildrenNames && selectedCandidate.existingChildrenNames.length > 0 ? (
                        selectedCandidate.existingChildrenNames.map((name, i) => (
                          <span key={i} className="bg-blue-100 text-blue-900 px-2 py-0.5 rounded text-[11px] font-medium">
                            {name}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-400 italic">None currently enrolled</span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-40 flex flex-col items-center justify-center text-gray-400">
                  <Home className="w-8 h-8 mb-2 opacity-40" />
                  <p className="text-xs">No existing parent selected.</p>
                </div>
              )}
            </div>
          </div>

          {/* Action options */}
          <div className="border-t border-gray-200 pt-4 space-y-3">
            <h3 className="font-semibold text-gray-900 text-sm">Resolution Action</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label
                className={`p-3 rounded-xl border cursor-pointer flex flex-col transition ${
                  resolutionAction === 'CREATE_NEW'
                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="guardianAction"
                    value="CREATE_NEW"
                    checked={resolutionAction === 'CREATE_NEW'}
                    onChange={() => setResolutionAction('CREATE_NEW')}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-bold text-xs">Create New Parent Profile</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1 pl-5">
                  Generate distinct parent account for this household.
                </p>
              </label>

              <label
                className={`p-3 rounded-xl border cursor-pointer flex flex-col transition ${
                  resolutionAction === 'MATCH_EXISTING'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                    : 'border-gray-200 hover:bg-gray-50'
                } ${!selectedCandidate ? 'opacity-50 pointer-events-none' : ''}`}
              >
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="guardianAction"
                    value="MATCH_EXISTING"
                    checked={resolutionAction === 'MATCH_EXISTING'}
                    disabled={!selectedCandidate}
                    onChange={() => setResolutionAction('MATCH_EXISTING')}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-bold text-xs">Link to Existing Parent</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1 pl-5">
                  Connect new student to {selectedCandidate?.fullName}'s family dashboard.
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
                    name="guardianAction"
                    value="FLAG_FOR_REVIEW"
                    checked={resolutionAction === 'FLAG_FOR_REVIEW'}
                    onChange={() => setResolutionAction('FLAG_FOR_REVIEW')}
                    className="text-rose-600 focus:ring-rose-500"
                  />
                  <span className="font-bold text-xs">Flag for Review</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1 pl-5">
                  Require manual registrar phone check.
                </p>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Resolution Notes (Logged to Audit Repository)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Confirmed mother is registered parent with older sibling in Grade 4."
                rows={2}
                className="w-full text-xs p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
            className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center space-x-1.5"
          >
            <UserCheck className="w-4 h-4" />
            <span>Confirm Guardian Linkage</span>
          </button>
        </div>
      </div>
    </div>
  );
};

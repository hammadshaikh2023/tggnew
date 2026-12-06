import React, { useState } from 'react';
import { X, UserPlus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AdmissionSource, ProspectStatus } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { prospectService } from '../../services/admissions/prospectService';
import { admissionDuplicateService } from '../../services/admissions/admissionDuplicateService';
import { applicantService } from '../../services/admissions/applicantService';

interface NewProspectModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onCreated: () => void;
}

export const NewProspectModal: React.FC<NewProspectModalProps> = ({
  isOpen,
  onClose,
  session,
  onCreated,
}) => {
  const [childFirstName, setChildFirstName] = useState('');
  const [childLastName, setChildLastName] = useState('');
  const [childDob, setChildDob] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [source, setSource] = useState<AdmissionSource>('WEBSITE');
  const [sourceDetails, setSourceDetails] = useState('');
  const [campusId, setCampusId] = useState(session?.campusId || 'campus_tgg_main');
  const [gradeInterest, setGradeInterest] = useState('grade_1');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  // Real-time duplicate check against existing applicants
  const allApplicants = applicantService.getApplicants({ organizationId: session?.organizationId || 'org_the_great_garden' });
  const dupCheck = childFirstName && childLastName
    ? admissionDuplicateService.evaluateCandidate(
        {
          firstName: childFirstName,
          lastName: childLastName,
          dateOfBirth: childDob,
          guardianPhone: parentPhone,
          guardianEmail: parentEmail,
        },
        allApplicants
      )
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!childFirstName || !childLastName || !parentName || !parentPhone) {
      alert('Please fill out all mandatory fields (Child Name, Parent Name, Parent Phone).');
      return;
    }

    const campusNames: Record<string, string> = {
      campus_tgg_main: 'Main Campus',
      campus_tgg_north: 'North Campus (STEM)',
      campus_tgg_south: 'South Campus (Arts)',
    };

    const gradeNames: Record<string, string> = {
      grade_kg: 'Kindergarten',
      grade_1: 'Grade 1',
      grade_6: 'Grade 6',
      grade_9: 'Grade 9',
    };

    prospectService.createProspect(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId,
        campusName: campusNames[campusId] || 'Main Campus',
        admissionCycleId: 'cycle_2027_28',
        childFirstName: childFirstName.trim(),
        childLastName: childLastName.trim(),
        childDateOfBirth: childDob || undefined,
        parentName: parentName.trim(),
        parentPhone: parentPhone.trim(),
        parentEmail: parentEmail.trim(),
        source,
        sourceDetails: sourceDetails.trim() || undefined,
        campusInterestId: campusId,
        gradeInterestId: gradeInterest,
        gradeInterestName: gradeNames[gradeInterest] || 'Grade 1',
        inquiryDate: new Date().toISOString().split('T')[0],
        notes: notes.trim() || undefined,
        status: 'NEW',
        assignedUserId: session?.userId || 'user_adm_01',
        assignedUserName: session?.fullName || 'Sarah Jenkins (Admissions Director)',
      },
      session
    );

    onCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Log New Admissions Inquiry</h3>
              <p className="text-xs text-slate-500">Capture early lead, campus tour inquiry, or prospect intake.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-200 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          {dupCheck && dupCheck.confidence !== 'NO_MATCH' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Duplicate Match Warning ({dupCheck.confidence})</p>
                <p className="text-[11px] text-amber-700 mt-0.5">
                  A potential match exists for "{dupCheck.matches[0]?.matchedApplicantName}" ({dupCheck.matches[0]?.matchedApplicantNumber}). You may proceed to log inquiry or link to existing profile.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Child First Name *</label>
              <input
                type="text"
                required
                value={childFirstName}
                onChange={(e) => setChildFirstName(e.target.value)}
                placeholder="e.g. Leo"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Child Last Name *</label>
              <input
                type="text"
                required
                value={childLastName}
                onChange={(e) => setChildLastName(e.target.value)}
                placeholder="e.g. Sterling"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Child Date of Birth</label>
              <input
                type="date"
                value={childDob}
                onChange={(e) => setChildDob(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Grade of Interest</label>
              <select
                value={gradeInterest}
                onChange={(e) => setGradeInterest(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="grade_kg">Kindergarten</option>
                <option value="grade_1">Grade 1</option>
                <option value="grade_6">Grade 6 (Middle School)</option>
                <option value="grade_9">Grade 9 (High School)</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Parent / Guardian Contact</h4>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Parent Full Name *</label>
              <input
                type="text"
                required
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="e.g. Jonathan Sterling"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parent Phone *</label>
                <input
                  type="tel"
                  required
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parent Email</label>
                <input
                  type="email"
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Acquisition Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as AdmissionSource)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="WEBSITE">Website & Tour Form</option>
                <option value="WALK_IN">Walk-In Inquiry</option>
                <option value="PHONE">Phone Inquiry</option>
                <option value="EMAIL">Email Inquiry</option>
                <option value="REFERRAL">Family Referral</option>
                <option value="SCHOOL_EVENT">Open House / Fair</option>
                <option value="EXISTING_FAMILY">Existing Sibling Family</option>
                <option value="OTHER">Other Channel</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Campus</label>
              <select
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="campus_tgg_main">Main Campus</option>
                <option value="campus_tgg_north">North Campus (STEM)</option>
                <option value="campus_tgg_south">South Campus (Arts)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Inquiry Details & Staff Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Family interested in science lab curriculum and school bus transportation..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition"
            >
              Save Prospect Inquiry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

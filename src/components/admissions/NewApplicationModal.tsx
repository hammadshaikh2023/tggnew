import React, { useState } from 'react';
import { X, FileText, AlertTriangle, CheckCircle2, ShieldCheck, UserCheck } from 'lucide-react';
import { AdmissionPriorityCategory, AdmissionSource, Gender, GuardianRelationship } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { applicantService } from '../../services/admissions/applicantService';
import { admissionApplicationService } from '../../services/admissions/admissionApplicationService';
import { admissionCycleService } from '../../services/admissions/admissionCycleService';
import { admissionDuplicateService } from '../../services/admissions/admissionDuplicateService';

interface NewApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onCreated: () => void;
}

export const NewApplicationModal: React.FC<NewApplicationModalProps> = ({
  isOpen,
  onClose,
  session,
  onCreated,
}) => {
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<Gender>('Male');
  const [previousSchool, setPreviousSchool] = useState('');
  const [previousGrade, setPreviousGrade] = useState('');

  const [guardianName, setGuardianName] = useState('');
  const [guardianRel, setGuardianRel] = useState<GuardianRelationship>('Mother');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [guardianOccupation, setGuardianOccupation] = useState('');

  const [campusId, setCampusId] = useState(session?.campusId || 'campus_tgg_main');
  const [offeringId, setOfferingId] = useState('');
  const [priorityCategory, setPriorityCategory] = useState<AdmissionPriorityCategory>('NORMAL');
  const [source, setSource] = useState<AdmissionSource>('WALK_IN');

  const offerings = admissionCycleService.getOfferings({ campusId });
  const activeOffering = offerings.find((o) => o.id === offeringId) || offerings[0];

  // Live duplicate detection
  const allApplicants = applicantService.getApplicants({ organizationId: session?.organizationId || 'org_the_great_garden' });
  const dupCheck = firstName && lastName
    ? admissionDuplicateService.evaluateCandidate(
        {
          firstName,
          lastName,
          dateOfBirth: dob,
          guardianPhone,
          guardianEmail,
          previousSchool,
        },
        allApplicants
      )
    : null;

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !dob || !guardianName || !guardianPhone) {
      alert('Please fill out all required personal and guardian fields.');
      return;
    }

    const selectedOffering = offerings.find((o) => o.id === (offeringId || offerings[0]?.id));
    if (!selectedOffering) {
      alert('Please select a valid admission offering.');
      return;
    }

    const orgId = session?.organizationId || 'org_the_great_garden';

    // 1. Create Applicant
    const applicant = applicantService.createApplicant(
      {
        organizationId: orgId,
        campusId,
        campusName: selectedOffering.campusName,
        admissionCycleId: selectedOffering.admissionCycleId,
        firstName: firstName.trim(),
        middleName: middleName.trim() || undefined,
        lastName: lastName.trim(),
        dateOfBirth: dob,
        gender,
        previousSchool: previousSchool.trim() || undefined,
        previousGrade: previousGrade.trim() || undefined,
        contactEmail: guardianEmail.trim() || undefined,
        contactPhone: guardianPhone.trim() || undefined,
        status: 'SUBMITTED',
        priorityCategory,
        guardians: [
          {
            id: `grd_${Date.now()}`,
            applicantId: '',
            fullName: guardianName.trim(),
            relationship: guardianRel,
            email: guardianEmail.trim(),
            phone: guardianPhone.trim(),
            occupation: guardianOccupation.trim() || undefined,
            isPrimary: true,
            isEmergencyContact: true,
            canAuthorizeAdmissions: true,
            authorizedForCommunication: true,
          },
        ],
      },
      session
    );

    // 2. Create Application
    admissionApplicationService.createApplication(
      {
        organizationId: orgId,
        campusId,
        campusName: selectedOffering.campusName,
        admissionCycleId: selectedOffering.admissionCycleId,
        admissionCycleName: 'Academic Year 2027–2028 Main Intake',
        admissionOfferingId: selectedOffering.id,
        offeringDisplayName: selectedOffering.displayName,
        gradeLevelId: selectedOffering.gradeLevelId,
        gradeLevelName: selectedOffering.gradeName,
        applicantId: applicant.id,
        applicantNumber: applicant.applicantNumber,
        applicantName: applicant.fullName,
        applicationDate: new Date().toISOString().split('T')[0],
        submissionDate: new Date().toISOString(),
        status: 'SUBMITTED',
        source,
        assignedAdmissionsOfficerId: session?.userId || 'user_adm_01',
        assignedAdmissionsOfficerName: session?.fullName || 'Sarah Jenkins (Admissions Director)',
        priority: priorityCategory === 'STAFF_CHILD' || priorityCategory === 'SIBLING' ? 'HIGH' : 'NORMAL',
        priorityCategory,
        formVersionId: 'form_v2_2027',
        answers: {
          declarationsAcknowledged: true,
          signatureDate: new Date().toISOString().split('T')[0],
        },
      },
      session
    );

    onCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Direct Application Intake</h3>
              <p className="text-xs text-slate-400">Register verified applicant & formal application record.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          {dupCheck && dupCheck.confidence !== 'NO_MATCH' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Duplicate Warning: Potential existing profile found</p>
                <p className="text-[11px] text-amber-700">
                  {dupCheck.matches[0]?.matchedApplicantName} ({dupCheck.matches[0]?.matchedApplicantNumber}) shares matching details. Verify family records before proceeding.
                </p>
              </div>
            </div>
          )}

          {/* Section 1: Child Identity */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-1">
              1. Child Personal Information
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">First Name *</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. Maya"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Middle Name</label>
                <input
                  type="text"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Last Name *</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g. Patel"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date of Birth *</label>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gender *</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Previous School (if any)</label>
                <input
                  type="text"
                  value={previousSchool}
                  onChange={(e) => setPreviousSchool(e.target.value)}
                  placeholder="e.g. St. Peter's Elementary"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Previous Grade</label>
                <input
                  type="text"
                  value={previousGrade}
                  onChange={(e) => setPreviousGrade(e.target.value)}
                  placeholder="e.g. Grade 4"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Guardian Details */}
          <div className="space-y-3 pt-2">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-1">
              2. Primary Guardian & Household Link
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Guardian Full Name *</label>
                <input
                  type="text"
                  required
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="e.g. Priya Patel"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Relationship *</label>
                <select
                  value={guardianRel}
                  onChange={(e) => setGuardianRel(e.target.value as GuardianRelationship)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="Mother">Mother</option>
                  <option value="Father">Father</option>
                  <option value="Legal Guardian">Legal Guardian</option>
                  <option value="Grandparent">Grandparent</option>
                  <option value="Other">Other Authorized Contact</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={guardianEmail}
                  onChange={(e) => setGuardianEmail(e.target.value)}
                  placeholder="guardian@example.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Occupation</label>
                <input
                  type="text"
                  value={guardianOccupation}
                  onChange={(e) => setGuardianOccupation(e.target.value)}
                  placeholder="e.g. Attorney"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Target Offering & Priority */}
          <div className="space-y-3 pt-2">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-1">
              3. Offering Selection & Policy Priority
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Campus</label>
                <select
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="campus_tgg_main">Main Campus</option>
                  <option value="campus_tgg_north">North Campus (STEM)</option>
                  <option value="campus_tgg_south">South Campus (Arts & Humanities)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Grade Program Offering *</label>
                <select
                  value={offeringId || activeOffering?.id}
                  onChange={(e) => setOfferingId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                >
                  {offerings.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.displayName} (Cap: {o.applicationCount}/{o.applicationCapacity})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Priority Category</label>
                <select
                  value={priorityCategory}
                  onChange={(e) => setPriorityCategory(e.target.value as AdmissionPriorityCategory)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="NORMAL">Standard Intake</option>
                  <option value="SIBLING">Sibling Priority</option>
                  <option value="STAFF_CHILD">Faculty / Staff Child</option>
                  <option value="TRANSFER">Corporate / Diplomatic Transfer</option>
                  <option value="SCHOLARSHIP">Merit / Need Scholarship</option>
                  <option value="LEGACY">Alumni Legacy</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Acquisition Channel</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as AdmissionSource)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="WEBSITE">Website Portal</option>
                  <option value="WALK_IN">Direct Walk-In</option>
                  <option value="PHONE">Phone Inquiry</option>
                  <option value="REFERRAL">Word of Mouth Referral</option>
                  <option value="EXISTING_FAMILY">Existing Enrolled Family</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              Generates unique TGG-ADM & TGG-APP identifier codes.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-xs transition"
              >
                Submit Application
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

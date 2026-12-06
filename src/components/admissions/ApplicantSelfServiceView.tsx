import React, { useState } from 'react';
import {
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  UploadCloud,
  FileText,
  Clock,
  Mail,
  Shield,
  ArrowRight,
  ExternalLink,
  Award,
  Calendar,
  XCircle,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { AdmissionApplication, Applicant, AdmissionsDocument, AdmissionOffer } from '../../types/admissions';
import { admissionDocumentService } from '../../services/admissions/admissionDocumentService';
import { admissionApplicationService } from '../../services/admissions/admissionApplicationService';
import { admissionOfferService } from '../../services/admissions/admissionOfferService';
import { admissionWaitlistService } from '../../services/admissions/admissionWaitlistService';
import { admissionAssessmentService } from '../../services/admissions/admissionAssessmentService';
import { admissionInterviewService } from '../../services/admissions/admissionInterviewService';

interface ApplicantSelfServiceViewProps {
  application: AdmissionApplication;
  applicant: Applicant;
  onRefresh: () => void;
}

export const ApplicantSelfServiceView: React.FC<ApplicantSelfServiceViewProps> = ({
  application,
  applicant,
  onRefresh,
}) => {
  const [selectedDocType, setSelectedDocType] = useState<'BIRTH_CERTIFICATE' | 'PREVIOUS_SCHOOL_RECORD' | 'IMMUNIZATION_RECORD' | 'PHOTOGRAPH'>('PREVIOUS_SCHOOL_RECORD');
  const [fakeFileName, setFakeFileName] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Response modal state for offer
  const [showResponseModal, setShowResponseModal] = useState<'ACCEPT' | 'DECLINE' | null>(null);
  const [responderName, setResponderName] = useState(applicant.guardians[0]?.fullName || '');
  const [responderRelationship, setResponderRelationship] = useState(applicant.guardians[0]?.relationshipToApplicant || 'Mother');
  const [declineReason, setDeclineReason] = useState('');

  const docs = admissionDocumentService.getDocumentsForApplication(application.id);
  const offer = admissionOfferService.getOfferForApplication(application.id);
  const waitlistEntry = admissionWaitlistService.getEntryForApplication(application.id);
  const assessments = admissionAssessmentService.getAssessmentsForApplication(application.id);
  const interviews = admissionInterviewService.getInterviewsForApplication(application.id);

  const handleSimulateUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fakeFileName.trim()) return;

    setIsUploading(true);
    setTimeout(() => {
      admissionDocumentService.registerDocument({
        organizationId: application.organizationId,
        campusId: application.campusId,
        applicationId: application.id,
        applicantId: applicant.id,
        documentType: selectedDocType,
        documentName: fakeFileName.trim(),
        fileName: fakeFileName.trim(),
        fileSize: Math.floor(Math.random() * 2000000) + 500000,
        fileType: 'application/pdf',
        fileStorageRef: `sec_storage://applicant_portal/${application.id}/${Date.now()}.pdf`,
        verificationStatus: 'PENDING',
        isConfidential: true,
        uploadedByUserId: 'applicant_portal_parent',
        uploadedByUserName: `${applicant.guardians[0]?.fullName || 'Parent Guardian'}`,
      });

      setFakeFileName('');
      setIsUploading(false);
      onRefresh();
    }, 400);
  };

  const handleConfirmOfferResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offer || !showResponseModal) return;

    try {
      if (showResponseModal === 'ACCEPT') {
        admissionOfferService.acceptOffer(
          offer.id,
          responderName,
          responderRelationship,
          {
            userId: 'applicant_portal_user',
            fullName: responderName,
            email: applicant.guardians[0]?.email || 'parent@example.com',
            organizationId: application.organizationId,
            organizationName: 'Great Garden Schools',
            campusId: application.campusId,
            campusName: application.campusName,
            primaryRole: 'parent',
            activeRole: 'parent',
            permissions: [],
            token: 'applicant_portal_token',
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          }
        );
      } else {
        admissionOfferService.declineOffer(
          offer.id,
          responderName,
          responderRelationship,
          declineReason,
          {
            userId: 'applicant_portal_user',
            fullName: responderName,
            email: applicant.guardians[0]?.email || 'parent@example.com',
            organizationId: application.organizationId,
            organizationName: 'Great Garden Schools',
            campusId: application.campusId,
            campusName: application.campusName,
            primaryRole: 'parent',
            activeRole: 'parent',
            permissions: [],
            token: 'applicant_portal_token',
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          }
        );
      }
      setShowResponseModal(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getStepActive = (stepIdx: number) => {
    // 0: Draft, 1: Submitted, 2: Review, 3: Final Decision
    if (application.status === 'DRAFT' || application.status === 'IN_PROGRESS') {
      return stepIdx === 0;
    }
    if (application.status === 'SUBMITTED' || application.status === 'INCOMPLETE') {
      return stepIdx <= 1;
    }
    if (application.status === 'UNDER_ADMIN_REVIEW' || application.status === 'WAITLISTED') {
      return stepIdx <= 2;
    }
    return true;
  };

  return (
    <div className="bg-slate-50 min-h-screen p-4 sm:p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Parent Portal Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-black text-2xl shadow-md">
              TG
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  The Great Garden School • Admissions Portal
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
                  {application.applicationNumber}
                </span>
              </div>
              <h1 className="text-xl font-bold text-slate-900 mt-0.5">
                Application for {applicant.fullName}
              </h1>
              <p className="text-xs text-slate-500">
                Offering: {application.offeringDisplayName} • Academic Cycle 2027–2028
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs font-semibold text-slate-400 block">Current Status</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 mt-1">
              <Clock className="w-3.5 h-3.5" />
              {application.status === 'SUBMITTED'
                ? 'Application Received & Queued'
                : application.status === 'UNDER_ADMIN_REVIEW'
                ? 'Under Staff Document Review'
                : application.status === 'INCOMPLETE'
                ? 'Action Required: Incomplete Documents'
                : application.status}
            </span>
          </div>
        </div>

        {/* 4-Step Progress Tracker */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-6">
            Admissions Progress Milestones
          </h3>
          <div className="grid grid-cols-4 gap-2 relative">
            {[
              { label: 'Application Started', date: application.applicationDate },
              { label: 'Form & Fee Submitted', date: application.submissionDate ? new Date(application.submissionDate).toLocaleDateString() : 'Pending' },
              { label: 'Academic & Document Review', date: application.status === 'UNDER_ADMIN_REVIEW' ? 'Active' : 'Queued' },
              { label: 'Official Decision Notification', date: offer ? `Offer Issued (${offer.status})` : 'April 2027' },
            ].map((step, idx) => {
              const active = getStepActive(idx) || (idx === 3 && !!offer);
              return (
                <div key={idx} className="flex flex-col items-center text-center relative z-10">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition ${
                      active
                        ? 'bg-emerald-600 text-white shadow-md ring-4 ring-emerald-100'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}
                  >
                    {active ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                  </div>
                  <span className={`text-xs font-bold mt-2 ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                    {step.label}
                  </span>
                  <span className="text-[11px] text-slate-400">{step.date}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Phase 16B: Formal Admission Offer Banner */}
        {offer && (
          <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 shadow-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Official Decision Announcement
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">
                    Formal Offer of Admission Extended
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Offer Reference: {offer.offerNumber} • Issued: {offer.issueDate}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-semibold text-slate-400 block">Offer Validity</span>
                <span className="text-xs font-bold font-mono text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  Respond by {offer.expiryDate}
                </span>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-2 text-xs text-slate-700 leading-relaxed font-serif">
              <p>
                Dear Guardian(s), we are honored to offer <strong>{offer.applicantName}</strong> placement in <strong>{offer.offeredGrade}</strong> at our {offer.offeredCampus} campus for the 2027–2028 Academic Year.
              </p>
              {offer.conditions.length > 0 && (
                <div className="pt-2">
                  <strong className="font-sans font-bold text-[11px] uppercase tracking-wider text-slate-900 block mb-1">
                    Acceptance Conditions:
                  </strong>
                  <ul className="list-disc pl-5 space-y-0.5 font-sans text-xs text-slate-600">
                    {offer.conditions.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {offer.status === 'ISSUED' && (
              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResponseModal('DECLINE')}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                >
                  <ThumbsDown className="w-3.5 h-3.5 text-slate-500" />
                  Decline Offer
                </button>
                <button
                  type="button"
                  onClick={() => setShowResponseModal('ACCEPT')}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  Accept Admission Offer
                </button>
              </div>
            )}

            {offer.status === 'ACCEPTED' && (
              <div className="p-3 bg-emerald-100 rounded-xl text-emerald-900 text-xs font-semibold flex items-center justify-between">
                <span>
                  ✓ Offer Accepted by {offer.respondedByUserName} ({offer.respondedRelationship}) on {offer.responseDate ? new Date(offer.responseDate).toLocaleDateString() : 'Confirmed'}
                </span>
                <span className="text-[11px] text-emerald-800">Enrollment Transition Pending (Phase 16C)</span>
              </div>
            )}

            {offer.status === 'DECLINED' && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold">
                Offer Declined on {offer.responseDate ? new Date(offer.responseDate).toLocaleDateString() : ''}. Rationale: {offer.declineReason || 'Not specified'}
              </div>
            )}
          </div>
        )}

        {/* Phase 16B: Waitlist Status Banner */}
        {waitlistEntry && waitlistEntry.status === 'ACTIVE' && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-6 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Official Waitlist Notification
              </span>
              <span className="px-3 py-1 bg-amber-200 text-amber-900 font-bold font-mono text-xs rounded-full">
                Rank Position #{waitlistEntry.position}
              </span>
            </div>
            <h4 className="text-sm font-bold text-amber-950">
              Your Application is on the Priority Waitlist
            </h4>
            <p className="text-xs text-amber-900 leading-relaxed">
              Due to cohort capacity limits, {applicant.fullName} has been placed at position #{waitlistEntry.position} on the official waitlist. As seats become available or admitted candidates relocate, our admissions committee will contact you immediately with a formal offer.
            </p>
          </div>
        )}

        {/* Phase 16B: Scheduled Assessments and Interviews */}
        {(assessments.length > 0 || interviews.length > 0) && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Scheduled Assessments & Family Dialogue Sessions
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assessments.map((a) => (
                <div key={a.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{a.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                      {a.status}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    <div>Date: <strong>{a.scheduledDate}</strong> ({a.startTime} – {a.endTime})</div>
                    <div>Location: <strong>{a.locationRoom}</strong></div>
                  </div>
                  {a.instructions && (
                    <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-200">
                      Instructions: {a.instructions}
                    </p>
                  )}
                </div>
              ))}

              {interviews.map((intv) => (
                <div key={intv.id} className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-950">{intv.interviewType.replace('_', ' ')} Dialogue</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                      {intv.status}
                    </span>
                  </div>
                  <div className="text-indigo-900">
                    <div>Date: <strong>{intv.scheduledDate}</strong> at {intv.startTime}</div>
                    <div>Location: <strong>{intv.roomLocation}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Required Banner if Incomplete */}
        {application.status === 'INCOMPLETE' && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-rose-900">
                Action Required from Guardian
              </h4>
              <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                The admissions office requires an official previous academic report card or birth certificate to advance your application to committee review. Please upload the requested files below.
              </p>
            </div>
          </div>
        )}

        {/* Document Upload Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Upload Supporting Documents
            </h3>
            <p className="text-xs text-slate-500">
              Accepted formats: PDF, JPG, PNG (Max 15MB per file). Encrypted and stored in compliance with FERPA/GDPR data privacy standards.
            </p>

            <form onSubmit={handleSimulateUpload} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Document Type</label>
                <select
                  value={selectedDocType}
                  onChange={(e) => setSelectedDocType(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="BIRTH_CERTIFICATE">Official Birth Certificate</option>
                  <option value="PREVIOUS_SCHOOL_RECORD">Previous Year Report Card / Transcript</option>
                  <option value="IMMUNIZATION_RECORD">Immunization & Vaccine Record</option>
                  <option value="PHOTOGRAPH">Recent Passport Style Photo</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">File Name / Document Label</label>
                <input
                  type="text"
                  required
                  value={fakeFileName}
                  onChange={(e) => setFakeFileName(e.target.value)}
                  placeholder="e.g. Official_Report_Card_2025_26.pdf"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={isUploading}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2"
              >
                <UploadCloud className="w-4 h-4" />
                {isUploading ? 'Encrypting & Uploading...' : 'Upload Document'}
              </button>
            </form>
          </div>

          {/* Uploaded Documents List */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Submitted Documents ({docs.length})
            </h3>
            <div className="space-y-2.5">
              {docs.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No documents uploaded yet.
                </p>
              ) : (
                docs.map((d) => (
                  <div key={d.id} className="p-3 border border-slate-100 bg-slate-50/50 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <span className="font-semibold text-slate-800 block truncate max-w-[180px]">
                          {d.documentName}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {d.documentType} • {(d.fileSize / 1024).toFixed(0)} KB
                        </span>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        d.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : d.verificationStatus === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {d.verificationStatus}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Security & Isolation Callout Notice */}
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-500 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-slate-400" />
            <span>Parent Self-Service Portal • Student Admissions & Enrollment Gateway</span>
          </div>
          <span>Confidentiality Protected</span>
        </div>

        {/* Offer Response Modal */}
        {showResponseModal && offer && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {showResponseModal === 'ACCEPT'
                  ? `Accept Formal Admission Offer: ${offer.applicantName}`
                  : `Decline Admission Offer: ${offer.applicantName}`}
              </h3>
              <p className="text-xs text-slate-500">
                Offer Ref: {offer.offerNumber} • Placement: {offer.offeredGrade} ({offer.offeredCampus})
              </p>

              <form onSubmit={handleConfirmOfferResponse} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Guardian Legal Name (Signature Equivalent)
                  </label>
                  <input
                    type="text"
                    required
                    value={responderName}
                    onChange={(e) => setResponderName(e.target.value)}
                    placeholder="e.g. Johnathan Doe"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Relationship to Applicant
                  </label>
                  <input
                    type="text"
                    required
                    value={responderRelationship}
                    onChange={(e) => setResponderRelationship(e.target.value)}
                    placeholder="e.g. Father, Mother, Legal Guardian"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>

                {showResponseModal === 'DECLINE' && (
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Reason for Declining (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={declineReason}
                      onChange={(e) => setDeclineReason(e.target.value)}
                      placeholder="e.g. Relocating to another state; enrolled elsewhere..."
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowResponseModal(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`px-4 py-2 text-white rounded-xl text-xs font-bold transition shadow-xs ${
                      showResponseModal === 'ACCEPT'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-rose-600 hover:bg-rose-700'
                    }`}
                  >
                    {showResponseModal === 'ACCEPT' ? 'Confirm Acceptance' : 'Confirm Decline'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

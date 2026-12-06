/**
 * The Great Garden School OS - Phase 16C Enrollment Conversion Review Workspace
 * Comprehensive operational cockpit reviewing prerequisites, identity deduplication,
 * academic placement, fee billing, and executing idempotent student conversion.
 */

import React, { useState, useEffect } from 'react';
import {
  AdmissionApplication,
  AdmissionOffer,
  Applicant,
  AdmissionEnrollmentConversion,
  AdmissionConditionItem,
  EnrollmentEligibilityResult,
} from '../../../types/admissions';
import { admissionApplicationService } from '../../../services/admissions/admissionApplicationService';
import { admissionOfferService } from '../../../services/admissions/admissionOfferService';
import { applicantService } from '../../../services/admissions/applicantService';
import { admissionConditionService } from '../../../services/admissions/admissionConditionService';
import { studentIdentityResolutionService } from '../../../services/admissions/studentIdentityResolutionService';
import { guardianIdentityResolutionService } from '../../../services/admissions/guardianIdentityResolutionService';
import { enrollmentPlacementService } from '../../../services/admissions/enrollmentPlacementService';
import { enrollmentEligibilityService } from '../../../services/admissions/enrollmentEligibilityService';
import { admissionBillingIntegrationService } from '../../../services/admissions/admissionBillingIntegrationService';
import { admissionEnrollmentConversionService } from '../../../services/admissions/admissionEnrollmentConversionService';
import { admissionDocumentService } from '../../../services/admissions/admissionDocumentService';
import { useAuth } from '../../../context/AuthContext';
import { StudentMatchResolutionModal } from './StudentMatchResolutionModal';
import { GuardianMatchResolutionModal } from './GuardianMatchResolutionModal';
import { AdmissionConditionVerificationModal } from './AdmissionConditionVerificationModal';
import {
  UserCheck,
  Users,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Building,
  GraduationCap,
  Receipt,
  FileCheck,
  ArrowRight,
  RefreshCw,
  Sparkles,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

interface EnrollmentConversionReviewViewProps {
  applicationId: string;
  onBack: () => void;
  onConversionCompleted?: (conversion: AdmissionEnrollmentConversion) => void;
}

export const EnrollmentConversionReviewView: React.FC<EnrollmentConversionReviewViewProps> = ({
  applicationId,
  onBack,
  onConversionCompleted,
}) => {
  const { session } = useAuth();
  const [application, setApplication] = useState<AdmissionApplication | null>(null);
  const [offer, setOffer] = useState<AdmissionOffer | null>(null);
  const [applicant, setApplicant] = useState<Applicant | null>(null);
  const [existingConversion, setExistingConversion] = useState<AdmissionEnrollmentConversion | null>(null);
  const [eligibility, setEligibility] = useState<EnrollmentEligibilityResult | null>(null);
  const [conditions, setConditions] = useState<AdmissionConditionItem[]>([]);

  // Placement States
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState('ay_2027_2028');
  const [selectedClassId, setSelectedClassId] = useState('grade_1');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [createInvoice, setCreateInvoice] = useState(true);
  const [notes, setNotes] = useState('');

  // Modals
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isGuardianModalOpen, setIsGuardianModalOpen] = useState(false);
  const [selectedCondition, setSelectedCondition] = useState<AdmissionConditionItem | null>(null);

  // Execution
  const [isConverting, setIsConverting] = useState(false);
  const [conversionError, setConversionError] = useState<string | null>(null);

  const reloadData = () => {
    const app = admissionApplicationService.getApplicationById(applicationId);
    if (!app) return;
    setApplication(app);

    const ofr = admissionOfferService.getOfferForApplication(applicationId);
    setOffer(ofr || null);

    const apl = applicantService.getApplicantById(app.applicantId);
    setApplicant(apl || null);

    const conv = admissionEnrollmentConversionService.getConversionByApplicationId(applicationId);
    setExistingConversion(conv || null);

    if (ofr) {
      admissionConditionService.initializeDefaultConditionsForOffer(ofr.id, app.id, ofr.conditions);
      const condList = admissionConditionService.getConditionsForOffer(ofr.id);
      setConditions(condList);

      const elig = enrollmentEligibilityService.evaluateEligibility(app, ofr, selectedSectionId);
      setEligibility(elig);

      // Pre-populate placement from offer if empty
      const classes = enrollmentPlacementService.getAvailableClasses();
      const matchedClass = classes.find(
        (c) => c.name.toLowerCase() === (ofr.offeredGrade || '').toLowerCase()
      );
      if (matchedClass) {
        setSelectedClassId(matchedClass.id);
      }
    }
  };

  useEffect(() => {
    reloadData();
  }, [applicationId]);

  // Update roll number when section changes
  useEffect(() => {
    if (selectedSectionId && selectedAcademicYearId) {
      const suggested = enrollmentPlacementService.generateNextRollNumber(
        selectedAcademicYearId,
        selectedSectionId
      );
      setRollNumber(suggested);
    }
  }, [selectedSectionId, selectedAcademicYearId]);

  // Re-evaluate eligibility when conditions change
  const handleConditionUpdated = () => {
    if (offer && application) {
      const condList = admissionConditionService.getConditionsForOffer(offer.id);
      setConditions(condList);
      setEligibility(enrollmentEligibilityService.evaluateEligibility(application, offer, selectedSectionId));
    }
  };

  const handleExecuteConversion = async () => {
    if (!offer || !application) return;
    setConversionError(null);
    setIsConverting(true);

    try {
      const conversion = await admissionEnrollmentConversionService.executeConversion(
        {
          applicationId: application.id,
          offerId: offer.id,
          academicYearId: selectedAcademicYearId,
          targetClassId: selectedClassId,
          targetSectionId: selectedSectionId || undefined,
          customRollNumber: rollNumber || undefined,
          createInvoice,
          notes,
        },
        session
      );

      setExistingConversion(conversion);
      reloadData();
      if (onConversionCompleted) {
        onConversionCompleted(conversion);
      }
    } catch (err) {
      setConversionError((err as Error).message);
    } finally {
      setIsConverting(false);
    }
  };

  if (!application || !applicant) {
    return (
      <div className="p-8 text-center text-gray-500">
        <p>Application data could not be located.</p>
        <button onClick={onBack} className="mt-3 text-xs text-emerald-700 underline font-semibold">
          Return to Queue
        </button>
      </div>
    );
  }

  const studentResolution = studentIdentityResolutionService.getResolution(application.id);
  const guardianResolution = guardianIdentityResolutionService.getResolution(application.id, 0);
  const availableYears = enrollmentPlacementService.getAvailableAcademicYears();
  const availableClasses = enrollmentPlacementService.getAvailableClasses();
  const availableSections = enrollmentPlacementService.getAvailableSections(selectedClassId);
  const admissionsDocs = admissionDocumentService.getDocuments({ applicationId: application.id });
  const feePolicy = admissionBillingIntegrationService.getPolicyForOffering(offer?.campusId);
  const isAlreadyConverted = existingConversion?.conversionStatus === 'COMPLETED';

  return (
    <div className="space-y-6 w-full min-w-0 max-w-none pb-12">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
        <div>
          <button
            onClick={onBack}
            className="text-xs text-gray-500 hover:text-gray-900 font-semibold mb-1 flex items-center gap-1 transition"
          >
            ← Back to Enrollment Queue
          </button>
          <div className="flex items-center space-x-3">
            <h1 className="text-xl font-bold text-gray-900">
              Enrollment Conversion Review: {applicant.fullName}
            </h1>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                isAlreadyConverted
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : eligibility?.isEligible
                  ? 'bg-teal-100 text-teal-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isAlreadyConverted ? 'ENROLLED' : eligibility?.isEligible ? 'READY FOR CONVERSION' : 'PREREQUISITES PENDING'}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Application: <span className="font-mono font-medium">{application.applicationNumber}</span> • Offer:{' '}
            <span className="font-mono font-medium">{offer?.offerNumber || 'None'}</span> • Offered Grade:{' '}
            <span className="font-medium text-gray-800">{offer?.offeredGrade || 'N/A'}</span>
          </p>
        </div>

        {/* Existing Conversion Snapshot Pill if Completed */}
        {isAlreadyConverted && existingConversion && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center space-x-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div className="text-xs">
              <span className="text-emerald-800 font-bold block">Authoritative Student Created</span>
              <span className="font-mono text-emerald-900 font-bold">
                Admission No: {existingConversion.studentAdmissionNumber}
              </span>{' '}
              • Roll: <span className="font-mono">{existingConversion.assignedRollNumber || 'N/A'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Conversion Banner if Completed */}
      {isAlreadyConverted && existingConversion && (
        <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-950 text-white rounded-2xl p-6 shadow-md border border-emerald-700">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-emerald-300" />
                <h3 className="text-lg font-bold">Student Conversion Successfully Finalized</h3>
              </div>
              <p className="text-xs text-emerald-200 mt-1">
                Converted on {new Date(existingConversion.completedAt || '').toLocaleString()} by{' '}
                {existingConversion.initiatedByUserName}. All identity, academic enrollment, and billing records are active.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <a
                href="/students"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5"
              >
                <GraduationCap className="w-4 h-4" />
                <span>View in Student Directory</span>
              </a>
              {existingConversion.invoiceNumber && (
                <a
                  href="/finance"
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-emerald-100 font-semibold text-xs rounded-xl transition flex items-center space-x-1.5"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Invoice: {existingConversion.invoiceNumber}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Grid: Left Column Checklist & Prereqs, Right Column Placement & Execution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Comprehensive Prerequisites & Gates */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: Factual Pre-Conversion Eligibility Gate */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h2 className="text-sm font-bold text-gray-900">Pre-Conversion Factual Eligibility Gate</h2>
              </div>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  eligibility?.isEligible ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}
              >
                {eligibility?.isEligible ? 'All Gates Passed' : 'Blocked by Requirements'}
              </span>
            </div>

            <div className="space-y-2.5">
              {eligibility?.checklist.map((item) => (
                <div
                  key={item.code}
                  className={`p-3 rounded-xl border flex items-start justify-between text-xs transition ${
                    item.satisfied
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-rose-200 bg-rose-50/70'
                  }`}
                >
                  <div className="flex items-start space-x-2.5">
                    {item.satisfied ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className={`font-semibold ${item.satisfied ? 'text-gray-900' : 'text-rose-900'}`}>
                        {item.label}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">{item.details}</p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                      item.satisfied ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {item.satisfied ? 'Satisfied' : 'Action Required'}
                  </span>
                </div>
              ))}
            </div>

            {eligibility && !eligibility.isEligible && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                <span className="font-bold block mb-1">Blocking Issues to Address Before Conversion:</span>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-800">
                  {eligibility.blockingIssues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Section 2: Offer Conditions Verification & Waivers */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-5 h-5 text-blue-600" />
                <h2 className="text-sm font-bold text-gray-900">
                  Formal Offer Conditions & Prerequisites ({conditions.length})
                </h2>
              </div>
              <span className="text-xs text-gray-500">
                {conditions.filter((c) => c.status === 'VERIFIED' || c.status === 'WAIVED').length} of{' '}
                {conditions.length} Cleared
              </span>
            </div>

            <div className="space-y-2">
              {conditions.map((cond) => (
                <div
                  key={cond.id}
                  className="p-3 border border-gray-200 rounded-xl flex items-center justify-between text-xs hover:border-gray-300 transition"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-gray-900">{cond.description}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          cond.status === 'VERIFIED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : cond.status === 'WAIVED'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {cond.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500">
                      Type: <span className="font-medium">{cond.type.replace('_', ' ')}</span>
                      {cond.verifiedByUserName && ` • Verified by ${cond.verifiedByUserName}`}
                      {cond.waivedReason && ` • Waived: "${cond.waivedReason}"`}
                    </p>
                  </div>

                  {!isAlreadyConverted && (
                    <button
                      onClick={() => setSelectedCondition(cond)}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg text-xs transition"
                    >
                      {cond.status === 'VERIFIED' || cond.status === 'WAIVED' ? 'Change' : 'Verify / Waive'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Identity Deduplication Cards (Student & Guardian) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Student Identity Resolution */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <UserCheck className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-sm font-bold text-gray-900">Student Identity</h3>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      studentResolution?.action === 'CONFIRM_MATCH'
                        ? 'bg-blue-100 text-blue-800'
                        : studentResolution?.action === 'CONFIRM_NEW_STUDENT'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {studentResolution?.action ? studentResolution.action.replace(/_/g, ' ') : 'PENDING REVIEW'}
                  </span>
                </div>
                <div className="text-xs space-y-1 text-gray-600 mb-4">
                  <p>
                    <span className="font-medium text-gray-500">Target Action:</span>{' '}
                    <span className="font-semibold text-gray-900">
                      {studentResolution?.action === 'CONFIRM_MATCH'
                        ? `Link to Existing Student: ${studentResolution.matchedStudentName} (${studentResolution.matchedAdmissionNumber})`
                        : studentResolution?.action === 'CONFIRM_NEW_STUDENT'
                        ? 'Create New Unique Student Record'
                        : 'Duplicate Check Not Finalized'}
                    </span>
                  </p>
                  {studentResolution?.resolutionNotes && (
                    <p className="text-[11px] text-gray-500 italic">"{studentResolution.resolutionNotes}"</p>
                  )}
                </div>
              </div>

              {!isAlreadyConverted && (
                <button
                  onClick={() => setIsStudentModalOpen(true)}
                  className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 transition"
                >
                  {studentResolution ? 'Modify Student Resolution' : 'Review Student Matches'}
                </button>
              )}
            </div>

            {/* Guardian Household Resolution */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Users className="w-5 h-5 text-blue-600" />
                    <h3 className="text-sm font-bold text-gray-900">Guardian & Household</h3>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      guardianResolution?.action === 'MATCH_EXISTING'
                        ? 'bg-blue-100 text-blue-800'
                        : guardianResolution?.action === 'CREATE_NEW'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {guardianResolution?.action ? guardianResolution.action.replace(/_/g, ' ') : 'PENDING REVIEW'}
                  </span>
                </div>
                <div className="text-xs space-y-1 text-gray-600 mb-4">
                  <p>
                    <span className="font-medium text-gray-500">Household:</span>{' '}
                    <span className="font-semibold text-gray-900">
                      {guardianResolution?.action === 'MATCH_EXISTING'
                        ? `Consolidate with Parent: ${guardianResolution.matchedGuardianName}`
                        : `Provision New Parent Profile: ${applicant.primaryGuardianName}`}
                    </span>
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Contact: {applicant.primaryGuardianPhone || applicant.primaryGuardianEmail}
                  </p>
                </div>
              </div>

              {!isAlreadyConverted && (
                <button
                  onClick={() => setIsGuardianModalOpen(true)}
                  className="w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-xl border border-blue-200 transition"
                >
                  {guardianResolution ? 'Modify Guardian Resolution' : 'Resolve Guardian Linkage'}
                </button>
              )}
            </div>
          </div>

          {/* Section 4: Document Dossier Handoff Preview */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-3">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-5 h-5 text-gray-700" />
                <h3 className="text-sm font-bold text-gray-900">
                  Admissions Document Dossier Transfer ({admissionsDocs.length})
                </h3>
              </div>
              <span className="text-xs text-gray-500">Transferred by reference to Student model</span>
            </div>

            {admissionsDocs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {admissionsDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-2.5 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">{doc.documentName || doc.fileName || doc.documentType}</p>
                      <p className="text-[10px] text-gray-500 uppercase">{doc.documentType}</p>
                    </div>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-semibold">
                      Verified
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic">No document attachments uploaded for this application.</p>
            )}
          </div>
        </div>

        {/* Right 1 Col: Academic Placement, Finance & Execution */}
        <div className="space-y-6">
          {/* Section 5: Academic Placement Configuration */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
              <GraduationCap className="w-5 h-5 text-emerald-700" />
              <h2 className="text-sm font-bold text-gray-900">Academic Placement</h2>
            </div>

            {/* Academic Year */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Target Academic Session *
              </label>
              <select
                value={selectedAcademicYearId}
                disabled={isAlreadyConverted}
                onChange={(e) => setSelectedAcademicYearId(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-medium bg-gray-50/50"
              >
                {availableYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>
                    {ay.name} ({ay.code}) {ay.status === 'active' ? '• Active' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Target Grade */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Grade / Class Placement *
              </label>
              <select
                value={selectedClassId}
                disabled={isAlreadyConverted}
                onChange={(e) => {
                  setSelectedClassId(e.target.value);
                  setSelectedSectionId('');
                }}
                className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-medium"
              >
                {availableClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Target Section */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-gray-700">Class Section</label>
                <span className="text-[11px] text-gray-400">Optional at intake</span>
              </div>
              <select
                value={selectedSectionId}
                disabled={isAlreadyConverted}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-medium"
              >
                <option value="">-- Leave Unassigned (Assign Later) --</option>
                {availableSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name} ({sec.code}) - {sec.enrolledCount ?? sec.studentCount ?? 0}/{sec.capacity || 30} enrolled
                  </option>
                ))}
              </select>
            </div>

            {/* Roll Number */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-gray-700">Assigned Roll Number</label>
                {selectedSectionId && !isAlreadyConverted && (
                  <button
                    onClick={() => {
                      const next = enrollmentPlacementService.generateNextRollNumber(
                        selectedAcademicYearId,
                        selectedSectionId
                      );
                      setRollNumber(next);
                    }}
                    className="text-[10px] text-emerald-700 hover:underline font-bold"
                  >
                    Auto-Generate
                  </button>
                )}
              </div>
              <input
                type="text"
                value={rollNumber}
                disabled={isAlreadyConverted}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. 10A-01"
                className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-mono font-medium"
              />
            </div>
          </div>

          {/* Section 6: Admission Fee Billing Integration */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
              <Receipt className="w-5 h-5 text-indigo-700" />
              <h2 className="text-sm font-bold text-gray-900">Admission Billing & AR</h2>
            </div>

            <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs">
              <div className="flex justify-between items-start mb-1">
                <span className="font-semibold text-indigo-900">{feePolicy?.name || 'Admission Fee Policy'}</span>
                <span className="font-bold text-indigo-900 font-mono text-xs">
                  {feePolicy ? `${feePolicy.currency} ${(feePolicy.amountMinor / 100).toFixed(2)}` : 'PKR 25,000.00'}
                </span>
              </div>
              <p className="text-[11px] text-indigo-800">{feePolicy?.description}</p>
            </div>

            {!isAlreadyConverted && (
              <label className="flex items-center space-x-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={createInvoice}
                  onChange={(e) => setCreateInvoice(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-xs font-medium text-gray-700">
                  Automatically generate AR Invoice upon conversion
                </span>
              </label>
            )}
          </div>

          {/* Conversion Execution Box */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              Authorized Conversion Execution
            </h3>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Registrar Notes (Logged to Permanent Audit Trail)
              </label>
              <textarea
                value={notes}
                disabled={isAlreadyConverted}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Verified transcripts, approved for Grade 1 STEM section."
                rows={2}
                className="w-full p-2.5 border border-gray-300 rounded-xl text-xs"
              />
            </div>

            {conversionError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                <p className="font-semibold">Conversion Error:</p>
                <p className="text-[11px] mt-0.5">{conversionError}</p>
              </div>
            )}

            {!isAlreadyConverted ? (
              <button
                onClick={handleExecuteConversion}
                disabled={!eligibility?.isEligible || isConverting}
                className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs shadow-md transition flex items-center justify-center space-x-2 ${
                  eligibility?.isEligible
                    ? 'bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white cursor-pointer'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                {isConverting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Executing Conversion...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>Authorize & Execute Student Conversion</span>
                  </>
                )}
              </button>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                <p className="text-xs font-bold text-emerald-800">Conversion Completed</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  Idempotency Key: <span className="font-mono">{existingConversion?.idempotencyKey}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isStudentModalOpen && (
        <StudentMatchResolutionModal
          applicant={applicant}
          applicationId={application.id}
          isOpen={isStudentModalOpen}
          onClose={() => setIsStudentModalOpen(false)}
          onResolved={reloadData}
        />
      )}

      {isGuardianModalOpen && (
        <GuardianMatchResolutionModal
          applicant={applicant}
          applicationId={application.id}
          isOpen={isGuardianModalOpen}
          onClose={() => setIsGuardianModalOpen(false)}
          onResolved={reloadData}
        />
      )}

      {selectedCondition && (
        <AdmissionConditionVerificationModal
          condition={selectedCondition}
          isOpen={Boolean(selectedCondition)}
          onClose={() => setSelectedCondition(null)}
          onUpdated={handleConditionUpdated}
        />
      )}
    </div>
  );
};

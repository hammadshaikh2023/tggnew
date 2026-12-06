import React, { useState } from 'react';
import {
  X,
  User,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock,
  MessageSquare,
  Paperclip,
  Lock,
  UserCheck,
  Calendar,
  Building,
  Phone,
  Mail,
  Shield,
  Send,
  Plus,
  Check,
  FileCheck,
  ArrowRight,
} from 'lucide-react';
import {
  AdmissionApplication,
  AdmissionApplicationStatus,
  Applicant,
  CompletenessEvaluation,
  DeadlineOverride,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { admissionApplicationService } from '../../services/admissions/admissionApplicationService';
import { applicationCompletenessService } from '../../services/admissions/applicationCompletenessService';
import { admissionNoteService } from '../../services/admissions/admissionNoteService';
import { admissionTaskService } from '../../services/admissions/admissionTaskService';
import { admissionDocumentService } from '../../services/admissions/admissionDocumentService';
import { admissionCommunicationService } from '../../services/admissions/admissionCommunicationService';
import { admissionAssessmentService } from '../../services/admissions/admissionAssessmentService';
import { admissionInterviewService } from '../../services/admissions/admissionInterviewService';
import { admissionEvaluationCalculationService } from '../../services/admissions/admissionEvaluationCalculationService';
import { admissionDecisionService } from '../../services/admissions/admissionDecisionService';
import { admissionWaitlistService } from '../../services/admissions/admissionWaitlistService';
import { admissionOfferService } from '../../services/admissions/admissionOfferService';
import { admissionDecisionReadinessService } from '../../services/admissions/admissionDecisionReadinessService';
import { Award, Layers, Users as UsersIcon } from 'lucide-react';

interface AdmissionApplicationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: AdmissionApplication | null;
  applicant: Applicant | null;
  session: UserSession | null;
  onUpdated: () => void;
}

export const AdmissionApplicationDetailModal: React.FC<AdmissionApplicationDetailModalProps> = ({
  isOpen,
  onClose,
  application,
  applicant,
  session,
  onUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'guardians'
    | 'answers'
    | 'completeness'
    | 'documents'
    | 'tasks'
    | 'comms'
    | 'notes'
    | 'evaluation'
    | 'assessments'
    | 'interviews'
    | 'decision'
  >('overview');

  // Internal Note state
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteScope, setNewNoteScope] = useState<'STAFF_ONLY' | 'ADMISSION_COMMITTEE' | 'CONFIDENTIAL_ADMIN'>('STAFF_ONLY');
  const [newNoteCategory, setNewNoteCategory] = useState<'GENERAL' | 'REVIEW' | 'VERIFICATION' | 'FOLLOWUP'>('REVIEW');

  // Communication state
  const [commSubject, setCommSubject] = useState('');
  const [commSummary, setCommSummary] = useState('');
  const [commChannel, setCommChannel] = useState<'PHONE' | 'EMAIL' | 'IN_PERSON'>('EMAIL');

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<'NORMAL' | 'HIGH' | 'URGENT'>('NORMAL');

  // Deadline override state
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideDate, setOverrideDate] = useState('');
  const [overrideReason, setOverrideReason] = useState('');

  // Status transition reason
  const [statusReason, setStatusReason] = useState('');
  const [targetTransitionStatus, setTargetTransitionStatus] = useState<AdmissionApplicationStatus | null>(null);

  if (!isOpen || !application || !applicant) return null;

  const notes = admissionNoteService.getNotesForApplication(application.id, session?.activeRole);
  const tasks = admissionTaskService.getTasks({ applicationId: application.id });
  const documents = admissionDocumentService.getDocumentsForApplication(application.id);
  const comms = admissionCommunicationService.getCommunications({ applicationId: application.id });
  const completeness = applicationCompletenessService.evaluate(
    application,
    applicant,
    documents.length,
    documents.some((d) => d.documentType === 'BIRTH_CERTIFICATE' && d.verificationStatus === 'VERIFIED')
  );

  // Phase 16B Evaluation, Assessment, Interview, Decision Lookups
  const applicationAssessments = admissionAssessmentService.getAssessmentsForApplication(application.id);
  const applicationInterviews = admissionInterviewService.getInterviewsForApplication(application.id);
  const applicationEvalSummary = admissionEvaluationCalculationService.getSummaryForApplication(application.id);
  const applicationDecision = admissionDecisionService.getDecisionForApplication(application.id);
  const applicationWaitlist = admissionWaitlistService.getEntryForApplication(application.id);
  const applicationOffer = admissionOfferService.getOfferForApplication(application.id);
  const decisionReadiness = admissionDecisionReadinessService.evaluateReadiness(application, applicant);

  const handleStatusTransition = (status: AdmissionApplicationStatus) => {
    try {
      admissionApplicationService.transitionStatus(application.id, status, statusReason, session);
      setStatusReason('');
      setTargetTransitionStatus(null);
      onUpdated();
    } catch (e: any) {
      alert(e.message || 'Status transition failed.');
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;

    admissionNoteService.addNote(
      {
        organizationId: application.organizationId,
        campusId: application.campusId,
        applicationId: application.id,
        applicantId: applicant.id,
        authorId: session?.userId || 'adm_officer_01',
        authorName: session?.fullName || 'Sarah Jenkins',
        authorRole: session?.activeRole || 'admission_officer',
        noteText: newNoteText.trim(),
        visibilityScope: newNoteScope,
        category: newNoteCategory,
      },
      session
    );

    setNewNoteText('');
    onUpdated();
  };

  const handleAddCommunication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commSubject.trim() || !commSummary.trim()) return;

    admissionCommunicationService.logCommunication(
      {
        organizationId: application.organizationId,
        campusId: application.campusId,
        applicationId: application.id,
        applicationNumber: application.applicationNumber,
        applicantId: applicant.id,
        applicantName: applicant.fullName,
        channel: commChannel,
        direction: 'OUTBOUND',
        subject: commSubject.trim(),
        summary: commSummary.trim(),
        staffUserId: session?.userId || 'staff_01',
        staffUserName: session?.fullName || 'Admissions Officer',
      },
      session
    );

    setCommSubject('');
    setCommSummary('');
    onUpdated();
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    admissionTaskService.createTask(
      {
        organizationId: application.organizationId,
        campusId: application.campusId,
        campusName: application.campusName,
        applicationId: application.id,
        applicationNumber: application.applicationNumber,
        applicantId: applicant.id,
        applicantName: applicant.fullName,
        title: taskTitle.trim(),
        dueDate: taskDueDate || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
        assignedUserId: session?.userId || 'user_adm_01',
        assignedUserName: session?.fullName || 'Admissions Officer',
        status: 'OPEN',
        priority: taskPriority,
      },
      session
    );

    setTaskTitle('');
    setTaskDueDate('');
    onUpdated();
  };

  const handleApplyOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideDate || !overrideReason) return;

    admissionApplicationService.applyDeadlineOverride(
      application.id,
      {
        requestedBy: applicant.fullName,
        approvedBy: session?.fullName || 'Admissions Director',
        originalDeadline: '2027-02-28',
        newDeadline: overrideDate,
        reason: overrideReason,
        approvedAt: new Date().toISOString(),
      },
      session
    );

    setShowOverrideModal(false);
    setOverrideReason('');
    setOverrideDate('');
    onUpdated();
  };

  const getStatusBadge = (status: AdmissionApplicationStatus) => {
    switch (status) {
      case 'SUBMITTED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-800 border border-blue-200">Submitted</span>;
      case 'UNDER_ADMIN_REVIEW':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-purple-100 text-purple-800 border border-purple-200">Under Review</span>;
      case 'INCOMPLETE':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-rose-100 text-rose-800 border border-rose-200">Incomplete</span>;
      case 'DRAFT':
      case 'IN_PROGRESS':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-200">Draft</span>;
      case 'WAITLISTED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-teal-100 text-teal-800 border border-teal-200">Waitlisted</span>;
      case 'WITHDRAWN':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-slate-200 text-slate-700">Withdrawn</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl overflow-hidden flex flex-col h-[92vh]">
        {/* Header Banner */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white font-black text-xl shadow-md">
              {applicant.firstName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  {applicant.fullName}
                </h2>
                {getStatusBadge(application.status)}
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-medium border border-emerald-500/30">
                  {application.applicationNumber}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-300 mt-1">
                <span>Applicant ID: <strong className="text-white font-mono">{applicant.applicantNumber}</strong></span>
                <span>•</span>
                <span>Offering: <strong className="text-white">{application.offeringDisplayName}</strong></span>
                <span>•</span>
                <span>Priority: <strong className="text-emerald-400">{application.priorityCategory}</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <span className="text-[11px] text-slate-400 block">Completeness</span>
              <div className="flex items-center gap-2">
                <div className="w-24 bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full ${completeness.score === 100 ? 'bg-emerald-400' : completeness.score >= 70 ? 'bg-amber-400' : 'bg-rose-400'}`}
                    style={{ width: `${completeness.score}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-white">{completeness.score}%</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Controls & State Machine Bar */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Officer Assignment:</span>
            <select
              value={application.assignedAdmissionsOfficerId || ''}
              onChange={(e) => {
                const opt = e.target.selectedOptions[0];
                admissionApplicationService.assignOfficer(
                  application.id,
                  e.target.value,
                  opt ? opt.text : 'Unassigned',
                  session
                );
                onUpdated();
              }}
              className="text-xs font-medium bg-white border border-slate-300 rounded-lg px-2.5 py-1 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            >
              <option value="">Unassigned Queue</option>
              <option value="user_adm_01">Sarah Jenkins (Admissions Director)</option>
              <option value="user_adm_02">Marcus Vance (Admissions Officer)</option>
              <option value="user_adm_03">Elena Rostova (Campus Registrar)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {application.deadlineOverride && (
              <span className="text-xs px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 font-medium flex items-center gap-1">
                <Clock className="w-3 h-3" /> Extended to {application.deadlineOverride.newDeadline}
              </span>
            )}
            {!application.deadlineOverride && (
              <button
                type="button"
                onClick={() => setShowOverrideModal(true)}
                className="text-xs px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-medium rounded-lg transition"
              >
                + Deadline Override
              </button>
            )}

            {/* State Transition buttons based on current state */}
            {application.status === 'SUBMITTED' && (
              <>
                <button
                  type="button"
                  onClick={() => handleStatusTransition('UNDER_ADMIN_REVIEW')}
                  className="text-xs px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition shadow-xs flex items-center gap-1"
                >
                  <UserCheck className="w-3.5 h-3.5" /> Start Review
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusTransition('INCOMPLETE')}
                  className="text-xs px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg transition shadow-xs flex items-center gap-1"
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> Mark Incomplete
                </button>
              </>
            )}

            {application.status === 'UNDER_ADMIN_REVIEW' && (
              <>
                <button
                  type="button"
                  onClick={() => handleStatusTransition('INCOMPLETE')}
                  className="text-xs px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg transition"
                >
                  Mark Incomplete
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusTransition('WAITLISTED')}
                  className="text-xs px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg transition"
                >
                  Place on Waitlist
                </button>
              </>
            )}

            {application.status === 'INCOMPLETE' && (
              <button
                type="button"
                onClick={() => handleStatusTransition('SUBMITTED')}
                className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
              >
                Re-submit Application
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 border-b border-slate-200 bg-white flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'overview'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="w-3.5 h-3.5" /> Overview & Identity
          </button>
          <button
            onClick={() => setActiveTab('guardians')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'guardians'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" /> Guardians ({applicant.guardians.length})
          </button>
          <button
            onClick={() => setActiveTab('answers')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'answers'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Form Responses
          </button>
          <button
            onClick={() => setActiveTab('completeness')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'completeness'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Completeness Audit
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 font-mono">
              {completeness.score}%
            </span>
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'documents'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Paperclip className="w-3.5 h-3.5" /> Documents ({documents.length})
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'tasks'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Check className="w-3.5 h-3.5" /> Tasks ({tasks.length})
          </button>
          <button
            onClick={() => setActiveTab('comms')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'comms'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Communications ({comms.length})
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'notes'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-amber-500" /> Staff Notes ({notes.length})
          </button>
          <button
            onClick={() => setActiveTab('evaluation')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'evaluation'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-purple-600" /> Evaluation Summary
            {applicationEvalSummary && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-100 text-purple-800 font-mono font-bold">
                {applicationEvalSummary.calculatedScore}%
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('assessments')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'assessments'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5 text-blue-600" /> Diagnostic Tests ({applicationAssessments.length})
          </button>
          <button
            onClick={() => setActiveTab('interviews')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'interviews'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UsersIcon className="w-3.5 h-3.5 text-indigo-600" /> Interviews ({applicationInterviews.length})
          </button>
          <button
            onClick={() => setActiveTab('decision')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'decision'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-emerald-600" /> Decision & Offer
            {applicationDecision && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold uppercase">
                {applicationDecision.decision}
              </span>
            )}
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Applicant Identity
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block">Full Legal Name</span>
                    <span className="font-semibold text-slate-800">{applicant.fullName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Date of Birth</span>
                    <span className="font-semibold text-slate-800">{applicant.dateOfBirth}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Gender</span>
                    <span className="font-semibold text-slate-800">{applicant.gender}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Nationality</span>
                    <span className="font-semibold text-slate-800">{applicant.nationality || 'Not specified'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Residential Address</span>
                    <span className="font-semibold text-slate-800">{applicant.address || 'Not specified'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">City, State & Postal</span>
                    <span className="font-semibold text-slate-800">
                      {applicant.city}, {applicant.state} {applicant.postalCode}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Academic & Intake Metadata
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block">Target Campus</span>
                    <span className="font-semibold text-slate-800">{application.campusName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Target Grade</span>
                    <span className="font-semibold text-slate-800">{application.gradeLevelName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Previous School</span>
                    <span className="font-semibold text-slate-800">{applicant.previousSchool || 'First time school admission'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Previous Grade</span>
                    <span className="font-semibold text-slate-800">{applicant.previousGrade || 'None'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Acquisition Source</span>
                    <span className="font-semibold text-slate-800">{application.source}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Submission Date</span>
                    <span className="font-semibold text-slate-800">{application.submissionDate ? new Date(application.submissionDate).toLocaleString() : 'Draft / Unsubmitted'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* GUARDIANS TAB */}
          {activeTab === 'guardians' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">
                  Registered Guardians & Household Contacts
                </h4>
                <span className="text-xs text-slate-500">
                  Upstream link to existing Parent / Guardian records
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {applicant.guardians.map((g, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{g.fullName}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 font-medium text-slate-700">
                          {g.relationship}
                        </span>
                      </div>
                      {g.isPrimary && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                          Primary Contact
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> {g.phone}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" /> {g.email}
                      </p>
                      {g.occupation && (
                        <p className="text-slate-500">
                          Occupation: <strong className="text-slate-700">{g.occupation}</strong> ({g.employer})
                        </p>
                      )}
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-3 text-[11px] text-slate-500">
                      <span>Admissions Auth: {g.canAuthorizeAdmissions ? 'Yes' : 'No'}</span>
                      <span>•</span>
                      <span>Emergency Pickup: {g.isEmergencyContact ? 'Authorized' : 'No'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FORM RESPONSES */}
          {activeTab === 'answers' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
              <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                Submitted Application Form Answers
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {Object.entries(application.answers).map(([key, val], idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <span className="text-slate-400 text-[11px] uppercase tracking-wider block font-semibold mb-1">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </span>
                    <span className="font-semibold text-slate-800 text-sm">
                      {typeof val === 'boolean' ? (val ? 'Yes / Acknowledged' : 'No') : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COMPLETENESS AUDIT */}
          {activeTab === 'completeness' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Application Completeness Score: {completeness.score}%
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Satisfied {completeness.satisfiedRequired} of {completeness.totalRequired} mandatory institutional criteria.
                  </p>
                </div>
                <span
                  className={`text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
                    completeness.status === 'COMPLETE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : completeness.status === 'REVIEW_REQUIRED'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {completeness.status}
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden shadow-xs">
                {completeness.items.map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      {item.isSatisfied ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                      )}
                      <div>
                        <span className="font-bold text-slate-800 block">{item.title}</span>
                        <span className="text-slate-500 text-[11px]">{item.details}</span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold text-[11px] ${
                        item.isSatisfied
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {item.isSatisfied ? 'Satisfied' : 'Pending / Missing'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DOCUMENTS TAB */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">Uploaded Supporting Documents</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {documents.map((doc) => (
                  <div key={doc.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="font-bold text-xs text-slate-900 block truncate max-w-[200px]">
                            {doc.documentName}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {doc.documentType} • {(doc.fileSize / 1024).toFixed(0)} KB
                          </span>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          doc.verificationStatus === 'VERIFIED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : doc.verificationStatus === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {doc.verificationStatus}
                      </span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-400 text-[11px]">
                        Uploaded by {doc.uploadedByUserName}
                      </span>
                      {doc.verificationStatus === 'PENDING' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              admissionDocumentService.updateVerificationStatus(doc.id, 'VERIFIED', undefined, session);
                              onUpdated();
                            }}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-semibold"
                          >
                            Verify
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const reason = prompt('Rejection reason (e.g. illegible photocopy, expired doc):');
                              if (reason) {
                                admissionDocumentService.updateVerificationStatus(doc.id, 'REJECTED', reason, session);
                                onUpdated();
                              }
                            }}
                            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-md text-[11px] font-semibold"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TASKS TAB */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <form onSubmit={handleAddTask} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  placeholder="New follow-up task description..."
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="flex-1 min-w-[200px] text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="text-xs px-3 py-2 border border-slate-300 rounded-lg"
                />
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as any)}
                  className="text-xs px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
                <button
                  type="submit"
                  className="text-xs px-4 py-2 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800 transition"
                >
                  Add Task
                </button>
              </form>

              <div className="space-y-2">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={task.status === 'COMPLETED'}
                        onChange={(e) => {
                          admissionTaskService.updateTaskStatus(
                            task.id,
                            e.target.checked ? 'COMPLETED' : 'OPEN',
                            session
                          );
                          onUpdated();
                        }}
                        className="rounded-sm text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <span className={`font-semibold ${task.status === 'COMPLETED' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {task.title}
                        </span>
                        <span className="text-[11px] text-slate-400 block">
                          Due: {task.dueDate} • Assigned: {task.assignedUserName}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        task.priority === 'URGENT'
                          ? 'bg-rose-100 text-rose-800'
                          : task.priority === 'HIGH'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {task.priority}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COMMUNICATIONS TAB */}
          {activeTab === 'comms' && (
            <div className="space-y-4">
              <form onSubmit={handleAddCommunication} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Log Communication Touchpoint</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={commChannel}
                    onChange={(e) => setCommChannel(e.target.value as any)}
                    className="text-xs px-3 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="EMAIL">Email</option>
                    <option value="PHONE">Phone Call</option>
                    <option value="IN_PERSON">In-Person Meeting</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Subject..."
                    value={commSubject}
                    onChange={(e) => setCommSubject(e.target.value)}
                    className="sm:col-span-2 text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Summary of interaction..."
                  value={commSummary}
                  onChange={(e) => setCommSummary(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  className="text-xs px-4 py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition"
                >
                  Log Communication
                </button>
              </form>

              <div className="space-y-3">
                {comms.map((c) => (
                  <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{c.subject}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 font-mono text-slate-700">
                          {c.channel}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(c.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{c.summary}</p>
                    <p className="text-[11px] text-slate-400 mt-2">Logged by {c.staffUserName}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STAFF NOTES TAB (Strictly Confidential) */}
          {activeTab === 'notes' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-800 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Confidential Internal Notes</p>
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    Notes entered here are strictly visible to verified staff and admissions committee members. They are NEVER exposed to the applicant portal or public API endpoints.
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddNote} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={newNoteCategory}
                    onChange={(e) => setNewNoteCategory(e.target.value as any)}
                    className="text-xs px-3 py-1.5 border border-slate-300 rounded-lg"
                  >
                    <option value="REVIEW">Academic Review</option>
                    <option value="VERIFICATION">Document Verification</option>
                    <option value="FOLLOWUP">Follow-up Call</option>
                    <option value="GENERAL">General Staff Memo</option>
                  </select>

                  <select
                    value={newNoteScope}
                    onChange={(e) => setNewNoteScope(e.target.value as any)}
                    className="text-xs px-3 py-1.5 border border-slate-300 rounded-lg"
                  >
                    <option value="STAFF_ONLY">Staff Only</option>
                    <option value="ADMISSION_COMMITTEE">Admissions Committee</option>
                    <option value="CONFIDENTIAL_ADMIN">Confidential (Admin Only)</option>
                  </select>
                </div>

                <textarea
                  rows={3}
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="Record confidential admissions committee impressions, background check notes, or special circumstances..."
                  className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="text-xs px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl shadow-xs transition flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> Post Staff Note
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {notes.map((n) => (
                  <div key={n.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">{n.authorName}</span>
                        <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
                          {n.authorRole}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 bg-purple-50 text-purple-700 font-semibold rounded-md border border-purple-100">
                          {n.category}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{n.noteText}</p>
                    <div className="mt-2 text-[10px] text-slate-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Visibility: {n.visibilityScope}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 9: EVALUATION SCORE SUMMARY */}
          {activeTab === 'evaluation' && (
            <div className="space-y-6">
              {/* Score Snapshot Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Calculated Total</span>
                  <span className="text-2xl font-extrabold text-slate-900 font-mono mt-1 block">
                    {applicationEvalSummary?.calculatedScore ?? 'N/A'}%
                  </span>
                  <span className="text-[11px] text-slate-500">Weighted normalized score</span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Passing Threshold</span>
                  <span className="text-2xl font-extrabold text-slate-900 font-mono mt-1 block">
                    {applicationEvalSummary?.passingThreshold ?? 65}%
                  </span>
                  <span className="text-[11px] text-slate-500">Configured plan minimum</span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Evaluation Status</span>
                  <span className="text-sm font-extrabold mt-2 block">
                    {applicationEvalSummary?.isPassing ? (
                      <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                        ✓ PASSED THRESHOLD
                      </span>
                    ) : (
                      <span className="text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                        PENDING / INCOMPLETE
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-1 block">Deterministic calculation</span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Plan Version</span>
                  <span className="text-lg font-bold text-slate-900 font-mono mt-1 block">
                    Version {applicationEvalSummary?.planVersion ?? 1}
                  </span>
                  <span className="text-[11px] text-slate-500">Locked to application</span>
                </div>
              </div>

              {/* Criteria Score Breakdown Table */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Weighted Criteria Performance Breakdown
                  </h4>
                  <span className="text-xs text-slate-500">
                    Calculated: {applicationEvalSummary?.calculatedAt ?? 'Draft'}
                  </span>
                </div>

                {applicationEvalSummary?.criteriaScores && applicationEvalSummary.criteriaScores.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] border-y border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Criterion</th>
                          <th className="py-2.5 px-3">Category</th>
                          <th className="py-2.5 px-3">Method</th>
                          <th className="py-2.5 px-3">Raw Score</th>
                          <th className="py-2.5 px-3">Normalized</th>
                          <th className="py-2.5 px-3">Weight</th>
                          <th className="py-2.5 px-3">Contribution</th>
                          <th className="py-2.5 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {applicationEvalSummary.criteriaScores.map((c) => (
                          <tr key={c.criterionId}>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{c.criterionName}</td>
                            <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">{c.category}</td>
                            <td className="py-2.5 px-3">
                              <span className="px-1.5 py-0.5 rounded-sm bg-slate-100 text-slate-700 text-[10px] font-mono">
                                {c.method}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold">
                              {c.rawScore} / {c.maxScore}
                            </td>
                            <td className="py-2.5 px-3 font-mono">{Math.round(c.normalizedScore)}%</td>
                            <td className="py-2.5 px-3 font-mono text-slate-600">{c.weight}%</td>
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                              {Math.round(c.weightedScore * 10) / 10} pts
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  c.passed
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {c.passed ? 'PASSED' : 'DEFICIENT'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-slate-400 italic">
                    Evaluation criteria scores not yet computed. Diagnostic assessments or interviews pending.
                  </div>
                )}
              </div>

              {/* Decision Readiness Checklist */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Factual Decision Readiness Checklist
                  </h4>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      decisionReadiness.isReady
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {decisionReadiness.isReady ? 'READY FOR REVIEW BOARD' : 'PREREQUISITES INCOMPLETE'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {decisionReadiness.checklist.map((item) => (
                    <div
                      key={item.code}
                      className="p-3 bg-white rounded-lg border border-slate-200 flex items-start gap-2.5"
                    >
                      {item.satisfied ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-bold text-slate-900">{item.label}</div>
                        <div className="text-[11px] text-slate-500">{item.details}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 10: ENTRANCE DIAGNOSTIC ASSESSMENTS */}
          {activeTab === 'assessments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Candidate Entrance Diagnostic Tests ({applicationAssessments.length})
                  </h4>
                  <p className="text-xs text-slate-500">
                    Proctored diagnostic assessments, room allocation, invigilators, and scored results.
                  </p>
                </div>
              </div>

              {applicationAssessments.length > 0 ? (
                <div className="space-y-3">
                  {applicationAssessments.map((asmt) => (
                    <div key={asmt.id} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-xs">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md border border-blue-200">
                            {asmt.assessmentType}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 mt-1">{asmt.title}</h4>
                          <p className="text-xs text-slate-500">
                            Room: {asmt.locationRoom} • {asmt.scheduledDate} ({asmt.startTime} - {asmt.endTime})
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">Score</span>
                          <span className="text-lg font-extrabold text-emerald-700 font-mono">
                            {asmt.scoredMarks !== undefined
                              ? `${asmt.scoredMarks}/${asmt.totalMaxMarks} (${asmt.percentageScore}%)`
                              : 'Pending Grade'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-100">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block">Attendance</span>
                          <span className="font-semibold text-slate-800">{asmt.attendanceStatus}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block">Invigilator</span>
                          <span className="font-semibold text-slate-800">{asmt.invigilatorUserName || 'Staff'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block">Status</span>
                          <span className="font-semibold text-slate-800">{asmt.status}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 italic bg-slate-50 rounded-xl border border-slate-200">
                  No entrance assessment currently scheduled for this candidate.
                </div>
              )}
            </div>
          )}

          {/* TAB 11: MULTI-PANEL INTERVIEWS */}
          {activeTab === 'interviews' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Interview Panels & Dialogues ({applicationInterviews.length})
                  </h4>
                  <p className="text-xs text-slate-500">
                    Candidate and parent structured interview sessions, panel evaluation rubrics, and formal recommendations.
                  </p>
                </div>
              </div>

              {applicationInterviews.length > 0 ? (
                <div className="space-y-4">
                  {applicationInterviews.map((intv) => (
                    <div key={intv.id} className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 shadow-xs">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-200">
                            {intv.interviewType.replace('_', ' ')}
                          </span>
                          <h4 className="text-base font-bold text-slate-900 mt-1">{intv.applicantName}</h4>
                          <p className="text-xs text-slate-500">
                            Location: {intv.roomLocation} • {intv.scheduledDate} at {intv.startTime} ({intv.durationMinutes} mins)
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">Overall Rating</span>
                          <span className="text-lg font-extrabold text-slate-900 font-mono">
                            {intv.overallScore !== undefined ? `${intv.overallScore}/100` : 'Pending'}
                          </span>
                          <span className="text-xs font-bold text-emerald-600 block mt-0.5 uppercase">
                            {intv.outcome}
                          </span>
                        </div>
                      </div>

                      {/* Panel Members */}
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                          Panel Members & Individual Scores
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {intv.panel.map((p) => (
                            <div key={p.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900">{p.userName}</span>
                                <span className="font-mono font-bold text-emerald-700">
                                  {p.individualScore !== undefined ? `${p.individualScore} pts` : '—'}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-500 block">{p.roleInPanel}</span>
                              {p.individualComments && (
                                <p className="text-[11px] text-slate-600 italic mt-1 bg-white p-1.5 rounded-md border border-slate-200">
                                  "{p.individualComments}"
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Structured Notes */}
                      {intv.structuredNotes && (
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                          <h5 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                            Structured Rubric Observations
                          </h5>
                          <div className="space-y-1">
                            <div><strong className="text-slate-800">Strengths:</strong> {intv.structuredNotes.strengths}</div>
                            <div><strong className="text-slate-800">Concerns:</strong> {intv.structuredNotes.concerns || 'None'}</div>
                            <div><strong className="text-slate-800">Observations:</strong> {intv.structuredNotes.observations}</div>
                            <div><strong className="text-slate-800">Formal Recommendation:</strong> {intv.structuredNotes.recommendation}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 italic bg-slate-50 rounded-xl border border-slate-200">
                  No interview panel scheduled for this candidate.
                </div>
              )}
            </div>
          )}

          {/* TAB 12: DECISION & OFFER */}
          {activeTab === 'decision' && (
            <div className="space-y-6">
              {/* Decision Record Box */}
              {applicationDecision ? (
                <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
                        Official Decision Record
                      </span>
                      <h3 className="text-lg font-bold text-slate-900 mt-2">
                        Admission Decision: {applicationDecision.decision}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Authorized on {applicationDecision.decisionDate} by {applicationDecision.decisionMakerUserName} ({applicationDecision.decisionMakerRole})
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Score Snapshot</span>
                      <span className="text-xl font-extrabold text-slate-900 font-mono">
                        {applicationDecision.evaluationScoreSnapshot}%
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <span className="font-bold text-slate-800">Reason Category: {applicationDecision.reasonCategory}</span>
                    <p className="text-slate-600 leading-relaxed">{applicationDecision.reasonDetails}</p>
                  </div>

                  {applicationDecision.hasManualOverride && (
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs space-y-1 text-amber-950">
                      <span className="font-bold flex items-center gap-1.5 text-amber-900">
                        <AlertTriangle className="w-3.5 h-3.5" /> Manual Executive Override Applied
                      </span>
                      <p>{applicationDecision.overrideReason}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center text-xs text-slate-500 space-y-1">
                  <p className="font-bold text-slate-700">No Final Admission Decision Authorized</p>
                  <p>Candidate is currently progressing through evaluation and interview workflows.</p>
                </div>
              )}

              {/* Waitlist Status Box (if applicable) */}
              {applicationWaitlist && (
                <div className="p-5 bg-amber-50/50 border border-amber-200 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 uppercase">Waitlist Placement</span>
                    <span className="font-extrabold font-mono text-base text-amber-900">
                      Position #{applicationWaitlist.position}
                    </span>
                  </div>
                  <p className="text-amber-800">{applicationWaitlist.notes}</p>
                  <span className="text-[11px] text-amber-700 block">
                    Placed: {applicationWaitlist.createdDate} by {applicationWaitlist.createdBy} • Priority: {applicationWaitlist.priorityCategory}
                  </span>
                </div>
              )}

              {/* Formal Offer Package (if applicable) */}
              {applicationOffer && (
                <div className="p-5 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-emerald-900 uppercase block">Formal Offer Issued</span>
                      <span className="font-mono font-bold text-sm text-emerald-900">{applicationOffer.offerNumber}</span>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-100 text-emerald-800">
                      {applicationOffer.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-emerald-200/60">
                    <div>
                      <span className="text-[10px] text-emerald-700 uppercase block">Issue Date</span>
                      <span className="font-semibold text-emerald-900">{applicationOffer.issueDate}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-700 uppercase block">Expiration Date</span>
                      <span className="font-semibold text-emerald-900">{applicationOffer.expiryDate}</span>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-emerald-200 space-y-1">
                    <span className="font-bold text-slate-800 block">Offer Conditions:</span>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                      {applicationOffer.conditions.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>

                  {applicationOffer.responseDate && (
                    <div className="p-2.5 bg-emerald-100/70 rounded-lg text-emerald-950 font-semibold">
                      Responded by: {applicationOffer.respondedByUserName} ({applicationOffer.respondedRelationship}) on{' '}
                      {new Date(applicationOffer.responseDate).toLocaleString()}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Override Modal Sub-dialog */}
        {showOverrideModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/40">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-5 space-y-4">
              <h4 className="text-sm font-bold text-slate-900">Authorize Deadline Extension</h4>
              <p className="text-xs text-slate-500">
                Grant an official exception permitting application submission past cycle closing date.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Permitted Deadline</label>
                <input
                  type="date"
                  value={overrideDate}
                  onChange={(e) => setOverrideDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Official Reason for Extension</label>
                <textarea
                  rows={2}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Diplomatic relocation papers delayed by foreign embassy..."
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOverrideModal(false)}
                  className="text-xs px-3 py-1.5 text-slate-600 bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyOverride}
                  className="text-xs px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold"
                >
                  Approve Override
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

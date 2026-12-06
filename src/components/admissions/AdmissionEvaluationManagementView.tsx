/**
 * The Great Garden School OS - Admission Evaluation Management View
 * Unified hub for Evaluation Plans, Criteria Rubrics, Eligibility Rules,
 * Assessment Sessions, Question Bank, Evaluator Workspaces, Interviews, and Moderation.
 */

import React, { useState } from 'react';
import {
  Layers,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck,
  Filter,
  GraduationCap,
  HelpCircle,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  UserCheck,
  Users,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  Sliders,
  Eye,
  EyeOff,
  Building,
} from 'lucide-react';
import {
  AdmissionEvaluationPlan,
  AdmissionEligibilityRule,
  AdmissionQuestion,
  AdmissionAssessmentSession,
  AdmissionAssessment,
  AdmissionInterview,
  AdmissionApplication,
  Applicant,
  AdmissionEvaluatorAssignment,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { admissionEvaluationPlanService } from '../../services/admissions/admissionEvaluationPlanService';
import { admissionEligibilityService } from '../../services/admissions/admissionEligibilityService';
import { admissionQuestionBankService } from '../../services/admissions/admissionQuestionBankService';
import { admissionAssessmentService } from '../../services/admissions/admissionAssessmentService';
import { admissionEvaluatorService } from '../../services/admissions/admissionEvaluatorService';
import { admissionInterviewService } from '../../services/admissions/admissionInterviewService';
import { admissionModerationService } from '../../services/admissions/admissionModerationService';

interface AdmissionEvaluationManagementViewProps {
  session: UserSession | null;
  campusId?: string;
  applications: AdmissionApplication[];
  applicants: Applicant[];
  onOpenApplication: (app: AdmissionApplication) => void;
  onRefresh: () => void;
}

export const AdmissionEvaluationManagementView: React.FC<AdmissionEvaluationManagementViewProps> = ({
  session,
  campusId,
  applications,
  applicants,
  onOpenApplication,
  onRefresh,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<
    'plans' | 'eligibility' | 'assessments' | 'questions' | 'evaluator_workspace' | 'interviews' | 'moderation'
  >('plans');

  const orgId = session?.organizationId || 'org_the_great_garden';

  // Domain data
  const plans = admissionEvaluationPlanService.getPlans({ organizationId: orgId, campusId });
  const eligibilityRules = admissionEligibilityService.getRules({ organizationId: orgId, campusId });
  const assessmentSessions = admissionAssessmentService.getSessions({ organizationId: orgId, campusId });
  const assessments = admissionAssessmentService.getAssessments({ organizationId: orgId, campusId });
  const questions = admissionQuestionBankService.getQuestions({ organizationId: orgId });
  const interviews = admissionInterviewService.getInterviews({ organizationId: orgId, campusId });
  const evaluatorAssignments = admissionEvaluatorService.getAssignments({ organizationId: orgId, campusId });
  const calibrationMetrics = admissionModerationService.getCalibrationMetrics(orgId, campusId);

  // Question bank state
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [showConfidentialKeys, setShowConfidentialKeys] = useState(false);

  // New assessment session modal state
  const [showNewSessionModal, setShowNewSessionModal] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [sessionStart, setSessionStart] = useState('09:00');
  const [sessionEnd, setSessionEnd] = useState('11:00');
  const [sessionRoom, setSessionRoom] = useState('');
  const [sessionCapacity, setSessionCapacity] = useState(25);

  // Schedule assessment modal state
  const [showScheduleAsmtModal, setShowScheduleAsmtModal] = useState(false);
  const [selectedAppForAsmt, setSelectedAppForAsmt] = useState<string>('');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [asmtTitle, setAsmtTitle] = useState('Entrance Diagnostic Assessment');

  // Schedule interview modal state
  const [showScheduleInterviewModal, setShowScheduleInterviewModal] = useState(false);
  const [selectedAppForInterview, setSelectedAppForInterview] = useState<string>('');
  const [interviewType, setInterviewType] = useState<'STUDENT' | 'PARENT' | 'JOINT_FAMILY'>('JOINT_FAMILY');
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewTime, setInterviewTime] = useState('10:00');
  const [interviewRoom, setInterviewRoom] = useState('Admissions Suite A');

  // Score entry modal state
  const [scoringAssessment, setScoringAssessment] = useState<AdmissionAssessment | null>(null);
  const [scoreMarks, setScoreMarks] = useState<number>(0);
  const [scoreComments, setScoreComments] = useState('');

  // Handle create session
  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionTitle || !sessionDate || !sessionRoom) return;

    admissionAssessmentService.createSession(
      {
        organizationId: orgId,
        campusId: campusId || 'campus_tgg_main',
        campusName: 'Main Campus',
        cycleId: 'cycle_2027_28',
        title: sessionTitle,
        scheduledDate: sessionDate,
        startTime: sessionStart,
        endTime: sessionEnd,
        locationRoom: sessionRoom,
        capacity: Number(sessionCapacity),
        status: 'SCHEDULED',
      },
      session
    );

    setShowNewSessionModal(false);
    setSessionTitle('');
    setSessionRoom('');
    onRefresh();
  };

  // Handle schedule assessment
  const handleScheduleAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    const app = applications.find((a) => a.id === selectedAppForAsmt);
    if (!app) return;

    const sess = assessmentSessions.find((s) => s.id === selectedSessionId);

    admissionAssessmentService.scheduleAssessment(
      {
        organizationId: app.organizationId,
        campusId: app.campusId,
        cycleId: app.admissionCycleId,
        offeringId: app.admissionOfferingId,
        applicationId: app.id,
        applicantId: app.applicantId,
        applicantName: app.applicantName,
        evaluationPlanId: 'eval_plan_g1_2027',
        assessmentSessionId: sess?.id,
        assessmentType: 'Academic Diagnostic Test',
        title: asmtTitle,
        scheduledDate: sess?.scheduledDate || new Date().toISOString().split('T')[0],
        startTime: sess?.startTime || '09:00',
        endTime: sess?.endTime || '11:00',
        locationRoom: sess?.locationRoom || 'Hall A',
        status: 'SCHEDULED',
        attendanceStatus: 'EXPECTED',
        totalMaxMarks: 50,
      },
      session
    );

    setShowScheduleAsmtModal(false);
    setSelectedAppForAsmt('');
    onRefresh();
  };

  // Handle schedule interview
  const handleScheduleInterview = (e: React.FormEvent) => {
    e.preventDefault();
    const app = applications.find((a) => a.id === selectedAppForInterview);
    if (!app) return;

    admissionInterviewService.scheduleInterview(
      {
        organizationId: app.organizationId,
        campusId: app.campusId,
        campusName: app.campusName,
        cycleId: app.admissionCycleId,
        offeringId: app.admissionOfferingId,
        applicationId: app.id,
        applicantId: app.applicantId,
        applicantName: app.applicantName,
        interviewType,
        scheduledDate: interviewDate,
        startTime: interviewTime,
        durationMinutes: 45,
        roomLocation: interviewRoom,
        status: 'SCHEDULED',
        panel: [
          {
            id: 'pnl_dir',
            userId: session?.userId || 'user_adm_01',
            userName: session?.fullName || 'Sarah Jenkins',
            roleInPanel: 'Admissions Director',
            status: 'ASSIGNED',
          },
          {
            id: 'pnl_coord',
            userId: 'user_coord_01',
            userName: 'Academic Coordinator',
            roleInPanel: 'Panelist',
            status: 'ASSIGNED',
          },
        ],
      },
      session
    );

    setShowScheduleInterviewModal(false);
    setSelectedAppForInterview('');
    onRefresh();
  };

  // Submit test score
  const handleSubmitScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoringAssessment) return;

    admissionAssessmentService.submitAssessmentScore(
      {
        organizationId: scoringAssessment.organizationId,
        campusId: scoringAssessment.campusId,
        assessmentId: scoringAssessment.id,
        applicationId: scoringAssessment.applicationId,
        applicantId: scoringAssessment.applicantId,
        criterionId: 'crit_general_eval',
        rawScore: Number(scoreMarks),
        maxScore: scoringAssessment.totalMaxMarks,
        evaluatorUserId: session?.userId || 'user_evaluator_01',
        evaluatorUserName: session?.fullName || 'Assigned Evaluator',
        comments: scoreComments,
        status: 'SUBMITTED',
      },
      session
    );

    setScoringAssessment(null);
    setScoreMarks(0);
    setScoreComments('');
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header and Subtab Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              Phase 16B • Admissions Evaluation & Assessment
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 mt-1">
              Evaluation Plans, Tests, Interviews & Moderation
            </h2>
            <p className="text-xs text-slate-500">
              Version-controlled criteria plans, entrance test administration, multi-panel interviews, and score calibration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewSessionModal(true)}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" /> New Assessment Session
            </button>
            <button
              type="button"
              onClick={() => setShowScheduleAsmtModal(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <Calendar className="w-3.5 h-3.5" /> Schedule Test
            </button>
            <button
              type="button"
              onClick={() => setShowScheduleInterviewModal(true)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <Users className="w-3.5 h-3.5" /> Schedule Interview
            </button>
          </div>
        </div>

        {/* Subtabs Bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {[
            { id: 'plans', label: `Evaluation Plans (${plans.length})`, icon: Layers },
            { id: 'eligibility', label: `Eligibility Rules (${eligibilityRules.length})`, icon: Shield },
            { id: 'assessments', label: `Entrance Tests (${assessments.length})`, icon: FileCheck },
            { id: 'questions', label: `Question Bank (${questions.length})`, icon: HelpCircle },
            { id: 'evaluator_workspace', label: `Evaluator Workspace (${evaluatorAssignments.length})`, icon: UserCheck },
            { id: 'interviews', label: `Interview Panels (${interviews.length})`, icon: Users },
            { id: 'moderation', label: 'Moderation & Calibration', icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUBTAB 1: EVALUATION PLANS */}
      {activeSubTab === 'plans' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 hover:border-slate-300 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {plan.status}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">
                        Version {plan.version}
                      </span>
                      <span className="text-xs text-slate-500">{plan.campusName}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{plan.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{plan.offeringDisplayName}</p>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Passing Threshold</span>
                    <span className="text-lg font-extrabold text-emerald-600 font-mono">
                      {plan.passingThreshold}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {plan.description}
                </p>

                {/* Criteria breakdown */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Criteria & Weighting ({plan.criteria.length})</span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      Total: {plan.criteria.reduce((s, c) => s + c.weight, 0)}%
                    </span>
                  </h4>

                  <div className="space-y-2">
                    {plan.criteria.map((crit) => (
                      <div
                        key={crit.id}
                        className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{crit.name}</span>
                            <span className="px-1.5 py-0.5 rounded-sm bg-slate-200 text-slate-700 text-[10px] font-mono">
                              {crit.method}
                            </span>
                            {crit.required && (
                              <span className="text-[10px] text-rose-500 font-semibold">*Required</span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 block">
                            Evaluator: {crit.evaluatorType} • Max Score: {crit.maxScore}
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-extrabold text-slate-900 font-mono">
                            {crit.weight}%
                          </span>
                          <span className="text-[10px] text-slate-400 block">weight</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Created by: {plan.createdBy}</span>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        admissionEvaluationPlanService.createVersionedPlan(
                          plan,
                          { name: `${plan.name} (v${plan.version + 1})` },
                          session
                        );
                        onRefresh();
                      } catch (e: any) {
                        alert(e.message);
                      }
                    }}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 hover:underline"
                  >
                    Create New Version (v{plan.version + 1})
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: ELIGIBILITY ENGINE RULES */}
      {activeSubTab === 'eligibility' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Institutional Eligibility Rules</h3>
              <p className="text-xs text-slate-500">
                Deterministic prerequisite rules evaluated against applicant DOB, verification documents, and deadlines.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold rounded-lg border border-emerald-200">
              Deterministic Engine Active
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-y border-slate-200">
                <tr>
                  <th className="py-3 px-4">Rule Code</th>
                  <th className="py-3 px-4">Name & Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Threshold / Parameters</th>
                  <th className="py-3 px-4">Mandatory</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {eligibilityRules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{rule.code}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{rule.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{rule.description}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[10px]">
                        {rule.ruleType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-mono text-[11px]">
                      {rule.ruleType === 'AGE_WINDOW'
                        ? `${rule.minAgeMonths} - ${rule.maxAgeMonths} mos (Cutoff: ${rule.cutoffDate})`
                        : rule.ruleType === 'DOCUMENTS'
                        ? rule.requiredDocumentTypes?.join(', ')
                        : 'Rule satisfied on submission'}
                    </td>
                    <td className="py-3 px-4">
                      {rule.isRequired ? (
                        <span className="text-rose-600 font-bold">Mandatory</span>
                      ) : (
                        <span className="text-slate-500">Optional</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ACTIVE
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 3: ENTRANCE ASSESSMENTS & SESSIONS */}
      {activeSubTab === 'assessments' && (
        <div className="space-y-5">
          {/* Assessment Sessions Overview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Entrance Assessment Sessions & Room Allocation</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assessmentSessions.map((sess) => (
                <div
                  key={sess.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 hover:bg-slate-50 transition"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                        {sess.status}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-1">{sess.title}</h4>
                      <p className="text-xs text-slate-500">{sess.campusName}</p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-900 font-mono">
                        {sess.assignedCount} / {sess.capacity}
                      </span>
                      <span className="text-[10px] text-slate-400 block">capacity filled</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t border-slate-200/60">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Schedule</span>
                      <span className="font-semibold text-slate-800">
                        {sess.scheduledDate} ({sess.startTime} - {sess.endTime})
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Room Location</span>
                      <span className="font-semibold text-slate-800">{sess.locationRoom}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Individual Scheduled Assessments */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Individual Candidate Diagnostic Tests</h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-y border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Applicant</th>
                    <th className="py-3 px-4">Assessment Title</th>
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Room Location</th>
                    <th className="py-3 px-4">Attendance</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assessments.map((asmt) => (
                    <tr key={asmt.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3 px-4 font-bold text-slate-900">{asmt.applicantName}</td>
                      <td className="py-3 px-4 text-slate-700">{asmt.title}</td>
                      <td className="py-3 px-4 text-slate-600 font-mono">
                        {asmt.scheduledDate} {asmt.startTime}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{asmt.locationRoom}</td>
                      <td className="py-3 px-4">
                        <select
                          value={asmt.attendanceStatus}
                          onChange={(e) => {
                            admissionAssessmentService.recordAttendance(
                              asmt.id,
                              e.target.value as any,
                              session
                            );
                            onRefresh();
                          }}
                          className="text-xs bg-slate-100 font-semibold text-slate-800 rounded-md px-2 py-1 border border-slate-300 cursor-pointer"
                        >
                          <option value="EXPECTED">EXPECTED</option>
                          <option value="PRESENT">PRESENT</option>
                          <option value="ABSENT">ABSENT</option>
                          <option value="EXCUSED">EXCUSED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold">
                        {asmt.scoredMarks !== undefined ? (
                          <span className="text-emerald-700">
                            {asmt.scoredMarks}/{asmt.totalMaxMarks} ({asmt.percentageScore}%)
                          </span>
                        ) : (
                          <span className="text-slate-400">Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            asmt.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {asmt.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setScoringAssessment(asmt);
                            setScoreMarks(asmt.scoredMarks || 0);
                          }}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg text-[11px] transition"
                        >
                          Grade Test
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: QUESTION BANK */}
      {activeSubTab === 'questions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Admissions Diagnostic Question Bank</h3>
              <p className="text-xs text-slate-500">
                Grade-level categorized items with confidential answer keys (restricted to authorized evaluators).
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfidentialKeys(!showConfidentialKeys)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                  showConfidentialKeys
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {showConfidentialKeys ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showConfidentialKeys ? 'Hide Answer Keys' : 'Reveal Answer Keys (Staff)'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {questions.map((q) => (
              <div
                key={q.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 hover:bg-slate-50 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 text-[10px] font-bold">
                      {q.gradeLevelName}
                    </span>
                    <span className="text-xs font-bold text-slate-700">{q.subjectCategory}</span>
                  </div>
                  <span className="text-xs font-extrabold text-slate-900 font-mono">
                    {q.maxMarks} Marks
                  </span>
                </div>

                <p className="text-xs text-slate-900 font-medium leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
                  {q.questionText}
                </p>

                {q.options && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {q.options.map((opt) => (
                      <div
                        key={opt.id}
                        className="text-[11px] p-1.5 bg-slate-100 rounded-md text-slate-700"
                      >
                        • {opt.text}
                      </div>
                    ))}
                  </div>
                )}

                {showConfidentialKeys && q.correctAnswerKey && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-900 font-mono">
                    <span className="font-bold">Confidential Answer Key:</span> {q.correctAnswerKey}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 5: EVALUATOR WORKSPACE */}
      {activeSubTab === 'evaluator_workspace' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Evaluator Assignments & Recusal Registry</h3>
              <p className="text-xs text-slate-500">
                Assigned evaluation workflows with mandatory conflict of interest disclosures.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 bg-purple-50 text-purple-700 font-bold rounded-lg border border-purple-200">
              Role Scoped
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-y border-slate-200">
                <tr>
                  <th className="py-3 px-4">Evaluator</th>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Conflict Status</th>
                  <th className="py-3 px-4">Workflow Status</th>
                  <th className="py-3 px-4 text-right">Conflict Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {evaluatorAssignments.map((asgn) => (
                  <tr key={asgn.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{asgn.evaluatorUserName}</div>
                      <div className="text-[11px] text-slate-500">{asgn.evaluatorEmail}</div>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{asgn.applicantName}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 font-mono text-[10px]">
                        {asgn.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {asgn.conflictDeclaration ? (
                        asgn.conflictDeclaration.hasConflict ? (
                          <span className="text-rose-600 font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" /> Conflict Declared (Recused)
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> No Conflict Declared
                          </span>
                        )
                      ) : (
                        <span className="text-amber-600 font-semibold">Declaration Pending</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          asgn.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : asgn.status === 'RECUSED'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {asgn.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {asgn.status !== 'RECUSED' && (
                        <button
                          type="button"
                          onClick={() => {
                            const conf = confirm(
                              `Do you want to declare a conflict of interest and recuse ${asgn.evaluatorUserName} from evaluating ${asgn.applicantName}?`
                            );
                            if (conf) {
                              admissionEvaluatorService.declareConflict(
                                asgn.id,
                                true,
                                'Familial or personal relationship disclosed.',
                                session
                              );
                              onRefresh();
                            }
                          }}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-[11px] border border-rose-200 transition"
                        >
                          Declare Recusal
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 6: INTERVIEW PANELS */}
      {activeSubTab === 'interviews' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {interviews.map((intv) => (
              <div
                key={intv.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                        {intv.interviewType.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-slate-500 font-semibold">{intv.campusName}</span>
                    </div>
                    <h4 className="text-base font-bold text-slate-900">{intv.applicantName}</h4>
                    <p className="text-xs text-slate-500">
                      Room: {intv.roomLocation} • {intv.scheduledDate} at {intv.startTime} ({intv.durationMinutes}m)
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Overall Score</span>
                    <span className="text-lg font-extrabold text-slate-900 font-mono">
                      {intv.overallScore !== undefined ? `${intv.overallScore}/100` : 'Pending'}
                    </span>
                  </div>
                </div>

                {/* Panel Members */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Panel Composition ({intv.panel.length})
                  </span>
                  <div className="space-y-1">
                    {intv.panel.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 border border-slate-200/60"
                      >
                        <div>
                          <span className="font-bold text-slate-900">{p.userName}</span>
                          <span className="text-[11px] text-slate-500 ml-1.5">({p.roleInPanel})</span>
                        </div>
                        <div className="text-right">
                          {p.individualScore !== undefined ? (
                            <span className="font-mono font-bold text-emerald-700">{p.individualScore}/100</span>
                          ) : (
                            <span className="text-slate-400 italic">Not graded</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Structured Notes Snapshot */}
                {intv.structuredNotes && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-800 font-bold">
                      <span>Recommendation:</span>
                      <span className="text-emerald-700 uppercase font-mono">{intv.outcome}</span>
                    </div>
                    <p className="text-slate-600 italic">"{intv.structuredNotes.recommendation}"</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 7: MODERATION & CALIBRATION */}
      {activeSubTab === 'moderation' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Cross-Panel Calibration & Leniency Analysis</h3>
                <p className="text-xs text-slate-500">
                  Statistical scoring variance across admissions evaluators to prevent grade inflation or undue severity.
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Campus Mean Score</span>
                <span className="text-xl font-extrabold text-slate-900 font-mono">
                  {calibrationMetrics.averageCampusScore}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {calibrationMetrics.evaluatorStats.map((stat) => (
                <div
                  key={stat.evaluatorName}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">{stat.evaluatorName}</h4>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        stat.leniencyIndex === 'HIGH_LENIENCY'
                          ? 'bg-amber-100 text-amber-800'
                          : stat.leniencyIndex === 'STRICT'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {stat.leniencyIndex.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Evaluations</span>
                      <span className="font-bold text-slate-800 font-mono">{stat.evaluationsCount}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Average Score</span>
                      <span className="font-bold text-slate-800 font-mono">{stat.averageScore}%</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Mean Deviation</span>
                      <span className="font-bold text-slate-800 font-mono">
                        {stat.deviationFromCampusMean > 0 ? `+${stat.deviationFromCampusMean}` : stat.deviationFromCampusMean}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Score Variance</span>
                      <span className="font-bold text-slate-800 font-mono">{stat.variance}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: CREATE NEW ASSESSMENT SESSION */}
      {showNewSessionModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Create Assessment Session & Room Allocation</h3>

            <form onSubmit={handleCreateSession} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Session Title</label>
                <input
                  type="text"
                  required
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  placeholder="e.g. Grade 1 STEM Diagnostic - Cohort B"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Room Location</label>
                  <input
                    type="text"
                    required
                    value={sessionRoom}
                    onChange={(e) => setSessionRoom(e.target.value)}
                    placeholder="e.g. Hall B / Science Lab 3"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Start Time</label>
                  <input
                    type="time"
                    value={sessionStart}
                    onChange={(e) => setSessionStart(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">End Time</label>
                  <input
                    type="time"
                    value={sessionEnd}
                    onChange={(e) => setSessionEnd(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Max Capacity</label>
                  <input
                    type="number"
                    min={1}
                    value={sessionCapacity}
                    onChange={(e) => setSessionCapacity(Number(e.target.value))}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewSessionModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
                >
                  Save Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SCHEDULE ASSESSMENT FOR CANDIDATE */}
      {showScheduleAsmtModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Schedule Entrance Test for Candidate</h3>

            <form onSubmit={handleScheduleAssessment} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Select Candidate Application</label>
                <select
                  required
                  value={selectedAppForAsmt}
                  onChange={(e) => setSelectedAppForAsmt(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-hidden"
                >
                  <option value="">-- Choose Candidate --</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.applicantName} ({app.applicationNumber} - {app.gradeLevelName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Assessment Session / Room</label>
                <select
                  required
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-hidden"
                >
                  <option value="">-- Choose Session --</option>
                  {assessmentSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.scheduledDate} {s.startTime} • {s.locationRoom} • {s.assignedCount}/{s.capacity})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Diagnostic Title</label>
                <input
                  type="text"
                  required
                  value={asmtTitle}
                  onChange={(e) => setAsmtTitle(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowScheduleAsmtModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Assign & Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: SCHEDULE INTERVIEW */}
      {showScheduleInterviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Schedule Multi-Panel Interview</h3>

            <form onSubmit={handleScheduleInterview} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Candidate Application</label>
                <select
                  required
                  value={selectedAppForInterview}
                  onChange={(e) => setSelectedAppForInterview(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-hidden"
                >
                  <option value="">-- Choose Candidate --</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.applicantName} ({app.applicationNumber} - {app.gradeLevelName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Format</label>
                  <select
                    value={interviewType}
                    onChange={(e) => setInterviewType(e.target.value as any)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  >
                    <option value="JOINT_FAMILY">Joint Family Dialogue</option>
                    <option value="STUDENT">Student Candidate Only</option>
                    <option value="PARENT">Parents / Guardians Only</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Room Location</label>
                  <input
                    type="text"
                    required
                    value={interviewRoom}
                    onChange={(e) => setInterviewRoom(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Start Time</label>
                  <input
                    type="time"
                    value={interviewTime}
                    onChange={(e) => setInterviewTime(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowScheduleInterviewModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Schedule Panel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: GRADE TEST SCORE */}
      {scoringAssessment && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Grade Entrance Test Score</h3>
            <p className="text-xs text-slate-500">
              Candidate: <span className="font-bold text-slate-900">{scoringAssessment.applicantName}</span> • Total Marks: {scoringAssessment.totalMaxMarks}
            </p>

            <form onSubmit={handleSubmitScore} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Marks Awarded (Max: {scoringAssessment.totalMaxMarks})
                </label>
                <input
                  type="number"
                  min={0}
                  max={scoringAssessment.totalMaxMarks}
                  required
                  value={scoreMarks}
                  onChange={(e) => setScoreMarks(Number(e.target.value))}
                  className="w-full text-base font-bold font-mono p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Evaluator Notes & Feedback</label>
                <textarea
                  rows={3}
                  value={scoreComments}
                  onChange={(e) => setScoreComments(e.target.value)}
                  placeholder="Observations on computational readiness, problem solving, or reading speed..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setScoringAssessment(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
                >
                  Submit & Lock Score
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

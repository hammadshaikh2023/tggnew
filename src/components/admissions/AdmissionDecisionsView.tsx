/**
 * The Great Garden School OS - Admission Decisions & Offers View
 * Authorized human Review Board, Decision Readiness checking, Waitlist ranking, and Offer lifecycle.
 */

import React, { useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck,
  FileText,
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
  ExternalLink,
  ArrowUpDown,
  Building,
  Mail,
  Send,
  Printer,
} from 'lucide-react';
import {
  AdmissionApplication,
  Applicant,
  AdmissionDecisionRecord,
  AdmissionDecisionType,
  AdmissionWaitlistEntry,
  AdmissionOffer,
  AdmissionOffering,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { admissionDecisionService } from '../../services/admissions/admissionDecisionService';
import { admissionDecisionReadinessService } from '../../services/admissions/admissionDecisionReadinessService';
import { admissionWaitlistService } from '../../services/admissions/admissionWaitlistService';
import { admissionOfferService } from '../../services/admissions/admissionOfferService';
import { admissionEvaluationCalculationService } from '../../services/admissions/admissionEvaluationCalculationService';
import { admissionCycleService } from '../../services/admissions/admissionCycleService';

interface AdmissionDecisionsViewProps {
  session: UserSession | null;
  campusId?: string;
  applications: AdmissionApplication[];
  applicants: Applicant[];
  onOpenApplication: (app: AdmissionApplication) => void;
  onRefresh: () => void;
}

export const AdmissionDecisionsView: React.FC<AdmissionDecisionsViewProps> = ({
  session,
  campusId,
  applications,
  applicants,
  onOpenApplication,
  onRefresh,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'board' | 'waitlist' | 'offers'>('board');
  const [selectedOfferingFilter, setSelectedOfferingFilter] = useState<string>('ALL');

  const orgId = session?.organizationId || 'org_the_great_garden';

  // Domain data
  const offerings = admissionCycleService.getOfferings({ organizationId: orgId, campusId });
  const decisions = admissionDecisionService.getDecisions({ organizationId: orgId, campusId });
  const waitlist = admissionWaitlistService.getWaitlist({ organizationId: orgId, campusId });
  const offers = admissionOfferService.getOffers({ organizationId: orgId, campusId });

  // Decision Modal State
  const [decisionModalApp, setDecisionModalApp] = useState<AdmissionApplication | null>(null);
  const [selectedDecision, setSelectedDecision] = useState<AdmissionDecisionType>('OFFER');
  const [reasonCategory, setReasonCategory] = useState('ACADEMIC_EXCELLENCE');
  const [reasonDetails, setReasonDetails] = useState('');
  const [hasManualOverride, setHasManualOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');

  // Waitlist Reorder Modal State
  const [reorderEntry, setReorderEntry] = useState<AdmissionWaitlistEntry | null>(null);
  const [newWaitlistPos, setNewWaitlistPos] = useState<number>(1);
  const [reorderReason, setReorderReason] = useState('');

  // Offer Modal State
  const [showIssueOfferModal, setShowIssueOfferModal] = useState(false);
  const [offerApp, setOfferApp] = useState<AdmissionApplication | null>(null);
  const [offerExpiryDays, setOfferExpiryDays] = useState(14);
  const [conditionTranscripts, setConditionTranscripts] = useState(true);
  const [conditionHealth, setConditionHealth] = useState(true);
  const [conditionDeposit, setConditionDeposit] = useState(true);
  const [offerCustomNotes, setOfferCustomNotes] = useState('');

  // Offer Letter Preview Modal State
  const [previewOffer, setPreviewOffer] = useState<AdmissionOffer | null>(null);

  // Extend Offer Expiry Modal State
  const [extendingOffer, setExtendingOffer] = useState<AdmissionOffer | null>(null);
  const [newExpiryDate, setNewExpiryDate] = useState('');
  const [extensionReason, setExtensionReason] = useState('');

  // Handle finalize decision
  const handleFinalizeDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionModalApp) return;

    try {
      admissionDecisionService.finalizeDecision(
        decisionModalApp,
        selectedDecision,
        {
          reasonCategory,
          reasonDetails,
          hasManualOverride,
          overrideReason: hasManualOverride ? overrideReason : undefined,
        },
        session
      );

      setDecisionModalApp(null);
      setReasonDetails('');
      setHasManualOverride(false);
      setOverrideReason('');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to finalize decision.');
    }
  };

  // Handle reorder waitlist
  const handleReorderWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reorderEntry || !reorderReason.trim()) return;

    try {
      admissionWaitlistService.reorderApplicant(
        reorderEntry.id,
        Number(newWaitlistPos),
        reorderReason,
        session
      );
      setReorderEntry(null);
      setReorderReason('');
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle issue offer
  const handleIssueOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerApp) return;

    const conditions: string[] = [];
    if (conditionTranscripts) {
      conditions.push('Submission of official certified transcript from previous school prior to term start');
    }
    if (conditionHealth) {
      conditions.push('Completed institutional health examination and state immunization compliance record');
    }
    if (conditionDeposit) {
      conditions.push('Remittance of non-refundable tuition enrollment confirmation deposit within response deadline');
    }

    try {
      admissionOfferService.issueOffer(
        offerApp,
        {
          expiryDays: offerExpiryDays,
          conditions,
          notes: offerCustomNotes,
        },
        session
      );

      setShowIssueOfferModal(false);
      setOfferApp(null);
      setOfferCustomNotes('');
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle extend offer expiry
  const handleExtendOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendingOffer || !newExpiryDate || !extensionReason) return;

    try {
      admissionOfferService.extendOffer(
        extendingOffer.id,
        newExpiryDate,
        extensionReason,
        session
      );
      setExtendingOffer(null);
      setNewExpiryDate('');
      setExtensionReason('');
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Navigation and Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
              Phase 16B • Admissions Review Board
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 mt-1">
              Decision Board, Waitlist & Formal Offers
            </h2>
            <p className="text-xs text-slate-500">
              Human-authorized admission decisions, factual milestone readiness validation, ranked waitlists, and sequential offer numbering.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedOfferingFilter}
              onChange={(e) => setSelectedOfferingFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-xl px-3 py-2 cursor-pointer focus:outline-hidden"
            >
              <option value="ALL">All Grade Offerings</option>
              {offerings.map((off) => (
                <option key={off.id} value={off.id}>
                  {off.gradeName || off.displayName} ({off.campusName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Subtabs Bar */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {[
            { id: 'board', label: `Decision Review Board (${applications.length})`, icon: Award },
            { id: 'waitlist', label: `Waitlist Management (${waitlist.length})`, icon: Clock },
            { id: 'offers', label: `Admission Offers (${offers.length})`, icon: Mail },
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

      {/* SUBTAB 1: DECISION REVIEW BOARD */}
      {activeSubTab === 'board' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">Total In Review</span>
              <span className="text-2xl font-extrabold text-slate-900 mt-1 block font-mono">
                {applications.length}
              </span>
              <span className="text-[11px] text-slate-500">Across active cycles</span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-emerald-600 block">Decisions Finalized</span>
              <span className="text-2xl font-extrabold text-emerald-700 mt-1 block font-mono">
                {decisions.length}
              </span>
              <span className="text-[11px] text-slate-500">Human-authorized</span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-amber-600 block">Active Waitlisted</span>
              <span className="text-2xl font-extrabold text-amber-700 mt-1 block font-mono">
                {waitlist.filter((w) => w.status === 'ACTIVE').length}
              </span>
              <span className="text-[11px] text-slate-500">Ranked by position</span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase text-blue-600 block">Offers Issued</span>
              <span className="text-2xl font-extrabold text-blue-700 mt-1 block font-mono">
                {offers.length}
              </span>
              <span className="text-[11px] text-slate-500">
                {offers.filter((o) => o.status === 'ACCEPTED').length} Accepted
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Review Board Candidate Queue</h3>
                <p className="text-xs text-slate-500">
                  Factual decision-readiness verification. Only authorized human roles may approve final admissions.
                </p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                Human-in-the-Loop Enforced
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-y border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Applicant</th>
                    <th className="py-3 px-4">Offering / Grade</th>
                    <th className="py-3 px-4">Score & Evaluation</th>
                    <th className="py-3 px-4">Decision Readiness</th>
                    <th className="py-3 px-4">Decision Status</th>
                    <th className="py-3 px-4 text-right">Authorize Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((app) => {
                    const applicant = applicants.find((a) => a.id === app.applicantId);
                    const readiness = applicant
                      ? admissionDecisionReadinessService.evaluateReadiness(app, applicant)
                      : null;
                    const evalSummary = admissionEvaluationCalculationService.getSummaryForApplication(app.id);
                    const decision = decisions.find((d) => d.applicationId === app.id);

                    return (
                      <tr key={app.id} className="hover:bg-slate-50/50 transition">
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onOpenApplication(app)}
                            className="font-bold text-slate-900 hover:text-emerald-700 transition block text-left"
                          >
                            {app.applicantName}
                          </button>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {app.applicationNumber}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800 block">{app.gradeLevelName}</span>
                          <span className="text-[11px] text-slate-500">{app.campusName}</span>
                        </td>
                        <td className="py-3 px-4">
                          {evalSummary ? (
                            <div>
                              <span className="font-bold text-slate-900 font-mono">
                                {evalSummary.calculatedScore}%
                              </span>
                              <span className="text-[11px] text-slate-500 ml-1.5">
                                (Pass: {evalSummary.passingThreshold}%)
                              </span>
                              <div className="text-[10px] text-emerald-600 font-semibold">
                                {evalSummary.isPassing ? '✓ Threshold Met' : '✗ Below Threshold'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Not evaluated</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {readiness ? (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                readiness.isReady
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {readiness.isReady ? 'READY FOR DECISION' : 'NOT READY'}
                            </span>
                          ) : (
                            <span className="text-slate-400">Evaluating...</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {decision ? (
                            <div>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-50 text-purple-700 border border-purple-200">
                                {decision.decision}
                              </span>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                By: {decision.decisionMakerUserName}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Pending Review</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {!decision && (
                              <button
                                type="button"
                                onClick={() => setDecisionModalApp(app)}
                                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-xs"
                              >
                                Authorize
                              </button>
                            )}

                            {decision?.decision === 'OFFER' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOfferApp(app);
                                  setShowIssueOfferModal(true);
                                }}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                              >
                                Issue Offer
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: WAITLIST MANAGEMENT */}
      {activeSubTab === 'waitlist' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Waitlist Register & Position Ranking</h3>
              <p className="text-xs text-slate-500">
                Authorized ranking order. Manual reordering requires explicit recorded justification and audit logging.
              </p>
            </div>

            <span className="text-xs px-2.5 py-1 bg-amber-50 text-amber-800 font-bold rounded-lg border border-amber-200">
              {waitlist.length} Candidate(s) on Roster
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-y border-slate-200">
                <tr>
                  <th className="py-3 px-4">Position</th>
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Offering</th>
                  <th className="py-3 px-4">Priority Category</th>
                  <th className="py-3 px-4">Date Placed</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {waitlist.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 font-mono font-extrabold text-base text-slate-900">
                      #{entry.position}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{entry.applicantName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{entry.applicationId}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{entry.offeringName || 'Standard Intake'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-bold">
                        {entry.priorityCategory}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono">{entry.createdDate}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200">
                        {entry.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setReorderEntry(entry);
                            setNewWaitlistPos(entry.position);
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-bold transition flex items-center gap-1"
                        >
                          <ArrowUpDown className="w-3 h-3" /> Reorder
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const app = applications.find((a) => a.id === entry.applicationId);
                            if (app) {
                              setOfferApp(app);
                              setShowIssueOfferModal(true);
                            }
                          }}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition"
                        >
                          Convert to Offer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 3: ADMISSION OFFERS */}
      {activeSubTab === 'offers' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Admission Offers Register</h3>
              <p className="text-xs text-slate-500">
                Official offer letters, sequential tracking numbers, conditions, and family responses.
              </p>
            </div>

            <span className="text-xs px-2.5 py-1 bg-blue-50 text-blue-800 font-bold rounded-lg border border-blue-200">
              {offers.length} Offer(s) Tracked
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-y border-slate-200">
                <tr>
                  <th className="py-3 px-4">Offer Number</th>
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Offered Grade & Campus</th>
                  <th className="py-3 px-4">Issue / Expiry</th>
                  <th className="py-3 px-4">Offer Status</th>
                  <th className="py-3 px-4">Family Response</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offers.map((offer) => (
                  <tr key={offer.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {offer.offerNumber}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">{offer.applicantName}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800 block">{offer.offeredGrade}</span>
                      <span className="text-[11px] text-slate-500">{offer.offeredCampus}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                      <div>Issued: {offer.issueDate}</div>
                      <div>Expires: {offer.expiryDate}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          offer.status === 'ACCEPTED'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : offer.status === 'DECLINED'
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : offer.status === 'EXPIRED'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-blue-50 text-blue-800 border border-blue-200'
                        }`}
                      >
                        {offer.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {offer.respondedByUserName ? (
                        <div className="text-[11px]">
                          <span className="font-bold text-slate-900">{offer.respondedByUserName}</span>
                          <span className="text-slate-500 block">({offer.respondedRelationship})</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Awaiting Family</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewOffer(offer)}
                          className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold transition flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3" /> View Letter
                        </button>
                        {offer.status === 'ISSUED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setExtendingOffer(offer);
                              setNewExpiryDate(offer.expiryDate);
                            }}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold transition"
                          >
                            Extend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: AUTHORIZE DECISION */}
      {decisionModalApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md">
                Authorized Review Board Action
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">
                Finalize Admission Decision: {decisionModalApp.applicantName}
              </h3>
              <p className="text-xs text-slate-500">
                Application: {decisionModalApp.applicationNumber} • {decisionModalApp.gradeLevelName}
              </p>
            </div>

            <form onSubmit={handleFinalizeDecision} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Decision Action</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'OFFER', label: 'Admit / Offer', color: 'emerald' },
                    { id: 'WAITLIST', label: 'Waitlist', color: 'amber' },
                    { id: 'REJECT', label: 'Reject', color: 'rose' },
                    { id: 'WITHDRAWN', label: 'Withdraw', color: 'slate' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDecision(d.id as any)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition text-center ${
                        selectedDecision === d.id
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Reason Category</label>
                <select
                  value={reasonCategory}
                  onChange={(e) => setReasonCategory(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-hidden"
                >
                  <option value="ACADEMIC_EXCELLENCE">Academic Excellence & Diagnostic High Score</option>
                  <option value="SIBLING_POLICY">Sibling Institutional Priority Policy</option>
                  <option value="STAFF_BENEFIT">Faculty / Staff Child Benefit</option>
                  <option value="GENERAL_MERIT">Standard Intake Merit Selection</option>
                  <option value="CAPACITY_CONSTRAINT">Grade-Level Capacity Limit (Waitlist / Hold)</option>
                  <option value="DEFICIENCY">Entrance Exam or Prerequisite Academic Deficiency</option>
                  <option value="WITHDRAWAL_REQUEST">Family Relocation / Voluntary Withdrawal</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Justification & Decision Details
                </label>
                <textarea
                  required
                  rows={3}
                  value={reasonDetails}
                  onChange={(e) => setReasonDetails(e.target.value)}
                  placeholder="Record formal Review Board deliberation rationale, panel remarks, or waitlist position basis..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-hidden"
                />
              </div>

              {/* Manual Override Option */}
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-amber-950">
                  <input
                    type="checkbox"
                    checked={hasManualOverride}
                    onChange={(e) => setHasManualOverride(e.target.checked)}
                    className="rounded-sm text-amber-600 focus:ring-amber-500"
                  />
                  <span>Senior Executive Manual Override</span>
                </label>

                {hasManualOverride && (
                  <div>
                    <label className="text-[11px] font-semibold text-amber-900 block mb-1">
                      Override Justification (Audited)
                    </label>
                    <input
                      type="text"
                      required={hasManualOverride}
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="e.g. Approved board scholarship exception; waiver of age threshold"
                      className="w-full text-xs p-2 rounded-lg border border-amber-300 bg-white"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDecisionModalApp(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Finalize & Lock Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REORDER WAITLIST POSITION */}
      {reorderEntry && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Reorder Waitlist Position</h3>
            <p className="text-xs text-slate-500">
              Applicant: <span className="font-bold text-slate-900">{reorderEntry.applicantName}</span> • Current Position: #{reorderEntry.position}
            </p>

            <form onSubmit={handleReorderWaitlist} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">New Target Position</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newWaitlistPos}
                  onChange={(e) => setNewWaitlistPos(Number(e.target.value))}
                  className="w-full text-base font-bold font-mono p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Mandatory Reorder Reason</label>
                <textarea
                  required
                  rows={3}
                  value={reorderReason}
                  onChange={(e) => setReorderReason(e.target.value)}
                  placeholder="e.g. Sibling prioritized per institutional admissions policy; updated qualification audit..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReorderEntry(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
                >
                  Save & Audit Move
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ISSUE ADMISSION OFFER */}
      {showIssueOfferModal && offerApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                Formal Admission Offer Package
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">
                Issue Formal Admission Offer: {offerApp.applicantName}
              </h3>
              <p className="text-xs text-slate-500">
                Grade: {offerApp.gradeLevelName} • Campus: {offerApp.campusName}
              </p>
            </div>

            <form onSubmit={handleIssueOffer} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Offer Validity Window (Days until Expiry)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  required
                  value={offerExpiryDays}
                  onChange={(e) => setOfferExpiryDays(Number(e.target.value))}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 font-mono font-bold"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Offer Conditions & Requirements</label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={conditionTranscripts}
                    onChange={(e) => setConditionTranscripts(e.target.checked)}
                    className="mt-0.5 rounded-sm text-emerald-600"
                  />
                  <span>Submission of official certified transcript from previous school prior to term start</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={conditionHealth}
                    onChange={(e) => setConditionHealth(e.target.checked)}
                    className="mt-0.5 rounded-sm text-emerald-600"
                  />
                  <span>Completed institutional health examination and state immunization compliance record</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={conditionDeposit}
                    onChange={(e) => setConditionDeposit(e.target.checked)}
                    className="mt-0.5 rounded-sm text-emerald-600"
                  />
                  <span>Remittance of tuition enrollment confirmation deposit within response deadline</span>
                </label>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Special Notes / Scholarship Details</label>
                <textarea
                  rows={2}
                  value={offerCustomNotes}
                  onChange={(e) => setOfferCustomNotes(e.target.value)}
                  placeholder="Optional personalized remarks in offer letter..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowIssueOfferModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Generate & Issue Offer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: OFFER LETTER PREVIEW */}
      {previewOffer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl space-y-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            {/* Formal Letterhead */}
            <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] tracking-widest font-extrabold uppercase text-emerald-700 block">
                  The Great Garden School OS
                </span>
                <h2 className="text-xl font-serif font-bold text-slate-900">Official Letter of Admission Offer</h2>
                <span className="text-xs text-slate-500">{previewOffer.campusName} Campus</span>
              </div>

              <div className="text-right">
                <span className="text-xs font-mono font-bold text-slate-900 block">{previewOffer.offerNumber}</span>
                <span className="text-[11px] text-slate-400">Date: {previewOffer.issueDate}</span>
              </div>
            </div>

            {/* Letter Body */}
            <div className="space-y-4 text-xs text-slate-700 leading-relaxed font-serif">
              <p>
                Dear Guardian(s) of <strong className="text-slate-900">{previewOffer.applicantName}</strong>,
              </p>
              <p>
                On behalf of the Admissions Review Board and Faculty of The Great Garden School, we are delighted to extend a formal offer of admission to {previewOffer.applicantName} for placement in <strong>{previewOffer.offeredGrade}</strong> at our {previewOffer.offeredCampus} for Academic Year 2027–2028.
              </p>
              <p>
                This decision reflects the candidate’s commendable performance across diagnostic academic evaluations, interview dialogue, and demonstrated alignment with our core institutional values of scholarship, integrity, and creative exploration.
              </p>

              {/* Conditions Box */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 font-sans">
                <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                  Mandatory Conditions for Enrollment Confirmation:
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs">
                  {previewOffer.conditions.map((cond, idx) => (
                    <li key={idx}>{cond}</li>
                  ))}
                </ul>
              </div>

              <p>
                Please note that this offer remains valid until <strong>{previewOffer.expiryDate}</strong>. To secure your child’s enrollment, please complete acceptance via the authenticated admissions portal before this deadline.
              </p>

              {previewOffer.notes && (
                <p className="italic text-slate-600 font-sans bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100">
                  Note: {previewOffer.notes}
                </p>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between font-sans">
                <div>
                  <div className="font-bold text-slate-900">{previewOffer.issuedByUserName}</div>
                  <div className="text-slate-500 text-[11px]">Director of Admissions & Student Intake</div>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-slate-100 text-slate-800">
                    Status: {previewOffer.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPreviewOffer(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: EXTEND OFFER EXPIRY */}
      {extendingOffer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Extend Offer Expiration Date</h3>
            <p className="text-xs text-slate-500">
              Offer: {extendingOffer.offerNumber} • Candidate: {extendingOffer.applicantName}
            </p>

            <form onSubmit={handleExtendOffer} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">New Expiry Date</label>
                <input
                  type="date"
                  required
                  value={newExpiryDate}
                  onChange={(e) => setNewExpiryDate(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Administrative Reason</label>
                <textarea
                  required
                  rows={3}
                  value={extensionReason}
                  onChange={(e) => setExtensionReason(e.target.value)}
                  placeholder="e.g. Family requested extension pending international visa processing..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setExtendingOffer(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
                >
                  Save Extension
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

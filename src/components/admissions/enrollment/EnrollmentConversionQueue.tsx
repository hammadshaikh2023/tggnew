/**
 * The Great Garden School OS - Phase 16C Enrollment Conversion Queue
 * Interactive queue displaying accepted admission offers, pre-conversion eligibility status,
 * duplicate review state, and one-click transition to conversion review workspace.
 */

import React, { useState, useEffect } from 'react';
import {
  AdmissionOffer,
  AdmissionApplication,
  AdmissionEnrollmentConversion,
  EnrollmentDashboardStats,
} from '../../../types/admissions';
import { admissionOfferService } from '../../../services/admissions/admissionOfferService';
import { admissionApplicationService } from '../../../services/admissions/admissionApplicationService';
import { admissionEnrollmentConversionService } from '../../../services/admissions/admissionEnrollmentConversionService';
import { enrollmentEligibilityService } from '../../../services/admissions/enrollmentEligibilityService';
import { studentIdentityResolutionService } from '../../../services/admissions/studentIdentityResolutionService';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  FileCheck,
} from 'lucide-react';

interface EnrollmentConversionQueueProps {
  onSelectApplication: (applicationId: string) => void;
  campusId?: string;
}

export const EnrollmentConversionQueue: React.FC<EnrollmentConversionQueueProps> = ({
  onSelectApplication,
  campusId,
}) => {
  const [offers, setOffers] = useState<AdmissionOffer[]>([]);
  const [conversions, setConversions] = useState<AdmissionEnrollmentConversion[]>([]);
  const [stats, setStats] = useState<EnrollmentDashboardStats | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'READY' | 'PENDING' | 'CONVERTED'>('ALL');

  const reloadData = () => {
    const allOffers = admissionOfferService.getOffers({ campusId });
    // Include accepted and converted offers
    const relevantOffers = allOffers.filter(
      (o) => o.status === 'ACCEPTED' || o.status === 'CONVERTED'
    );
    setOffers(relevantOffers);

    const convList = admissionEnrollmentConversionService.getConversions({ campusId });
    setConversions(convList);

    const dashboardStats = admissionEnrollmentConversionService.getDashboardStats(campusId);
    setStats(dashboardStats);
  };

  useEffect(() => {
    reloadData();
    const unsubOffers = admissionOfferService.subscribe?.(reloadData);
    const unsubConv = admissionEnrollmentConversionService.subscribe(reloadData);
    return () => {
      if (unsubOffers) unsubOffers();
      unsubConv();
    };
  }, [campusId]);

  // Filtered rows
  const filteredOffers = offers.filter((offer) => {
    const conv = conversions.find((c) => c.offerId === offer.id);
    const isConverted = conv?.conversionStatus === 'COMPLETED';

    const app = admissionApplicationService.getApplicationById(offer.applicationId);
    const isEligible = app ? enrollmentEligibilityService.evaluateEligibility(app, offer).isEligible : false;

    if (statusFilter === 'CONVERTED' && !isConverted) return false;
    if (statusFilter === 'READY' && (!isEligible || isConverted)) return false;
    if (statusFilter === 'PENDING' && (isEligible || isConverted)) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = offer.applicantName.toLowerCase().includes(q);
      const matchOfr = offer.offerNumber.toLowerCase().includes(q);
      const matchGrade = (offer.offeredGrade || '').toLowerCase().includes(q);
      return matchName || matchOfr || matchGrade;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">Accepted Offers</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-2">{stats?.acceptedOffersCount || 0}</p>
          <span className="text-[11px] text-blue-700 font-medium">Awaiting or finalized conversion</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">Ready to Convert</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{stats?.readyForConversionCount || 0}</p>
          <span className="text-[11px] text-emerald-700 font-medium">All prerequisite gates passed</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">Pending Prerequisites</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-700 mt-2">{stats?.blockedCount || 0}</p>
          <span className="text-[11px] text-amber-700 font-medium">Conditions / duplicate review</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">Enrolled This Cycle</span>
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-teal-800 mt-2">{stats?.enrolledCycleCount || 0}</p>
          <span className="text-[11px] text-teal-700 font-medium">Authoritative students active</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by applicant name, offer #..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center space-x-1 w-full md:w-auto overflow-x-auto">
          {(['ALL', 'READY', 'PENDING', 'CONVERTED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab === 'ALL'
                ? 'All Accepted'
                : tab === 'READY'
                ? 'Ready for Conversion'
                : tab === 'PENDING'
                ? 'Pending Requirements'
                : 'Enrolled Students'}
            </button>
          ))}
        </div>
      </div>

      {/* Conversion Queue Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4">Applicant & Offer</th>
                <th className="py-3.5 px-4">Offered Grade & Campus</th>
                <th className="py-3.5 px-4">Offer Accepted Date</th>
                <th className="py-3.5 px-4">Eligibility Status</th>
                <th className="py-3.5 px-4">Identity Check</th>
                <th className="py-3.5 px-4">Conversion State</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredOffers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    No admission applications found in this conversion queue.
                  </td>
                </tr>
              ) : (
                filteredOffers.map((offer) => {
                  const app = admissionApplicationService.getApplicationById(offer.applicationId);
                  const conv = conversions.find((c) => c.offerId === offer.id);
                  const isConverted = conv?.conversionStatus === 'COMPLETED';
                  const eligibility = app ? enrollmentEligibilityService.evaluateEligibility(app, offer) : null;
                  const studentRes = studentIdentityResolutionService.getResolution(offer.applicationId);

                  return (
                    <tr
                      key={offer.id}
                      className="hover:bg-gray-50/70 transition cursor-pointer"
                      onClick={() => onSelectApplication(offer.applicationId)}
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900">{offer.applicantName}</div>
                        <div className="text-[11px] text-gray-500 font-mono mt-0.5">
                          Offer: {offer.offerNumber}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-gray-800">{offer.offeredGrade || 'Standard Grade'}</div>
                        <div className="text-[11px] text-gray-500">{offer.campusName}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-gray-900 font-medium">
                          {offer.responseDate ? new Date(offer.responseDate).toLocaleDateString() : 'Recorded'}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          By: {offer.respondedByUserName || 'Parent'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {isConverted ? (
                          <span className="inline-flex items-center space-x-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Satisfied</span>
                          </span>
                        ) : eligibility?.isEligible ? (
                          <span className="inline-flex items-center space-x-1 text-emerald-800 font-semibold bg-emerald-100 px-2.5 py-0.5 rounded-full text-[11px]">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Ready</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 text-amber-800 font-semibold bg-amber-100 px-2 py-0.5 rounded-full text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{eligibility?.blockingIssues.length || 0} Blockers</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {studentRes?.action === 'CONFIRM_MATCH' ? (
                          <span className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-medium">
                            Matched: {studentRes.matchedAdmissionNumber}
                          </span>
                        ) : studentRes?.action === 'CONFIRM_NEW_STUDENT' ? (
                          <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                            New Student
                          </span>
                        ) : (
                          <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
                            Pending Review
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {isConverted ? (
                          <span className="inline-flex items-center space-x-1 text-teal-800 font-bold bg-teal-100 px-2.5 py-0.5 rounded-full text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Enrolled ({conv?.studentAdmissionNumber})</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-gray-500 font-medium bg-gray-100 px-2 py-0.5 rounded-full">
                            In Queue
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onSelectApplication(offer.applicationId)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs shadow-xs transition flex items-center space-x-1 ml-auto ${
                            isConverted
                              ? 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                              : eligibility?.isEligible
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : 'bg-amber-600 hover:bg-amber-700 text-white'
                          }`}
                        >
                          <span>{isConverted ? 'View Dossier' : 'Review & Convert'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

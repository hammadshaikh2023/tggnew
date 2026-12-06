/**
 * The Great Garden School OS - Admissions Campaign Management & Attribution View
 * Phase 16D: Marketing campaigns, multi-touch attribution, spend analytics, and intake ROI tracking.
 */

import React, { useState } from 'react';
import {
  Megaphone,
  Plus,
  Search,
  Filter,
  DollarSign,
  TrendingUp,
  Users,
  FileText,
  Sparkles,
  Edit2,
  Calendar,
  Building2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  X,
  History,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  AdmissionCampaign,
  CampaignStatus,
  CampaignPerformanceStats,
  CampaignAttributionRecord,
} from '../../../types/admissionsIntelligence';
import { AdmissionSource } from '../../../types/admissions';
import { admissionCampaignService } from '../../../services/admissions/admissionCampaignService';
import { admissionAttributionService } from '../../../services/admissions/admissionAttributionService';
import { admissionCycleService } from '../../../services/admissions/admissionCycleService';

interface AdmissionsCampaignManagementViewProps {
  session: UserSession | null;
}

export const AdmissionsCampaignManagementView: React.FC<AdmissionsCampaignManagementViewProps> = ({ session }) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const [selectedCampusId, setSelectedCampusId] = useState<string>(session?.campusId || 'all');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedCampaignForAttribution, setSelectedCampaignForAttribution] = useState<AdmissionCampaign | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    source: 'WEBSITE' as AdmissionSource,
    medium: '',
    admissionCycleId: 'cycle_2027_2028_main',
    campusId: 'campus_tgg_main',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '2026-12-31',
    budgetAmountMajor: '5000',
    actualSpendMajor: '2500',
    notes: '',
  });

  const effectiveCampusId = selectedCampusId === 'all' ? undefined : selectedCampusId;

  // Data fetching
  const campaigns = admissionCampaignService.getCampaigns({
    organizationId: orgId,
    campusId: effectiveCampusId,
    status: statusFilter === 'ALL' ? undefined : (statusFilter as CampaignStatus),
    searchQuery: searchQuery || undefined,
  });

  const performanceStats = admissionAttributionService.getCampaignPerformanceStats(orgId, effectiveCampusId);
  const cycles = admissionCycleService.getCycles({ organizationId: orgId, campusId: effectiveCampusId });
  const allAttributions = admissionAttributionService.getAttributions({ organizationId: orgId, campusId: effectiveCampusId });

  const totalSpend = performanceStats.reduce((acc, s) => acc + s.actualSpendMinor, 0);
  const totalApps = performanceStats.reduce((acc, s) => acc + s.applicationsCount, 0);
  const totalEnrolled = performanceStats.reduce((acc, s) => acc + s.enrolledStudentsCount, 0);

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.code) return;

    const cycle = cycles.find((c) => c.id === formData.admissionCycleId) || cycles[0];
    const budgetMinor = Math.round((parseFloat(formData.budgetAmountMajor) || 0) * 100);
    const actualSpendMinor = Math.round((parseFloat(formData.actualSpendMajor) || 0) * 100);

    admissionCampaignService.createCampaign(
      {
        organizationId: orgId,
        campusId: formData.campusId,
        campusName: formData.campusId === 'campus_tgg_main' ? 'Main Campus' : 'North Campus',
        admissionCycleId: cycle?.id || 'cycle_2027_2028_main',
        admissionCycleName: cycle?.name || 'Academic Year 2027–2028 Main Intake',
        name: formData.name,
        code: formData.code.toUpperCase().replace(/\s+/g, '-'),
        description: formData.description,
        source: formData.source,
        medium: formData.medium || 'Direct / Digital',
        startDate: formData.startDate,
        endDate: formData.endDate,
        budgetAmountMinor: budgetMinor,
        actualSpendMinor,
        currency: 'USD',
        status: 'ACTIVE',
        notes: formData.notes,
      },
      session
    );

    setIsCreateModalOpen(false);
    setRefreshKey((p) => p + 1);
  };

  const formatCurrency = (minor: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(minor / 100);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-950 text-white rounded-2xl p-6 shadow-md border border-blue-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/30">
                Phase 16D Attribution
              </span>
              <span className="text-xs text-blue-200">Marketing & Campaign Intelligence</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight mt-1 text-white">
              Admissions Campaigns & Source Attribution
            </h1>
            <p className="text-sm text-blue-200 mt-0.5">
              Track multi-touch attribution (first-touch vs latest-touch), applicant conversions, and recorded spend.
            </p>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>New Admissions Campaign</span>
          </button>
        </div>

        {/* Aggregate KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-blue-800/80">
          <div className="bg-blue-950/60 p-3 rounded-xl border border-blue-800">
            <span className="text-[11px] font-medium text-blue-300 block">Active Campaigns</span>
            <span className="text-xl font-black text-white font-mono mt-0.5 block">
              {campaigns.filter((c) => c.status === 'ACTIVE').length} / {campaigns.length}
            </span>
          </div>

          <div className="bg-blue-950/60 p-3 rounded-xl border border-blue-800">
            <span className="text-[11px] font-medium text-blue-300 block">Total Tracked Spend</span>
            <span className="text-xl font-black text-emerald-400 font-mono mt-0.5 block">
              {formatCurrency(totalSpend)}
            </span>
          </div>

          <div className="bg-blue-950/60 p-3 rounded-xl border border-blue-800">
            <span className="text-[11px] font-medium text-blue-300 block">Applications Attributed</span>
            <span className="text-xl font-black text-cyan-300 font-mono mt-0.5 block">
              {totalApps}
            </span>
          </div>

          <div className="bg-blue-950/60 p-3 rounded-xl border border-blue-800">
            <span className="text-[11px] font-medium text-blue-300 block">Enrolled Students</span>
            <span className="text-xl font-black text-emerald-300 font-mono mt-0.5 block">
              {totalEnrolled}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 grow max-w-xl">
          <div className="relative grow">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search campaigns by name, code, medium..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="PAUSED">Paused</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <span className="text-xs text-slate-500">
          Showing <strong>{campaigns.length}</strong> campaigns
        </span>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase tracking-wider text-[10px] text-slate-500">
              <tr>
                <th className="py-3 px-4">Campaign & Code</th>
                <th className="py-3 px-3">Source & Medium</th>
                <th className="py-3 px-3">Campus & Dates</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Inquiries</th>
                <th className="py-3 px-3 text-right">Apps</th>
                <th className="py-3 px-3 text-right">Offers</th>
                <th className="py-3 px-3 text-right">Enrolled</th>
                <th className="py-3 px-3 text-right">Spend</th>
                <th className="py-3 px-3 text-right">Cost / Enroll</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    No admissions campaigns matching current filters.
                  </td>
                </tr>
              ) : (
                campaigns.map((cmp) => {
                  const stat = performanceStats.find((s) => s.campaignId === cmp.id);
                  const statusColors: Record<CampaignStatus, string> = {
                    ACTIVE: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                    DRAFT: 'bg-slate-100 text-slate-700 border-slate-300',
                    PAUSED: 'bg-amber-100 text-amber-800 border-amber-300',
                    COMPLETED: 'bg-blue-100 text-blue-800 border-blue-300',
                    ARCHIVED: 'bg-slate-200 text-slate-500 border-slate-300',
                  };

                  return (
                    <tr key={cmp.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{cmp.name}</span>
                        <span className="text-[10px] font-mono text-indigo-600 block">{cmp.code}</span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-800 block">{cmp.source}</span>
                        <span className="text-[10px] text-slate-500 block">{cmp.medium}</span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="text-slate-800 block font-medium">{cmp.campusName}</span>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {cmp.startDate} &rarr; {cmp.endDate}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                            statusColors[cmp.status]
                          }`}
                        >
                          {cmp.status}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-medium">
                        {stat?.prospectsCount || 0}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        {stat?.applicationsCount || 0}
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-amber-600 font-semibold">
                        {stat?.offersIssuedCount || 0}
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-emerald-700 font-bold">
                        {stat?.enrolledStudentsCount || 0}
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-slate-800">
                        {formatCurrency(stat?.actualSpendMinor || cmp.actualSpendMinor || 0)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-indigo-700 font-semibold">
                        {stat && stat.costPerEnrollmentMinor > 0
                          ? formatCurrency(stat.costPerEnrollmentMinor)
                          : '—'}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedCampaignForAttribution(cmp)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold transition"
                          title="View touchpoint attribution details"
                        >
                          Attributions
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

      {/* Attribution Details Modal / Drawer */}
      {selectedCampaignForAttribution && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-indigo-600 font-bold uppercase">
                  {selectedCampaignForAttribution.code}
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Attribution Audit: {selectedCampaignForAttribution.name}
                </h2>
              </div>
              <button
                onClick={() => setSelectedCampaignForAttribution(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[10px] text-slate-400 block">Recorded Medium</span>
                  <strong className="text-slate-800">{selectedCampaignForAttribution.medium}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Budget Allotted</span>
                  <strong className="text-slate-800">
                    {formatCurrency(selectedCampaignForAttribution.budgetAmountMinor || 0)}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Actual Spend</span>
                  <strong className="text-emerald-700">
                    {formatCurrency(selectedCampaignForAttribution.actualSpendMinor || 0)}
                  </strong>
                </div>
              </div>

              <h3 className="font-bold text-slate-900 flex items-center gap-1.5 pt-2">
                <History className="w-4 h-4 text-indigo-600" />
                Applicants & Intake Records Attributed
              </h3>

              {allAttributions.filter(
                (a) =>
                  a.firstTouchCampaignId === selectedCampaignForAttribution.id ||
                  a.latestTouchCampaignId === selectedCampaignForAttribution.id
              ).length === 0 ? (
                <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                  No individual applicants currently linked to this campaign.
                </div>
              ) : (
                <div className="space-y-2">
                  {allAttributions
                    .filter(
                      (a) =>
                        a.firstTouchCampaignId === selectedCampaignForAttribution.id ||
                        a.latestTouchCampaignId === selectedCampaignForAttribution.id
                    )
                    .map((attr) => (
                      <div
                        key={attr.id}
                        className="p-3 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 transition"
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-slate-900">{attr.applicantName}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">
                            App ID: {attr.applicationId || 'Prospect Stage'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-100 text-[11px]">
                          <div>
                            <span className="text-slate-400 block">First Touch:</span>
                            <span className="text-slate-700 font-medium">
                              {attr.firstTouchSource} ({new Date(attr.firstTouchRecordedAt).toLocaleDateString()})
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Latest Recorded Touch:</span>
                            <span className="text-indigo-700 font-medium">
                              {attr.latestTouchSource} ({new Date(attr.latestTouchRecordedAt).toLocaleDateString()})
                            </span>
                          </div>
                        </div>

                        {attr.attributionHistory.length > 0 && (
                          <div className="mt-2 p-2 bg-slate-50 rounded-lg text-[10px] text-slate-600">
                            <strong>Audit:</strong> {attr.attributionHistory[0].reason} by{' '}
                            {attr.attributionHistory[0].changedByUserName}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedCampaignForAttribution(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 text-xs transition"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Campaign Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-indigo-600" />
                New Admissions Campaign
              </h2>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Campaign Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Winter 2027 Open House Drive"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Campaign Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CMP-2027-WINTER"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Primary Source *</label>
                  <select
                    value={formData.source}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value as AdmissionSource })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  >
                    <option value="WEBSITE">WEBSITE</option>
                    <option value="SCHOOL_EVENT">SCHOOL_EVENT (Open House)</option>
                    <option value="SOCIAL_MEDIA">SOCIAL_MEDIA</option>
                    <option value="REFERRAL">REFERRAL</option>
                    <option value="EXISTING_FAMILY">EXISTING_FAMILY (Sibling/Alumni)</option>
                    <option value="ADVERTISEMENT">ADVERTISEMENT</option>
                    <option value="PHONE">PHONE</option>
                    <option value="WALK_IN">WALK_IN</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Marketing Medium</label>
                  <input
                    type="text"
                    placeholder="e.g. Meta Ads, Banner, Counselor Email"
                    value={formData.medium}
                    onChange={(e) => setFormData({ ...formData, medium: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Target Campus</label>
                  <select
                    value={formData.campusId}
                    onChange={(e) => setFormData({ ...formData, campusId: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  >
                    <option value="campus_tgg_main">Main Campus</option>
                    <option value="campus_tgg_north">North Campus</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Admission Cycle</label>
                  <select
                    value={formData.admissionCycleId}
                    onChange={(e) => setFormData({ ...formData, admissionCycleId: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  >
                    {cycles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Start Date</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">End Date</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Budget ($ USD)</label>
                  <input
                    type="number"
                    value={formData.budgetAmountMajor}
                    onChange={(e) => setFormData({ ...formData, budgetAmountMajor: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Actual Recorded Spend ($ USD)</label>
                  <input
                    type="number"
                    value={formData.actualSpendMajor}
                    onChange={(e) => setFormData({ ...formData, actualSpendMajor: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Campaign Description & Objectives</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Target demographic, messaging themes, event details..."
                  className="w-full p-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="p-4 border-t border-slate-200 flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-white shadow-sm"
                >
                  Create Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

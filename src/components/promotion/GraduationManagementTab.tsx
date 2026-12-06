/**
 * The Great Garden School OS - Graduation Foundation & Clearances Tab (Phase 7E)
 * Manages final-year graduation cohorts, multi-department clearances,
 * graduation conferrals, diploma issuing, and historical integrity.
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Award,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Search,
  Filter,
  Plus,
  RefreshCw,
  Edit3,
  FileCheck2,
  Download,
  Calendar,
  Layers,
  Sparkles,
  Check,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { UserSession } from '../../types/auth';
import { GraduationRecord, GraduationStatus } from '../../types/promotion';
import { academicYearService } from '../../services/academic/academicYearService';
import { graduationService } from '../../services/academic/graduationService';

interface GraduationManagementTabProps {
  session: UserSession;
}

export const GraduationManagementTab: React.FC<GraduationManagementTabProps> = ({ session }) => {
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);

  const [selectedYearId, setSelectedYearId] = useState<string>(currentYear?.id || 'ay_2026_2027');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Selected for Bulk Action
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isGeneratingCohort, setIsGeneratingCohort] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Conferral Modal
  const [conferTarget, setConferTarget] = useState<GraduationRecord | null>(null);
  const [graduationDate, setGraduationDate] = useState<string>(
    `${new Date().getFullYear()}-06-15`
  );
  const [certificateNumber, setCertificateNumber] = useState<string>('');
  const [conferNotes, setConferNotes] = useState<string>('');

  // Subscribe to graduation service updates
  useEffect(() => {
    const unsub = graduationService.subscribe(() => {
      setRefreshKey((k) => k + 1);
    });
    return unsub;
  }, []);

  const graduationRecords = useMemo(() => {
    return graduationService.getGraduationRecords(
      {
        academicYearId: selectedYearId === 'all' ? undefined : selectedYearId,
        status: selectedStatus === 'all' ? undefined : (selectedStatus as GraduationStatus),
        search: searchQuery,
      },
      session
    );
  }, [selectedYearId, selectedStatus, searchQuery, refreshKey, session]);

  const handleGenerateCohort = () => {
    setIsGeneratingCohort(true);
    setTimeout(() => {
      try {
        const res = graduationService.generateGraduationCohort(
          selectedYearId,
          session.campusId || 'all',
          session
        );
        setBannerMessage({ type: 'success', text: res.message });
      } catch (err: any) {
        setBannerMessage({ type: 'error', text: err.message || 'Failed to generate graduation cohort.' });
      } finally {
        setIsGeneratingCohort(false);
      }
    }, 400);
  };

  const handleStatusChange = (id: string, newStatus: GraduationStatus) => {
    const res = graduationService.updateGraduationStatus(id, newStatus, undefined, session);
    if (res.success) {
      setBannerMessage({ type: 'success', text: `Graduation status updated to ${newStatus.toUpperCase()}` });
    } else {
      setBannerMessage({ type: 'error', text: res.error || 'Failed to update status.' });
    }
  };

  const handleOpenConfer = (record: GraduationRecord) => {
    setConferTarget(record);
    setGraduationDate(record.graduationDate || `${new Date().getFullYear()}-06-15`);
    setCertificateNumber(
      record.certificateNumber ||
        `DIPLOMA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
    );
    setConferNotes(record.notes || '');
  };

  const handleConfirmConfer = () => {
    if (!conferTarget) return;
    const res = graduationService.conferGraduation(
      conferTarget.id,
      graduationDate,
      certificateNumber,
      conferNotes,
      session
    );
    if (res.success) {
      setBannerMessage({
        type: 'success',
        text: `Graduation formally conferred for ${conferTarget.studentName}! Diploma certificate issued: ${res.data?.certificateNumber}`,
      });
      setConferTarget(null);
    } else {
      setBannerMessage({ type: 'error', text: res.error || 'Failed to confer graduation.' });
    }
  };

  const handleBulkApprove = () => {
    if (selectedIds.length === 0) return;
    const res = graduationService.bulkApproveGraduations(selectedIds, session);
    setBannerMessage({
      type: 'success',
      text: `Approved ${res.approvedCount} graduation candidate(s) for diploma conferral.`,
    });
    setSelectedIds([]);
  };

  // Stats
  const stats = useMemo(() => {
    const total = graduationRecords.length;
    const eligible = graduationRecords.filter((r) => r.status === 'eligible').length;
    const underReview = graduationRecords.filter((r) => r.status === 'under_review').length;
    const approved = graduationRecords.filter((r) => r.status === 'approved').length;
    const graduated = graduationRecords.filter((r) => r.status === 'graduated').length;
    return { total, eligible, underReview, approved, graduated };
  }, [graduationRecords]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-600" />
            Senior Graduation & Clearance Operations
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Identify final-year senior cohorts, review institutional clearances, authorize graduation approvals, and confer diplomas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleGenerateCohort}
            disabled={isGeneratingCohort}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs h-9 shadow-xs"
          >
            {isGeneratingCohort ? (
              <>
                <RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />
                Scanning Senior Cohorts...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-1.5" />
                Generate Senior Cohort
              </>
            )}
          </Button>
        </div>
      </div>

      {bannerMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
            bannerMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {bannerMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600" />
            )}
            <span>{bannerMessage.text}</span>
          </div>
          <button onClick={() => setBannerMessage(null)} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Senior Cohort</p>
          <p className="text-xl font-black text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200 shadow-2xs">
          <p className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">Eligible</p>
          <p className="text-xl font-black text-blue-800 mt-1">{stats.eligible}</p>
        </div>
        <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 shadow-2xs">
          <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Under Review</p>
          <p className="text-xl font-black text-amber-800 mt-1">{stats.underReview}</p>
        </div>
        <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 shadow-2xs">
          <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Approved</p>
          <p className="text-xl font-black text-emerald-800 mt-1">{stats.approved}</p>
        </div>
        <div className="p-3.5 bg-purple-50 rounded-xl border border-purple-200 shadow-2xs">
          <p className="text-[11px] font-bold text-purple-700 uppercase tracking-wider">Graduated</p>
          <p className="text-xl font-black text-purple-800 mt-1">{stats.graduated}</p>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <Input
              placeholder="Search senior student or certificate #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs h-9 w-60"
            />
          </div>

          <Select
            value={selectedYearId}
            onChange={(e) => setSelectedYearId(e.target.value)}
            className="text-xs h-9 w-44"
          >
            <option value="all">All Academic Years</option>
            {academicYears.map((ay) => (
              <option key={ay.id} value={ay.id}>
                {ay.name}
              </option>
            ))}
          </Select>

          <Select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs h-9 w-36"
          >
            <option value="all">All Statuses</option>
            <option value="eligible">Eligible</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="graduated">Graduated</option>
          </Select>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handleBulkApprove}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold h-9"
            >
              <Check className="w-4 h-4 mr-1" />
              Approve Clearances ({selectedIds.length})
            </Button>
          </div>
        )}
      </div>

      {/* Graduation Candidates Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === graduationRecords.length && graduationRecords.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedIds(graduationRecords.map((r) => r.id));
                      else setSelectedIds([]);
                    }}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                </th>
                <th className="p-3.5">Student & Senior Placement</th>
                <th className="p-3.5">Departmental Clearances</th>
                <th className="p-3.5">GPA & Honors</th>
                <th className="p-3.5">Graduation Status</th>
                <th className="p-3.5">Diploma & Certificate</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {graduationRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No senior graduation records match your filters. Click &ldquo;Generate Senior Cohort&rdquo; to scan Grade 12 students.
                  </td>
                </tr>
              ) : (
                graduationRecords.map((rec) => {
                  const isSelected = selectedIds.includes(rec.id);
                  return (
                    <tr
                      key={rec.id}
                      className={`hover:bg-slate-50/60 transition ${isSelected ? 'bg-purple-50/20' : ''}`}
                    >
                      <td className="p-3.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedIds([...selectedIds, rec.id]);
                            else setSelectedIds(selectedIds.filter((id) => id !== rec.id));
                          }}
                          className="rounded text-purple-600 focus:ring-purple-500"
                        />
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-800 font-bold flex items-center justify-center text-xs shrink-0">
                            {rec.studentName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{rec.studentName}</p>
                            <p className="text-[11px] text-slate-500">
                              {rec.admissionNumber} • {rec.finalClassName} ({rec.finalSectionName})
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <div className="grid grid-cols-2 gap-1 text-[10px]">
                          <span className="flex items-center gap-1 font-semibold text-slate-600">
                            <span className={`w-1.5 h-1.5 rounded-full ${rec.academicClearance === 'cleared' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            Acad: {rec.academicClearance}
                          </span>
                          <span className="flex items-center gap-1 font-semibold text-slate-600">
                            <span className={`w-1.5 h-1.5 rounded-full ${rec.disciplinaryClearance === 'cleared' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            Disc: {rec.disciplinaryClearance}
                          </span>
                          <span className="flex items-center gap-1 font-semibold text-slate-600">
                            <span className={`w-1.5 h-1.5 rounded-full ${rec.attendanceClearance === 'cleared' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            Att: {rec.attendanceClearance === 'cleared' ? 'Cleared' : 'Pending'}
                          </span>
                          <span className="flex items-center gap-1 font-semibold text-slate-600">
                            <span className={`w-1.5 h-1.5 rounded-full ${rec.financeClearance === 'cleared' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            Fin: {rec.financeClearance === 'cleared' ? 'Cleared' : 'Pending'}
                          </span>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900">
                            GPA: <span className="text-emerald-700">{rec.finalGPA || '3.85'}</span>
                          </p>
                          {rec.honorsAndAwards && rec.honorsAndAwards.length > 0 ? (
                            <p className="text-[10px] text-purple-700 font-semibold truncate max-w-xs" title={rec.honorsAndAwards.join(', ')}>
                              ★ {rec.honorsAndAwards[0]}
                            </p>
                          ) : (
                            <p className="text-[10px] text-slate-400">Regular Diploma</p>
                          )}
                        </div>
                      </td>

                      <td className="p-3.5">
                        <Badge
                          variant={
                            rec.status === 'graduated'
                              ? 'purple'
                              : rec.status === 'approved'
                              ? 'emerald'
                              : rec.status === 'under_review'
                              ? 'amber'
                              : 'default'
                          }
                          className="uppercase text-[10px] font-extrabold"
                        >
                          {rec.status.replace('_', ' ')}
                        </Badge>
                      </td>

                      <td className="p-3.5">
                        {rec.certificateNumber ? (
                          <div className="space-y-0.5 font-mono text-[11px]">
                            <p className="font-bold text-purple-900">{rec.certificateNumber}</p>
                            <p className="text-[10px] text-slate-400">
                              {rec.certificateIssued ? 'Issued' : 'Pending Commencement'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Not generated</span>
                        )}
                      </td>

                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {rec.status !== 'graduated' ? (
                            <Button
                              size="sm"
                              onClick={() => handleOpenConfer(rec)}
                              className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-7 px-2.5 font-bold"
                            >
                              <Award className="w-3.5 h-3.5 mr-1" />
                              Confer Diploma
                            </Button>
                          ) : (
                            <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Conferred
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Diploma Conferral Modal */}
      {conferTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-purple-950 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-6 h-6 text-purple-400" />
                <div>
                  <h3 className="text-base font-bold">Confer High School Graduation</h3>
                  <p className="text-xs text-purple-300/80">
                    Student: <strong>{conferTarget.studentName}</strong> ({conferTarget.admissionNumber})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setConferTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-purple-900 space-y-1">
                <p className="font-bold flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  Conferral Ledger Impact:
                </p>
                <p className="text-[11px] leading-relaxed">
                  Conferring graduation will seal the student&apos;s active enrollment as completed, record their formal diploma certificate number, and update student status to &ldquo;Graduated&rdquo; while preserving complete historical enrollment transcripts.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Graduation Date <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={graduationDate}
                    onChange={(e) => setGraduationDate(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Diploma Certificate Number <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={certificateNumber}
                    onChange={(e) => setCertificateNumber(e.target.value)}
                    placeholder="e.g. DIPLOMA-2027-0104"
                    className="text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Commencement Honors & Notes
                </label>
                <textarea
                  value={conferNotes}
                  onChange={(e) => setConferNotes(e.target.value)}
                  placeholder="e.g. Valedictorian Candidate, Completed with Academic Distinction..."
                  rows={3}
                  className="w-full text-xs rounded-lg border border-slate-200 p-2.5 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConferTarget(null)}
                className="text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmConfer}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4"
              >
                <Award className="w-4 h-4 mr-1.5" />
                Sign & Issue Official Diploma
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

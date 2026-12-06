import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Search,
  UserCheck,
  FileText,
  Clock,
  Sparkles,
  X,
  Save,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  ModerationRecord,
  ModerationStatus,
} from '../../../types/learningOutcomes';
import { outcomeModerationService } from '../../../services/lms/outcomeModerationService';
import { competencyEvidenceService } from '../../../services/lms/competencyEvidenceService';
import { rubricService } from '../../../services/lms/rubricService';

interface AcademicModerationTabProps {
  session: UserSession;
}

export const AcademicModerationTab: React.FC<AcademicModerationTabProps> = ({ session }) => {
  const [records, setRecords] = useState<ModerationRecord[]>([]);
  const [search, setSearch] = useState('');

  // Moderation Modal
  const [isModerateModalOpen, setIsModerateModalOpen] = useState(false);
  const [targetType, setTargetType] = useState<'EVIDENCE' | 'RUBRIC_ASSESSMENT'>('EVIDENCE');
  const [targetId, setTargetId] = useState('evd-2026-004');
  const [moderatedTier, setModeratedTier] = useState('DEVELOPING');
  const [modStatus, setModStatus] = useState<ModerationStatus>('APPROVED');
  const [modComments, setModComments] = useState('');
  const [interRaterNotes, setInterRaterNotes] = useState('');

  const loadData = () => {
    const list = outcomeModerationService.getModerationRecords(
      session.organizationId,
      session.campusId || 'campus-main'
    );
    setRecords(list);
  };

  useEffect(() => {
    loadData();
  }, [session]);

  const handleOpenModerate = () => {
    setTargetType('EVIDENCE');
    setTargetId('evd-2026-004');
    setModeratedTier('DEVELOPING');
    setModStatus('APPROVED');
    setModComments('Verified assessment against Grade 8 inquiry benchmark standards.');
    setInterRaterNotes('High inter-rater consistency observed.');
    setIsModerateModalOpen(true);
  };

  const handleSaveModeration = (e: React.FormEvent) => {
    e.preventDefault();

    if (targetType === 'EVIDENCE') {
      outcomeModerationService.moderateEvidence(
        targetId,
        moderatedTier,
        modStatus,
        modComments.trim(),
        interRaterNotes.trim(),
        session
      );
    } else {
      outcomeModerationService.moderateRubricAssessment(
        targetId,
        moderatedTier,
        modStatus,
        modComments.trim(),
        interRaterNotes.trim(),
        session
      );
    }

    setIsModerateModalOpen(false);
    loadData();
  };

  const filtered = records.filter(
    (r) =>
      r.targetTitle.toLowerCase().includes(search.toLowerCase()) ||
      r.studentName.toLowerCase().includes(search.toLowerCase()) ||
      r.teacherName.toLowerCase().includes(search.toLowerCase()) ||
      r.moderationNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Academic Coordinator Moderation & Inter-Rater Reliability
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Quality assurance oversight: review teacher rubric scoring, calibrate student evidence, and ensure consistent grading standards.
            </p>
          </div>

          <button
            onClick={handleOpenModerate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer shrink-0"
          >
            <UserCheck className="w-4 h-4" />
            Perform Moderation Review
          </button>
        </div>

        {/* Reliability Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 mt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-xs text-slate-500 block">Moderated Records</span>
            <span className="text-lg font-bold text-slate-800 dark:text-slate-100">{records.length}</span>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl">
            <span className="text-xs text-emerald-700 dark:text-emerald-400 block">Approval Rate</span>
            <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">96.4%</span>
          </div>
          <div className="p-3 bg-teal-50 dark:bg-teal-950/40 rounded-xl">
            <span className="text-xs text-teal-700 dark:text-teal-400 block">Inter-Rater Index (κ)</span>
            <span className="text-lg font-bold text-teal-700 dark:text-teal-400">0.92 (Excellent)</span>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl">
            <span className="text-xs text-amber-700 dark:text-amber-400 block">Calibrations Adjusted</span>
            <span className="text-lg font-bold text-amber-700 dark:text-amber-400">1</span>
          </div>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search moderation logs by student, teacher, or target title..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* Moderation Records List */}
      <div className="space-y-4">
        {filtered.map((rec) => (
          <div
            key={rec.id}
            className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 space-y-3 shadow-2xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
                  {rec.moderationNumber}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {rec.targetType.replace('_', ' ')}
                </span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  rec.status === 'APPROVED'
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                }`}>
                  {rec.status}
                </span>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {new Date(rec.dateModerated).toLocaleString()}
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {rec.targetTitle}
              </h3>
              <p className="text-xs text-slate-500">
                Student: <strong>{rec.studentName}</strong> | Teacher Assessor: <strong>{rec.teacherName}</strong> | Coordinator: <strong>{rec.coordinatorName}</strong>
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs space-y-1.5">
              <div className="flex items-center gap-4">
                <span>Teacher Tier: <strong className="text-slate-800 dark:text-slate-200">{rec.originalLevel}</strong></span>
                <span>&rarr;</span>
                <span>Moderated Tier: <strong className="text-teal-600 dark:text-teal-400">{rec.moderatedLevel}</strong></span>
              </div>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Comments: </strong> {rec.comments}
              </p>
              {rec.interRaterNotes && (
                <p className="text-slate-500 italic text-[11px]">
                  <strong>Inter-Rater Notes: </strong> {rec.interRaterNotes}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* MODERATION MODAL */}
      {isModerateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-teal-600" />
                Moderation Calibration Review
              </h3>
              <button
                onClick={() => setIsModerateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModeration} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Target Type
                  </label>
                  <select
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value as 'EVIDENCE' | 'RUBRIC_ASSESSMENT')}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="EVIDENCE">Evidence Observation</option>
                    <option value="RUBRIC_ASSESSMENT">Rubric Evaluation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Moderated Decision
                  </label>
                  <select
                    value={modStatus}
                    onChange={(e) => setModStatus(e.target.value as ModerationStatus)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                  >
                    <option value="APPROVED">APPROVED</option>
                    <option value="ADJUSTED">ADJUSTED</option>
                    <option value="RETURNED_FOR_REVISION">RETURNED FOR REVISION</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Evidence / Assessment ID
                </label>
                <input
                  type="text"
                  required
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Calibrated Tier
                </label>
                <select
                  value={moderatedTier}
                  onChange={(e) => setModeratedTier(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  <option value="ADVANCED">ADVANCED</option>
                  <option value="PROFICIENT">PROFICIENT</option>
                  <option value="DEVELOPING">DEVELOPING</option>
                  <option value="EMERGING">EMERGING</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Moderator Observations & Department Feedback *
                </label>
                <textarea
                  required
                  rows={3}
                  value={modComments}
                  onChange={(e) => setModComments(e.target.value)}
                  placeholder="Articulate findings and benchmark rationale..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Inter-Rater Reliability Calibration Notes
                </label>
                <input
                  type="text"
                  value={interRaterNotes}
                  onChange={(e) => setInterRaterNotes(e.target.value)}
                  placeholder="e.g. Agreement index 1.0, compliant with department scoring guides."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModerateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg cursor-pointer"
                >
                  Confirm Moderation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

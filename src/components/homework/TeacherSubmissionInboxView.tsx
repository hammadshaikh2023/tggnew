/**
 * The Great Garden School OS - Teacher Submission Review Inbox (Phase 9B)
 * Class-wide grading hub with roster summary, real-time submission rates,
 * late submission highlighting, batch reviews, and fast grading workflows.
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Award,
  Users,
  Eye,
  Edit3,
  RotateCcw,
  ShieldAlert,
  ChevronDown,
  Layers,
  BookOpen,
  Calendar,
  Sparkles,
  Download,
} from 'lucide-react';
import { HomeworkModel } from '../../types/homework';
import {
  HomeworkSubmission,
  ClassSubmissionSummary,
  ClassRosterSubmissionItem,
} from '../../types/homeworkSubmission';
import { homeworkService } from '../../services/homework/homeworkService';
import { homeworkSubmissionService } from '../../services/homework/homeworkSubmissionService';
import { authService } from '../../services/auth/authService';
import { TeacherSubmissionReviewModal } from './TeacherSubmissionReviewModal';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

interface TeacherSubmissionInboxViewProps {
  initialHomeworkId?: string;
  onSelectHomeworkChange?: (homeworkId: string) => void;
}

export const TeacherSubmissionInboxView: React.FC<TeacherSubmissionInboxViewProps> = ({
  initialHomeworkId,
  onSelectHomeworkChange,
}) => {
  const session = authService.getSession();
  const [homeworkList, setHomeworkList] = useState<HomeworkModel[]>([]);
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string>(initialHomeworkId || '');
  const [summary, setSummary] = useState<ClassSubmissionSummary | null>(null);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Review Modal State
  const [reviewingSubmissionId, setReviewingSubmissionId] = useState<string | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Load homework assignments
  useEffect(() => {
    const list = homeworkService.getAll({}, session);
    setHomeworkList(list);

    if (!selectedHomeworkId && list.length > 0) {
      const defaultHw = list[0].id;
      setSelectedHomeworkId(defaultHw);
      if (onSelectHomeworkChange) onSelectHomeworkChange(defaultHw);
    }
  }, []);

  // Update summary whenever selected homework or submissions change
  useEffect(() => {
    if (selectedHomeworkId) {
      try {
        const sum = homeworkSubmissionService.getClassSubmissionsSummary(selectedHomeworkId, session);
        setSummary(sum);
      } catch (err) {
        console.error('Error generating submission summary', err);
      }
    }
  }, [selectedHomeworkId]);

  // Subscribe to real-time submission changes
  useEffect(() => {
    const unsubscribe = homeworkSubmissionService.subscribe(() => {
      if (selectedHomeworkId) {
        try {
          const sum = homeworkSubmissionService.getClassSubmissionsSummary(selectedHomeworkId, session);
          setSummary(sum);
        } catch (err) {
          console.error('Error updating live summary', err);
        }
      }
    });
    return unsubscribe;
  }, [selectedHomeworkId]);

  const selectedHomework = homeworkList.find((h) => h.id === selectedHomeworkId);

  // Filter roster
  const filteredRoster = (summary?.roster || []).filter((item) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const match =
        item.studentName.toLowerCase().includes(q) ||
        item.admissionNumber.toLowerCase().includes(q) ||
        item.rollNumber?.toLowerCase().includes(q);
      if (!match) return false;
    }

    if (statusFilter !== 'all') {
      if (statusFilter === 'awaiting_review') {
        return item.submissionStatus === 'submitted' || item.submissionStatus === 'late';
      }
      if (statusFilter === 'graded') {
        return item.submissionStatus === 'graded';
      }
      if (statusFilter === 'resubmission') {
        return item.submissionStatus === 'resubmission_requested' || item.submissionStatus === 'returned';
      }
      if (statusFilter === 'missing') {
        return item.submissionStatus === 'missing';
      }
      if (statusFilter === 'late') {
        return item.lateStatus === 'late' || item.lateStatus === 'very_late';
      }
      if (statusFilter === 'excused') {
        return item.submissionStatus === 'excused' || item.submissionStatus === 'waived';
      }
    }

    return true;
  });

  const handleOpenReview = (submissionId?: string, studentId?: string) => {
    if (submissionId) {
      setReviewingSubmissionId(submissionId);
      setIsReviewModalOpen(true);
    } else if (studentId && selectedHomework) {
      // Create empty draft or load student
      const sub = homeworkSubmissionService.getSubmissionForStudent(selectedHomework.id, studentId, session);
      if (sub) {
        setReviewingSubmissionId(sub.id);
        setIsReviewModalOpen(true);
      }
    }
  };

  const handleNavigateRoster = (direction: 'next' | 'prev') => {
    if (!summary?.roster || !reviewingSubmissionId) return;
    const currentIndex = summary.roster.findIndex((r) => r.submission?.id === reviewingSubmissionId);
    if (currentIndex < 0) return;

    let targetIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (targetIndex >= summary.roster.length) targetIndex = 0;
    if (targetIndex < 0) targetIndex = summary.roster.length - 1;

    const targetStudent = summary.roster[targetIndex];
    if (targetStudent.submission?.id) {
      setReviewingSubmissionId(targetStudent.submission.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Assignment Selector */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
              Faculty Grading Desk
            </span>
            <h2 className="text-xl font-bold text-slate-900 mt-1">Student Homework Submissions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review student responses, apply rubric scores, provide feedback, and record marks.
            </p>
          </div>

          {/* Homework Assignment Selector Dropdown */}
          <div className="w-full sm:w-80 space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
              Select Homework Assignment:
            </label>
            <div className="relative">
              <select
                value={selectedHomeworkId}
                onChange={(e) => {
                  setSelectedHomeworkId(e.target.value);
                  if (onSelectHomeworkChange) onSelectHomeworkChange(e.target.value);
                }}
                className="w-full appearance-none rounded-xl border border-slate-300 bg-white px-4 py-2.5 pr-10 text-xs font-semibold text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {homeworkList.map((hw) => (
                  <option key={hw.id} value={hw.id}>
                    {hw.title} ({hw.subjectCode} - {hw.className})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>

        {/* Selected Homework Context Ribbon */}
        {selectedHomework && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between flex-wrap gap-4 text-xs text-slate-700">
            <div className="flex items-center gap-4 flex-wrap">
              <div>
                <span className="text-slate-400">Class & Section:</span>{' '}
                <strong className="text-slate-900">Grade {selectedHomework.className} - {selectedHomework.sectionName}</strong>
              </div>
              <div className="h-4 w-px bg-slate-300" />
              <div>
                <span className="text-slate-400">Subject:</span>{' '}
                <strong className="text-slate-900">{selectedHomework.subjectName} ({selectedHomework.subjectCode})</strong>
              </div>
              <div className="h-4 w-px bg-slate-300" />
              <div>
                <span className="text-slate-400">Due Date:</span>{' '}
                <strong className="text-slate-900">{selectedHomework.dueDate} at {selectedHomework.dueTime || '23:59'}</strong>
              </div>
              <div className="h-4 w-px bg-slate-300" />
              <div>
                <span className="text-slate-400">Max Marks:</span>{' '}
                <strong className="text-slate-900">{selectedHomework.maxMarks || 100} pts</strong>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="blue" size="sm">
                Grading: {selectedHomework.gradingMethod.replace('_', ' ').toUpperCase()}
              </Badge>
            </div>
          </div>
        )}
      </div>

      {/* KPI Metrics Summary Strip */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Total Enrolled</span>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{summary.totalTargetStudents}</p>
            <p className="text-[11px] text-slate-500">Roster capacity</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-emerald-600">
              <span className="text-xs font-semibold">Turn-in Rate</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-700">{summary.submissionRate}%</p>
            <p className="text-[11px] text-emerald-600 font-medium">
              {summary.totalSubmitted} of {summary.totalTargetStudents} turned in
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-blue-600">
              <span className="text-xs font-semibold">Awaiting Review</span>
              <Clock className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-blue-700">{summary.totalAwaitingReview}</p>
            <p className="text-[11px] text-blue-600 font-medium">Needs grading</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-slate-600">
              <span className="text-xs font-semibold">Graded</span>
              <Award className="w-4 h-4 text-slate-600" />
            </div>
            <p className="text-2xl font-bold text-slate-800">{summary.totalGraded}</p>
            <p className="text-[11px] text-slate-500">Scores published</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-amber-600">
              <span className="text-xs font-semibold">Late Submissions</span>
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-amber-700">{summary.totalLate}</p>
            <p className="text-[11px] text-amber-600">Past due deadline</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-rose-600">
              <span className="text-xs font-semibold">Missing</span>
              <ShieldAlert className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-bold text-rose-700">{summary.totalMissing}</p>
            <p className="text-[11px] text-rose-600">Not yet turned in</p>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between flex-wrap gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All Students' },
            { id: 'awaiting_review', label: 'Awaiting Review' },
            { id: 'graded', label: 'Graded' },
            { id: 'resubmission', label: 'Resubmissions' },
            { id: 'late', label: 'Late' },
            { id: 'missing', label: 'Missing' },
            { id: 'excused', label: 'Excused' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer',
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search student or roll no..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 pl-9 pr-4 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Class Roster Submissions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Adm & Roll No</th>
                <th className="py-3 px-4">Submission Status</th>
                <th className="py-3 px-4">Attempt & Timing</th>
                <th className="py-3 px-4">Marks & Grade</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRoster.length > 0 ? (
                filteredRoster.map((item) => {
                  const hasSubmission = Boolean(item.submission && item.submission.attempts.length > 0);
                  const isGraded = item.submissionStatus === 'graded';
                  const isAwaitingReview = item.submissionStatus === 'submitted' || item.submissionStatus === 'late';
                  const isResubmission = item.submissionStatus === 'resubmission_requested';

                  return (
                    <tr key={item.studentId} className="hover:bg-slate-50/80 transition-colors">
                      {/* Student Details */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                            alt={item.studentName}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{item.studentName}</p>
                            {item.submission?.referenceCode && (
                              <p className="text-[10px] text-slate-400 font-mono">
                                {item.submission.referenceCode}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Adm & Roll */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <p className="font-semibold text-slate-800">{item.admissionNumber}</p>
                        <p className="text-[11px] text-slate-400">Roll: {item.rollNumber || '—'}</p>
                      </td>

                      {/* Submission Status Badge */}
                      <td className="py-3.5 px-4">
                        {item.submissionStatus === 'graded' ? (
                          <Badge variant="emerald" size="sm">
                            <CheckCircle2 className="w-3 h-3 mr-1 inline" /> Graded
                          </Badge>
                        ) : item.submissionStatus === 'resubmission_requested' ? (
                          <Badge variant="amber" size="sm">
                            <RotateCcw className="w-3 h-3 mr-1 inline" /> Resubmission
                          </Badge>
                        ) : item.submissionStatus === 'late' || item.lateStatus === 'late' ? (
                          <Badge variant="rose" size="sm">
                            <AlertTriangle className="w-3 h-3 mr-1 inline" /> Late Submission
                          </Badge>
                        ) : item.submissionStatus === 'submitted' ? (
                          <Badge variant="blue" size="sm">
                            <Clock className="w-3 h-3 mr-1 inline" /> Needs Review
                          </Badge>
                        ) : item.submissionStatus === 'draft' ? (
                          <Badge variant="gray" size="sm">
                            Draft In Progress
                          </Badge>
                        ) : item.submissionStatus === 'excused' ? (
                          <Badge variant="purple" size="sm">
                            Excused
                          </Badge>
                        ) : (
                          <Badge variant="rose" size="sm">
                            Missing
                          </Badge>
                        )}
                      </td>

                      {/* Attempt & Timing */}
                      <td className="py-3.5 px-4 text-slate-600">
                        {hasSubmission ? (
                          <div>
                            <p className="font-semibold text-slate-800">
                              Attempt #{item.attemptNumber}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {item.submittedAt ? new Date(item.submittedAt).toLocaleDateString() : '—'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">No attempt recorded</span>
                        )}
                      </td>

                      {/* Marks & Grade */}
                      <td className="py-3.5 px-4">
                        {isGraded && item.marks !== undefined ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              {item.marks} / {item.maxMarks}
                            </span>
                            <span className="font-bold text-slate-700">({item.grade})</span>
                          </div>
                        ) : isAwaitingReview ? (
                          <span className="text-blue-600 font-semibold text-[11px]">Pending Grade</span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Unassessed</span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-right">
                        {hasSubmission ? (
                          <Button
                            variant={isAwaitingReview ? 'primary' : 'outline'}
                            size="sm"
                            onClick={() => handleOpenReview(item.submission?.id)}
                            className={cn(
                              'text-xs gap-1.5',
                              isAwaitingReview
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            )}
                          >
                            {isGraded ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{isGraded ? 'Edit Grade' : 'Review & Grade'}</span>
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No Submission</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-xs">
                    No student submissions matching your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review & Grading Modal */}
      {selectedHomework && (
        <TeacherSubmissionReviewModal
          isOpen={isReviewModalOpen}
          onClose={() => {
            setIsReviewModalOpen(false);
            setReviewingSubmissionId(null);
          }}
          submissionId={reviewingSubmissionId}
          homework={selectedHomework}
          roster={summary?.roster}
          onNavigateSubmission={handleNavigateRoster}
          onGradingComplete={(updated) => {
            // Live update roster view
            if (selectedHomeworkId) {
              const sum = homeworkSubmissionService.getClassSubmissionsSummary(selectedHomeworkId, session);
              setSummary(sum);
            }
          }}
        />
      )}
    </div>
  );
};

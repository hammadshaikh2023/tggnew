/**
 * The Great Garden School OS - Student Homework Portal (Phase 9B)
 * Dedicated student assignment inbox with countdowns, urgency badges,
 * draft status indicators, submission buttons, and feedback viewer.
 */

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Award,
  FileText,
  Upload,
  ArrowRight,
  Filter,
  Search,
  Sparkles,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  Layers,
} from 'lucide-react';
import { StudentHomeworkInboxItem } from '../../../types/homeworkSubmission';
import { HomeworkModel } from '../../../types/homework';
import { homeworkSubmissionService } from '../../../services/homework/homeworkSubmissionService';
import { homeworkService } from '../../../services/homework/homeworkService';
import { authService } from '../../../services/auth/authService';
import { StudentHomeworkSubmitModal } from '../../homework/StudentHomeworkSubmitModal';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { cn } from '../../../utils/cn';

interface StudentHomeworkViewProps {
  studentId?: string;
}

export const StudentHomeworkView: React.FC<StudentHomeworkViewProps> = ({
  studentId: propStudentId,
}) => {
  const session = authService.getSession();
  const studentId = propStudentId || (session?.activeRole === 'student' ? session.userId : 'std_001');

  const [inboxItems, setInboxItems] = useState<StudentHomeworkInboxItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Submit Modal State
  const [selectedHomeworkForSubmit, setSelectedHomeworkForSubmit] = useState<HomeworkModel | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // Load inbox items
  const loadInbox = () => {
    try {
      const items = homeworkSubmissionService.getStudentInbox(
        studentId,
        session,
        statusFilter,
        subjectFilter,
        searchQuery
      );
      setInboxItems(items);
    } catch (e) {
      console.error('Failed to load student homework inbox', e);
    }
  };

  useEffect(() => {
    loadInbox();
  }, [studentId, statusFilter, subjectFilter, searchQuery]);

  // Subscribe to live submission changes
  useEffect(() => {
    const unsub = homeworkSubmissionService.subscribe(() => {
      loadInbox();
    });
    return unsub;
  }, [studentId, statusFilter, subjectFilter, searchQuery]);

  // Derive metrics
  const totalAssigned = inboxItems.length;
  const totalDueToday = inboxItems.filter((i) => i.isDueToday).length;
  const totalOverdue = inboxItems.filter((i) => i.isOverdue).length;
  const totalSubmitted = inboxItems.filter((i) => i.derivedStatus === 'submitted').length;
  const totalGraded = inboxItems.filter((i) => i.derivedStatus === 'graded').length;
  const totalResubmission = inboxItems.filter((i) => i.derivedStatus === 'resubmission_requested').length;

  const gradedItems = inboxItems.filter((i) => i.marksObtained !== undefined && i.maxMarks);
  const averagePercentage =
    gradedItems.length > 0
      ? Math.round(
          gradedItems.reduce((sum, item) => sum + (item.marksObtained! / item.maxMarks!) * 100, 0) /
            gradedItems.length
        )
      : 0;

  // Distinct subjects
  const subjects = Array.from(new Set(inboxItems.map((i) => i.subjectName))).sort();

  const handleOpenSubmit = (homeworkId: string) => {
    const hw = homeworkService.getById(homeworkId);
    if (hw) {
      setSelectedHomeworkForSubmit(hw);
      setIsSubmitModalOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Student Portal Hero Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Student Academic Desk • Phase 9B</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            My Homework & Assignments
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Keep track of upcoming deadlines, submit written responses and worksheets,
            review teacher feedback, and manage your academic progress.
          </p>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Metrics Dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Assigned</span>
            <BookOpen className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalAssigned}</p>
          <p className="text-[11px] text-slate-500">Active coursework</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-xs font-semibold">Due Today</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-700">{totalDueToday}</p>
          <p className="text-[11px] text-amber-600">Immediate priority</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-xs font-semibold">Overdue</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-700">{totalOverdue}</p>
          <p className="text-[11px] text-rose-600">Past deadline</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-blue-600">
            <span className="text-xs font-semibold">Submitted</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-blue-700">{totalSubmitted}</p>
          <p className="text-[11px] text-blue-600">Awaiting faculty review</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-xs font-semibold">Graded</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700">{totalGraded}</p>
          <p className="text-[11px] text-emerald-600">Feedback available</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-xs font-semibold">Avg Score</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{averagePercentage}%</p>
          <p className="text-[11px] text-slate-500">Across graded tasks</p>
        </div>
      </div>

      {/* Filter Tabs & Search Ribbon */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {[
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'To Do / Pending' },
            { id: 'due_today', label: 'Due Today' },
            { id: 'due_soon', label: 'Due Soon' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'submitted', label: 'Submitted' },
            { id: 'graded', label: 'Graded & Feedback' },
            { id: 'resubmission', label: 'Resubmission' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer',
                statusFilter === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search and Subject Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          {/* Subject Filter */}
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="all">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          {/* Search Input */}
          <div className="relative flex-1 sm:w-48">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search homework..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-300 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Homework Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {inboxItems.length > 0 ? (
          inboxItems.map((item) => {
            const isGraded = item.derivedStatus === 'graded';
            const isSubmitted = item.derivedStatus === 'submitted';
            const isResubmission = item.derivedStatus === 'resubmission_requested';
            const isDraft = Boolean(item.submission?.isDraft);

            return (
              <div
                key={item.homeworkId}
                className={cn(
                  'rounded-2xl bg-white border p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4',
                  item.isOverdue
                    ? 'border-rose-300 bg-rose-50/10'
                    : item.isDueToday
                    ? 'border-amber-300 bg-amber-50/10'
                    : isResubmission
                    ? 'border-amber-300 bg-amber-50/20'
                    : isGraded
                    ? 'border-emerald-200'
                    : 'border-slate-200'
                )}
              >
                {/* Card Top: Subject & Status Badges */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wider">
                        {item.subjectName}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-semibold text-slate-600">
                        {item.teacherName}
                      </span>
                    </div>

                    {/* Derived Status Badge */}
                    {isGraded ? (
                      <Badge variant="emerald" size="sm">
                        <CheckCircle2 className="w-3 h-3 mr-1 inline" />
                        Graded: {item.marksObtained}/{item.maxMarks} ({item.grade})
                      </Badge>
                    ) : isResubmission ? (
                      <Badge variant="amber" size="sm">
                        <RotateCcw className="w-3 h-3 mr-1 inline" />
                        Resubmission Requested
                      </Badge>
                    ) : isSubmitted ? (
                      <Badge variant="blue" size="sm">
                        <Clock className="w-3 h-3 mr-1 inline" />
                        Submitted (Attempt #{item.submission?.currentAttempt})
                      </Badge>
                    ) : isDraft ? (
                      <Badge variant="gray" size="sm">
                        Draft In Progress
                      </Badge>
                    ) : item.isOverdue ? (
                      <Badge variant="rose" size="sm">
                        <AlertTriangle className="w-3 h-3 mr-1 inline" />
                        Overdue
                      </Badge>
                    ) : item.isDueToday ? (
                      <Badge variant="amber" size="sm">
                        <Clock className="w-3 h-3 mr-1 inline" />
                        Due Today
                      </Badge>
                    ) : (
                      <Badge variant="blue" size="sm">
                        Open
                      </Badge>
                    )}
                  </div>

                  {/* Homework Title */}
                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {item.title}
                  </h3>

                  {/* Homework Description */}
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {item.description || item.instructions}
                  </p>
                </div>

                {/* Teacher Feedback Preview (If Graded or Resubmission) */}
                {item.submission?.latestReview?.feedback?.generalFeedback && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <p className="font-bold text-slate-800 flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 text-emerald-600" /> Teacher Feedback:
                    </p>
                    <p className="text-slate-600 italic">
                      "{item.submission.latestReview.feedback.generalFeedback}"
                    </p>
                    {item.submission.latestReview.feedback.strengths && (
                      <p className="text-emerald-700 text-[11px]">
                        <strong>Strength:</strong> {item.submission.latestReview.feedback.strengths}
                      </p>
                    )}
                  </div>
                )}

                {/* Resubmission Reason Callout */}
                {isResubmission && item.submission?.latestReview?.resubmissionDetails && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                    <p className="font-bold text-amber-900 flex items-center gap-1">
                      <RotateCcw className="w-3 h-3 text-amber-700" /> Resubmission Note:
                    </p>
                    <p className="text-amber-800">
                      {item.submission.latestReview.resubmissionDetails.reason}
                    </p>
                  </div>
                )}

                {/* Card Bottom Meta & Actions */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      Due: <strong>{item.dueDate}</strong> ({item.dueTime || '23:59'})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.canSubmit && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleOpenSubmit(item.homeworkId)}
                        className={cn(
                          'gap-1.5 text-xs font-bold',
                          isResubmission
                            ? 'bg-amber-600 hover:bg-amber-700 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        )}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {isResubmission
                            ? 'Resubmit Work'
                            : isDraft
                            ? 'Resume Draft'
                            : 'Submit Homework'}
                        </span>
                      </Button>
                    )}

                    {(isGraded || isSubmitted) && !isResubmission && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenSubmit(item.homeworkId)}
                        className="text-xs text-slate-700 gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span>View Work & Feedback</span>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-800 text-sm">No homework assignments found</h3>
            <p className="text-xs text-slate-400">
              There are no assignments matching your current filter selections.
            </p>
          </div>
        )}
      </div>

      {/* Student Submission Modal */}
      <StudentHomeworkSubmitModal
        isOpen={isSubmitModalOpen}
        onClose={() => {
          setIsSubmitModalOpen(false);
          setSelectedHomeworkForSubmit(null);
        }}
        homework={selectedHomeworkForSubmit}
        studentId={studentId}
        onSubmissionComplete={() => {
          loadInbox();
        }}
      />
    </div>
  );
};

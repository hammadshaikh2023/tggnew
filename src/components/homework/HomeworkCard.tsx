/**
 * The Great Garden School OS - Homework Card Component
 * Renders homework cards with status tags, priority indicators,
 * date countdowns, attachments count, and context actions.
 */

import React from 'react';
import {
  FileText,
  Calendar,
  Clock,
  Paperclip,
  ExternalLink,
  Award,
  MoreVertical,
  Edit2,
  Copy,
  CalendarRange,
  XCircle,
  Archive,
  Eye,
  CheckCircle,
  Send,
} from 'lucide-react';
import { HomeworkModel } from '../../types/homework';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface HomeworkCardProps {
  homework: HomeworkModel;
  onView: (hw: HomeworkModel) => void;
  onEdit?: (hw: HomeworkModel) => void;
  onDuplicate?: (hw: HomeworkModel) => void;
  onChangeDueDate?: (hw: HomeworkModel) => void;
  onCancel?: (hw: HomeworkModel) => void;
  onArchive?: (hw: HomeworkModel) => void;
  onPublish?: (hw: HomeworkModel) => void;
  onReviewSubmissions?: (hw: HomeworkModel) => void;
  canManage?: boolean;
}

export const HomeworkCard: React.FC<HomeworkCardProps> = ({
  homework,
  onView,
  onEdit,
  onDuplicate,
  onChangeDueDate,
  onCancel,
  onArchive,
  onPublish,
  onReviewSubmissions,
  canManage = false,
}) => {
  const isOverdue =
    homework.status === 'published' &&
    new Date(homework.dueDate + 'T' + (homework.dueTime || '23:59:59')) < new Date();

  return (
    <Card
      id={`hw-card-${homework.id}`}
      className={`hover:border-emerald-300 transition-all flex flex-col justify-between ${
        homework.status === 'cancelled'
          ? 'bg-slate-50/70 opacity-75 border-slate-200'
          : 'bg-white border-slate-200'
      }`}
    >
      <CardContent className="p-5 space-y-3.5 flex flex-col justify-between h-full">
        <div className="space-y-2.5">
          {/* Badges & Status Strip */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md">
                {homework.subjectName}
              </span>
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md capitalize">
                {homework.homeworkType.replace('_', ' ')}
              </span>
              {homework.priority === 'urgent' && (
                <span className="text-[10px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded-md">
                  URGENT
                </span>
              )}
            </div>

            <Badge
              variant={
                homework.status === 'published'
                  ? 'emerald'
                  : homework.status === 'scheduled'
                  ? 'blue'
                  : homework.status === 'draft'
                  ? 'slate'
                  : homework.status === 'cancelled'
                  ? 'rose'
                  : 'purple'
              }
              size="xs"
              dot
            >
              {homework.status.toUpperCase()}
            </Badge>
          </div>

          {/* Title & Description */}
          <div>
            <h3
              onClick={() => onView(homework)}
              className="font-bold text-sm text-slate-900 hover:text-emerald-700 cursor-pointer transition-colors line-clamp-1"
            >
              {homework.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
              {homework.description || 'No description provided.'}
            </p>
          </div>

          {/* Target Class & Instructor Info */}
          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 text-slate-600">
            <div className="flex items-center gap-1.5 truncate">
              <span className="font-semibold text-slate-800">
                {homework.className} {homework.sectionName ? `• ${homework.sectionName}` : ''}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 truncate">
              By: <strong className="text-slate-700 font-medium">{homework.teacherName}</strong>
            </span>
          </div>

          {/* Due Date & Marks Info */}
          <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50/80 rounded-xl border border-slate-100 text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" /> Due Date
              </span>
              <span
                className={`font-bold block ${
                  isOverdue
                    ? 'text-rose-600'
                    : 'text-slate-900'
                }`}
              >
                {homework.dueDate} {homework.dueTime ? `@ ${homework.dueTime}` : ''}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                <Award className="w-3 h-3 text-emerald-600" /> Max Score
              </span>
              <span className="font-bold text-slate-900 block">
                {homework.maxMarks} pts ({homework.submissionMode.replace('_', ' ')})
              </span>
            </div>
          </div>

          {/* Attachments & Links indicators */}
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-3">
              {homework.attachments.length > 0 && (
                <span className="flex items-center gap-1 text-emerald-700 font-medium">
                  <Paperclip className="w-3.5 h-3.5" />
                  {homework.attachments.length} file{homework.attachments.length > 1 ? 's' : ''}
                </span>
              )}
              {homework.resourceLinks.length > 0 && (
                <span className="flex items-center gap-1 text-purple-700 font-medium">
                  <ExternalLink className="w-3.5 h-3.5" />
                  {homework.resourceLinks.length} link{homework.resourceLinks.length > 1 ? 's' : ''}
                </span>
              )}
            </div>

            {homework.status === 'published' && onReviewSubmissions && (
              <button
                onClick={() => onReviewSubmissions(homework)}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
              >
                Submissions & Grading →
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1 flex-wrap">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => onView(homework)}
              leftIcon={<Eye className="w-3.5 h-3.5" />}
            >
              Details
            </Button>
            {canManage && homework.status === 'published' && onReviewSubmissions && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => onReviewSubmissions(homework)}
                className="text-emerald-700 border-emerald-300 hover:bg-emerald-50 font-bold"
                leftIcon={<Award className="w-3.5 h-3.5 text-emerald-600" />}
              >
                Grade
              </Button>
            )}
          </div>

          <div className="flex items-center gap-1">
            {canManage && (homework.status === 'draft' || homework.status === 'scheduled') && onPublish && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => onPublish(homework)}
                leftIcon={<Send className="w-3 h-3 text-emerald-600" />}
              >
                Publish
              </Button>
            )}

            {canManage && homework.status === 'published' && onChangeDueDate && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onChangeDueDate(homework)}
                title="Change Due Date"
              >
                <CalendarRange className="w-3.5 h-3.5 text-slate-600" />
              </Button>
            )}

            {canManage && onDuplicate && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onDuplicate(homework)}
                title="Duplicate Assignment"
              >
                <Copy className="w-3.5 h-3.5 text-slate-600" />
              </Button>
            )}

            {canManage && onEdit && homework.status !== 'cancelled' && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onEdit(homework)}
                title="Edit Assignment"
              >
                <Edit2 className="w-3.5 h-3.5 text-slate-600" />
              </Button>
            )}

            {canManage && homework.status !== 'cancelled' && onCancel && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onCancel(homework)}
                title="Cancel Assignment"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-500" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

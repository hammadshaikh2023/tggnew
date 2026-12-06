/**
 * The Great Garden School OS - Homework Detail Modal
 * Comprehensive view of assignment instructions, attachments, resource links,
 * curriculum alignment, grading methodology, and version timeline.
 */

import React, { useState } from 'react';
import {
  FileText,
  Calendar,
  Clock,
  BookOpen,
  Award,
  AlertCircle,
  ExternalLink,
  Download,
  Paperclip,
  History,
  Layers,
  Sparkles,
  UserCheck,
  CheckCircle2,
  XCircle,
  Tag,
} from 'lucide-react';
import { HomeworkModel, HomeworkAttachment, HomeworkResourceLink } from '../../types/homework';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { HomeworkAttachmentService } from '../../services/homework/homeworkAttachmentService';
import { homeworkTimelineService } from '../../services/homework/homeworkTimelineService';
import { authService } from '../../services/auth/authService';

interface HomeworkDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  homework: HomeworkModel | null;
  onEdit?: (hw: HomeworkModel) => void;
  onDuplicate?: (hw: HomeworkModel) => void;
  onChangeDueDate?: (hw: HomeworkModel) => void;
  canEdit?: boolean;
}

export const HomeworkDetailModal: React.FC<HomeworkDetailModalProps> = ({
  isOpen,
  onClose,
  homework,
  onEdit,
  onDuplicate,
  onChangeDueDate,
  canEdit = false,
}) => {
  const [session, setSession] = useState(authService.getSession());
  const [activeTab, setActiveTab] = useState<'details' | 'attachments' | 'curriculum' | 'versions' | 'timeline'>('details');

  if (!homework) return null;

  const timelineEvents = homework ? homeworkTimelineService.getTimelineForHomework(homework.id, session) : [];

  const isExpired = new Date(homework.dueDate + 'T23:59:59') < new Date();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={homework.title}
      description={`${homework.subjectName} (${homework.subjectCode}) • ${homework.className} ${homework.sectionName ? `• ${homework.sectionName}` : ''}`}
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-xs text-slate-400">
            Version {homework.currentVersion} • Created {new Date(homework.createdAt).toLocaleDateString()}
          </div>
          <div className="flex items-center gap-2">
            {canEdit && onDuplicate && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onDuplicate(homework);
                }}
              >
                Duplicate
              </Button>
            )}
            {canEdit && onChangeDueDate && homework.status === 'published' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onChangeDueDate(homework);
                }}
              >
                Change Due Date
              </Button>
            )}
            {canEdit && onEdit && homework.status !== 'cancelled' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onClose();
                  onEdit(homework);
                }}
              >
                Edit Assignment
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-slate-800">
        {/* Status Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="flex items-center gap-2 flex-wrap">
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
              size="sm"
              dot
            >
              {homework.status.toUpperCase()}
            </Badge>

            {homework.priority === 'urgent' && (
              <Badge variant="rose" size="sm">
                URGENT PRIORITY
              </Badge>
            )}
            {homework.priority === 'important' && (
              <Badge variant="amber" size="sm">
                IMPORTANT
              </Badge>
            )}

            <span className="text-xs font-semibold px-2.5 py-1 bg-white border border-slate-200 text-slate-700 rounded-lg">
              Type: {homework.homeworkType.replace('_', ' ').toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>Assigned: <strong className="text-slate-900">{homework.issueDate}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-rose-600" />
              <span>
                Due:{' '}
                <strong className={`font-bold ${isExpired ? 'text-rose-600' : 'text-slate-900'}`}>
                  {homework.dueDate} {homework.dueTime ? `@ ${homework.dueTime}` : ''}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 gap-6 text-xs font-bold">
          <button
            onClick={() => setActiveTab('details')}
            className={`pb-2.5 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'details'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" /> Overview & Instructions
          </button>
          <button
            onClick={() => setActiveTab('attachments')}
            className={`pb-2.5 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'attachments'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Paperclip className="w-4 h-4" /> Files & Resources ({homework.attachments.length + homework.resourceLinks.length})
          </button>
          <button
            onClick={() => setActiveTab('curriculum')}
            className={`pb-2.5 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'curriculum'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" /> Curriculum Alignment
          </button>
          <button
            onClick={() => setActiveTab('versions')}
            className={`pb-2.5 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'versions'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="w-4 h-4" /> Version History ({homework.versions.length})
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`pb-2.5 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'timeline'
                ? 'text-emerald-700 border-b-2 border-emerald-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" /> Activity Timeline ({timelineEvents.length})
          </button>
        </div>

        {/* Tab 1: Details */}
        {activeTab === 'details' && (
          <div className="space-y-4 text-xs">
            {/* Cancellation Notice if Cancelled */}
            {homework.status === 'cancelled' && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold">Assignment Cancelled</h4>
                  <p className="mt-0.5">Reason: {homework.cancellationReason || 'No reason provided.'}</p>
                </div>
              </div>
            )}

            {/* Description */}
            {homework.description && (
              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Summary</span>
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{homework.description}</p>
              </div>
            )}

            {/* Instructions */}
            {homework.instructions ? (
              <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Detailed Instructions for Students
                </span>
                <div className="p-3 bg-slate-50 rounded-lg text-slate-800 font-mono text-[11px] whitespace-pre-wrap leading-relaxed border border-slate-200">
                  {homework.instructions}
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 text-slate-500 rounded-xl italic">
                No specific written instructions provided.
              </div>
            )}

            {/* Grading & Submission Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] text-slate-400 font-semibold block">Max Marks</span>
                <span className="text-base font-black text-slate-900 mt-0.5 block">{homework.maxMarks}</span>
                {homework.passMarks && (
                  <span className="text-[10px] text-slate-500">Pass: {homework.passMarks}</span>
                )}
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] text-slate-400 font-semibold block">Grading Method</span>
                <span className="text-xs font-bold text-slate-900 mt-1 block capitalize">
                  {homework.gradingMethod.replace('_', ' ')}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] text-slate-400 font-semibold block">Submission Mode</span>
                <span className="text-xs font-bold text-slate-900 mt-1 block capitalize">
                  {homework.submissionMode.replace('_', ' ')}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] text-slate-400 font-semibold block">Late Submissions</span>
                <span
                  className={`text-xs font-bold mt-1 block ${
                    homework.allowLateSubmission ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {homework.allowLateSubmission ? 'Allowed' : 'Disallowed'}
                </span>
                {homework.lateSubmissionCutoff && (
                  <span className="text-[9px] text-slate-400 block mt-0.5">
                    Cutoff: {new Date(homework.lateSubmissionCutoff).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>

            {/* Teacher Details */}
            <div className="flex items-center justify-between p-3.5 bg-emerald-50/50 border border-emerald-200 rounded-xl">
              <div className="flex items-center gap-3">
                {homework.teacherAvatarUrl ? (
                  <img
                    src={homework.teacherAvatarUrl}
                    alt={homework.teacherName}
                    className="w-9 h-9 rounded-full object-cover border border-emerald-300"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-xs">
                    {homework.teacherName.charAt(0)}
                  </div>
                )}
                <div>
                  <span className="text-[10px] text-emerald-700 font-bold block uppercase tracking-wider">
                    Instructor
                  </span>
                  <span className="text-xs font-bold text-slate-900">{homework.teacherName}</span>
                  {homework.teacherEmail && (
                    <span className="text-[10px] text-slate-500 block">{homework.teacherEmail}</span>
                  )}
                </div>
              </div>

              <div className="text-right text-[11px] text-slate-500">
                <span>Target Cohort:</span>
                <strong className="text-slate-900 block font-bold">
                  {homework.className} • {homework.sectionName || 'All Sections'}
                </strong>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Attachments & Links */}
        {activeTab === 'attachments' && (
          <div className="space-y-4 text-xs">
            {/* Attachments list */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <Paperclip className="w-4 h-4 text-emerald-600" />
                Attached Coursework Files ({(homework.attachments || []).length})
              </h4>
              {(homework.attachments || []).length === 0 ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-400">
                  No reference files attached to this assignment.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(homework.attachments || []).map((att) => (
                    <div
                      key={att.id}
                      className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between hover:border-emerald-300 transition-all"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="truncate">
                          <span className="font-bold text-slate-900 block truncate">{att.fileName}</span>
                          <span className="text-[10px] text-slate-400">
                            {HomeworkAttachmentService.formatFileSize(att.fileSize)} • {att.mimeCategory?.toUpperCase() || 'FILE'}
                          </span>
                        </div>
                      </div>

                      <a
                        href={att.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                        title="Open/Download"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Resource Links */}
            <div>
              <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <ExternalLink className="w-4 h-4 text-purple-600" />
                Web Links & Interactive Resources ({(homework.resourceLinks || []).length})
              </h4>
              {(homework.resourceLinks || []).length === 0 ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-400">
                  No external reference URLs provided.
                </div>
              ) : (
                <div className="space-y-2">
                  {(homework.resourceLinks || []).map((link) => (
                    <div
                      key={link.id}
                      className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between hover:border-purple-300 transition-all"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{link.title}</span>
                          <span className="text-[9px] uppercase font-extrabold bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200">
                            {link.type || 'URL'}
                          </span>
                        </div>
                        {link.description && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{link.description}</p>
                        )}
                        <span className="text-[10px] text-slate-400 font-mono truncate block mt-0.5 max-w-md">
                          {link.url}
                        </span>
                      </div>

                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-xs font-bold text-purple-600 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        Open Link <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Curriculum Alignment */}
        {activeTab === 'curriculum' && (
          <div className="space-y-4 text-xs">
            {homework.curriculumRef ? (
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-bold text-sm text-slate-900">
                    {homework.curriculumRef.curriculumTitle || 'Curriculum Reference'}
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {homework.curriculumRef.unitTitle && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Unit</span>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {homework.curriculumRef.unitTitle}
                      </p>
                    </div>
                  )}
                  {homework.curriculumRef.chapterTitle && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Chapter</span>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {homework.curriculumRef.chapterTitle}
                      </p>
                    </div>
                  )}
                  {homework.curriculumRef.topicTitle && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Topic</span>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {homework.curriculumRef.topicTitle}
                      </p>
                    </div>
                  )}
                </div>

                {homework.curriculumRef?.learningObjectiveCodes &&
                  homework.curriculumRef.learningObjectiveCodes.length > 0 && (
                    <div className="pt-2">
                      <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
                        Target Learning Objectives & Competencies:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(homework.curriculumRef.learningObjectiveCodes || []).map((code) => (
                          <span
                            key={code}
                            className="px-2 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-mono text-[10px] font-bold"
                          >
                            {code}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-500">
                <Layers className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                <p className="font-semibold">No direct curriculum mapping linked to this assignment.</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  You can edit the homework to align it with specific course syllabus units and learning objectives.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Version History */}
        {activeTab === 'versions' && (
          <div className="space-y-3 text-xs">
            {(!homework.versions || homework.versions.length === 0) ? (
              <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-500">
                <p className="font-semibold">No revision history recorded for this homework.</p>
              </div>
            ) : (
              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {(homework.versions || []).map((ver) => (
                  <div key={ver.versionNumber} className="relative">
                    <div className="absolute -left-6 top-1.5 w-4 h-4 rounded-full bg-emerald-600 border-2 border-white shadow-xs" />
                    <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900">Version {ver.versionNumber}</span>
                          <Badge variant="slate" size="xs">
                            {ver.changedByRole}
                          </Badge>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {new Date(ver.changedAt).toLocaleString()}
                        </span>
                      </div>

                      <p className="text-slate-700 font-medium">{ver.changeReason}</p>

                      {ver.changedFields && ver.changedFields.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap pt-1">
                          <span className="text-[10px] text-slate-400">Modified:</span>
                          {ver.changedFields.map((f) => (
                            <span
                              key={f}
                              className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-mono"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-100 flex items-center justify-between">
                        <span>Author: {ver.changedByName}</span>
                        {ver.newDueDate && <span>Due: {ver.newDueDate}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Activity Timeline */}
        {activeTab === 'timeline' && (
          <div className="space-y-4 text-xs">
            {(!timelineEvents || timelineEvents.length === 0) ? (
              <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-500">
                <Clock className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                <p className="font-semibold">No activity events recorded yet.</p>
              </div>
            ) : (
              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {(timelineEvents || []).map((evt) => (
                  <div key={evt.id} className="relative">
                    <div
                      className={`absolute -left-6 top-1.5 w-4 h-4 rounded-full border-2 border-white shadow-xs ${
                        evt.eventType === 'grade_added'
                          ? 'bg-emerald-600'
                          : evt.eventType === 'submission_received'
                          ? 'bg-sky-600'
                          : evt.eventType === 'resubmission_requested'
                          ? 'bg-amber-500'
                          : evt.eventType === 'published'
                          ? 'bg-purple-600'
                          : 'bg-slate-400'
                      }`}
                    />
                    <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{evt.title}</span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(evt.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{evt.description}</p>
                      <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-100 flex items-center justify-between">
                        <span>Actor: {evt.actorName} ({evt.actorRole})</span>
                        <span className="capitalize text-emerald-700 font-semibold">{evt.eventType.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

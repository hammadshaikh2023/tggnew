/**
 * The Great Garden School OS - Student Homework Submission Modal (Phase 9B)
 * Multi-step submission workflow: Instructions & Resources, Draft Editor,
 * Multi-file Drag & Drop Uploader, External Links, Confirmation Dialogue,
 * Submission Receipt with Reference Code, and Historical Attempt Viewer.
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Upload,
  FileText,
  Link as LinkIcon,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Layers,
  Save,
  Send,
  Eye,
  Trash2,
  ExternalLink,
  History,
  Sparkles,
  Info,
  Check,
  Copy,
  Award,
} from 'lucide-react';
import { HomeworkModel } from '../../types/homework';
import {
  HomeworkSubmission,
  HomeworkSubmissionFile,
  HomeworkSubmissionLink,
  StudentHomeworkInboxItem,
} from '../../types/homeworkSubmission';
import { homeworkSubmissionService } from '../../services/homework/homeworkSubmissionService';
import { homeworkOfflineService } from '../../services/homework/offline/homeworkOfflineService';
import { authService } from '../../services/auth/authService';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import { Wifi, WifiOff } from 'lucide-react';

interface StudentHomeworkSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  homework: HomeworkModel | null;
  studentId?: string;
  onSubmissionComplete?: (submission: HomeworkSubmission) => void;
}

export const StudentHomeworkSubmitModal: React.FC<StudentHomeworkSubmitModalProps> = ({
  isOpen,
  onClose,
  homework,
  studentId: propStudentId,
  onSubmissionComplete,
}) => {
  const session = authService.getSession();
  const studentId = propStudentId || (session?.activeRole === 'student' ? session.userId : 'std_001');

  const [activeTab, setActiveTab] = useState<'editor' | 'instructions' | 'history'>('editor');
  const [submission, setSubmission] = useState<HomeworkSubmission | null>(null);

  // Form State
  const [textAnswer, setTextAnswer] = useState('');
  const [files, setFiles] = useState<HomeworkSubmissionFile[]>([]);
  const [links, setLinks] = useState<HomeworkSubmissionLink[]>([]);
  const [studentComment, setStudentComment] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [showAddLink, setShowAddLink] = useState(false);

  // Workflow State
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submissionReceipt, setSubmissionReceipt] = useState<HomeworkSubmission | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successDraftMessage, setSuccessDraftMessage] = useState(false);

  // Load existing submission or draft
  useEffect(() => {
    if (isOpen && homework && studentId) {
      try {
        const sub = homeworkSubmissionService.getSubmissionForStudent(homework.id, studentId, session);
        setSubmission(sub);
        if (sub) {
          if (sub.isDraft && sub.draftContent) {
            setTextAnswer(sub.draftContent.textAnswer || '');
            setFiles(sub.draftContent.files || []);
            setLinks(sub.draftContent.links || []);
            setStudentComment(sub.draftContent.studentComment || '');
          } else if (sub.attempts && sub.attempts.length > 0) {
            const latest = sub.attempts[sub.attempts.length - 1];
            setTextAnswer(latest.textAnswer || '');
            setFiles(latest.files || []);
            setLinks(latest.links || []);
            setStudentComment(latest.studentComment || '');
          }
        } else {
          setTextAnswer('');
          setFiles([]);
          setLinks([]);
          setStudentComment('');
        }
      } catch (e) {
        console.error('Error loading submission', e);
      }
    }
  }, [isOpen, homework, studentId]);

  if (!isOpen || !homework) return null;

  const now = new Date();
  const dueDateTime = new Date(`${homework.dueDate}T${homework.dueTime || '23:59:59'}`);
  const isPastDue = now > dueDateTime;
  const isResubmission = Boolean(
    submission && (submission.status === 'resubmission_requested' || submission.status === 'returned')
  );

  // Calculate late status
  const minutesLate = isPastDue ? Math.max(1, Math.round((now.getTime() - dueDateTime.getTime()) / (1000 * 60))) : 0;

  // File Upload Handler (Simulated high-reliability safe uploader)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles || uploadedFiles.length === 0) return;

    const newFileList: HomeworkSubmissionFile[] = [];
    for (let i = 0; i < uploadedFiles.length; i++) {
      const file = uploadedFiles[i];

      // Max size check (default 15MB)
      if (file.size > 15 * 1024 * 1024) {
        setErrorMessage(`File "${file.name}" exceeds the 15MB size limit.`);
        continue;
      }

      let mimeCat: HomeworkSubmissionFile['mimeCategory'] = 'other';
      if (file.type.includes('pdf')) mimeCat = 'pdf';
      else if (file.type.includes('image')) mimeCat = 'image';
      else if (file.type.includes('word') || file.name.endsWith('.docx') || file.name.endsWith('.doc')) mimeCat = 'document';
      else if (file.type.includes('sheet') || file.name.endsWith('.xlsx')) mimeCat = 'spreadsheet';
      else if (file.type.includes('text')) mimeCat = 'text';

      newFileList.push({
        id: `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        submissionId: submission?.id || 'temp_sub',
        attemptNumber: (submission?.attempts.length || 0) + 1,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf', // Safe demonstration sandbox storage
        uploadedAt: new Date().toISOString(),
        mimeCategory: mimeCat,
      });
    }

    setFiles((prev) => [...prev, ...newFileList]);
    setErrorMessage(null);
  };

  const handleRemoveFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleAddLink = () => {
    if (!newLinkUrl.trim()) return;
    let url = newLinkUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    setLinks((prev) => [
      ...prev,
      {
        id: `link_${Date.now()}`,
        url,
        title: newLinkTitle.trim() || url,
      },
    ]);

    setNewLinkUrl('');
    setNewLinkTitle('');
    setShowAddLink(false);
  };

  const handleRemoveLink = (linkId: string) => {
    setLinks((prev) => prev.filter((l) => l.id !== linkId));
  };

  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    setErrorMessage(null);
    try {
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

      if (isOffline) {
        // Save to offline IndexedDB store
        await homeworkOfflineService.saveStudentSubmissionDraft({
          homeworkId: homework.id,
          homeworkTitle: homework.title,
          subjectName: homework.subjectName,
          dueDate: homework.dueDate,
          studentId,
          studentName: session?.fullName || 'Student',
          admissionNumber: submission?.admissionNumber || 'ADM-000',
          rollNumber: submission?.rollNumber,
          classId: homework.classId,
          className: homework.className || '',
          sectionId: homework.sectionId || '',
          sectionName: homework.sectionName || '',
          organizationId: homework.organizationId || session?.organizationId || 'org_default',
          campusId: homework.campusId || session?.campusId || 'campus_main',
          submissionMode: homework.submissionMode || 'both',
          submissionContent: textAnswer,
          studentNotes: studentComment,
          attachments: (files || []).map((f) => ({
            id: f.id,
            fileName: f.fileName,
            fileType: f.fileType,
            fileSize: f.fileSize,
            fileUrl: f.fileUrl,
          })),
          attemptNumber: (submission?.currentAttempt || 0) + 1,
          action: 'save_draft',
        });

        setSuccessDraftMessage(true);
        setTimeout(() => setSuccessDraftMessage(false), 3500);
      } else {
        const draft = homeworkSubmissionService.saveDraft(
          {
            homeworkId: homework.id,
            studentId,
            textAnswer,
            files,
            links,
            studentComment,
          },
          session
        );
        setSubmission(draft);
        setSuccessDraftMessage(true);
        setTimeout(() => setSuccessDraftMessage(false), 3000);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save draft.');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleOpenConfirmSubmit = () => {
    const hasText = textAnswer.trim().length > 0;
    const hasFiles = files.length > 0;
    const hasLinks = links.length > 0;

    if (!hasText && !hasFiles && !hasLinks) {
      setErrorMessage('Please enter an answer text, upload a file, or add a link before submitting.');
      return;
    }

    setErrorMessage(null);
    setShowConfirmModal(true);
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

      if (isOffline) {
        // Queue submission for background sync
        const offlineSub = await homeworkOfflineService.saveStudentSubmissionDraft({
          homeworkId: homework.id,
          homeworkTitle: homework.title,
          subjectName: homework.subjectName,
          dueDate: homework.dueDate,
          studentId,
          studentName: session?.fullName || 'Student',
          admissionNumber: submission?.admissionNumber || 'ADM-000',
          rollNumber: submission?.rollNumber,
          classId: homework.classId,
          className: homework.className || '',
          sectionId: homework.sectionId || '',
          sectionName: homework.sectionName || '',
          organizationId: homework.organizationId || session?.organizationId || 'org_default',
          campusId: homework.campusId || session?.campusId || 'campus_main',
          submissionMode: homework.submissionMode || 'both',
          submissionContent: textAnswer,
          studentNotes: studentComment,
          attachments: (files || []).map((f) => ({
            id: f.id,
            fileName: f.fileName,
            fileType: f.fileType,
            fileSize: f.fileSize,
            fileUrl: f.fileUrl,
          })),
          attemptNumber: (submission?.currentAttempt || 0) + 1,
          action: 'finalize_submit',
        });

        if (session) {
          await homeworkOfflineService.queueStudentSubmissionForSync(offlineSub, session, 'finalize_submit');
        }

        setShowConfirmModal(false);
        setSuccessDraftMessage(true);
        setErrorMessage(null);
        alert('Submission saved offline in device queue! It will be automatically synchronized when internet reconnects.');
        onClose();
      } else {
        const finalSub = homeworkSubmissionService.submitHomework(
          {
            homeworkId: homework.id,
            studentId,
            textAnswer,
            files,
            links,
            studentComment,
            confirmAcknowledgement: true,
          },
          session
        );

        setSubmission(finalSub);
        setSubmissionReceipt(finalSub);
        setShowConfirmModal(false);
        if (onSubmissionComplete) {
          onSubmissionComplete(finalSub);
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Submission failed.');
      setShowConfirmModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyReceipt = () => {
    if (submissionReceipt) {
      navigator.clipboard?.writeText(submissionReceipt.referenceCode);
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  {homework.subjectName} ({homework.subjectCode})
                </span>
                <span className="text-slate-500">•</span>
                <span className="text-xs text-slate-300">Grade {homework.className} - {homework.sectionName}</span>
                {isResubmission && (
                  <Badge variant="amber" size="sm">Resubmission Attempt {(submission?.attempts.length || 0) + 1}</Badge>
                )}
              </div>
              <h2 className="text-lg font-bold text-white truncate">{homework.title}</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Due Date & Submission Policy Bar */}
        <div className="px-6 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5 font-medium">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>Due: <strong className="text-slate-800">{homework.dueDate} at {homework.dueTime || '23:59'}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-600" />
              <span>Max Marks: <strong className="text-slate-800">{homework.maxMarks || 100} pts</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-400" />
              <span>Teacher: <strong className="text-slate-800">{homework.teacherName}</strong></span>
            </div>
          </div>

          <div>
            {isPastDue ? (
              homework.allowLateSubmission ? (
                <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5" /> Late Submission Window Open ({minutesLate}m overdue)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5" /> Past Due - Submissions Closed
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Open for Submission
              </span>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 border-b border-slate-200 flex items-center gap-6 bg-white shrink-0">
          <button
            onClick={() => setActiveTab('editor')}
            className={cn(
              'py-3.5 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer',
              activeTab === 'editor'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            )}
          >
            <Upload className="w-4 h-4" />
            <span>Submission Workspace</span>
            {files.length > 0 && (
              <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[10px] rounded-full font-bold">
                {files.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('instructions')}
            className={cn(
              'py-3.5 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer',
              activeTab === 'instructions'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            )}
          >
            <Info className="w-4 h-4" />
            <span>Instructions & Materials</span>
            {homework.attachments && homework.attachments.length > 0 && (
              <span className="px-1.5 py-0.2 bg-slate-200 text-slate-700 text-[10px] rounded-full font-bold">
                {homework.attachments.length}
              </span>
            )}
          </button>

          {submission && submission.attempts && submission.attempts.length > 0 && (
            <button
              onClick={() => setActiveTab('history')}
              className={cn(
                'py-3.5 text-sm font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer',
                activeTab === 'history'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              )}
            >
              <History className="w-4 h-4" />
              <span>Attempt History ({submission.attempts.length})</span>
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          {/* Status Banners */}
          {errorMessage && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">Submission Warning</p>
                <p className="text-xs text-rose-700 mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {successDraftMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-sm animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <p className="text-xs font-medium">Draft saved successfully. Your written answer and files are preserved.</p>
            </div>
          )}

          {/* Resubmission Prompt Banner */}
          {isResubmission && submission?.latestReview?.resubmissionDetails && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <h4 className="font-bold text-sm">Teacher Requested Resubmission</h4>
              </div>
              <p className="text-xs text-amber-800">
                <strong>Reason:</strong> {submission.latestReview.resubmissionDetails.reason}
              </p>
              <p className="text-xs text-amber-800">
                <strong>Instructions:</strong> {submission.latestReview.resubmissionDetails.instructions}
              </p>
              {submission.latestReview.resubmissionDetails.newDeadline && (
                <p className="text-xs text-amber-800">
                  <strong>Extended Deadline:</strong> {new Date(submission.latestReview.resubmissionDetails.newDeadline).toLocaleString()}
                </p>
              )}
            </div>
          )}

          {/* TAB 1: WORKSPACE EDITOR */}
          {activeTab === 'editor' && (
            <div className="space-y-6">
              {/* Written Text Answer */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-slate-500" />
                    Written Response / Solution
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {textAnswer.trim().length} characters
                  </span>
                </div>
                <textarea
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  rows={7}
                  placeholder="Type or paste your complete solution, mathematical proofs, essays, or laboratory conclusions here..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-sans"
                />
              </div>

              {/* Multi-File Upload Zone */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-slate-500" />
                  Attached Worksheets & Document Scans
                </label>

                {/* Dropzone */}
                <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/30 rounded-2xl p-6 text-center transition-colors">
                  <input
                    type="file"
                    id="homework-file-upload"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx,.txt"
                  />
                  <label
                    htmlFor="homework-file-upload"
                    className="cursor-pointer flex flex-col items-center gap-2"
                  >
                    <div className="w-12 h-12 rounded-xl bg-white shadow-sm border border-slate-200 flex items-center justify-center text-slate-600 hover:text-emerald-600">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-800">
                        Click to upload or drag and drop files here
                      </p>
                      <p className="text-xs text-slate-500">
                        Supports PDF, PNG, JPG, DOCX, XLSX (Max 15MB per file)
                      </p>
                    </div>
                  </label>
                </div>

                {/* Attached Files List */}
                {files.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold text-slate-600">
                      Attached Files ({files.length}):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {files.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 shadow-sm"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold uppercase shrink-0">
                              {file.mimeCategory.slice(0, 3)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {file.fileName}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {(file.fileSize / 1024).toFixed(1)} KB • {file.mimeCategory}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => handleRemoveFile(file.id)}
                            className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                            title="Remove file"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Resource & Research Links */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <LinkIcon className="w-4 h-4 text-slate-500" />
                    External Links / Online Artifacts
                  </label>
                  {!showAddLink && (
                    <button
                      onClick={() => setShowAddLink(true)}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      + Add Link
                    </button>
                  )}
                </div>

                {showAddLink && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="url"
                        placeholder="https://github.com/project or slides URL"
                        value={newLinkUrl}
                        onChange={(e) => setNewLinkUrl(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Link Title (e.g. Interactive Model)"
                        value={newLinkTitle}
                        onChange={(e) => setNewLinkTitle(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setShowAddLink(false)}>
                        Cancel
                      </Button>
                      <Button size="sm" onClick={handleAddLink} disabled={!newLinkUrl.trim()}>
                        Add Link
                      </Button>
                    </div>
                  </div>
                )}

                {links.length > 0 && (
                  <div className="space-y-1.5">
                    {links.map((lnk) => (
                      <div
                        key={lnk.id}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <ExternalLink className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="font-semibold text-slate-800 truncate">{lnk.title}</span>
                          <span className="text-slate-400 truncate">({lnk.url})</span>
                        </div>
                        <button
                          onClick={() => handleRemoveLink(lnk.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Student Note / Remarks to Teacher */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Optional Note or Question to Faculty Reviewer:
                </label>
                <input
                  type="text"
                  placeholder="e.g. 'I was unsure about Question 3b calculations so I showed both formulas.'"
                  value={studentComment}
                  onChange={(e) => setStudentComment(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* TAB 2: INSTRUCTIONS & ATTACHMENTS */}
          {activeTab === 'instructions' && (
            <div className="space-y-6">
              {/* Detailed Instructions */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  Assignment Instructions
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {homework.instructions || homework.description || 'No detailed instructions provided.'}
                </p>
              </div>

              {/* Curriculum Alignment & Objectives */}
              {homework.curriculumRef && (
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs uppercase tracking-wider">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    Curriculum Learning Objectives
                  </div>
                  <p className="text-xs font-medium text-emerald-800">
                    {homework.curriculumRef.unitTitle} • {homework.curriculumRef.topicTitle}
                  </p>
                  {homework.curriculumRef.learningObjectiveCodes && homework.curriculumRef.learningObjectiveCodes.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {(homework.curriculumRef.learningObjectiveCodes || []).map((code) => (
                        <Badge key={code} variant="emerald" size="sm">
                          {code}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Downloadable Teacher Materials */}
              {homework.attachments && homework.attachments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Teacher Reference Materials & Worksheets ({homework.attachments.length}):
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {homework.attachments.map((att) => (
                      <a
                        key={att.id}
                        href={att.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition-all text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                            {att.mimeCategory?.toUpperCase() || 'PDF'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">{att.fileName}</p>
                            <p className="text-[10px] text-slate-400">
                              {(att.fileSize / 1024).toFixed(1)} KB • Click to open
                            </p>
                          </div>
                        </div>
                        <ExternalLink className="w-4 h-4 text-slate-400 hover:text-emerald-600 shrink-0 ml-2" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* External Resources */}
              {homework.resourceLinks && homework.resourceLinks.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Recommended Study Resources ({homework.resourceLinks.length}):
                  </h4>
                  <div className="space-y-1.5">
                    {homework.resourceLinks.map((lnk) => (
                      <a
                        key={lnk.id}
                        href={lnk.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 transition-all text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{lnk.title}</p>
                          {lnk.description && <p className="text-slate-500 text-[11px] mt-0.5">{lnk.description}</p>}
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-2" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ATTEMPT HISTORY */}
          {activeTab === 'history' && submission && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">
                Submission Attempts Log ({submission.attempts.length})
              </h3>
              <div className="space-y-3">
                {submission.attempts.map((att) => (
                  <div key={att.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded-md">
                          Attempt #{att.attemptNumber}
                        </span>
                        <span className="text-xs text-slate-500">
                          Submitted on {new Date(att.submittedAt).toLocaleString()}
                        </span>
                      </div>
                      <Badge
                        variant={att.lateStatus === 'late' || att.lateStatus === 'very_late' ? 'amber' : 'emerald'}
                        size="sm"
                      >
                        {att.lateStatus === 'on_time' ? 'On Time' : `Late (${att.minutesLate}m)`}
                      </Badge>
                    </div>

                    {att.textAnswer && (
                      <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-800 whitespace-pre-line">
                        {att.textAnswer}
                      </div>
                    )}

                    {att.files.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold text-slate-500">Attached files:</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          {att.files.map((f) => (
                            <span
                              key={f.id}
                              className="px-2 py-1 bg-white border border-slate-200 rounded-md text-[11px] font-medium text-slate-700"
                            >
                              {f.fileName}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSaveDraft}
              disabled={isSavingDraft || isSubmitting}
              className="gap-1.5"
            >
              <Save className="w-4 h-4 text-slate-500" />
              <span>{isSavingDraft ? 'Saving...' : 'Save Draft'}</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenConfirmSubmit}
              disabled={isSubmitting || (isPastDue && !homework.allowLateSubmission)}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Send className="w-4 h-4" />
              <span>{isResubmission ? 'Submit Resubmission' : 'Submit Final Homework'}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <Send className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">
                Confirm Homework Submission
              </h3>
              <p className="text-xs text-slate-500">
                Are you ready to submit your work for <strong>{homework.title}</strong>?
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Written Response:</span>
                <span className="font-semibold text-slate-800">
                  {textAnswer.trim().length > 0 ? `${textAnswer.trim().length} chars` : 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Attached Files:</span>
                <span className="font-semibold text-slate-800">{files.length} files</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Resource Links:</span>
                <span className="font-semibold text-slate-800">{links.length} links</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Submission Timing:</span>
                <span className={cn('font-semibold', isPastDue ? 'text-amber-700' : 'text-emerald-700')}>
                  {isPastDue ? `Late by ${minutesLate} mins` : 'On Time'}
                </span>
              </div>
            </div>

            {isPastDue && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-amber-800 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Notice: This assignment is being submitted past the official due date.</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setShowConfirmModal(false)} disabled={isSubmitting}>
                Back to Edit
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
              >
                {isSubmitting ? 'Submitting...' : 'Yes, Submit Now'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* SUBMISSION RECEIPT MODAL */}
      {submissionReceipt && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5 text-center">
            <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Submission Confirmed
              </span>
              <h3 className="text-xl font-bold text-slate-900 pt-1">
                Homework Received Successfully!
              </h3>
              <p className="text-xs text-slate-500">
                Your homework has been securely logged and notified to your teacher.
              </p>
            </div>

            {/* Reference Receipt Box */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Submission Reference:</span>
                <button
                  onClick={handleCopyReceipt}
                  className="flex items-center gap-1 font-mono font-bold text-slate-900 bg-white px-2 py-1 rounded border border-slate-300 hover:bg-slate-100 transition-colors"
                >
                  <span>{submissionReceipt.referenceCode}</span>
                  {copiedReceipt ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Submitted At:</span>
                <span className="font-semibold text-slate-800">
                  {new Date(submissionReceipt.submittedAt || Date.now()).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Attempt:</span>
                <span className="font-semibold text-slate-800">
                  Attempt #{submissionReceipt.currentAttempt}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status:</span>
                <Badge
                  variant={submissionReceipt.lateStatus === 'on_time' ? 'emerald' : 'amber'}
                  size="sm"
                >
                  {submissionReceipt.lateStatus === 'on_time' ? 'Submitted On Time' : 'Late Submission'}
                </Badge>
              </div>
            </div>

            <Button
              variant="primary"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white"
              onClick={() => {
                setSubmissionReceipt(null);
                onClose();
              }}
            >
              Done & Return to Inbox
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

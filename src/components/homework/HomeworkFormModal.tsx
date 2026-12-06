/**
 * The Great Garden School OS - Homework Creation & Edit Modal
 * Form with real-time academic validation, holiday conflict checks,
 * attachment sanitization, curriculum selection, and scheduling options.
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Calendar,
  Clock,
  BookOpen,
  Plus,
  Trash2,
  Paperclip,
  ExternalLink,
  AlertCircle,
  AlertTriangle,
  Layers,
  Sparkles,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import {
  HomeworkModel,
  CreateHomeworkPayload,
  UpdateHomeworkPayload,
  HomeworkType,
  HomeworkPriority,
  GradingMethod,
  SubmissionMode,
  HomeworkAttachment,
  HomeworkResourceLink,
} from '../../types/homework';
import { UserSession } from '../../types/auth';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { homeworkService } from '../../services/homework/homeworkService';
import { HomeworkAttachmentService } from '../../services/homework/homeworkAttachmentService';
import { classSectionService } from '../../services/academic/classSectionService';
import { subjectService } from '../../services/academic/subjectService';
import { academicYearService } from '../../services/academic/academicYearService';

interface HomeworkFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialHomework?: HomeworkModel | null;
  session: UserSession | null;
  onSaved: (saved: HomeworkModel) => void;
}

export const HomeworkFormModal: React.FC<HomeworkFormModalProps> = ({
  isOpen,
  onClose,
  initialHomework,
  session,
  onSaved,
}) => {
  const isEditing = Boolean(initialHomework && initialHomework.id);

  // Available metadata
  const academicYears = academicYearService.getAcademicYears(session);
  const activeYear = academicYears.find((y) => y.status === 'active') || academicYears[0];
  const terms = activeYear ? academicYearService.getTerms(session?.organizationId || 'org_the_great_garden', activeYear.id) : [];
  const classes = classSectionService.getClasses(session);
  const subjects = subjectService.getSubjects();

  // Form State
  const [academicYearId, setAcademicYearId] = useState(initialHomework?.academicYearId || activeYear?.id || 'ay_2026_2027');
  const [termId, setTermId] = useState(initialHomework?.termId || terms[0]?.id || 'term_2026_t1');
  const [classId, setClassId] = useState(initialHomework?.classId || (classes[0]?.id || 'cls_10'));
  const [sectionId, setSectionId] = useState<string>(initialHomework?.sectionId || '');
  const [subjectId, setSubjectId] = useState(initialHomework?.subjectId || (subjects[0]?.id || 'sub_bio_adv'));

  const [title, setTitle] = useState(initialHomework?.title || '');
  const [description, setDescription] = useState(initialHomework?.description || '');
  const [instructions, setInstructions] = useState(initialHomework?.instructions || '');
  const [homeworkType, setHomeworkType] = useState<HomeworkType>(initialHomework?.homeworkType || 'worksheet');
  const [priority, setPriority] = useState<HomeworkPriority>(initialHomework?.priority || 'normal');

  const [issueDate, setIssueDate] = useState(
    initialHomework?.issueDate || new Date().toISOString().split('T')[0]
  );
  const [dueDate, setDueDate] = useState(
    initialHomework?.dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [dueTime, setDueTime] = useState(initialHomework?.dueTime || '23:59');

  const [gradingMethod, setGradingMethod] = useState<GradingMethod>(initialHomework?.gradingMethod || 'numeric_marks');
  const [maxMarks, setMaxMarks] = useState<number>(initialHomework?.maxMarks ?? 50);
  const [passMarks, setPassMarks] = useState<number | undefined>(initialHomework?.passMarks ?? 25);
  const [submissionMode, setSubmissionMode] = useState<SubmissionMode>(initialHomework?.submissionMode || 'online_file');
  const [allowLateSubmission, setAllowLateSubmission] = useState<boolean>(initialHomework?.allowLateSubmission ?? true);

  // Status & Scheduling
  const [publishAction, setPublishAction] = useState<'published' | 'scheduled' | 'draft'>(
    (initialHomework?.status as any) || 'published'
  );
  const [scheduledPublishAt, setScheduledPublishAt] = useState<string>(
    initialHomework?.scheduledPublishAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [changeReason, setChangeReason] = useState<string>('');

  // Attachments & Resource Links
  const [attachments, setAttachments] = useState<HomeworkAttachment[]>(initialHomework?.attachments || []);
  const [resourceLinks, setResourceLinks] = useState<HomeworkResourceLink[]>(initialHomework?.resourceLinks || []);

  // UI state for adding a link
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkType, setNewLinkType] = useState<HomeworkResourceLink['type']>('website');

  // Error & Holiday alerts
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sections for the currently selected class
  const availableSections = classSectionService.getSections({ classId });

  // Reset form when modal opens or initialHomework changes
  useEffect(() => {
    if (initialHomework) {
      setAcademicYearId(initialHomework.academicYearId);
      setTermId(initialHomework.termId);
      setClassId(initialHomework.classId);
      setSectionId(initialHomework.sectionId || '');
      setSubjectId(initialHomework.subjectId);
      setTitle(initialHomework.title);
      setDescription(initialHomework.description);
      setInstructions(initialHomework.instructions);
      setHomeworkType(initialHomework.homeworkType);
      setPriority(initialHomework.priority);
      setIssueDate(initialHomework.issueDate);
      setDueDate(initialHomework.dueDate);
      setDueTime(initialHomework.dueTime || '23:59');
      setGradingMethod(initialHomework.gradingMethod);
      setMaxMarks(initialHomework.maxMarks);
      setPassMarks(initialHomework.passMarks);
      setSubmissionMode(initialHomework.submissionMode);
      setAllowLateSubmission(initialHomework.allowLateSubmission);
      setPublishAction((initialHomework.status as any) || 'published');
      setScheduledPublishAt(initialHomework.scheduledPublishAt || '');
      setAttachments(initialHomework.attachments || []);
      setResourceLinks(initialHomework.resourceLinks || []);
      setChangeReason('');
    } else {
      setTitle('');
      setDescription('');
      setInstructions('');
      setAttachments([]);
      setResourceLinks([]);
      setErrorMessage(null);
      setPublishAction('published');
      setIssueDate(new Date().toISOString().split('T')[0]);
      setDueDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    }
  }, [initialHomework, isOpen]);

  // Holiday conflict check
  const holidayAlert = homeworkService.checkHolidayConflict(dueDate, session?.organizationId, academicYearId);

  // File upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newAttachmentsList: HomeworkAttachment[] = [...attachments];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const val = HomeworkAttachmentService.validateFile({
        name: file.name,
        size: file.size,
        type: file.type,
      });

      if (!val.isValid) {
        setErrorMessage(val.error || 'File validation failed.');
        return;
      }

      newAttachmentsList.push({
        id: `att_${Date.now()}_${i}`,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        fileUrl: URL.createObjectURL(file),
        uploadedAt: new Date().toISOString(),
        uploadedById: session?.userId || 'usr_teacher',
        uploadedByName: session?.fullName || 'Faculty Member',
        mimeCategory: val.category,
      });
    }

    const totalVal = HomeworkAttachmentService.validateAttachmentsTotal(newAttachmentsList);
    if (!totalVal.isValid) {
      setErrorMessage(totalVal.error || 'Total attachment size quota exceeded.');
      return;
    }

    setAttachments(newAttachmentsList);
    setErrorMessage(null);
    e.target.value = '';
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments(attachments.filter((a) => a.id !== id));
  };

  const handleAddLink = () => {
    const val = HomeworkAttachmentService.validateResourceLink(newLinkUrl, newLinkTitle);
    if (!val.isValid) {
      setErrorMessage(val.error || 'Invalid link');
      return;
    }

    setResourceLinks([
      ...resourceLinks,
      {
        id: `lnk_${Date.now()}`,
        title: newLinkTitle.trim(),
        url: val.sanitizedUrl || newLinkUrl.trim(),
        type: newLinkType,
      },
    ]);

    setNewLinkTitle('');
    setNewLinkUrl('');
    setErrorMessage(null);
  };

  const handleRemoveLink = (id: string) => {
    setResourceLinks(resourceLinks.filter((l) => l.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      setErrorMessage('User session required.');
      return;
    }

    if (!title.trim()) {
      setErrorMessage('Please enter an assignment title.');
      return;
    }

    if (!dueDate) {
      setErrorMessage('Please select a valid due date.');
      return;
    }

    if (dueDate < issueDate) {
      setErrorMessage('Due date cannot precede the issue date.');
      return;
    }

    if (publishAction === 'scheduled' && !scheduledPublishAt) {
      setErrorMessage('Please provide a scheduled release date and time.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const selectedClass = classes.find((c) => c.id === classId);
    const selectedSection = availableSections.find((s) => s.id === sectionId);
    const selectedSubject = subjects.find((s) => s.id === subjectId);
    const selectedYear = academicYears.find((y) => y.id === academicYearId);
    const selectedTerm = terms.find((t) => t.id === termId);

    if (isEditing && initialHomework) {
      const updatePayload: UpdateHomeworkPayload = {
        title: title.trim(),
        description: description.trim(),
        instructions: instructions.trim(),
        homeworkType,
        priority,
        dueDate,
        dueTime,
        gradingMethod,
        maxMarks: Number(maxMarks),
        passMarks: passMarks ? Number(passMarks) : undefined,
        submissionMode,
        allowLateSubmission,
        attachments,
        resourceLinks,
        changeReason: changeReason.trim() || 'Homework details updated',
      };

      const res = homeworkService.updateHomework(initialHomework.id, updatePayload, session);
      setIsSubmitting(false);

      if (!res.success || !res.data) {
        setErrorMessage(res.error || 'Failed to update assignment.');
        return;
      }

      onSaved(res.data);
      onClose();
    } else {
      const createPayload: CreateHomeworkPayload = {
        organizationId: session.organizationId || 'org_the_great_garden',
        campusId: session.campusId || 'campus_tgg_main',
        campusName: 'The Great Garden - Main Campus',
        teacherId: session.userId || 'usr_teacher',
        teacherName: session.fullName || 'Teacher',
        teacherEmail: session.email || 'teacher@thegreatgarden.edu',
        academicYearId,
        academicYearName: selectedYear?.name || 'Academic Year 2026-2027',
        termId,
        termName: selectedTerm?.name || 'Term 1',
        classId,
        className: selectedClass?.name || 'Class',
        sectionId: sectionId || undefined,
        sectionName: selectedSection?.name || undefined,
        subjectId,
        subjectName: selectedSubject?.name || 'Subject',
        subjectCode: selectedSubject?.code || 'SUB',
        title: title.trim(),
        description: description.trim(),
        instructions: instructions.trim(),
        homeworkType,
        priority,
        issueDate,
        dueDate,
        dueTime,
        timezone: 'America/New_York',
        gradingMethod,
        maxMarks: Number(maxMarks),
        passMarks: passMarks ? Number(passMarks) : undefined,
        submissionMode,
        allowLateSubmission,
        attachments,
        resourceLinks,
        status: publishAction,
        scheduledPublishAt: publishAction === 'scheduled' ? new Date(scheduledPublishAt).toISOString() : undefined,
      };

      const res = homeworkService.createHomework(createPayload, session);
      setIsSubmitting(false);

      if (!res.success || !res.data) {
        setErrorMessage(res.error || 'Failed to create assignment.');
        return;
      }

      onSaved(res.data);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Homework: ${initialHomework?.title}` : 'Create Coursework Assignment'}
      description="Configure assignment deliverables, submission criteria, attachments, and publishing schedule."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>

          <Button variant="primary" size="sm" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting
              ? 'Saving...'
              : isEditing
              ? 'Save Changes'
              : publishAction === 'published'
              ? 'Publish Assignment'
              : publishAction === 'scheduled'
              ? 'Schedule Assignment'
              : 'Save as Draft'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6 text-xs text-slate-800">
        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
        )}

        {/* Holiday / Weekend Warning */}
        {holidayAlert.warningMessage && (
          <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold">{holidayAlert.warningMessage}</span>
          </div>
        )}

        {/* Section 1: Academic & Subject Hierarchy */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
            <Layers className="w-4 h-4 text-emerald-600" />
            1. Target Class & Academic Allocation
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <Select
              label="Academic Year"
              value={academicYearId}
              onChange={(e) => setAcademicYearId(e.target.value)}
              disabled={isEditing}
              options={academicYears.map((y) => ({ value: y.id, label: y.name }))}
            />

            <Select
              label="Term"
              value={termId}
              onChange={(e) => setTermId(e.target.value)}
              disabled={isEditing}
              options={terms.map((t) => ({ value: t.id, label: t.name }))}
            />

            <Select
              label="Class / Grade"
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                setSectionId('');
              }}
              disabled={isEditing}
              options={classes.map((c) => ({ value: c.id, label: c.name }))}
            />

            <Select
              label="Section (Optional)"
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              disabled={isEditing}
              options={[
                { value: '', label: 'All Sections (Whole Grade)' },
                ...availableSections.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
          </div>

          <div className="pt-1">
            <Select
              label="Subject / Course"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              disabled={isEditing}
              options={subjects.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.code})`,
              }))}
            />
          </div>
        </div>

        {/* Section 2: Assignment Content */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
            <FileText className="w-4 h-4 text-emerald-600" />
            2. Title, Type & Instructions
          </h4>

          <Input
            label="Assignment Title"
            placeholder="e.g. Cellular Energetics: Krebs Cycle & Electron Transport Chain"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Homework Deliverable Type"
              value={homeworkType}
              onChange={(e) => setHomeworkType(e.target.value as HomeworkType)}
              options={[
                { value: 'worksheet', label: 'Worksheet / Problem Set' },
                { value: 'assignment', label: 'Standard Assignment' },
                { value: 'essay', label: 'Essay / Synthesis Writing' },
                { value: 'lab_report', label: 'Formal Lab Report' },
                { value: 'practice', label: 'Skill Practice Exercises' },
                { value: 'project', label: 'Coursework Project' },
                { value: 'reading', label: 'Reading & Annotation' },
                { value: 'quiz_prep', label: 'Quiz / Test Review Prep' },
              ]}
            />

            <Select
              label="Priority Level"
              value={priority}
              onChange={(e) => setPriority(e.target.value as HomeworkPriority)}
              options={[
                { value: 'normal', label: 'Normal Priority' },
                { value: 'important', label: 'Important' },
                { value: 'urgent', label: 'Urgent / High Weight' },
              ]}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Short Summary / Description
            </label>
            <textarea
              rows={2}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-xs text-slate-800"
              placeholder="Provide a high-level summary of the homework goals..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Step-by-Step Instructions for Students & Parents
            </label>
            <textarea
              rows={4}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-[11px] text-slate-800"
              placeholder="1. Complete questions 1-15 on pages 88-92.&#10;2. Show all work and equations clearly.&#10;3. Upload as a single PDF scan."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>
        </div>

        {/* Section 3: Timeline & Due Date */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
            <Calendar className="w-4 h-4 text-emerald-600" />
            3. Submission Timeline & Deadlines
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Issue Date"
              type="date"
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />

            <Input
              label="Due Date"
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />

            <Input
              label="Due Time"
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Select
              label="Allow Late Submissions?"
              value={allowLateSubmission ? 'yes' : 'no'}
              onChange={(e) => setAllowLateSubmission(e.target.value === 'yes')}
              options={[
                { value: 'yes', label: 'Yes - Accept with Late Tag' },
                { value: 'no', label: 'No - Hard Deadline Cutoff' },
              ]}
            />

            <Select
              label="Submission Mode"
              value={submissionMode}
              onChange={(e) => setSubmissionMode(e.target.value as SubmissionMode)}
              options={[
                { value: 'online_file', label: 'Online File Upload (PDF, DOCX, ZIP, Images)' },
                { value: 'physical_notebook', label: 'Physical Lab Notebook / Paper Submission' },
                { value: 'online_text', label: 'Direct Online Text Response' },
                { value: 'presentation', label: 'In-Person Presentation / Demonstration' },
              ]}
            />
          </div>
        </div>

        {/* Section 4: Grading Criteria */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            4. Grading & Evaluation Scheme
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Evaluation Method"
              value={gradingMethod}
              onChange={(e) => setGradingMethod(e.target.value as GradingMethod)}
              options={[
                { value: 'numeric_marks', label: 'Numeric Marks (Points)' },
                { value: 'letter_grade', label: 'Letter Grade (A, B, C, D, F)' },
                { value: 'rubric', label: 'Standard Rubric' },
                { value: 'pass_fail', label: 'Pass / Fail Credit' },
              ]}
            />

            <Input
              label="Max Marks"
              type="number"
              min="1"
              max="500"
              required
              value={maxMarks}
              onChange={(e) => setMaxMarks(Number(e.target.value))}
            />

            <Input
              label="Passing Marks (Optional)"
              type="number"
              min="0"
              max={maxMarks}
              value={passMarks || ''}
              onChange={(e) => setPassMarks(e.target.value ? Number(e.target.value) : undefined)}
            />
          </div>
        </div>

        {/* Section 5: Attachments & Resources */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
            <Paperclip className="w-4 h-4 text-emerald-600" />
            5. Attachments & Supplementary Resources
          </h4>

          {/* Upload Button */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 hover:border-emerald-500 rounded-xl text-slate-700 font-bold cursor-pointer transition-colors shadow-2xs">
              <Upload className="w-4 h-4 text-emerald-600" />
              <span>Attach Worksheets / Reference Files</span>
              <input
                type="file"
                multiple
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
            <span className="text-[11px] text-slate-400">Max 25MB per file • PDF, DOCX, ZIP, Code, Images</span>
          </div>

          {/* Attached Files List */}
          {attachments.length > 0 && (
            <div className="space-y-1.5 pt-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl"
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-bold truncate">{att.fileName}</span>
                    <span className="text-[10px] text-slate-400">
                      ({HomeworkAttachmentService.formatFileSize(att.fileSize)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(att.id)}
                    className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* External Resource Links */}
          <div className="pt-2 space-y-2">
            <span className="text-[11px] font-bold text-slate-600 block">External URLs & Learning Links</span>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Resource Title (e.g. Khan Academy Review)"
                value={newLinkTitle}
                onChange={(e) => setNewLinkTitle(e.target.value)}
              />
              <Input
                placeholder="https://..."
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddLink}>
                Add Link
              </Button>
            </div>

            {resourceLinks.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {resourceLinks.map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <ExternalLink className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                      <span className="font-bold text-slate-900">{link.title}</span>
                      <span className="text-[10px] text-slate-400 font-mono truncate max-w-xs">{link.url}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveLink(link.id)}
                      className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Section 6: Publishing & Version Change Reason */}
        {!isEditing ? (
          <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-3">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
              <Clock className="w-4 h-4 text-emerald-600" />
              6. Publishing Schedule
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label
                className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                  publishAction === 'published'
                    ? 'bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="publishAction"
                  checked={publishAction === 'published'}
                  onChange={() => setPublishAction('published')}
                  className="hidden"
                />
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Publish Immediately</span>
              </label>

              <label
                className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                  publishAction === 'scheduled'
                    ? 'bg-blue-600 text-white border-blue-700 font-bold shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="publishAction"
                  checked={publishAction === 'scheduled'}
                  onChange={() => setPublishAction('scheduled')}
                  className="hidden"
                />
                <Clock className="w-4 h-4 shrink-0" />
                <span>Schedule Release</span>
              </label>

              <label
                className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                  publishAction === 'draft'
                    ? 'bg-slate-700 text-white border-slate-800 font-bold shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="publishAction"
                  checked={publishAction === 'draft'}
                  onChange={() => setPublishAction('draft')}
                  className="hidden"
                />
                <FileText className="w-4 h-4 shrink-0" />
                <span>Save as Draft</span>
              </label>
            </div>

            {publishAction === 'scheduled' && (
              <div className="pt-2">
                <Input
                  label="Release Timestamp (Local Time)"
                  type="datetime-local"
                  required
                  value={scheduledPublishAt}
                  onChange={(e) => setScheduledPublishAt(e.target.value)}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-2xl space-y-2">
            <h4 className="font-bold text-amber-900 text-[11px] uppercase tracking-wider">
              Version Revision Reason
            </h4>
            <Input
              placeholder="Explain the changes made in this version (e.g. updated lab instructions and rubric weights)"
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
            />
          </div>
        )}
      </form>
    </Modal>
  );
};

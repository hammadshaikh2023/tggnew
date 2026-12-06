import React, { useState } from 'react';
import {
  X,
  Send,
  Calendar,
  Users,
  Building,
  AlertTriangle,
  FileText,
  Paperclip,
  CheckCircle2,
  Globe,
  Bell,
  Clock,
  Layers,
} from 'lucide-react';
import {
  SchoolAnnouncement,
  CommunicationPriority,
  CommunicationChannel,
  AudienceScopeType,
} from '../../../types/communication';
import { RoleType, UserSession } from '../../../types/auth';
import { audienceResolutionService } from '../../../services/communication/audienceResolutionService';
import { announcementService } from '../../../services/communication/announcementService';

interface CreateAnnouncementModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onCreated: (announcement: SchoolAnnouncement) => void;
}

export const CreateAnnouncementModal: React.FC<CreateAnnouncementModalProps> = ({
  isOpen,
  onClose,
  session,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<SchoolAnnouncement['category']>('GENERAL');
  const [priority, setPriority] = useState<CommunicationPriority>('NORMAL');
  const [campusId, setCampusId] = useState<'all' | 'campus_tgg_main' | 'campus_tgg_north'>('all');
  const [targetRoles, setTargetRoles] = useState<RoleType[]>(['parent', 'student', 'teacher']);
  const [selectedGrades, setSelectedGrades] = useState<string[]>([]);
  const [publishMode, setPublishMode] = useState<'NOW' | 'SCHEDULE' | 'DRAFT'>('NOW');
  const [scheduledDate, setScheduledDate] = useState('');
  const [expiresDate, setExpiresDate] = useState('');
  const [channels, setChannels] = useState<CommunicationChannel[]>(['IN_APP', 'PUSH', 'EMAIL']);
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(false);
  const [ackDeadline, setAckDeadline] = useState('');
  const [enableUrduTranslation, setEnableUrduTranslation] = useState(false);
  const [urduTitle, setUrduTitle] = useState('');
  const [urduBody, setUrduBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Real-time calculation of resolved audience recipients
  const audienceRule = {
    scopeType: (campusId === 'all' ? 'ALL_ORGANIZATION' : 'CAMPUS') as AudienceScopeType,
    campusId: campusId === 'all' ? undefined : campusId,
    campusName: campusId === 'campus_tgg_main' ? 'Main Campus' : campusId === 'campus_tgg_north' ? 'North Campus' : 'All Campuses',
    targetRoles,
    gradeLevels: selectedGrades.length > 0 ? selectedGrades : undefined,
  };

  const estimatedRecipients = audienceResolutionService.resolveRecipients(
    session.organizationId,
    audienceRule
  );

  const toggleRole = (role: RoleType) => {
    if (targetRoles.includes(role)) {
      if (targetRoles.length > 1) {
        setTargetRoles(targetRoles.filter((r) => r !== role));
      }
    } else {
      setTargetRoles([...targetRoles, role]);
    }
  };

  const toggleChannel = (ch: CommunicationChannel) => {
    if (channels.includes(ch)) {
      if (channels.length > 1) {
        setChannels(channels.filter((c) => c !== ch));
      }
    } else {
      setChannels([...channels, ch]);
    }
  };

  const toggleGrade = (grade: string) => {
    if (selectedGrades.includes(grade)) {
      setSelectedGrades(selectedGrades.filter((g) => g !== grade));
    } else {
      setSelectedGrades([...selectedGrades, grade]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a title for the announcement.');
      return;
    }
    if (!body.trim()) {
      setError('Please enter the announcement message content.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const now = new Date().toISOString();
      const status =
        publishMode === 'DRAFT'
          ? 'DRAFT'
          : publishMode === 'SCHEDULE'
          ? 'SCHEDULED'
          : session.role === 'school_admin' || session.role === 'principal'
          ? 'PUBLISHED'
          : 'PENDING_APPROVAL';

      const multilingualVariants = enableUrduTranslation && urduTitle
        ? [
            {
              language: 'ur' as const,
              languageName: 'Urdu',
              title: urduTitle,
              body: urduBody || body,
              reviewStatus: 'APPROVED' as const,
              reviewedBy: session.name,
            },
          ]
        : [];

      const newAnnouncement = announcementService.createAnnouncement(
        {
          organizationId: session.organizationId,
          campusId,
          campusName: campusId === 'campus_tgg_main' ? 'Main Campus' : campusId === 'campus_tgg_north' ? 'North Campus' : 'All Campuses',
          title,
          summary: summary || title,
          body,
          category,
          authorId: session.id,
          authorName: session.name,
          authorRole: session.role,
          audienceRule,
          priority,
          status,
          channels,
          publishAt: publishMode === 'SCHEDULE' && scheduledDate ? new Date(scheduledDate).toISOString() : now,
          expiresAt: expiresDate ? new Date(expiresDate).toISOString() : undefined,
          attachments: [],
          multilingualVariants,
          requiresAcknowledgement,
          acknowledgementDeadline: requiresAcknowledgement && ackDeadline ? new Date(ackDeadline).toISOString() : undefined,
          allowReplies: true,
          approvalRequired: status === 'PENDING_APPROVAL',
        },
        session
      );

      onCreated(newAnnouncement);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create announcement');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Create School Announcement</h2>
              <p className="text-xs text-slate-500">
                Dispatch institutional notice across channels with audience scoping
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Title & Category */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-slate-700">Announcement Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Science Olympiad Exhibition & Parent Orientation"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
              >
                <option value="GENERAL">General Notice</option>
                <option value="ACADEMIC">Academic</option>
                <option value="OPERATIONAL">Operational</option>
                <option value="EVENTS">Events & Activities</option>
                <option value="POLICY">School Policy</option>
                <option value="FACILITY">Facility & Campus</option>
              </select>
            </div>
          </div>

          {/* Short Summary */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Brief Summary (SMS / Push snippet)
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="A one-sentence summary displayed in push notifications and mobile lock screens"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              maxLength={160}
            />
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Optimized for SMS / Push notifications</span>
              <span>{summary.length}/160</span>
            </div>
          </div>

          {/* Full Body */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Full Announcement Body *</label>
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the complete institutional announcement text here. Supports markdown syntax (headings, bullets, bold)."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-sans"
              required
            />
          </div>

          {/* Priority, Campus, and Mode */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Campus Scope</label>
              <select
                value={campusId}
                onChange={(e) => setCampusId(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="all">All Campuses</option>
                <option value="campus_tgg_main">Main Campus</option>
                <option value="campus_tgg_north">North Campus</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Dispatch Mode</label>
              <select
                value={publishMode}
                onChange={(e) => setPublishMode(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="NOW">Publish Immediately</option>
                <option value="SCHEDULE">Schedule for Future</option>
                <option value="DRAFT">Save as Draft</option>
              </select>
            </div>
          </div>

          {publishMode === 'SCHEDULE' && (
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg flex items-center space-x-3 text-xs text-blue-800">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <div className="flex-1">
                <span className="font-semibold">Schedule Publication Time:</span>
                <input
                  type="datetime-local"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="ml-2 px-2.5 py-1 text-xs border border-blue-300 rounded bg-white"
                  required
                />
              </div>
            </div>
          )}

          {/* Audience Scoping */}
          <div className="space-y-3 p-4 bg-slate-50/80 rounded-xl border border-slate-200/80">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-slate-600" />
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Target Audience Scoping
                </span>
              </div>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold">
                Estimated Recipients: {estimatedRecipients.length}
              </span>
            </div>

            {/* Role Pills */}
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Target Roles:</span>
              <div className="flex flex-wrap gap-2 pt-1">
                {(['parent', 'student', 'teacher', 'school_admin'] as RoleType[]).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleRole(role)}
                    className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors border ${
                      targetRoles.includes(role)
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {role === 'parent' && 'Parents / Guardians'}
                    {role === 'student' && 'Students'}
                    {role === 'teacher' && 'Teachers & Faculty'}
                    {role === 'school_admin' && 'School Administration'}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Grade Filters */}
            <div className="space-y-1 pt-2">
              <span className="text-[11px] font-semibold text-slate-600">
                Filter by Grade (optional - leave blank for all grades):
              </span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'].map((gr) => (
                  <button
                    key={gr}
                    type="button"
                    onClick={() => toggleGrade(gr)}
                    className={`px-2.5 py-1 text-[11px] rounded-md transition-colors border ${
                      selectedGrades.includes(gr)
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {gr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Delivery Channels */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">Delivery Channels</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'IN_APP', label: 'In-App Portal', icon: Layers },
                  { id: 'PUSH', label: 'Mobile Push', icon: Bell },
                  { id: 'EMAIL', label: 'Email Digest', icon: FileText },
                  { id: 'SMS', label: 'SMS Alert', icon: Send },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleChannel(id as CommunicationChannel)}
                  className={`flex items-center space-x-2 p-2.5 text-xs rounded-xl border text-left transition-colors ${
                    channels.includes(id as CommunicationChannel)
                      ? 'bg-blue-50 border-blue-300 text-blue-800 font-semibold'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Acknowledgement and Multilingual Accordions */}
          <div className="space-y-3 pt-2">
            {/* Acknowledgement Toggle */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col space-y-2">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiresAcknowledgement}
                  onChange={(e) => setRequiresAcknowledgement(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Require Formal Parent / Recipient Acknowledgement
                </span>
              </label>
              {requiresAcknowledgement && (
                <div className="pl-6 pt-1 flex items-center space-x-3 text-xs text-slate-600">
                  <span>Acknowledgement Deadline:</span>
                  <input
                    type="date"
                    value={ackDeadline}
                    onChange={(e) => setAckDeadline(e.target.value)}
                    className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
                  />
                </div>
              )}
            </div>

            {/* Multilingual Toggle */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col space-y-2">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableUrduTranslation}
                  onChange={(e) => setEnableUrduTranslation(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <Globe className="w-4 h-4 text-slate-600" />
                <span className="text-xs font-semibold text-slate-800">
                  Add Urdu Multilingual Variant (اردو ترجمہ شامل کریں)
                </span>
              </label>
              {enableUrduTranslation && (
                <div className="pl-6 space-y-2 pt-2">
                  <input
                    type="text"
                    value={urduTitle}
                    onChange={(e) => setUrduTitle(e.target.value)}
                    placeholder="اعلان کا عنوان (اردو)"
                    dir="rtl"
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-right"
                  />
                  <textarea
                    rows={2}
                    value={urduBody}
                    onChange={(e) => setUrduBody(e.target.value)}
                    placeholder="اعلان کی تفصیل (اردو)"
                    dir="rtl"
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-right"
                  />
                </div>
              )}
            </div>
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                setPublishMode('DRAFT');
                handleSubmit({ preventDefault: () => {} } as any);
              }}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-xs flex items-center space-x-1.5 transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {publishMode === 'SCHEDULE'
                  ? 'Schedule Broadcast'
                  : session.role === 'school_admin' || session.role === 'principal'
                  ? 'Publish & Dispatch Now'
                  : 'Submit for Approval'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Search, MessageSquare, User, GraduationCap, Send, AlertTriangle } from 'lucide-react';
import { UserSession, RoleType } from '../../../types/auth';
import { messageThreadService } from '../../../services/communication/messageThreadService';
import { parentService } from '../../../services/parents/parentService';
import { teacherService } from '../../../services/teachers/teacherService';
import { studentService } from '../../../services/students/studentService';
import { MessageThread } from '../../../types/communication';

interface NewMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onThreadCreated: (thread: MessageThread) => void;
}

export const NewMessageModal: React.FC<NewMessageModalProps> = ({
  isOpen,
  onClose,
  session,
  onThreadCreated,
}) => {
  const [recipientType, setRecipientType] = useState<'teacher' | 'parent' | 'student'>('teacher');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<{ id: string; name: string; role: RoleType; email?: string } | null>(null);
  const [initialMessage, setInitialMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Retrieve candidate recipients based on type
  let candidates: Array<{ id: string; name: string; role: RoleType; email?: string; subtitle?: string }> = [];

  if (recipientType === 'teacher') {
    candidates = teacherService.getAllTeachers()
      .filter((t) => t.id !== session.id)
      .map((t) => ({
        id: t.id,
        name: `${t.firstName} ${t.lastName}`,
        role: 'teacher' as RoleType,
        email: t.email,
        subtitle: t.specialization || 'Faculty Member',
      }));
  } else if (recipientType === 'parent') {
    candidates = (parentService.getParents({ page: 1, pageSize: 1000 }).data || [])
      .filter((p) => p.id !== (session.userId || session.id))
      .map((p) => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        role: 'parent' as RoleType,
        email: p.email,
        subtitle: p.primaryRelationship ? `${p.primaryRelationship} of student` : 'Parent',
      }));
  } else if (recipientType === 'student') {
    candidates = studentService.getAllStudents()
      .filter((s) => s.id !== (session.userId || session.id))
      .map((s) => ({
        id: s.id,
        name: `${s.firstName} ${s.lastName}`,
        role: 'student' as RoleType,
        email: s.email,
        subtitle: `${s.gradeLevel} - ${s.classSectionName}`,
      }));
  }

  const filteredCandidates = candidates.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (c.subtitle && c.subtitle.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleStartThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      setError('Please select a recipient to message.');
      return;
    }
    if (!initialMessage.trim()) {
      setError('Please type your first message.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const thread = messageThreadService.createDirectThread(
        session.organizationId,
        session.campusId || 'campus_tgg_main',
        session,
        selectedUser,
        undefined,
        initialMessage
      );

      onThreadCreated(thread);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to start message thread');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Start New Message</h2>
              <p className="text-xs text-slate-500">Direct 1-to-1 secure institutional messaging</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleStartThread} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Role Filter Tabs */}
          <div className="flex rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'teacher', label: 'Faculty / Teachers' },
                { id: 'parent', label: 'Parents' },
                { id: 'student', label: 'Students' },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setRecipientType(id);
                  setSelectedUser(null);
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  recipientType === id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Search Recipient */}
          <div className="space-y-1">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${recipientType}s by name or email...`}
                className="w-full pl-9 pr-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Recipient Picker List */}
          <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-slate-50/50">
            {filteredCandidates.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">No matching contacts found.</div>
            ) : (
              filteredCandidates.slice(0, 10).map((cand) => (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => setSelectedUser(cand)}
                  className={`w-full p-2.5 text-left flex items-center justify-between text-xs transition-colors ${
                    selectedUser?.id === cand.id ? 'bg-blue-50 text-blue-900 font-semibold' : 'hover:bg-slate-100/70 text-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                      {cand.name.charAt(0)}
                    </div>
                    <div className="truncate">
                      <div className="font-semibold text-slate-900 truncate">{cand.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{cand.subtitle || cand.email}</div>
                    </div>
                  </div>
                  {selectedUser?.id === cand.id && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600 text-white font-bold shrink-0">
                      Selected
                    </span>
                  )}
                </button>
              ))
            )}
          </div>

          {selectedUser && (
            <div className="p-2.5 bg-blue-50/70 rounded-lg border border-blue-200 text-xs text-blue-900 flex items-center justify-between">
              <span>Sending message to <strong>{selectedUser.name}</strong></span>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="text-[11px] text-blue-700 hover:underline"
              >
                Change
              </button>
            </div>
          )}

          {/* Message Text Area */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Initial Message *</label>
            <textarea
              rows={3}
              value={initialMessage}
              onChange={(e) => setInitialMessage(e.target.value)}
              placeholder="Type your message here..."
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              required
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedUser || !initialMessage.trim()}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

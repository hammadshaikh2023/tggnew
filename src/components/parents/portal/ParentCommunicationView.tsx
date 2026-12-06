import React, { useState } from 'react';
import { MessageSquare, Send, User, CheckCircle2, Clock, Plus, Phone } from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { parentPortalService } from '../../../services/parents/parentPortalService';
import { UserSession } from '../../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { Input } from '../../ui/Input';

interface ParentCommunicationViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentCommunicationView: React.FC<ParentCommunicationViewProps> = ({
  child,
  session,
}) => {
  const parentId = session?.userId || 'usr_parent_01';
  const parentName = session?.fullName || 'Amanda Lawrence';

  const [messages, setMessages] = useState(() =>
    parentPortalService.getMessagesForParent(parentId)
  );

  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState('usr_teacher_01');
  const [recipientName, setRecipientName] = useState('Sarah Jenkins, M.Sc.');
  const [subject, setSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');

  const reload = () => {
    setMessages(parentPortalService.getMessagesForParent(parentId));
  };

  const handleSendMessage = () => {
    if (!subject.trim() || !messageBody.trim()) return;

    parentPortalService.sendMessageToTeacher(
      parentId,
      parentName,
      selectedRecipient,
      recipientName,
      child.id,
      child.fullName,
      subject.trim(),
      messageBody.trim(),
      session
    );

    setIsComposeOpen(false);
    setSubject('');
    setMessageBody('');
    reload();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-600" />
            Direct Teacher & Staff Messaging
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Two-way communication channels with {child.firstName}&apos;s class teacher and subject instructors.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsComposeOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Compose Message
        </Button>
      </div>

      {/* Messages Thread */}
      <div className="space-y-3">
        {messages.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-semibold">No messages in your thread yet.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <Card
              key={msg.id}
              className={`transition-all ${
                msg.isFromParent
                  ? 'border-emerald-200 bg-emerald-50/30'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                        msg.isFromParent
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      {msg.senderName[0]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-slate-900">{msg.senderName}</h4>
                        <Badge variant={msg.isFromParent ? 'emerald' : 'blue'} size="xs">
                          {msg.senderRole}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {new Date(msg.sentAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <Badge variant="slate" size="xs">
                    Re: {msg.studentName}
                  </Badge>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <h5 className="text-xs font-bold text-slate-800 mb-1">{msg.subject}</h5>
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {msg.body}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Compose Message Modal */}
      <Modal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        title="Compose Message to Instructor"
        description={`Direct inquiry regarding ${child.fullName}.`}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsComposeOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSendMessage}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              Send Message
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select Instructor / Staff</label>
            <select
              value={selectedRecipient}
              onChange={(e) => {
                setSelectedRecipient(e.target.value);
                if (e.target.value === 'usr_teacher_01')
                  setRecipientName('Sarah Jenkins, M.Sc. (Class Teacher)');
                if (e.target.value === 'usr_teacher_02')
                  setRecipientName('Prof. David Thorne (Math Department)');
                if (e.target.value === 'usr_admin_01')
                  setRecipientName('Academic Guidance & Counseling');
              }}
              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
            >
              <option value="usr_teacher_01">Sarah Jenkins, M.Sc. (Class Teacher / Physics)</option>
              <option value="usr_teacher_02">Prof. David Thorne (Pure Mathematics)</option>
              <option value="usr_admin_01">Academic Guidance & Counseling Office</option>
            </select>
          </div>

          <Input
            label="Subject"
            placeholder="e.g. Question regarding upcoming science fair schedule"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />

          <div>
            <label className="block font-bold text-slate-700 mb-1">Message Content</label>
            <textarea
              rows={4}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder="Write your message to the instructor..."
              className="w-full bg-white border border-slate-200 rounded-xl p-3 outline-none text-slate-800 focus:border-emerald-500"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

/**
 * The Great Garden School OS - Phase 11D
 * Result Publishing Modal
 * Multi-scope release wizard with notification dispatches and scheduling.
 */

import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Globe,
  Mail,
  MessageSquare,
  Send,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { ResultPublishingPayload, StudentTermResult } from '../../../types/results';
import { Button } from '../../ui/Button';

interface ResultPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  resultsToPublish: StudentTermResult[];
  onConfirmPublish: (payload: ResultPublishingPayload) => void;
}

export const ResultPublishModal: React.FC<ResultPublishModalProps> = ({
  isOpen,
  onClose,
  resultsToPublish,
  onConfirmPublish,
}) => {
  const [scope, setScope] = useState<'ENTIRE_CLASS' | 'SECTION' | 'SELECTED_STUDENTS' | 'ENTIRE_CAMPUS'>('ENTIRE_CLASS');
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('09:00');
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [notifyParents, setNotifyParents] = useState(true);
  const [channels, setChannels] = useState<string[]>(['in_app', 'email']);

  if (!isOpen) return null;

  const sampleResult = resultsToPublish[0];

  const handleChannelToggle = (channel: string) => {
    if (channels.includes(channel)) {
      setChannels(channels.filter((c) => c !== channel));
    } else {
      setChannels([...channels, channel]);
    }
  };

  const handlePublish = () => {
    const payload: ResultPublishingPayload = {
      academicYearId: sampleResult?.academicYearId || 'ay_2026_2027',
      periodId: sampleResult?.periodId || 'term_autumn_2026',
      classId: sampleResult?.classId,
      sectionId: sampleResult?.sectionId,
      studentIds: scope === 'SELECTED_STUDENTS' ? resultsToPublish.map((r) => r.studentId) : undefined,
      scope,
      notifyStudents,
      notifyParents,
      notifyChannels: channels,
      isScheduled,
      scheduledPublishAt: isScheduled && scheduledDate ? `${scheduledDate}T${scheduledTime}:00Z` : undefined,
    };

    onConfirmPublish(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Publish Academic Results</h3>
              <p className="text-xs text-slate-400">Release official grades to Student & Parent Portals</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Target Summary Banner */}
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-emerald-950 font-bold block text-sm">
                {resultsToPublish.length} Student Results Ready for Publication
              </strong>
              <p className="mt-1 text-emerald-800">
                All designated student results will immediately be visible to learners in their Student Portal and to verified guardians in the Parent Portal.
              </p>
            </div>
          </div>

          {/* Scope Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Publishing Scope
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScope('ENTIRE_CLASS')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all ${
                  scope === 'ENTIRE_CLASS'
                    ? 'border-emerald-600 bg-emerald-50/60 text-emerald-900 ring-2 ring-emerald-600/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <Users className="w-4 h-4 text-emerald-600 mb-1" />
                <span className="block font-bold">Entire Class</span>
                <span className="text-[11px] text-slate-500 font-normal">All sections in {sampleResult?.className || 'Grade 10'}</span>
              </button>

              <button
                type="button"
                onClick={() => setScope('SECTION')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all ${
                  scope === 'SECTION'
                    ? 'border-emerald-600 bg-emerald-50/60 text-emerald-900 ring-2 ring-emerald-600/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <Users className="w-4 h-4 text-blue-600 mb-1" />
                <span className="block font-bold">Current Section</span>
                <span className="text-[11px] text-slate-500 font-normal">{sampleResult?.sectionName || 'Section 10-A'}</span>
              </button>

              <button
                type="button"
                onClick={() => setScope('SELECTED_STUDENTS')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all ${
                  scope === 'SELECTED_STUDENTS'
                    ? 'border-emerald-600 bg-emerald-50/60 text-emerald-900 ring-2 ring-emerald-600/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <Eye className="w-4 h-4 text-purple-600 mb-1" />
                <span className="block font-bold">Selected Only</span>
                <span className="text-[11px] text-slate-500 font-normal">{resultsToPublish.length} selected candidate(s)</span>
              </button>

              <button
                type="button"
                onClick={() => setScope('ENTIRE_CAMPUS')}
                className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all ${
                  scope === 'ENTIRE_CAMPUS'
                    ? 'border-emerald-600 bg-emerald-50/60 text-emerald-900 ring-2 ring-emerald-600/20'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <Globe className="w-4 h-4 text-amber-600 mb-1" />
                <span className="block font-bold">All School</span>
                <span className="text-[11px] text-slate-500 font-normal">Campus-wide announcement</span>
              </button>
            </div>
          </div>

          {/* Release Timing */}
          <div className="space-y-3 pt-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Release Schedule
            </label>

            <div className="flex items-center space-x-4 text-xs font-medium text-slate-700">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="schedule_type"
                  checked={!isScheduled}
                  onChange={() => setIsScheduled(false)}
                  className="rounded-full text-emerald-600 focus:ring-emerald-500"
                />
                <span>Publish Immediately</span>
              </label>

              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="schedule_type"
                  checked={isScheduled}
                  onChange={() => setIsScheduled(true)}
                  className="rounded-full text-emerald-600 focus:ring-emerald-500"
                />
                <span>Schedule Release Time</span>
              </label>
            </div>

            {isScheduled && (
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 animate-in fade-in">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Release Date</label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Release Time</label>
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Multi-Channel Notifications */}
          <div className="space-y-3 pt-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Notification & Alert Dispatches
            </label>

            <div className="space-y-2">
              <label className="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer text-xs">
                <div className="flex items-center space-x-3">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <div>
                    <span className="font-bold text-slate-800 block">Notify Enrolled Students</span>
                    <span className="text-[11px] text-slate-500">Alert candidates with grade summaries upon publication</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyStudents}
                  onChange={(e) => setNotifyStudents(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer text-xs">
                <div className="flex items-center space-x-3">
                  <Users className="w-4 h-4 text-purple-600" />
                  <div>
                    <span className="font-bold text-slate-800 block">Notify Verified Parents & Guardians</span>
                    <span className="text-[11px] text-slate-500">Send report card link to primary guardian contacts</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyParents}
                  onChange={(e) => setNotifyParents(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
              </label>
            </div>

            {/* Channels Checklist */}
            {(notifyStudents || notifyParents) && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs animate-in fade-in">
                <span className="text-[11px] font-semibold text-slate-600 block">Distribution Channels:</span>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={channels.includes('in_app')}
                      onChange={() => handleChannelToggle('in_app')}
                      className="rounded text-emerald-600 w-3.5 h-3.5"
                    />
                    <Bell className="w-3.5 h-3.5 text-slate-500" />
                    <span>In-App Notification</span>
                  </label>

                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={channels.includes('email')}
                      onChange={() => handleChannelToggle('email')}
                      className="rounded text-emerald-600 w-3.5 h-3.5"
                    />
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>Email Digest</span>
                  </label>

                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={channels.includes('sms')}
                      onChange={() => handleChannelToggle('sms')}
                      className="rounded text-emerald-600 w-3.5 h-3.5"
                    />
                    <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                    <span>SMS / WhatsApp</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handlePublish}
            leftIcon={<Send className="w-4 h-4" />}
          >
            Confirm & Publish Results
          </Button>
        </div>
      </div>
    </div>
  );
};

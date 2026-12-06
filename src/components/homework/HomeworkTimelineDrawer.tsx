/**
 * The Great Garden School OS - Homework Activity Timeline Drawer (Phase 9C)
 * Chronological step-by-step audit visualization for individual homework assignments.
 */

import React, { useEffect, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Calendar,
  Send,
  Award,
  RefreshCw,
  X,
  ShieldAlert,
} from 'lucide-react';
import { HomeworkTimelineEvent } from '../../types/homeworkAnalytics';
import { homeworkTimelineService } from '../../services/homework/homeworkTimelineService';
import { authService } from '../../services/auth/authService';
import { Badge } from '../ui/Badge';

interface HomeworkTimelineDrawerProps {
  homeworkId: string;
  homeworkTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

export const HomeworkTimelineDrawer: React.FC<HomeworkTimelineDrawerProps> = ({
  homeworkId,
  homeworkTitle,
  isOpen,
  onClose,
}) => {
  const [session, setSession] = useState(authService.getSession());
  const [events, setEvents] = useState<HomeworkTimelineEvent[]>([]);

  useEffect(() => {
    if (isOpen && homeworkId) {
      const evts = homeworkTimelineService.getTimelineForHomework(homeworkId, session);
      setEvents(evts);
    }
  }, [isOpen, homeworkId, session]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-2xs animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold">Assignment Activity Timeline</h2>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 truncate max-w-xs">{homeworkTitle}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Timeline Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {events.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              No activity events recorded yet.
            </div>
          ) : (
            <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
              {events.map((evt) => (
                <div key={evt.id} className="relative group">
                  {/* Dot */}
                  <div
                    className={`absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white ${
                      evt.eventType === 'grade_added'
                        ? 'bg-emerald-600 ring-4 ring-emerald-100'
                        : evt.eventType === 'submission_received'
                        ? 'bg-sky-600 ring-4 ring-sky-100'
                        : evt.eventType === 'resubmission_requested'
                        ? 'bg-amber-500 ring-4 ring-amber-100'
                        : evt.eventType === 'published'
                        ? 'bg-purple-600 ring-4 ring-purple-100'
                        : 'bg-slate-400 ring-4 ring-slate-100'
                    }`}
                  />

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{evt.title}</span>
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                        {new Date(evt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{evt.description}</p>

                    <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-400">
                      <User className="w-3 h-3" />
                      <span>
                        {evt.actorName} ({evt.actorRole})
                      </span>
                      &bull;
                      <span>{new Date(evt.timestamp).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

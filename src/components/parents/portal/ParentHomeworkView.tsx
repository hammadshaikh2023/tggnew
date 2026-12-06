/**
 * The Great Garden School OS - Parent Portal Homework View
 * Real-time child assignment tracker with direct synchronization to HomeworkService,
 * due date tracking, overdue alerts, attached worksheets, and rubric scores.
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
  Paperclip,
  User,
  Sparkles,
  Calendar,
} from 'lucide-react';
import { StudentSummaryForParent, ChildHomeworkItem } from '../../../types/parent';
import { parentPortalService } from '../../../services/parents/parentPortalService';
import { homeworkService } from '../../../services/homework/homeworkService';
import { UserSession } from '../../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface ParentHomeworkViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentHomeworkView: React.FC<ParentHomeworkViewProps> = ({
  child,
  session,
}) => {
  const [homeworkList, setHomeworkList] = useState<ChildHomeworkItem[]>(() =>
    parentPortalService.getChildHomework(child.id, session)
  );
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const reload = () => {
    setHomeworkList(parentPortalService.getChildHomework(child.id, session));
  };

  useEffect(() => {
    reload();
    const unsub = homeworkService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [child.id, session]);

  const filtered = homeworkList.filter((h) => {
    if (filterStatus === 'all') return true;
    return h.status.toLowerCase() === filterStatus.toLowerCase();
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            Active Homework & Assignments for {child.fullName}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track daily subject problem sets, due dates, submission statuses, and instructor feedback.
          </p>
        </div>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {['all', 'Pending', 'Overdue', 'Submitted', 'Graded'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                filterStatus.toLowerCase() === st.toLowerCase()
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'All Deliverables' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Homework Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-semibold">No assignments found for this filter.</p>
          </div>
        ) : (
          filtered.map((hw) => (
            <Card key={hw.id} className="hover:border-emerald-300 transition-all">
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md">
                        {hw.subjectName} ({hw.subjectCode})
                      </span>
                      <Badge
                        variant={
                          hw.status === 'Graded'
                            ? 'purple'
                            : hw.status === 'Submitted'
                            ? 'blue'
                            : hw.status === 'Pending'
                            ? 'amber'
                            : 'rose'
                        }
                        size="xs"
                        dot
                      >
                        {hw.status}
                      </Badge>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-2">{hw.title}</h3>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-slate-900 block">Due: {hw.dueDate}</span>
                    <span className="text-[10px] text-slate-400">Assigned: {hw.assignedDate}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">
                  {hw.description}
                </p>

                {/* Attachments */}
                {hw.attachments && hw.attachments.length > 0 && (
                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    <span className="text-[11px] font-semibold text-slate-400">Worksheets:</span>
                    {hw.attachments.map((att, idx) => (
                      <a
                        key={idx}
                        href={att.fileUrl || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100 transition-colors"
                      >
                        <Paperclip className="w-3 h-3" />
                        <span>{att.fileName}</span>
                        <span className="text-[10px] text-emerald-600">({att.fileSize})</span>
                      </a>
                    ))}
                  </div>
                )}

                {/* Teacher Feedback / Score */}
                {hw.teacherFeedback && (
                  <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-purple-900">
                      <span>Instructor Feedback ({hw.teacherName}):</span>
                      {hw.obtainedMarks !== undefined && (
                        <span className="bg-purple-200/80 text-purple-900 px-2 py-0.5 rounded-md">
                          Score: {hw.obtainedMarks} / {hw.maxMarks}
                        </span>
                      )}
                    </div>
                    <p className="text-purple-950">{hw.teacherFeedback}</p>
                  </div>
                )}

                {/* Footer info */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    Teacher: {hw.teacherName}
                  </span>
                  <span>Max Marks: {hw.maxMarks || 'N/A'}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

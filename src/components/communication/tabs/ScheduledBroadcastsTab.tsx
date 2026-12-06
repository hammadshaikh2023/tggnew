import React from 'react';
import { Clock, Calendar, Users, Send, XCircle, Building, AlertTriangle } from 'lucide-react';
import { SchoolAnnouncement } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { announcementService } from '../../../services/communication/announcementService';

interface ScheduledBroadcastsTabProps {
  session: UserSession;
  announcements: SchoolAnnouncement[];
  onRefresh: () => void;
}

export const ScheduledBroadcastsTab: React.FC<ScheduledBroadcastsTabProps> = ({
  session,
  announcements,
  onRefresh,
}) => {
  const scheduledList = announcements.filter((a) => a.status === 'SCHEDULED');

  const handlePublishNow = (id: string) => {
    announcementService.publishAnnouncement(id, session);
    onRefresh();
  };

  const handleCancel = (id: string) => {
    announcementService.updateAnnouncement(id, { status: 'CANCELLED' }, session);
    onRefresh();
  };

  const canManage = session.role === 'school_admin' || session.role === 'principal';

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <span>Scheduled Institutional Broadcasts</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Announcements and notices queued for automated future multi-channel dispatch
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold border border-blue-200">
          {scheduledList.length} In Queue
        </span>
      </div>

      {scheduledList.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
          <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-slate-700">No Scheduled Broadcasts</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            There are currently no communications queued for future automated release.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {scheduledList.map((item) => {
            const scheduledAt = new Date(item.publishAt);
            const isPast = scheduledAt < new Date();

            return (
              <div
                key={item.id}
                className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs space-y-4 hover:border-blue-300 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-500">{item.announcementNumber}</span>
                      <span className="text-slate-300">•</span>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200 text-[10px] uppercase">
                        QUEUED SCHEDULE
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                        {item.category}
                      </span>
                      {item.campusName && (
                        <span className="text-slate-500 flex items-center text-[11px]">
                          <Building className="w-3 h-3 mr-1" />
                          {item.campusName}
                        </span>
                      )}
                    </div>

                    <h4 className="text-base font-bold text-slate-900 leading-snug">{item.title}</h4>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-right shrink-0">
                    <div className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Scheduled For</div>
                    <div className="text-xs font-bold text-blue-950 mt-0.5 flex items-center justify-end space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>{scheduledAt.toLocaleDateString()}</span>
                    </div>
                    <div className="text-[11px] text-blue-800 font-mono">
                      {scheduledAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-3">
                  <div className="flex items-center space-x-4">
                    <span>
                      Target Audience: <strong>{item.audienceRule.targetRoles.join(', ')}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Estimated Recipients: <strong>{item.stats.totalRecipients}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Channels: <strong>{item.channels.join(', ')}</strong>
                    </span>
                  </div>

                  {canManage && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleCancel(item.id)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-medium transition-colors"
                      >
                        Cancel Broadcast
                      </button>
                      <button
                        onClick={() => handlePublishNow(item.id)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold flex items-center space-x-1 transition-colors shadow-xs"
                      >
                        <Send className="w-3 h-3" />
                        <span>Dispatch Immediately</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

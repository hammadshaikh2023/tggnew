import React, { useState } from 'react';
import { Bell, Search, Paperclip, CheckCircle2, Calendar, Download, Sparkles } from 'lucide-react';
import { ParentNoticeItem } from '../../../types/parent';
import { parentPortalService } from '../../../services/parents/parentPortalService';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { useToast } from '../../ui/Toast';

export const ParentNoticesView: React.FC = () => {
  const toast = useToast();
  const [notices, setNotices] = useState<ParentNoticeItem[]>(() =>
    parentPortalService.getNotices()
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const reload = () => {
    setNotices([...parentPortalService.getNotices()]);
  };

  const handleMarkAsRead = (id: string) => {
    parentPortalService.markNoticeAsRead(id);
    reload();
  };

  const filtered = notices.filter((n) => {
    const matchSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.message.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === 'all' || n.category === categoryFilter;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-600" />
            School Notices & Official Circulars
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Campus bulletins, exam circulars, and event announcements from administration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            {notices.filter((n) => !n.isRead).length} Unread Notices
          </Badge>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search circulars and notices..."
              className="w-full text-xs bg-transparent outline-none text-slate-800"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            {['all', 'Academic', 'Event', 'Administrative'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'all' ? 'All Categories' : cat}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Notices List */}
      <div className="space-y-3">
        {filtered.map((notice) => (
          <Card
            key={notice.id}
            className={`transition-all ${
              !notice.isRead ? 'border-emerald-400 bg-emerald-50/20' : 'hover:border-slate-300'
            }`}
          >
            <CardContent className="p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                      {notice.category}
                    </span>
                    <Badge
                      variant={
                        notice.priority === 'urgent'
                          ? 'rose'
                          : notice.priority === 'high'
                          ? 'amber'
                          : 'slate'
                      }
                      size="xs"
                      dot
                    >
                      {notice.priority.toUpperCase()}
                    </Badge>
                    {!notice.isRead && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-2">{notice.title}</h3>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] text-slate-400 font-semibold block">
                    Published: {notice.publishDate}
                  </span>
                  {notice.campusName && (
                    <span className="text-[10px] text-slate-500">{notice.campusName}</span>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                {notice.message}
              </p>

              {/* Attachments */}
              {notice.attachments && notice.attachments.length > 0 && (
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-400">Downloads:</span>
                  {notice.attachments.map((att, idx) => (
                    <button
                      key={idx}
                      onClick={() => toast.info('Preparing Attachment', `Downloading ${att.fileName} (${att.fileSize})`)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer"
                    >
                      <Paperclip className="w-3 h-3" />
                      <span>{att.fileName}</span>
                      <span className="text-[10px] text-emerald-600">({att.fileSize})</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Action Footer */}
              <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                {!notice.isRead && (
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => handleMarkAsRead(notice.id)}
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    Mark as Read
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

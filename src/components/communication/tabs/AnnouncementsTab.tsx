import React, { useState } from 'react';
import {
  Search,
  Filter,
  Plus,
  Send,
  Calendar,
  Users,
  Eye,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Archive,
  ChevronRight,
  Globe,
  Bell,
  Layers,
  FileText,
  Building,
} from 'lucide-react';
import { SchoolAnnouncement, AnnouncementStatus, CommunicationPriority } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { announcementService } from '../../../services/communication/announcementService';

interface AnnouncementsTabProps {
  session: UserSession;
  announcements: SchoolAnnouncement[];
  onRefresh: () => void;
  onOpenCreate: () => void;
}

export const AnnouncementsTab: React.FC<AnnouncementsTabProps> = ({
  session,
  announcements,
  onRefresh,
  onOpenCreate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<SchoolAnnouncement | null>(null);

  // Filter announcements
  const filtered = announcements.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    if (categoryFilter !== 'ALL' && a.category !== categoryFilter) return false;
    if (priorityFilter !== 'ALL' && a.priority !== priorityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        a.title.toLowerCase().includes(q) ||
        a.announcementNumber.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.body.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const handleApprove = (id: string) => {
    announcementService.approveAnnouncement(id, session);
    onRefresh();
    if (selectedAnnouncement?.id === id) {
      setSelectedAnnouncement(announcementService.getAnnouncementById(session.organizationId, id) || null);
    }
  };

  const handlePublish = (id: string) => {
    announcementService.publishAnnouncement(id, session);
    onRefresh();
    if (selectedAnnouncement?.id === id) {
      setSelectedAnnouncement(announcementService.getAnnouncementById(session.organizationId, id) || null);
    }
  };

  const handleArchive = (id: string) => {
    announcementService.archiveAnnouncement(id, session);
    onRefresh();
    if (selectedAnnouncement?.id === id) {
      setSelectedAnnouncement(announcementService.getAnnouncementById(session.organizationId, id) || null);
    }
  };

  const handleRecordRead = (id: string) => {
    announcementService.recordRead(id, session.id);
    onRefresh();
  };

  const canManage = session.role === 'school_admin' || session.role === 'principal';

  return (
    <div className="space-y-6">
      {/* Top Filter and Action Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search announcements by title, keyword, author, or #TGG-ANN..."
              className="w-full pl-9 pr-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onOpenCreate}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-xs transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Announcement</span>
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center">
            <Filter className="w-3 h-3 mr-1" /> Filters:
          </span>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-medium"
          >
            <option value="ALL">All Categories</option>
            <option value="GENERAL">General</option>
            <option value="ACADEMIC">Academic</option>
            <option value="OPERATIONAL">Operational</option>
            <option value="EVENTS">Events</option>
            <option value="POLICY">Policy</option>
            <option value="FACILITY">Facility</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-medium"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="NORMAL">Normal</option>
            <option value="LOW">Low</option>
          </select>

          {(statusFilter !== 'ALL' || categoryFilter !== 'ALL' || priorityFilter !== 'ALL' || searchQuery) && (
            <button
              onClick={() => {
                setStatusFilter('ALL');
                setCategoryFilter('ALL');
                setPriorityFilter('ALL');
                setSearchQuery('');
              }}
              className="text-[11px] text-blue-600 hover:underline font-medium ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Announcement Cards + Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Announcement Cards */}
        <div className={`space-y-4 ${selectedAnnouncement ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          {filtered.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
              <Send className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700">No Announcements Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No school announcements match the chosen filters. Create a new announcement or clear filters.
              </p>
            </div>
          ) : (
            filtered.map((ann) => {
              const isSelected = selectedAnnouncement?.id === ann.id;
              const isUrgent = ann.priority === 'URGENT' || ann.priority === 'HIGH';
              return (
                <div
                  key={ann.id}
                  onClick={() => {
                    setSelectedAnnouncement(ann);
                    handleRecordRead(ann.id);
                  }}
                  className={`bg-white rounded-xl border p-5 shadow-xs hover:shadow-md transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-500 ring-2 ring-blue-500/20'
                      : 'border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      {/* Badges Bar */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-mono font-bold text-slate-500">{ann.announcementNumber}</span>
                        <span className="text-slate-300">•</span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold uppercase ${
                            ann.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : ann.status === 'PENDING_APPROVAL'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : ann.status === 'SCHEDULED'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {ann.status}
                        </span>

                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold ${
                            isUrgent ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-slate-50 text-slate-600'
                          }`}
                        >
                          {ann.priority}
                        </span>

                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          {ann.category}
                        </span>

                        {ann.campusName && (
                          <span className="text-slate-500 flex items-center">
                            <Building className="w-3 h-3 mr-0.5" />
                            {ann.campusName}
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {ann.title}
                      </h3>

                      {/* Summary */}
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {ann.summary || ann.body.slice(0, 180)}
                      </p>
                    </div>

                    <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 mt-2" />
                  </div>

                  {/* Card Bottom Meta Bar */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
                    <div className="flex items-center space-x-3">
                      <span>Author: <strong>{ann.authorName}</strong></span>
                      <span>•</span>
                      <span>Target: <strong>{ann.audienceRule.targetRoles.join(', ')}</strong></span>
                      {ann.multilingualVariants?.length > 0 && (
                        <span className="flex items-center text-blue-600 font-semibold text-[11px]">
                          <Globe className="w-3 h-3 mr-1" /> Urdu
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-3 text-[11px]">
                      <span className="flex items-center text-slate-700 font-semibold">
                        <Users className="w-3.5 h-3.5 mr-1 text-slate-400" />
                        {ann.stats.totalRecipients} recipients
                      </span>
                      <span className="flex items-center text-emerald-700 font-semibold">
                        <Eye className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                        {ann.stats.readCount} read
                      </span>
                      {ann.requiresAcknowledgement && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-bold border border-purple-200">
                          Ack Required
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right 1 Col: Announcement Preview & Action Drawer */}
        {selectedAnnouncement && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-5 flex flex-col justify-between max-h-[85vh] overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-mono font-bold text-slate-500">
                  {selectedAnnouncement.announcementNumber}
                </span>
                <button
                  onClick={() => setSelectedAnnouncement(null)}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  Close
                </button>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  {selectedAnnouncement.category}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-2 leading-snug">
                  {selectedAnnouncement.title}
                </h2>
                <div className="text-xs text-slate-500 mt-1 flex items-center space-x-2">
                  <span>By {selectedAnnouncement.authorName}</span>
                  <span>•</span>
                  <span>{new Date(selectedAnnouncement.publishAt || selectedAnnouncement.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Delivery Stats Box */}
              <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100 text-center text-xs">
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Targeted</div>
                  <div className="font-bold text-slate-900 text-sm mt-0.5">
                    {selectedAnnouncement.stats.totalRecipients}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Delivered</div>
                  <div className="font-bold text-emerald-600 text-sm mt-0.5">
                    {selectedAnnouncement.stats.deliveredCount}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Read</div>
                  <div className="font-bold text-blue-600 text-sm mt-0.5">
                    {selectedAnnouncement.stats.readCount}
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="text-xs leading-relaxed text-slate-800 whitespace-pre-line border-t border-slate-100 pt-3">
                {selectedAnnouncement.body}
              </div>

              {/* Urdu Translation if present */}
              {selectedAnnouncement.multilingualVariants?.length > 0 && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-right space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">اردو ترجمہ</span>
                  <div className="text-xs font-bold text-slate-900" dir="rtl">
                    {selectedAnnouncement.multilingualVariants[0].title}
                  </div>
                  <div className="text-[11px] text-slate-700" dir="rtl">
                    {selectedAnnouncement.multilingualVariants[0].body}
                  </div>
                </div>
              )}
            </div>

            {/* Actions for Selected Announcement */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              {selectedAnnouncement.status === 'PENDING_APPROVAL' && canManage && (
                <button
                  onClick={() => handleApprove(selectedAnnouncement.id)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve Announcement</span>
                </button>
              )}

              {(selectedAnnouncement.status === 'APPROVED' || selectedAnnouncement.status === 'DRAFT') && canManage && (
                <button
                  onClick={() => handlePublish(selectedAnnouncement.id)}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors shadow-xs"
                >
                  <Send className="w-4 h-4" />
                  <span>Publish & Broadcast Immediately</span>
                </button>
              )}

              {selectedAnnouncement.status === 'PUBLISHED' && canManage && (
                <button
                  onClick={() => handleArchive(selectedAnnouncement.id)}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <Archive className="w-4 h-4" />
                  <span>Archive Announcement</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

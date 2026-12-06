/**
 * The Great Garden School OS - Homework & Coursework Central Management View
 * Full-scale enterprise assignment manager with real-time tenancy isolation,
 * scheduling, attachments validation, status filtering, and version audits.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Search,
  Plus,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Upload,
  BookOpen,
  Filter,
  Layers,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Send,
} from 'lucide-react';
import { HomeworkModel, HomeworkStatus, HomeworkType } from '../../types/homework';
import { homeworkService } from '../../services/homework/homeworkService';
import { authService } from '../../services/auth/authService';
import { classSectionService } from '../../services/academic/classSectionService';
import { subjectService } from '../../services/academic/subjectService';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { HomeworkCard } from '../homework/HomeworkCard';
import { HomeworkDetailModal } from '../homework/HomeworkDetailModal';
import { HomeworkFormModal } from '../homework/HomeworkFormModal';
import { HomeworkDueDateModal } from '../homework/HomeworkDueDateModal';
import { HomeworkCancelModal } from '../homework/HomeworkCancelModal';
import { TeacherSubmissionInboxView } from '../homework/TeacherSubmissionInboxView';
import { Award, BarChart3, BellRing, FileSpreadsheet, ShieldAlert, ShieldCheck, History, Wifi } from 'lucide-react';
import { HomeworkAnalyticsDashboard } from '../homework/HomeworkAnalyticsDashboard';
import { HomeworkAlertCenterView } from '../homework/HomeworkAlertCenterView';
import { HomeworkReminderDeskView } from '../homework/HomeworkReminderDeskView';
import { HomeworkReportCenterView } from '../homework/HomeworkReportCenterView';
import { HomeworkDataQualityView } from '../homework/HomeworkDataQualityView';
import { HomeworkTimelineDrawer } from '../homework/HomeworkTimelineDrawer';
import { HomeworkSyncCenterTab } from '../homework/HomeworkSyncCenterTab';

export const HomeworkView: React.FC = () => {
  const [session, setSession] = useState(authService.getSession());
  const [activeTab, setActiveTab] = useState<
    'deliverables' | 'submissions' | 'analytics' | 'alerts' | 'reminders' | 'reports' | 'data_quality' | 'offline_sync'
  >('deliverables');
  const [selectedHomeworkForReviewId, setSelectedHomeworkForReviewId] = useState<string>('');
  const [homeworkList, setHomeworkList] = useState<HomeworkModel[]>([]);

  // Timeline drawer state
  const [timelineHomework, setTimelineHomework] = useState<HomeworkModel | null>(null);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Modals state
  const [selectedHomework, setSelectedHomework] = useState<HomeworkModel | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formInitialData, setFormInitialData] = useState<HomeworkModel | null>(null);

  const [isDueDateModalOpen, setIsDueDateModalOpen] = useState(false);
  const [dueDateHomework, setDueDateHomework] = useState<HomeworkModel | null>(null);

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelHomework, setCancelHomework] = useState<HomeworkModel | null>(null);

  // Available classes & subjects for filter dropdowns
  const classes = classSectionService.getClasses(session);
  const subjects = subjectService.getSubjects();

  // Reload data from service
  const reloadData = () => {
    const data = homeworkService.getAll(
      {
        classId: classFilter !== 'all' ? classFilter : undefined,
        subjectId: subjectFilter !== 'all' ? subjectFilter : undefined,
        status: statusFilter !== 'all' ? (statusFilter as HomeworkStatus) : undefined,
        homeworkType: typeFilter !== 'all' ? (typeFilter as HomeworkType) : undefined,
        search: search.trim() || undefined,
      },
      session
    );
    setHomeworkList(data);
  };

  // Subscribe to session changes
  useEffect(() => {
    const unsubAuth = authService.subscribe((newSession) => {
      setSession(newSession);
    });
    return unsubAuth;
  }, []);

  // Subscribe to homeworkService changes
  useEffect(() => {
    reloadData();
    const unsubHw = homeworkService.subscribe(() => {
      reloadData();
    });
    return unsubHw;
  }, [session, statusFilter, classFilter, subjectFilter, typeFilter, search]);

  // Derived Metrics
  const metrics = useMemo(() => {
    const all = homeworkService.getAll({}, session);
    const published = all.filter((h) => h.status === 'published');
    const scheduled = all.filter((h) => h.status === 'scheduled');
    const drafts = all.filter((h) => h.status === 'draft');
    const now = new Date();
    const active = published.filter(
      (h) => new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59')) >= now
    );
    const overdue = published.filter(
      (h) => new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59')) < now
    );

    const totalAttachments = all.reduce((acc, h) => acc + (h.attachments?.length || 0), 0);

    return {
      total: all.length,
      publishedCount: published.length,
      activeCount: active.length,
      scheduledCount: scheduled.length,
      draftsCount: drafts.length,
      overdueCount: overdue.length,
      totalAttachments,
    };
  }, [homeworkList, session]);

  // Modal Handlers
  const handleOpenDetail = (hw: HomeworkModel) => {
    setSelectedHomework(hw);
    setIsDetailModalOpen(true);
  };

  const handleOpenCreate = () => {
    setFormInitialData(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (hw: HomeworkModel) => {
    setFormInitialData(hw);
    setIsFormModalOpen(true);
  };

  const handleOpenDuplicate = (hw: HomeworkModel) => {
    const duplicatedPayload: any = {
      ...hw,
      id: '',
      title: `Copy of ${hw.title}`,
      status: 'draft',
      currentVersion: 1,
      versions: [],
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    };
    setFormInitialData(duplicatedPayload);
    setIsFormModalOpen(true);
  };

  const handleOpenDueDate = (hw: HomeworkModel) => {
    setDueDateHomework(hw);
    setIsDueDateModalOpen(true);
  };

  const handleOpenCancel = (hw: HomeworkModel) => {
    setCancelHomework(hw);
    setIsCancelModalOpen(true);
  };

  const handlePublishNow = (hw: HomeworkModel) => {
    if (!session) return;
    homeworkService.publishNow(hw.id, session);
  };

  const handleReviewSubmissions = (hw: HomeworkModel) => {
    setSelectedHomeworkForReviewId(hw.id);
    setActiveTab('submissions');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-emerald-600" />
            Homework & Coursework Engine
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Centrally author, schedule, publish, and track course assignments across academic departments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={reloadData}
            leftIcon={<RefreshCw className="w-4 h-4" />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreate}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Assign Homework
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('deliverables')}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'deliverables'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
          <span>Deliverables ({homeworkList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('submissions')}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'submissions'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Award className="w-3.5 h-3.5 text-emerald-400" />
          <span>Grading Desk</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'analytics'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Analytics & KPIs</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'alerts'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          <span>Alert Center</span>
        </button>

        <button
          onClick={() => setActiveTab('reminders')}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'reminders'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BellRing className="w-3.5 h-3.5 text-amber-400" />
          <span>Reminders Desk</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'reports'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
          <span>Report Center</span>
        </button>

        <button
          onClick={() => setActiveTab('data_quality')}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'data_quality'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
          <span>Data Integrity</span>
        </button>

        <button
          onClick={() => setActiveTab('offline_sync')}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'offline_sync'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Wifi className="w-3.5 h-3.5 text-indigo-400" />
          <span>Offline & Sync Engine</span>
        </button>
      </div>

      {activeTab === 'submissions' ? (
        <TeacherSubmissionInboxView
          initialHomeworkId={selectedHomeworkForReviewId || (homeworkList[0]?.id)}
          onSelectHomeworkChange={(id) => setSelectedHomeworkForReviewId(id)}
        />
      ) : activeTab === 'analytics' ? (
        <HomeworkAnalyticsDashboard />
      ) : activeTab === 'alerts' ? (
        <HomeworkAlertCenterView onNavigateTab={(tab) => setActiveTab(tab as any)} />
      ) : activeTab === 'reminders' ? (
        <HomeworkReminderDeskView />
      ) : activeTab === 'reports' ? (
        <HomeworkReportCenterView />
      ) : activeTab === 'data_quality' ? (
        <HomeworkDataQualityView />
      ) : activeTab === 'offline_sync' ? (
        <HomeworkSyncCenterTab />
      ) : (
        <>
          {/* Metric Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-4 border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Active & Live</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">{metrics.activeCount}</p>
              <span className="text-[10px] text-slate-400 mt-1 block">
                {metrics.publishedCount} total published
              </span>
            </Card>

            <Card className="p-4 border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Scheduled Release</span>
              <p className="text-2xl font-black text-blue-600 mt-1">{metrics.scheduledCount}</p>
              <span className="text-[10px] text-slate-400 mt-1 block">Queued publication</span>
            </Card>

            <Card className="p-4 border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Drafts in Progress</span>
              <p className="text-2xl font-black text-amber-600 mt-1">{metrics.draftsCount}</p>
              <span className="text-[10px] text-slate-400 mt-1 block">Unpublished items</span>
            </Card>

            <Card className="p-4 border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Coursework Files</span>
              <p className="text-2xl font-black text-purple-600 mt-1">{metrics.totalAttachments}</p>
              <span className="text-[10px] text-slate-400 mt-1 block">Attachments verified</span>
            </Card>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-center gap-3">
              {/* Search Input */}
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by assignment title, subject, grade, instructions, or teacher..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                />
              </div>

              {/* Quick Status Chips */}
              <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                {[
                  { label: 'All Statuses', val: 'all' },
                  { label: 'Published', val: 'published' },
                  { label: 'Scheduled', val: 'scheduled' },
                  { label: 'Drafts', val: 'draft' },
                  { label: 'Cancelled', val: 'cancelled' },
                ].map((st) => (
                  <button
                    key={st.val}
                    onClick={() => setStatusFilter(st.val)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      statusFilter === st.val
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Secondary Filter Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-slate-100 text-xs">
              <Select
                label="Filter by Class"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Classes & Grades' },
                  ...classes.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />

              <Select
                label="Filter by Subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Subjects' },
                  ...subjects.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` })),
                ]}
              />

              <Select
                label="Filter by Assignment Type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Deliverable Types' },
                  { value: 'worksheet', label: 'Worksheet / Problem Set' },
                  { value: 'assignment', label: 'Standard Assignment' },
                  { value: 'essay', label: 'Essay / Writing' },
                  { value: 'lab_report', label: 'Lab Report' },
                  { value: 'practice', label: 'Practice Exercises' },
                  { value: 'project', label: 'Coursework Project' },
                  { value: 'quiz_prep', label: 'Quiz Prep' },
                ]}
              />
            </div>
          </div>

          {/* Homework Grid */}
          {homeworkList.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <FileText className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-700">No Coursework Assignments Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No assignments match your search or filter parameters. Create a new assignment or clear filters.
              </p>
              <Button variant="primary" size="sm" onClick={handleOpenCreate} leftIcon={<Plus className="w-4 h-4" />}>
                Create Assignment
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {homeworkList.map((hw) => (
                <HomeworkCard
                  key={hw.id}
                  homework={hw}
                  onView={handleOpenDetail}
                  onEdit={handleOpenEdit}
                  onDuplicate={handleOpenDuplicate}
                  onChangeDueDate={handleOpenDueDate}
                  onCancel={handleOpenCancel}
                  onPublish={handlePublishNow}
                  onReviewSubmissions={handleReviewSubmissions}
                  canManage={true}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      <HomeworkDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        homework={selectedHomework}
        onEdit={handleOpenEdit}
        onDuplicate={handleOpenDuplicate}
        onChangeDueDate={handleOpenDueDate}
        canEdit={true}
      />

      {/* Create / Edit Modal */}
      <HomeworkFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        initialHomework={formInitialData}
        session={session}
        onSaved={(saved) => {
          reloadData();
          setSelectedHomework(saved);
        }}
      />

      {/* Due Date Extension Modal */}
      <HomeworkDueDateModal
        isOpen={isDueDateModalOpen}
        onClose={() => setIsDueDateModalOpen(false)}
        homework={dueDateHomework}
        session={session}
        onSaved={() => {
          reloadData();
        }}
      />

      {/* Cancel Modal */}
      <HomeworkCancelModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        homework={cancelHomework}
        session={session}
        onCancelled={() => {
          reloadData();
        }}
      />

      {/* Activity Timeline Drawer */}
      <HomeworkTimelineDrawer
        homeworkId={timelineHomework?.id || ''}
        homeworkTitle={timelineHomework?.title || ''}
        isOpen={isTimelineOpen}
        onClose={() => {
          setIsTimelineOpen(false);
          setTimelineHomework(null);
        }}
      />
    </div>
  );
};

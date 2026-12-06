/**
 * The Great Garden School OS - Teacher Portal Homework View
 * Connects directly to the HomeworkService engine, filtering by teacher allocation,
 * providing rich creation, versioned editing, attachments, and due date management.
 */

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Calendar,
  FileText,
  CheckCircle,
  Upload,
  AlertCircle,
  Paperclip,
  Clock,
  ExternalLink,
  Award,
  Layers,
  Edit2,
  CalendarRange,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { homeworkService } from '../../../services/homework/homeworkService';
import { HomeworkModel, HomeworkStatus } from '../../../types/homework';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { Badge } from '../../ui/Badge';
import { HomeworkCard } from '../../homework/HomeworkCard';
import { HomeworkDetailModal } from '../../homework/HomeworkDetailModal';
import { HomeworkFormModal } from '../../homework/HomeworkFormModal';
import { HomeworkDueDateModal } from '../../homework/HomeworkDueDateModal';
import { HomeworkCancelModal } from '../../homework/HomeworkCancelModal';
import { TeacherSubmissionInboxView } from '../../homework/TeacherSubmissionInboxView';

interface TeacherHomeworkViewProps {
  session: UserSession | null;
}

export const TeacherHomeworkView: React.FC<TeacherHomeworkViewProps> = ({ session }) => {
  const teacher = teacherPortalService.getTeacherForSession(session);

  const [activeTab, setActiveTab] = useState<'deliverables' | 'submissions'>('deliverables');
  const [selectedHomeworkForReviewId, setSelectedHomeworkForReviewId] = useState<string>('');

  const [homeworkList, setHomeworkList] = useState<HomeworkModel[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Modals
  const [selectedHomework, setSelectedHomework] = useState<HomeworkModel | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formInitialData, setFormInitialData] = useState<HomeworkModel | null>(null);

  const [isDueDateOpen, setIsDueDateOpen] = useState(false);
  const [dueDateHw, setDueDateHw] = useState<HomeworkModel | null>(null);

  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelHw, setCancelHw] = useState<HomeworkModel | null>(null);

  const reloadData = () => {
    if (!teacher && !session) return;
    const all = homeworkService.getAll(
      {
        teacherId: teacher?.id,
        status: statusFilter !== 'all' ? (statusFilter as HomeworkStatus) : undefined,
        search: search.trim() || undefined,
      },
      session
    );
    setHomeworkList(all);
  };

  useEffect(() => {
    reloadData();
    const unsub = homeworkService.subscribe(() => {
      reloadData();
    });
    return unsub;
  }, [teacher, session, statusFilter, search]);

  const handleOpenDetail = (hw: HomeworkModel) => {
    setSelectedHomework(hw);
    setIsDetailOpen(true);
  };

  const handleOpenCreate = () => {
    setFormInitialData(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (hw: HomeworkModel) => {
    setFormInitialData(hw);
    setIsFormOpen(true);
  };

  const handleOpenDuplicate = (hw: HomeworkModel) => {
    const duplicateData: any = {
      ...hw,
      id: '',
      title: `Copy of ${hw.title}`,
      status: 'draft',
      currentVersion: 1,
      versions: [],
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    };
    setFormInitialData(duplicateData);
    setIsFormOpen(true);
  };

  const handleOpenDueDate = (hw: HomeworkModel) => {
    setDueDateHw(hw);
    setIsDueDateOpen(true);
  };

  const handleOpenCancel = (hw: HomeworkModel) => {
    setCancelHw(hw);
    setIsCancelOpen(true);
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
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-600" />
            Teacher Homework & Task Management
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Publish coursework, evaluate rubrics, grade student submissions, and manage extensions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={reloadData} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreate}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create New Homework
          </Button>
        </div>
      </div>

      {/* Main View Mode Selector (Deliverables vs Submissions Grading) */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          onClick={() => setActiveTab('deliverables')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'deliverables'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4 text-emerald-400" />
          <span>Coursework Deliverables ({homeworkList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('submissions')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'submissions'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-400" />
          <span>Submissions & Grading Desk</span>
        </button>
      </div>

      {activeTab === 'submissions' ? (
        <TeacherSubmissionInboxView
          initialHomeworkId={selectedHomeworkForReviewId || (homeworkList[0]?.id)}
          onSelectHomeworkChange={(id) => setSelectedHomeworkForReviewId(id)}
        />
      ) : (
        <>
          {/* Filter & Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <input
              type="text"
              placeholder="Search your assignments by title, class, topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-80 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
            />

            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              {['all', 'published', 'scheduled', 'draft', 'cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap capitalize ${
                    statusFilter === st
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st === 'all' ? 'All Deliverables' : st}
                </button>
              ))}
            </div>
          </div>

          {/* Homework Cards Grid */}
          {homeworkList.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-700">No Assignments Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                You have not created any coursework matching this filter. Click below to author your first assignment.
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
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        homework={selectedHomework}
        onEdit={handleOpenEdit}
        onDuplicate={handleOpenDuplicate}
        onChangeDueDate={handleOpenDueDate}
        canEdit={true}
      />

      {/* Form Modal (Create / Edit) */}
      <HomeworkFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        initialHomework={formInitialData}
        session={session}
        onSaved={() => {
          reloadData();
        }}
      />

      {/* Change Due Date Modal */}
      <HomeworkDueDateModal
        isOpen={isDueDateOpen}
        onClose={() => setIsDueDateOpen(false)}
        homework={dueDateHw}
        session={session}
        onSaved={() => {
          reloadData();
        }}
      />

      {/* Cancel Modal */}
      <HomeworkCancelModal
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        homework={cancelHw}
        session={session}
        onCancelled={() => {
          reloadData();
        }}
      />
    </div>
  );
};

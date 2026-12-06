import React, { useState } from 'react';
import {
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Search,
  Filter,
  User,
  Check,
} from 'lucide-react';
import {
  ReceptionTask,
  ReceptionTaskCategory,
  TaskPriority,
  TaskStatus,
} from '../../../types/frontOffice';
import { receptionTaskService } from '../../../services/frontOffice/receptionTaskService';
import { UserSession } from '../../../types/auth';

interface ReceptionTasksTabProps {
  session: UserSession;
  onOpenCreateTask: () => void;
}

export const ReceptionTasksTab: React.FC<ReceptionTasksTabProps> = ({
  session,
  onOpenCreateTask,
}) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('OPEN');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const tasks = receptionTaskService.getTasks(organizationId, {
    campusId,
    status: selectedStatus !== 'ALL' ? (selectedStatus as TaskStatus) : undefined,
    category: selectedCategory !== 'ALL' ? (selectedCategory as ReceptionTaskCategory) : undefined,
    searchQuery,
  });

  const totalTasks = tasks.length;
  const urgentTasks = tasks.filter((t) => t.priority === 'URGENT').length;

  const handleToggleStatus = (task: ReceptionTask) => {
    const nextStatus: TaskStatus = task.status === 'COMPLETED' ? 'OPEN' : 'COMPLETED';
    receptionTaskService.updateTaskStatus(task.id, nextStatus, session);
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'URGENT':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'HIGH':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'MEDIUM':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Front Desk Operational Tasks</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Reception duties, VIP visitor escort arrangements, credential badge checks, and follow-ups
          </p>
        </div>

        <button
          onClick={onOpenCreateTask}
          className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Reception Task
        </button>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks by title, instructions, or assignee..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open Tasks</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Categories</option>
            <option value="VISITOR_EXPECTED">Expected Visitor</option>
            <option value="CALL_HOST">Call Host</option>
            <option value="BADGE_ISSUE">Badge Issue</option>
            <option value="STUDENT_RELEASE_VERIFICATION">Student Release</option>
            <option value="DOCUMENT_COLLECTION">Document Collection</option>
            <option value="APPOINTMENT_FOLLOWUP">Appointment Follow-up</option>
            <option value="VISITOR_CHECKOUT_REMINDER">Checkout Reminder</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden divide-y divide-slate-200">
        {tasks.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <ClipboardList className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-medium">No front desk tasks found.</p>
          </div>
        ) : (
          tasks.map((task) => {
            const isCompleted = task.status === 'COMPLETED';

            return (
              <div
                key={task.id}
                className={`p-4 transition-colors flex items-start gap-4 ${
                  isCompleted ? 'bg-slate-50/70 opacity-75' : 'hover:bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggleStatus(task)}
                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors shrink-0 ${
                    isCompleted
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 hover:border-emerald-500 bg-white'
                  }`}
                >
                  {isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`font-bold text-sm ${
                        isCompleted ? 'line-through text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700">
                      {task.taskNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getPriorityBadge(
                        task.priority
                      )}`}
                    >
                      {task.priority}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                      {task.category.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{task.description}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mt-2">
                    <span className="flex items-center gap-1 font-semibold text-slate-600">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Due: {new Date(task.dueDate).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {task.assignedToUserName && (
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        Assigned to: {task.assignedToUserName}
                      </span>
                    )}
                    {task.completedAt && (
                      <span className="text-emerald-700 font-semibold">
                        Completed at {new Date(task.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} by {task.completedBy}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

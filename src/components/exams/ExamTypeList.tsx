/**
 * The Great Garden School OS - Exam Type List (Phase 11A)
 * Management catalog for Master Exam Types (Summative, Formative, Practical, Oral, Project).
 */

import React, { useState } from 'react';
import {
  Award,
  Plus,
  Search,
  Clock,
  CheckCircle2,
  Edit,
  Trash2,
  Download,
  ShieldAlert,
} from 'lucide-react';
import { ExamType, ExamCategory } from '../../types/exam';
import { UserSession } from '../../types/auth';
import { examTypeService } from '../../services/exams/examTypeService';
import { useToast } from '../ui/Toast';

interface ExamTypeListProps {
  examTypes: ExamType[];
  session: UserSession;
  onCreateNew: () => void;
  onEdit: (examType: ExamType) => void;
  onRefresh: () => void;
}

const CATEGORY_COLORS: Record<ExamCategory, { bg: string; text: string; border: string }> = {
  SUMMATIVE: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  FORMATIVE: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  PRACTICAL: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  ORAL: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  PROJECT: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  DIAGNOSTIC: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  INTERNAL: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
  EXTERNAL: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  STANDARDIZED: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  OTHER: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' },
};

export const ExamTypeList: React.FC<ExamTypeListProps> = ({
  examTypes,
  session,
  onCreateNew,
  onEdit,
  onRefresh,
}) => {
  const { addToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [examTypeToDelete, setExamTypeToDelete] = useState<ExamType | null>(null);

  const filtered = examTypes.filter((et) => {
    if (selectedCategory !== 'ALL' && et.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        et.name.toLowerCase().includes(q) ||
        et.code.toLowerCase().includes(q) ||
        (et.description && et.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleDelete = (et: ExamType) => {
    if (et.isSystemDefined) {
      addToast('Cannot delete system-defined exam type.', 'error');
      return;
    }
    setExamTypeToDelete(et);
  };

  const confirmDelete = () => {
    if (!examTypeToDelete) return;
    try {
      examTypeService.deleteExamType(examTypeToDelete.id, session);
      addToast(`Exam type "${examTypeToDelete.name}" removed.`, 'info');
      setExamTypeToDelete(null);
      onRefresh();
    } catch (err: any) {
      addToast(err.message || 'Failed to delete exam type.', 'error');
      setExamTypeToDelete(null);
    }
  };

  const exportCSV = () => {
    const headers = ['Code', 'Name', 'Category', 'Nature', 'Default Duration (mins)', 'Max Marks', 'Passing Marks', 'Grading Method', 'Status'];
    const rows = filtered.map((et) => [
      `"${et.code}"`,
      `"${et.name}"`,
      `"${et.category}"`,
      `"${et.assessmentNature}"`,
      et.defaultDuration,
      et.defaultMaximumMarks,
      et.defaultPassingMarks,
      `"${et.defaultGradingMethod}"`,
      `"${et.status}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Exam_Types_Phase11A_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Search & Actions Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 items-center space-x-3 max-w-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exam type name, code..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 text-slate-700"
          >
            <option value="ALL">All Categories</option>
            <option value="SUMMATIVE">SUMMATIVE</option>
            <option value="FORMATIVE">FORMATIVE</option>
            <option value="PRACTICAL">PRACTICAL</option>
            <option value="ORAL">ORAL</option>
            <option value="PROJECT">PROJECT</option>
            <option value="DIAGNOSTIC">DIAGNOSTIC</option>
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={exportCSV}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center space-x-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={onCreateNew}
            className="px-4 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg flex items-center space-x-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Master Exam Type</span>
          </button>
        </div>
      </div>

      {/* Grid of Exam Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((et) => {
          const catColor = CATEGORY_COLORS[et.category] || CATEGORY_COLORS.SUMMATIVE;

          return (
            <div
              key={et.id}
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-purple-300 transition-all shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider border ${catColor.bg} ${catColor.text} ${catColor.border}`}
                    >
                      {et.category}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      [{et.code}]
                    </span>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => onEdit(et)}
                      className="p-1 text-slate-400 hover:text-purple-600 rounded transition-colors"
                      title="Edit Exam Type"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {!et.isSystemDefined && (
                      <button
                        onClick={() => handleDelete(et)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                        title="Delete Exam Type"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-base font-bold text-slate-800 mt-2">{et.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {et.description || 'Standard institutional assessment classification.'}
                </p>

                {/* Meta details */}
                <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                      Duration
                    </span>
                    <span className="font-semibold text-slate-700 flex items-center space-x-1 mt-0.5">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{et.defaultDuration} mins</span>
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                      Max Marks / Pass
                    </span>
                    <span className="font-semibold text-slate-700 block mt-0.5">
                      {et.defaultMaximumMarks}m / Pass {et.defaultPassingMarks}m
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                      Nature
                    </span>
                    <span className="font-semibold text-slate-700 block mt-0.5">
                      {et.assessmentNature}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                      Default Scale
                    </span>
                    <span className="font-semibold text-purple-700 block mt-0.5 truncate">
                      {et.defaultGradingMethod}
                    </span>
                  </div>
                </div>
              </div>

              {et.isSystemDefined && (
                <div className="mt-4 pt-2 border-t border-slate-100 flex items-center space-x-1.5 text-[10px] text-slate-400 font-medium">
                  <ShieldAlert className="w-3 h-3 text-amber-500" />
                  <span>System-defined standard type</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {examTypeToDelete && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Exam Type</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to delete exam type <span className="font-semibold text-slate-900">&quot;{examTypeToDelete.name}&quot;</span>?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setExamTypeToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * The Great Garden School OS - Assessment List Table (Phase 11A)
 * Filterable catalog of assessment definitions with quick lifecycle actions,
 * readiness indicators, locking controls, and batch operations.
 */

import React, { useState } from 'react';
import {
  Search,
  Filter,
  Plus,
  Lock,
  Unlock,
  Eye,
  Edit,
  Copy,
  Trash2,
  Calendar,
  Layers,
  Award,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock,
  CalendarCheck,
  FileSpreadsheet,
} from 'lucide-react';
import { AssessmentModel, AssessmentStatus } from '../../types/exam';
import { UserSession } from '../../types/auth';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { assessmentReadinessService } from '../../services/exams/assessmentReadinessService';

interface AssessmentListTableProps {
  assessments: AssessmentModel[];
  session: UserSession;
  onView: (assessment: AssessmentModel) => void;
  onEdit: (assessment: AssessmentModel) => void;
  onLock: (assessment: AssessmentModel) => void;
  onUnlock: (assessment: AssessmentModel) => void;
  onDuplicate: (assessment: AssessmentModel) => void;
  onDelete: (assessment: AssessmentModel) => void;
  onCreateNew: () => void;
  onOpenOperations?: (assessment: AssessmentModel) => void;
  onOpenMarks?: (assessment: AssessmentModel) => void;
}

export const AssessmentListTable: React.FC<AssessmentListTableProps> = ({
  assessments,
  session,
  onView,
  onEdit,
  onLock,
  onUnlock,
  onDuplicate,
  onDelete,
  onCreateNew,
  onOpenOperations,
  onOpenMarks,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYearId, setSelectedYearId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedLockFilter, setSelectedLockFilter] = useState<'ALL' | 'LOCKED' | 'UNLOCKED'>('ALL');

  const academicYears = academicYearService.getAcademicYears(session);
  const classes = classSectionService.getClasses(session.campusId);

  // Filter logic
  const filtered = assessments.filter((a) => {
    if (selectedYearId && a.academicYearId !== selectedYearId) return false;
    if (selectedClassId && a.classId !== selectedClassId) return false;
    if (selectedStatus !== 'ALL' && a.status !== selectedStatus) return false;
    if (selectedLockFilter === 'LOCKED' && !a.isLocked) return false;
    if (selectedLockFilter === 'UNLOCKED' && a.isLocked) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = a.name.toLowerCase().includes(q);
      const matchCode = a.code.toLowerCase().includes(q);
      const matchType = a.examTypeName?.toLowerCase().includes(q);
      const matchClass = a.className?.toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchType && !matchClass) return false;
    }
    return true;
  });

  const exportCSV = () => {
    const headers = ['Code', 'Name', 'Exam Type', 'Year', 'Class', 'Status', 'Locked', 'Max Marks', 'Start Date', 'End Date'];
    const rows = filtered.map((a) => [
      `"${a.code}"`,
      `"${a.name}"`,
      `"${a.examTypeName || ''}"`,
      `"${a.academicYearName || ''}"`,
      `"${a.className || 'Whole School'}"`,
      `"${a.status}"`,
      a.isLocked ? 'YES' : 'NO',
      a.totalMaximumMarks,
      a.startDate,
      a.endDate,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Assessments_Phase11A_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Filter & Action Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assessment name, code, cohort, exam type..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>

          {/* Action buttons */}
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
              <span>Create Assessment</span>
            </button>
          </div>
        </div>

        {/* Dropdown Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
          <div>
            <select
              value={selectedYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
            >
              <option value="">All Academic Years</option>
              {academicYears.map((ay) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
            >
              <option value="">All Classes / Cohorts</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">DRAFT</option>
              <option value="CONFIGURING">CONFIGURING</option>
              <option value="READY">READY</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="CONCLUDED">CONCLUDED</option>
            </select>
          </div>

          <div>
            <select
              value={selectedLockFilter}
              onChange={(e) => setSelectedLockFilter(e.target.value as any)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
            >
              <option value="ALL">Lock Status: All</option>
              <option value="LOCKED">Locked Only</option>
              <option value="UNLOCKED">Unlocked / Editing</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Catalog */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3">Assessment & Code</th>
                <th className="p-3">Exam Type</th>
                <th className="p-3">Cohort / Class</th>
                <th className="p-3">Window</th>
                <th className="p-3">Scale & Marks</th>
                <th className="p-3 text-center">Subjects / Comp</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    <p className="text-sm font-medium">No assessments match your filters</p>
                    <p className="text-xs mt-1">
                      Click "Create Assessment" to start configuring a new examination.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((a) => {
                  const readiness = assessmentReadinessService.evaluateReadiness(a);

                  return (
                    <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                      {/* Name & Code */}
                      <td className="p-3">
                        <div className="flex items-center space-x-2">
                          {a.isLocked ? (
                            <span title="Locked for Examination Execution">
                              <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            </span>
                          ) : (
                            <span title="Configuration in Progress">
                              <Unlock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            </span>
                          )}
                          <div>
                            <button
                              onClick={() => onView(a)}
                              className="font-bold text-slate-800 hover:text-purple-600 transition-colors text-left"
                            >
                              {a.name}
                            </button>
                            <span className="block font-mono text-[10px] text-slate-400">
                              {a.code}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Exam Type */}
                      <td className="p-3">
                        <span className="font-semibold text-slate-700 block">
                          {a.examTypeName || 'Standard'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {a.academicYearName}
                          {a.termName ? ` • ${a.termName}` : ''}
                        </span>
                      </td>

                      {/* Cohort */}
                      <td className="p-3">
                        <span className="font-medium text-slate-800 block">
                          {a.className || a.scopeType}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {a.sectionNames?.length
                            ? a.sectionNames.join(', ')
                            : 'All Sections'}
                        </span>
                      </td>

                      {/* Window */}
                      <td className="p-3">
                        <span className="text-slate-700 font-medium block">
                          {a.startDate}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          to {a.endDate}
                        </span>
                      </td>

                      {/* Scale & Marks */}
                      <td className="p-3">
                        <span className="font-bold text-slate-800 block">
                          {a.totalMaximumMarks} Max Marks
                        </span>
                        <span className="text-[10px] text-purple-700">
                          {a.gradingMethod} ({a.weight}% wt)
                        </span>
                      </td>

                      {/* Subjects count */}
                      <td className="p-3 text-center">
                        <span className="font-bold text-slate-800">
                          {a.subjectsCount}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {a.componentsCount} components
                        </span>
                      </td>

                      {/* Status */}
                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            a.status === 'READY'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : a.status === 'CONFIGURING'
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-slate-100 text-slate-700 border border-slate-300'
                          }`}
                        >
                          <span>{a.status}</span>
                        </span>
                        {!readiness.isReady && (
                          <span
                            title={`${readiness.blockers.length} readiness blockers`}
                            className="block text-[9px] text-red-600 font-semibold mt-0.5"
                          >
                            {readiness.blockers.length} Blockers
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3 text-right pr-4">
                        <div className="flex items-center justify-end space-x-1">
                          {onOpenOperations && (
                            <button
                              onClick={() => onOpenOperations(a)}
                              className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
                              title="Exam Scheduling & Operations (Phase 11B)"
                            >
                              <CalendarCheck className="w-4 h-4 text-emerald-600" />
                            </button>
                          )}

                          {onOpenMarks && (
                            <button
                              onClick={() => onOpenMarks(a)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors"
                              title="Marks Entry & Grading (Phase 11C)"
                            >
                              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                            </button>
                          )}

                          <button
                            onClick={() => onView(a)}
                            className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
                            title="View Full Setup Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {!a.isLocked ? (
                            <button
                              onClick={() => onEdit(a)}
                              className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                              title="Edit Setup"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              onClick={() => onUnlock(a)}
                              className="p-1.5 text-amber-500 hover:text-amber-700 rounded-lg hover:bg-amber-50 transition-colors"
                              title="Unlock Configuration"
                            >
                              <Unlock className="w-4 h-4" />
                            </button>
                          )}

                          {!a.isLocked && readiness.isReady && (
                            <button
                              onClick={() => onLock(a)}
                              className="p-1.5 text-emerald-600 hover:text-emerald-700 rounded-lg hover:bg-emerald-50 transition-colors"
                              title="Lock for Examination"
                            >
                              <Lock className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => onDuplicate(a)}
                            className="p-1.5 text-slate-400 hover:text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
                            title="Duplicate / Clone"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          {!a.isLocked && (
                            <button
                              onClick={() => onDelete(a)}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                              title="Delete Draft"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

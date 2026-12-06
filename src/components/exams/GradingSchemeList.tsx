/**
 * The Great Garden School OS - Grading Scheme List (Phase 11A)
 * Management catalog for Letter Grade scales, GPA conversions, and Pass/Fail models.
 */

import React, { useState } from 'react';
import {
  Sliders,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit,
  Trash2,
  Download,
  Copy,
  Star,
} from 'lucide-react';
import { GradingScheme, GradingMethod } from '../../types/exam';
import { UserSession } from '../../types/auth';
import { gradingSchemeService } from '../../services/exams/gradingSchemeService';
import { useToast } from '../ui/Toast';

interface GradingSchemeListProps {
  schemes: GradingScheme[];
  session: UserSession;
  onCreateNew: () => void;
  onEdit: (scheme: GradingScheme) => void;
  onRefresh: () => void;
}

export const GradingSchemeList: React.FC<GradingSchemeListProps> = ({
  schemes,
  session,
  onCreateNew,
  onEdit,
  onRefresh,
}) => {
  const { addToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL');
  const [schemeToDelete, setSchemeToDelete] = useState<GradingScheme | null>(null);

  const filtered = schemes.filter((s) => {
    if (selectedMethod !== 'ALL' && s.method !== selectedMethod) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleSetDefault = (scheme: GradingScheme) => {
    try {
      gradingSchemeService.updateGradingScheme(scheme.id, { isDefault: true }, session);
      addToast(`"${scheme.name}" is now the campus default grading scheme.`, 'success');
      onRefresh();
    } catch (err: any) {
      addToast(err.message || 'Failed to update default scheme.', 'error');
    }
  };

  const handleDelete = (scheme: GradingScheme) => {
    if (scheme.isDefault) {
      addToast('Cannot delete the default grading scheme.', 'error');
      return;
    }
    setSchemeToDelete(scheme);
  };

  const confirmDelete = () => {
    if (!schemeToDelete) return;
    try {
      gradingSchemeService.deleteGradingScheme(schemeToDelete.id, session);
      addToast(`Grading scheme "${schemeToDelete.name}" deleted.`, 'info');
      setSchemeToDelete(null);
      onRefresh();
    } catch (err: any) {
      addToast(err.message || 'Failed to delete grading scheme.', 'error');
      setSchemeToDelete(null);
    }
  };

  const exportCSV = () => {
    const headers = ['Code', 'Name', 'Method', 'Max GPA', 'Default', 'Bands Count', 'Status'];
    const rows = filtered.map((s) => [
      `"${s.code}"`,
      `"${s.name}"`,
      `"${s.method}"`,
      s.maxGpa || 'N/A',
      s.isDefault ? 'YES' : 'NO',
      s.bands.length,
      `"${s.status}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Grading_Schemes_Phase11A_${new Date().toISOString().split('T')[0]}.csv`);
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
              placeholder="Search grading scheme title, code..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 text-slate-700"
          >
            <option value="ALL">All Methods</option>
            <option value="LETTER_GRADE">Letter Grade</option>
            <option value="GPA">GPA Scale</option>
            <option value="PERCENTAGE">Percentage</option>
            <option value="PASS_FAIL">Pass / Fail</option>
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
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center space-x-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Create Grading Scale</span>
          </button>
        </div>
      </div>

      {/* Grid of Grading Scales */}
      <div className="space-y-4">
        {filtered.map((scheme) => {
          const validation = gradingSchemeService.validateGradeBands(scheme.bands);

          return (
            <div
              key={scheme.id}
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-emerald-300 transition-all shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-bold">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="font-bold text-slate-800 text-base">{scheme.name}</h3>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {scheme.code}
                      </span>
                      {scheme.isDefault && (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          <span>DEFAULT</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {scheme.method} evaluation
                      {scheme.maxGpa ? ` • Max GPA: ${scheme.maxGpa}` : ''} •{' '}
                      {scheme.bands.length} grade bands defined
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2">
                  {!scheme.isDefault && (
                    <button
                      onClick={() => handleSetDefault(scheme)}
                      className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-amber-700 bg-slate-50 hover:bg-amber-50 border border-slate-200 rounded-lg transition-colors"
                    >
                      Set as Default
                    </button>
                  )}

                  <button
                    onClick={() => onEdit(scheme)}
                    className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
                    title="Edit Scale & Bands"
                  >
                    <Edit className="w-4 h-4" />
                  </button>

                  {!scheme.isDefault && (
                    <button
                      onClick={() => handleDelete(scheme)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                      title="Delete Scheme"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Band Visual Strip */}
              <div className="space-y-1.5">
                <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 border border-slate-200">
                  {scheme.bands.map((b, i) => {
                    const widthPct = Math.max(2, b.maxPercentage - b.minPercentage);
                    return (
                      <div
                        key={i}
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: b.color || '#10b981',
                        }}
                        title={`${b.gradeCode}: ${b.minPercentage}% - ${b.maxPercentage}% (${b.gradeName})`}
                        className="h-full transition-all hover:opacity-80 cursor-pointer"
                      />
                    );
                  })}
                </div>

                {/* Band Pills */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {scheme.bands.map((b, i) => (
                    <div
                      key={i}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs flex items-center space-x-1.5"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: b.color || '#10b981' }}
                      />
                      <span className="font-bold text-slate-800">{b.gradeCode}</span>
                      <span className="text-slate-500 text-[11px]">
                        {b.minPercentage}%–{b.maxPercentage}%
                      </span>
                      {b.gradePoint !== undefined && (
                        <span className="text-slate-400 text-[10px]">({b.gradePoint} pt)</span>
                      )}
                      {!b.isPassing && (
                        <span className="text-[10px] text-red-600 font-bold ml-1">FAIL</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Validation Footer */}
              {!validation.isValid && (
                <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>Band overlap detected: {validation.errors.join('; ')}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {schemeToDelete && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Grading Scale</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to delete grading scheme <span className="font-semibold text-slate-900">&quot;{schemeToDelete.name}&quot;</span>?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSchemeToDelete(null)}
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

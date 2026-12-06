/**
 * The Great Garden School OS - Assessment Template List (Phase 11A)
 * Blueprint templates for rapid examination instantiation.
 */

import React, { useState } from 'react';
import {
  FileCheck2,
  Plus,
  Search,
  Copy,
  Edit,
  Trash2,
  ArrowRight,
  Clock,
  Layers,
} from 'lucide-react';
import { AssessmentTemplate } from '../../types/exam';
import { UserSession } from '../../types/auth';
import { assessmentTemplateService } from '../../services/exams/assessmentTemplateService';
import { useToast } from '../ui/Toast';

interface AssessmentTemplateListProps {
  templates: AssessmentTemplate[];
  session: UserSession;
  onInstantiate: (template: AssessmentTemplate) => void;
  onRefresh: () => void;
}

export const AssessmentTemplateList: React.FC<AssessmentTemplateListProps> = ({
  templates,
  session,
  onInstantiate,
  onRefresh,
}) => {
  const { addToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [templateToDelete, setTemplateToDelete] = useState<AssessmentTemplate | null>(null);

  const filtered = templates.filter((t) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleDelete = (t: AssessmentTemplate) => {
    setTemplateToDelete(t);
  };

  const confirmDelete = () => {
    if (!templateToDelete) return;
    try {
      assessmentTemplateService.deleteTemplate(templateToDelete.id, session);
      addToast(`Template "${templateToDelete.name}" removed.`, 'info');
      setTemplateToDelete(null);
      onRefresh();
    } catch (err: any) {
      addToast(err.message || 'Failed to delete template.', 'error');
      setTemplateToDelete(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates by title, blueprint code..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* Grid of Templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((tpl) => (
          <div
            key={tpl.id}
            className="bg-white border border-slate-200 rounded-xl p-5 hover:border-purple-300 transition-all shadow-xs flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                  {tpl.code}
                </span>
                <span className="text-[11px] text-slate-400 font-medium">
                  {tpl.examTypeName}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-800 mt-2">{tpl.name}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {tpl.description || 'Pre-configured blueprint structure for examinations.'}
              </p>

              {/* Sub-components preview */}
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Blueprint Components ({tpl.defaultComponents.length})
                </span>
                <div className="space-y-1">
                  {tpl.defaultComponents.map((c, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs p-1.5 bg-slate-50 rounded"
                    >
                      <span className="font-medium text-slate-700">{c.name}</span>
                      <span className="font-bold text-slate-800">
                        {c.maximumMarks}m ({c.weight}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleDelete(tpl)}
                className="text-xs text-slate-400 hover:text-red-600 p-1"
                title="Delete Template"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onInstantiate(tpl)}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg flex items-center space-x-1 transition-colors shadow-xs"
              >
                <span>Use Template</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {templateToDelete && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Remove Blueprint Template</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to remove template <span className="font-semibold text-slate-900">&quot;{templateToDelete.name}&quot;</span>?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setTemplateToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  FileText,
  Search,
  Plus,
  Copy,
  Layers,
  CheckCircle2,
  Calendar,
  Sparkles,
  ChevronRight,
  Code,
} from 'lucide-react';
import { CommunicationTemplate } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { communicationTemplateService } from '../../../services/communication/communicationTemplateService';

interface TemplatesTabProps {
  session: UserSession;
  onUseTemplate: (template: CommunicationTemplate) => void;
}

export const TemplatesTab: React.FC<TemplatesTabProps> = ({ session, onUseTemplate }) => {
  const [templates, setTemplates] = useState<CommunicationTemplate[]>(
    communicationTemplateService.getTemplates(session.organizationId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedTemplate, setSelectedTemplate] = useState<CommunicationTemplate | null>(
    templates.length > 0 ? templates[0] : null
  );

  const filtered = templates.filter((t) => {
    if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.subjectTemplate.toLowerCase().includes(q) ||
        t.bodyTemplate.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Search & Filter */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates by title, variable, or code..."
            className="w-full pl-9 pr-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700 font-medium shrink-0"
        >
          <option value="ALL">All Template Categories</option>
          <option value="ABSENCE_NOTICE">Absence Notices</option>
          <option value="FEE_REMINDER">Fee Reminders</option>
          <option value="EXAM_ANNOUNCEMENT">Exam Schedules</option>
          <option value="HOLIDAY_NOTICE">Holiday & Recess</option>
          <option value="EVENT_INVITATION">Event Invitations</option>
          <option value="POLICY_CIRCULAR">Policy Directives</option>
          <option value="SCHOOL_CLOSURE">School Closures</option>
        </select>
      </div>

      {/* Grid: Templates List & Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Template Cards List */}
        <div className="lg:col-span-2 space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200 text-xs text-slate-400">
              No communication templates found.
            </div>
          ) : (
            filtered.map((tmpl) => {
              const isSelected = selectedTemplate?.id === tmpl.id;
              return (
                <div
                  key={tmpl.id}
                  onClick={() => setSelectedTemplate(tmpl)}
                  className={`bg-white p-4 rounded-xl border transition-all cursor-pointer shadow-xs ${
                    isSelected ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                          {tmpl.code}
                        </span>
                        <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          {tmpl.category}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{tmpl.name}</h4>
                      <p className="text-xs text-slate-500 line-clamp-1">{tmpl.subjectTemplate}</p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onUseTemplate(tmpl);
                      }}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white rounded-lg text-xs font-semibold transition-colors shrink-0 border border-blue-200"
                    >
                      Use Template
                    </button>
                  </div>

                  {/* Variables pills */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="text-slate-400 font-semibold mr-1">Variables:</span>
                    {tmpl.allowedVariables.map((v) => (
                      <span key={v} className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-slate-700">
                        {`{{${v}}}`}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Template Details & Preview */}
        {selectedTemplate && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 max-h-[750px] overflow-y-auto">
            <div className="border-b border-slate-100 pb-3">
              <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">{selectedTemplate.code}</span>
              <h3 className="text-base font-bold text-slate-900 mt-1">{selectedTemplate.name}</h3>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200">
                {selectedTemplate.category}
              </span>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Subject Blueprint
              </label>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs font-medium text-slate-800">
                {selectedTemplate.subjectTemplate}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Body Blueprint
              </label>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 whitespace-pre-line leading-relaxed font-sans">
                {selectedTemplate.bodyTemplate}
              </div>
            </div>

            <div className="space-y-1 pt-2">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Allowed Variables
              </label>
              <div className="space-y-1 text-xs">
                {selectedTemplate.allowedVariables.map((v) => (
                  <div key={v} className="flex items-center justify-between p-1.5 bg-slate-50 rounded text-slate-700">
                    <span className="font-mono text-[11px] text-blue-700 font-bold">{`{{${v}}}`}</span>
                    <span className="text-[10px] text-slate-400">Dynamic Variable</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => onUseTemplate(selectedTemplate)}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors mt-4 flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Compose Message Using This Template</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

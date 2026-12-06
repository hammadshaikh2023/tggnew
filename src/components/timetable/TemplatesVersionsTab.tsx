import React, { useState } from 'react';
import {
  Layers,
  Sparkles,
  CheckCircle2,
  Clock,
  Plus,
  ArrowRight,
  ShieldCheck,
  Calendar,
  History,
} from 'lucide-react';
import { TimetableTemplate, TimetableVersionModel } from '../../types/timetable';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface TemplatesVersionsTabProps {
  templates: TimetableTemplate[];
  versions: TimetableVersionModel[];
  onPublishVersion: (versionId: string) => void;
  onCreateVersion: (versionData: Partial<TimetableVersionModel>) => void;
}

export const TemplatesVersionsTab: React.FC<TemplatesVersionsTabProps> = ({
  templates,
  versions,
  onPublishVersion,
  onCreateVersion,
}) => {
  const [isVersionModalOpen, setIsVersionModalOpen] = useState(false);
  const [newVersionName, setNewVersionName] = useState('');
  const [newVersionDesc, setNewVersionDesc] = useState('');

  const handleCreateVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersionName.trim()) return;

    onCreateVersion({
      name: newVersionName,
      description: newVersionDesc,
      versionNumber: versions.length + 1,
      status: 'draft',
      isLocked: false,
    });

    setNewVersionName('');
    setNewVersionDesc('');
    setIsVersionModalOpen(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* 1. Bell Schedule Templates Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-600" />
              Bell Schedule Day Templates
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Reusable daily bell schedule structures for standard instruction, early dismissals, and exams.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {templates.map((tmpl) => (
            <div
              key={tmpl.id}
              className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between hover:border-emerald-300 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900">{tmpl.name}</h3>
                  {tmpl.isDefault && (
                    <Badge variant="emerald" size="xs">
                      Default Bell
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{tmpl.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> Periods Defined:
                  </span>
                  <span className="font-bold text-slate-900">{tmpl.periods.length} Slots</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Breaks / Lunch:</span>
                  <span className="font-bold text-slate-900">{tmpl.breaks.length} Slots</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Version Registry Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-blue-600" />
              Institutional Timetable Version Registry
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Draft, review, lock, and publish institutional master timetable iterations with full audit trail.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsVersionModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Draft Version
          </Button>
        </div>

        <div className="space-y-3">
          {versions.map((ver) => {
            const isActive = ver.status === 'active';
            const isDraft = ver.status === 'draft';
            return (
              <div
                key={ver.id}
                className={`p-5 rounded-2xl border transition-all ${
                  isActive
                    ? 'bg-emerald-50/40 border-emerald-300 shadow-xs'
                    : 'bg-white border-slate-200 shadow-xs'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">{ver.name}</span>
                      <span className="font-mono text-xs text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 font-bold">
                        v{ver.versionNumber}
                      </span>
                      <Badge
                        variant={isActive ? 'emerald' : isDraft ? 'amber' : 'slate'}
                        size="xs"
                        className="uppercase font-bold tracking-wider"
                      >
                        {ver.status}
                      </Badge>
                      {ver.isLocked && (
                        <Badge variant="slate" size="xs">
                          Locked
                        </Badge>
                      )}
                    </div>

                    <p className="text-xs text-slate-600">{ver.description}</p>

                    <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1 flex-wrap">
                      <span>Term: <strong className="text-slate-700">{ver.academicTerm}</strong></span>
                      {ver.publishedAt && (
                        <span>
                          Published on {new Date(ver.publishedAt).toLocaleDateString()} by {ver.publishedByName || 'Academic Lead'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isDraft && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => onPublishVersion(ver.id)}
                        leftIcon={<CheckCircle2 className="w-4 h-4" />}
                      >
                        Publish & Activate
                      </Button>
                    )}
                    {isActive && (
                      <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 bg-emerald-100/80 px-3 py-1.5 rounded-xl">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Currently Active Schedule
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal for new draft version */}
      {isVersionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="font-bold text-base text-slate-900">Create New Timetable Version</h3>
            <p className="text-xs text-slate-500">
              Initialize an isolated draft version for reviewing schedule and room allocations.
            </p>

            <form onSubmit={handleCreateVersion} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Version Title *</label>
                <input
                  type="text"
                  required
                  value={newVersionName}
                  onChange={(e) => setNewVersionName(e.target.value)}
                  placeholder="e.g. 2026-2027 Term 1 Schedule - Draft B"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description / Notes</label>
                <textarea
                  rows={3}
                  value={newVersionDesc}
                  onChange={(e) => setNewVersionDesc(e.target.value)}
                  placeholder="Describe proposed changes or schedule adjustments in this iteration..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-emerald-600 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsVersionModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={!newVersionName.trim()}>
                  Initialize Draft
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

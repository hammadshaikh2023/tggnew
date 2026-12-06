import React, { useState, useMemo } from 'react';
import {
  GitCompare,
  PlusCircle,
  MinusCircle,
  Edit3,
  Calendar,
  Clock,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { TimetableVersionDiff, TimetableVersionModel } from '../../types/timetable';
import { timetableService } from '../../services/timetable/timetableService';

interface VersionDiffModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseVersionId: string;
  targetVersionId: string;
  versions: TimetableVersionModel[];
}

export const VersionDiffModal: React.FC<VersionDiffModalProps> = ({
  isOpen,
  onClose,
  baseVersionId,
  targetVersionId,
  versions,
}) => {
  const [selectedBaseId, setSelectedBaseId] = useState<string>(baseVersionId);
  const [selectedTargetId, setSelectedTargetId] = useState<string>(targetVersionId);
  const [filterType, setFilterType] = useState<'all' | 'added' | 'removed' | 'modified'>('all');

  const diff: TimetableVersionDiff | null = useMemo(() => {
    if (!isOpen || !selectedBaseId || !selectedTargetId) return null;
    return timetableService.compareVersions(selectedBaseId, selectedTargetId);
  }, [isOpen, selectedBaseId, selectedTargetId]);

  const filteredItems = useMemo(() => {
    if (!diff) return [];
    if (filterType === 'all') return diff.diffItems;
    return diff.diffItems.filter((item) => item.type === filterType);
  }, [diff, filterType]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Timetable Version Diff & Audit Comparator"
      description="Inspect slot-by-slot modifications, additions, and removals between timetable iterations."
      size="xl"
    >
      <div className="space-y-5 pt-2">
        {/* Version Pickers Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Base Version (Prior / Active)
            </label>
            <select
              value={selectedBaseId}
              onChange={(e) => setSelectedBaseId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.status})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 hidden sm:block">
            <ArrowRight className="w-5 h-5 text-slate-400" />
          </div>

          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Target Version (Candidate / Draft)
            </label>
            <select
              value={selectedTargetId}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.status})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* KPI Counts Bar */}
        {diff && (
          <div className="grid grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="text-[11px] font-bold opacity-80 uppercase tracking-wider">
                Total Changes
              </div>
              <div className="text-xl font-black mt-0.5">{diff.totalChanges}</div>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('added')}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'added'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <div className="text-[11px] font-bold opacity-80 uppercase tracking-wider flex items-center gap-1">
                <PlusCircle className="w-3.5 h-3.5" /> Added
              </div>
              <div className="text-xl font-black mt-0.5">{diff.addedCount}</div>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('modified')}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'modified'
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-blue-50 border-blue-200 text-blue-900 hover:bg-blue-100'
              }`}
            >
              <div className="text-[11px] font-bold opacity-80 uppercase tracking-wider flex items-center gap-1">
                <Edit3 className="w-3.5 h-3.5" /> Modified
              </div>
              <div className="text-xl font-black mt-0.5">{diff.modifiedCount}</div>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('removed')}
              className={`p-3 rounded-xl border text-left transition-all ${
                filterType === 'removed'
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-rose-50 border-rose-200 text-rose-900 hover:bg-rose-100'
              }`}
            >
              <div className="text-[11px] font-bold opacity-80 uppercase tracking-wider flex items-center gap-1">
                <MinusCircle className="w-3.5 h-3.5" /> Removed
              </div>
              <div className="text-xl font-black mt-0.5">{diff.removedCount}</div>
            </button>
          </div>
        )}

        {/* Change Items List */}
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {filteredItems.length === 0 ? (
            <div className="text-center py-10 text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
              <GitCompare className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No Differences Detected</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Both versions contain identical schedule slot assignments.
              </p>
            </div>
          ) : (
            filteredItems.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl border bg-white flex items-start justify-between gap-3 shadow-2xs hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {item.type === 'added' && (
                      <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 block">
                        <PlusCircle className="w-4 h-4" />
                      </span>
                    )}
                    {item.type === 'modified' && (
                      <span className="p-1.5 rounded-lg bg-blue-100 text-blue-700 block">
                        <Edit3 className="w-4 h-4" />
                      </span>
                    )}
                    {item.type === 'removed' && (
                      <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700 block">
                        <MinusCircle className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-slate-900">
                        {item.className} — {item.sectionName}
                      </span>
                      <span className="text-xs font-bold text-slate-700">
                        ({item.subjectName})
                      </span>
                      <Badge
                        variant={
                          item.type === 'added'
                            ? 'emerald'
                            : item.type === 'modified'
                            ? 'blue'
                            : 'rose'
                        }
                        size="xs"
                      >
                        {item.type.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                      <span className="flex items-center gap-1 capitalize font-medium">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {item.dayOfWeek}
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {item.periodName}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 mt-1 font-semibold">
                      {item.changeDescription}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close Explorer
          </Button>
        </div>
      </div>
    </Modal>
  );
};

import React, { useState } from 'react';
import { X, AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';
import { TimetableConflictRecord } from '../../types/timetable';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface ResolveConflictModalProps {
  isOpen: boolean;
  onClose: () => void;
  conflict: TimetableConflictRecord | null;
  onResolve: (id: string, notes: string) => void;
  onWaive: (id: string, reason: string) => void;
}

export const ResolveConflictModal: React.FC<ResolveConflictModalProps> = ({
  isOpen,
  onClose,
  conflict,
  onResolve,
  onWaive,
}) => {
  const [actionType, setActionType] = useState<'resolve' | 'waive'>('resolve');
  const [notes, setNotes] = useState('');

  if (!isOpen || !conflict) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) return;

    if (actionType === 'resolve') {
      onResolve(conflict.id, notes);
    } else {
      onWaive(conflict.id, notes);
    }
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 my-8 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div
              className={`p-2 rounded-xl ${
                conflict.severity === 'error'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Address Timetable Conflict</h3>
              <p className="text-xs text-slate-500">Record remedial action or authorize policy waiver</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conflict Details Card */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <Badge
              variant={conflict.severity === 'error' ? 'rose' : 'amber'}
              size="xs"
              className="uppercase tracking-wider font-bold"
            >
              {conflict.severity}
            </Badge>
            <span className="font-mono text-[11px] text-slate-400">{conflict.conflictType}</span>
          </div>

          <p className="font-bold text-slate-900 text-sm">{conflict.message}</p>
          {conflict.details && <p className="text-slate-600">{conflict.details}</p>}

          <div className="pt-1 flex items-center gap-2 text-slate-500 text-[11px]">
            <span>Entity: <strong className="text-slate-700">{conflict.entityName || conflict.entityId}</strong></span>
            <span>•</span>
            <span>Type: <strong className="text-slate-700 uppercase">{conflict.entityType}</strong></span>
          </div>
        </div>

        {/* Action Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setActionType('resolve')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              actionType === 'resolve'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            Mark as Resolved
          </button>
          <button
            type="button"
            onClick={() => setActionType('waive')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              actionType === 'waive'
                ? 'bg-white text-amber-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Authorize Exception / Waiver
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {actionType === 'resolve'
                ? 'Resolution Notes & Action Taken *'
                : 'Administrative Waiver Justification *'}
            </label>
            <textarea
              required
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                actionType === 'resolve'
                  ? 'Describe the changes made to resolve this conflict (e.g. reallocated lab slot, updated period end time)...'
                  : 'Provide justification for authorizing this override (e.g. special approval granted by Principal)...'
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-emerald-600 resize-none font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={actionType === 'resolve' ? 'primary' : 'secondary'}
              size="sm"
              disabled={!notes.trim()}
            >
              {actionType === 'resolve' ? 'Confirm Resolution' : 'Grant Waiver'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

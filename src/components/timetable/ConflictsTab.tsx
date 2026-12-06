import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Info,
  Clock,
  User,
  Building,
} from 'lucide-react';
import { TimetableConflictRecord } from '../../types/timetable';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ResolveConflictModal } from './ResolveConflictModal';

interface ConflictsTabProps {
  conflicts: TimetableConflictRecord[];
  onResolveConflict: (id: string, notes: string) => void;
  onWaiveConflict: (id: string, reason: string) => void;
  onRunAudit: () => void;
}

export const ConflictsTab: React.FC<ConflictsTabProps> = ({
  conflicts,
  onResolveConflict,
  onWaiveConflict,
  onRunAudit,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('detected');
  const [selectedConflict, setSelectedConflict] = useState<TimetableConflictRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredConflicts = conflicts.filter((c) => {
    if (statusFilter === 'all') return true;
    return c.status === statusFilter;
  });

  const activeErrors = conflicts.filter((c) => c.status === 'detected' && c.severity === 'error').length;
  const activeWarnings = conflicts.filter((c) => c.status === 'detected' && c.severity === 'warning').length;
  const resolvedCount = conflicts.filter((c) => c.status === 'resolved' || c.status === 'waived').length;

  const handleOpenAction = (conflict: TimetableConflictRecord) => {
    setSelectedConflict(conflict);
    setIsModalOpen(true);
  };

  const getEntityIcon = (type: string) => {
    switch (type) {
      case 'teacher':
        return <User className="w-3.5 h-3.5 text-blue-500" />;
      case 'room':
        return <Building className="w-3.5 h-3.5 text-indigo-500" />;
      case 'period':
      case 'time':
        return <Clock className="w-3.5 h-3.5 text-emerald-500" />;
      default:
        return <Info className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            Timetable Conflict & Collision Resolution Center
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit room double bookings, period overlaps, inactive facility assignments, and policy rule breaches.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={onRunAudit} leftIcon={<Sparkles className="w-4 h-4" />}>
            Run Conflict Audit Scan
          </Button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 bg-rose-50/60 border border-rose-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-rose-800">Blocking Errors</span>
            <div className="text-xl font-black text-rose-950 mt-0.5">{activeErrors} Critical Clashes</div>
          </div>
          <AlertTriangle className="w-5 h-5 text-rose-600" />
        </div>

        <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-amber-800">Soft Warnings</span>
            <div className="text-xl font-black text-amber-950 mt-0.5">{activeWarnings} Advisory Warnings</div>
          </div>
          <ShieldAlert className="w-5 h-5 text-amber-600" />
        </div>

        <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-emerald-800">Resolved / Waived</span>
            <div className="text-xl font-black text-emerald-950 mt-0.5">{resolvedCount} Records</div>
          </div>
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { key: 'detected', label: `Active Issues (${activeErrors + activeWarnings})` },
          { key: 'resolved', label: 'Resolved' },
          { key: 'waived', label: 'Waived / Exceptions' },
          { key: 'all', label: `All Records (${conflicts.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              statusFilter === tab.key
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Conflicts List */}
      {filteredConflicts.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl shadow-xs space-y-2">
          <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto" />
          <h3 className="font-bold text-slate-800 text-sm">No Conflicts Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            All timetable periods, room capacities, and foundation boundaries pass institutional integrity checks.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredConflicts.map((c) => {
            const isDetected = c.status === 'detected';
            const isError = c.severity === 'error';

            return (
              <div
                key={c.id}
                className={`p-5 rounded-2xl border transition-all ${
                  isDetected
                    ? isError
                      ? 'bg-rose-50/40 border-rose-200 shadow-xs'
                      : 'bg-amber-50/40 border-amber-200 shadow-xs'
                    : 'bg-white border-slate-200 opacity-80'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={
                          c.status === 'resolved'
                            ? 'emerald'
                            : c.status === 'waived'
                            ? 'blue'
                            : isError
                            ? 'rose'
                            : 'amber'
                        }
                        size="xs"
                        className="uppercase font-bold tracking-wider"
                      >
                        {c.status === 'detected' ? c.severity : c.status}
                      </Badge>

                      <span className="font-mono text-[10px] text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {c.conflictType}
                      </span>

                      <div className="flex items-center gap-1 text-[11px] text-slate-600 font-semibold ml-1">
                        {getEntityIcon(c.entityType)}
                        <span>{c.entityName || c.entityId}</span>
                      </div>
                    </div>

                    <h4 className="font-bold text-sm text-slate-900">{c.message}</h4>
                    {c.details && <p className="text-xs text-slate-600">{c.details}</p>}

                    {/* Resolution metadata if present */}
                    {c.resolutionNotes && (
                      <div className="mt-2 p-2.5 bg-white rounded-xl border border-slate-200 text-xs text-slate-700">
                        <span className="font-bold text-slate-900">Audit Remediation Note: </span>
                        {c.resolutionNotes}
                        {c.resolvedByName && (
                          <span className="text-slate-400 text-[11px] block mt-0.5">
                            By {c.resolvedByName} on {new Date(c.resolvedAt || '').toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {isDetected && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleOpenAction(c)}
                        leftIcon={<CheckCircle className="w-4 h-4" />}
                      >
                        Resolve / Waive
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ResolveConflictModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        conflict={selectedConflict}
        onResolve={onResolveConflict}
        onWaive={onWaiveConflict}
      />
    </div>
  );
};

/**
 * The Great Garden School OS - Academic Year Closure & Historical Locking (Phase 7E)
 * Manages comprehensive end-of-year verification checklist, status transitions,
 * immutable historical locking, and audited lock overrides.
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Lock,
  Unlock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  RotateCcw,
  Calendar,
  Layers,
  Sparkles,
  HelpCircle,
  Clock,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { UserSession } from '../../types/auth';
import { AcademicYearClosureSummary, LockOverrideAuditRecord } from '../../types/promotion';
import { academicYearService } from '../../services/academic/academicYearService';

interface AcademicYearClosureTabProps {
  session: UserSession;
}

export const AcademicYearClosureTab: React.FC<AcademicYearClosureTabProps> = ({ session }) => {
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);

  const [selectedYearId, setSelectedYearId] = useState<string>(currentYear?.id || 'ay_2026_2027');
  const [refreshKey, setRefreshKey] = useState(0);

  // Closure modal
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [closureNotes, setClosureNotes] = useState('');
  const [isClosing, setIsClosing] = useState(false);

  // Lock override modal
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideTargetEntity, setOverrideTargetEntity] = useState('enrollment');
  const [overrideTargetEntityId, setOverrideTargetEntityId] = useState('');
  const [overrideActionText, setOverrideActionText] = useState('');
  const [isOverriding, setIsOverriding] = useState(false);

  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const closureSummary: AcademicYearClosureSummary = useMemo(() => {
    try {
      return academicYearService.getClosureSummary(
        session.organizationId || 'org_the_great_garden',
        selectedYearId,
        session
      );
    } catch {
      return {
        academicYearId: selectedYearId,
        academicYearName: 'Academic Year',
        status: 'active',
        isLocked: false,
        checklist: [],
        canBeClosed: false,
        blockers: [],
      };
    }
  }, [selectedYearId, refreshKey, session]);

  const lockOverrides = useMemo(() => {
    return academicYearService.getLockOverrideAudits(selectedYearId);
  }, [selectedYearId, refreshKey]);

  const handleExecuteCloseYear = () => {
    setIsClosing(true);
    setTimeout(() => {
      const res = academicYearService.changeStatus(
        session.organizationId || 'org_the_great_garden',
        selectedYearId,
        'closed',
        session
      );
      setIsClosing(false);
      setIsCloseModalOpen(false);

      if (res.success) {
        setBanner({
          type: 'success',
          text: `Academic Year "${closureSummary.academicYearName}" has been successfully closed and sealed against modifications.`,
        });
        setRefreshKey((k) => k + 1);
      } else {
        setBanner({ type: 'error', text: res.error || 'Failed to close academic year.' });
      }
    }, 500);
  };

  const handleExecuteLockOverride = () => {
    if (!overrideReason.trim()) {
      alert('A valid reason is required for administrative lock override.');
      return;
    }

    setIsOverriding(true);
    setTimeout(() => {
      const res = academicYearService.overrideAcademicLock(
        selectedYearId,
        overrideReason,
        overrideTargetEntity,
        overrideTargetEntityId || 'general',
        overrideActionText || 'Administrative Historical Update',
        session
      );
      setIsOverriding(false);
      setIsOverrideModalOpen(false);

      if (res.success) {
        setBanner({
          type: 'success',
          text: 'Lock override authorization recorded and logged in system audit trail.',
        });
        setOverrideReason('');
        setOverrideTargetEntityId('');
        setOverrideActionText('');
        setRefreshKey((k) => k + 1);
      } else {
        setBanner({ type: 'error', text: res.error || 'Failed to authorize lock override.' });
      }
    }, 450);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Lock className="w-5 h-5 text-emerald-600" />
            Academic Year Closure & Historical Record Locking
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify comprehensive institutional checklists, finalize annual sessions, and enforce historical audit locks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={selectedYearId}
            onChange={(e) => setSelectedYearId(e.target.value)}
            className="text-xs h-9 w-52 font-bold"
          >
            {academicYears.map((ay) => (
              <option key={ay.id} value={ay.id}>
                {ay.name} ({ay.status.toUpperCase()})
              </option>
            ))}
          </Select>
        </div>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {banner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600" />
            )}
            <span>{banner.text}</span>
          </div>
          <button onClick={() => setBanner(null)} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>
      )}

      {/* Closure Status Banner */}
      <div className={`p-6 rounded-2xl border ${closureSummary.isLocked ? 'bg-slate-900 text-white border-slate-800' : 'bg-emerald-900 text-white border-emerald-800'}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge
                variant={closureSummary.isLocked ? 'default' : 'emerald'}
                className="uppercase text-[10px] font-extrabold"
              >
                {closureSummary.status} {closureSummary.isLocked ? '• LOCKED & SEALED' : '• IN PROGRESS'}
              </Badge>
              <span className="text-xs text-slate-300">Target Session: {closureSummary.academicYearName}</span>
            </div>
            <h3 className="text-xl font-bold">
              {closureSummary.isLocked
                ? 'Historical Academic Records Locked'
                : 'Annual Session Active — Ready for End-of-Year Verification'}
            </h3>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              {closureSummary.isLocked
                ? 'This academic year is formally sealed. All past student enrollments, marks, and teacher assignments are immutable. Any post-closure edits require administrative authorization with mandatory audit logging.'
                : 'Review the institutional checklist below. Once all critical milestones are cleared, finalize annual closure to seal historical ledgers.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!closureSummary.isLocked ? (
              <Button
                onClick={() => setIsCloseModalOpen(true)}
                disabled={!closureSummary.canBeClosed}
                className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs h-10 px-5 shadow-sm"
              >
                <Lock className="w-4 h-4 mr-1.5" />
                Finalize & Seal Academic Year
              </Button>
            ) : (
              <Button
                onClick={() => setIsOverrideModalOpen(true)}
                variant="outline"
                className="bg-white/10 hover:bg-white/20 border-white/20 text-white font-bold text-xs h-10 px-4"
              >
                <Unlock className="w-4 h-4 mr-1.5" />
                Administrative Lock Override
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Verification Checklist */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardHeader className="pb-3 border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
            End-of-Year Verification Checklist
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            System validations required prior to locking academic session history.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 divide-y divide-slate-100">
          {closureSummary.checklist.map((item) => (
            <div key={item.id} className="py-3 flex items-start justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-slate-900">{item.title}</p>
                  <span className="text-[10px] uppercase font-bold text-slate-400">({item.category})</span>
                </div>
                <p className="text-slate-500">{item.description}</p>
                {item.warningMessage && (
                  <p className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {item.warningMessage}
                  </p>
                )}
              </div>

              <div className="shrink-0">
                {item.status === 'passed' && (
                  <Badge variant="emerald" className="uppercase text-[10px] font-extrabold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Passed
                  </Badge>
                )}
                {item.status === 'warning' && (
                  <Badge variant="amber" className="uppercase text-[10px] font-extrabold flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Review
                  </Badge>
                )}
                {item.status === 'future_phase' && (
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-[10px] font-bold border border-blue-200">
                    Future Phase Module
                  </span>
                )}
                {item.status === 'failed' && (
                  <Badge variant="default" className="uppercase text-[10px] font-extrabold bg-red-100 text-red-800">
                    Blocker
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Lock Override Audit Trail */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-slate-500" />
            Administrative Lock Override Incident Trail ({lockOverrides.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-3 divide-y divide-slate-100">
          {lockOverrides.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No lock override actions recorded for this academic session.</p>
          ) : (
            lockOverrides.map((ovr) => (
              <div key={ovr.id} className="py-3 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-900">
                    Authorized by: {ovr.authorizedByUserName} <span className="text-slate-400">({ovr.authorizedByUserRole})</span>
                  </p>
                  <span className="font-mono text-[11px] text-slate-400">
                    {new Date(ovr.timestamp).toLocaleDateString()} {new Date(ovr.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-slate-700 font-semibold">
                  Reason: &ldquo;{ovr.reason}&rdquo;
                </p>
                <p className="text-[11px] text-slate-500">
                  Target Entity: <strong>{ovr.targetEntity}</strong> • ID: <code>{ovr.targetEntityId}</code> • Actions: {ovr.actionsPerformed}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Close Academic Year Confirmation Modal */}
      {isCloseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-slate-950 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Lock className="w-6 h-6 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold">Seal & Close Academic Year</h3>
                  <p className="text-xs text-slate-300">
                    Target: <strong>{closureSummary.academicYearName}</strong>
                  </p>
                </div>
              </div>
              <button onClick={() => setIsCloseModalOpen(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Irreversible Historical Locking Notice:
                </p>
                <p className="text-[11px] leading-relaxed">
                  Finalizing closure will permanently seal all student enrollments, rosters, marks, and teacher assignments for this session into read-only historical archives.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Closure Sign-off Notes (Optional)
                </label>
                <textarea
                  value={closureNotes}
                  onChange={(e) => setClosureNotes(e.target.value)}
                  placeholder="e.g. All terms completed and annual cohort promotions verified..."
                  rows={3}
                  className="w-full text-xs rounded-lg border border-slate-200 p-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCloseModalOpen(false)}
                className="text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={isClosing}
                onClick={handleExecuteCloseYear}
                className="bg-slate-900 hover:bg-black text-white text-xs font-bold px-4"
              >
                <Lock className="w-4 h-4 mr-1.5" />
                {isClosing ? 'Closing Session...' : 'Confirm Closure & Lock Records'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Administrative Lock Override Modal */}
      {isOverrideModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-red-950 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-6 h-6 text-red-400" />
                <div>
                  <h3 className="text-base font-bold">Authorized Historical Lock Override</h3>
                  <p className="text-xs text-red-300">
                    Session: <strong>{closureSummary.academicYearName}</strong>
                  </p>
                </div>
              </div>
              <button onClick={() => setIsOverrideModalOpen(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-red-900 text-[11px] leading-relaxed">
                <strong>Audited Action:</strong> You are authorizing an administrative override on a sealed historical session. All changes will be logged in the immutable security audit trail with your identity and mandatory justification.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Target Entity Category
                </label>
                <Select
                  value={overrideTargetEntity}
                  onChange={(e) => setOverrideTargetEntity(e.target.value)}
                  className="w-full text-xs font-bold"
                >
                  <option value="enrollment">Student Enrollment Record</option>
                  <option value="promotion">Promotion / Repeat Record</option>
                  <option value="graduation">Graduation Conferral Certificate</option>
                  <option value="term">Academic Term</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Target Entity ID (Optional)
                </label>
                <Input
                  value={overrideTargetEntityId}
                  onChange={(e) => setOverrideTargetEntityId(e.target.value)}
                  placeholder="e.g. enr_hist_2025_003"
                  className="text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Actions to Perform
                </label>
                <Input
                  value={overrideActionText}
                  onChange={(e) => setOverrideActionText(e.target.value)}
                  placeholder="e.g. Corrected typo in student transfer certificate notes"
                  className="text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mandatory Override Justification <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="State the institutional or legal requirement necessitating this override..."
                  rows={3}
                  className="w-full text-xs rounded-lg border border-slate-200 p-2.5 focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsOverrideModalOpen(false)}
                className="text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={isOverriding || !overrideReason.trim()}
                onClick={handleExecuteLockOverride}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4"
              >
                <Unlock className="w-4 h-4 mr-1.5" />
                {isOverriding ? 'Recording...' : 'Authorize Lock Override'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

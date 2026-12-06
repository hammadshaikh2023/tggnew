import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Lock,
  ArrowUpRight,
  Info,
  Calendar,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  TimetableVersionModel,
  TimetableValidationReport,
  PublishTimetableVersionPayload,
} from '../../types/timetable';
import { timetableService } from '../../services/timetable/timetableService';

interface PublishVersionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublish: (payload: PublishTimetableVersionPayload) => void;
  version: TimetableVersionModel;
  activeVersion?: TimetableVersionModel;
}

export const PublishVersionModal: React.FC<PublishVersionModalProps> = ({
  isOpen,
  onClose,
  onPublish,
  version,
  activeVersion,
}) => {
  const [publishNotes, setPublishNotes] = useState<string>(
    `Official instructional release of ${version.name}.`
  );
  const [effectiveFrom, setEffectiveFrom] = useState<string>(
    version.effectiveFrom || '2026-09-01'
  );
  const [effectiveTo, setEffectiveTo] = useState<string>(
    version.effectiveTo || '2027-06-30'
  );

  const report: TimetableValidationReport = useMemo(() => {
    if (!isOpen) {
      return {
        versionId: version.id,
        canPublish: false,
        scannedAt: new Date().toISOString(),
        totalSlotsScanned: 0,
        totalErrors: 0,
        totalWarnings: 0,
        totalInfo: 0,
        errors: [],
        warnings: [],
        info: [],
      };
    }
    return timetableService.validateTimetableVersion(version.id);
  }, [isOpen, version.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!report.canPublish) return;

    onPublish({
      versionId: version.id,
      publishNotes,
      effectiveFrom,
      effectiveTo,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Publish Master Timetable Version"
      description="Validate institutional scheduling integrity and activate this timetable version across all student and teacher portals."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6 pt-2">
        {/* Gate Status Card */}
        <div
          className={`p-5 rounded-2xl border flex items-start gap-4 ${
            report.canPublish
              ? 'bg-emerald-50/80 border-emerald-200'
              : 'bg-rose-50/80 border-rose-200'
          }`}
        >
          <div
            className={`p-3 rounded-2xl ${
              report.canPublish
                ? 'bg-emerald-600 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            {report.canPublish ? (
              <ShieldCheck className="w-6 h-6" />
            ) : (
              <ShieldAlert className="w-6 h-6" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3
                className={`text-sm font-black tracking-tight ${
                  report.canPublish ? 'text-emerald-950' : 'text-rose-950'
                }`}
              >
                {report.canPublish
                  ? 'All Integrity Gate Checks Passed'
                  : 'Institutional Integrity Gate Blocked'}
              </h3>
              <Badge variant={report.canPublish ? 'emerald' : 'rose'} size="sm">
                {report.canPublish ? 'Eligible for Production' : 'Blocking Issues Found'}
              </Badge>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Scanned {report.totalSlotsScanned} instructional schedule slots. Found{' '}
              <strong className="text-rose-600 font-bold">{report.totalErrors}</strong>{' '}
              blocking error(s) and{' '}
              <strong className="text-amber-600 font-bold">{report.totalWarnings}</strong>{' '}
              policy warning(s).
            </p>
          </div>
        </div>

        {/* Blocking Errors List if any */}
        {report.totalErrors > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-rose-900 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Blocking Errors ({report.totalErrors}) — Must Be Resolved Before Publishing
            </h4>
            <div className="max-h-48 overflow-y-auto space-y-2 border border-rose-200 rounded-2xl p-3 bg-white">
              {report.errors.map((err, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-rose-50 text-xs text-rose-900 flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">{err.message}</span>
                    <p className="text-[11px] text-rose-700 mt-0.5">{err.details}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Policy Warnings List if any */}
        {report.totalWarnings > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-4 h-4 text-amber-600" />
              Non-Blocking Advisory Warnings ({report.totalWarnings})
            </h4>
            <div className="max-h-36 overflow-y-auto space-y-2 border border-amber-200 rounded-2xl p-3 bg-white">
              {report.warnings.map((warn, i) => (
                <div
                  key={i}
                  className="p-2 rounded-xl bg-amber-50 text-xs text-amber-900 flex items-start gap-2"
                >
                  <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium">{warn.message}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Version Publishing Metadata */}
        <div className="space-y-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Effective From Date
              </label>
              <input
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Effective Until Date
              </label>
              <input
                type="date"
                value={effectiveTo}
                onChange={(e) => setEffectiveTo(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Publish Release Notes & Audit Changelog
            </label>
            <textarea
              rows={3}
              value={publishNotes}
              onChange={(e) => setPublishNotes(e.target.value)}
              placeholder="e.g. Approved by Academic Board for Fall 2026. Added laboratory double periods..."
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-emerald-600"
              required
            />
          </div>

          {activeVersion && (
            <div className="p-3 bg-slate-100 rounded-xl text-xs text-slate-600 flex items-center justify-between">
              <span>
                Current Active Version: <strong>{activeVersion.name}</strong>
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                Will be archived automatically
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            disabled={!report.canPublish}
            leftIcon={<Lock className="w-4 h-4" />}
          >
            Activate Master Schedule
          </Button>
        </div>
      </form>
    </Modal>
  );
};

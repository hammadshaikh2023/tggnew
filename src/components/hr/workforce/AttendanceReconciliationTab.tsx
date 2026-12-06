import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Search,
} from 'lucide-react';
import { AttendanceReconciliationItem } from '../../../types/workforceOperations';
import { UserSession } from '../../../types/auth';
import { workforceAttendanceService } from '../../../services/hr/workforceAttendanceService';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface AttendanceReconciliationTabProps {
  session: UserSession | null;
}

export const AttendanceReconciliationTab: React.FC<AttendanceReconciliationTabProps> = ({ session }) => {
  const [items, setItems] = useState<AttendanceReconciliationItem[]>([]);
  const [showResolved, setShowResolved] = useState(false);
  const [auditDate, setAuditDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');

  // Resolution modal
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [targetItem, setTargetItem] = useState<AttendanceReconciliationItem | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const loadData = () => {
    setItems(workforceAttendanceService.getReconciliationItems(showResolved));
  };

  useEffect(() => {
    loadData();
    const unsub = workforceAttendanceService.subscribe(() => {
      loadData();
    });
    return () => unsub();
  }, [showResolved]);

  const handleRunAudit = () => {
    workforceAttendanceService.runReconciliationAudit(
      auditDate,
      session?.campusId || 'campus_tgg_main',
      session?.organizationId || 'org_the_great_garden'
    );
    loadData();
  };

  const handleOpenResolve = (item: AttendanceReconciliationItem) => {
    setTargetItem(item);
    setResolutionNotes(item.proposedResolution || 'Regularised with administrative approval.');
    setIsResolveModalOpen(true);
  };

  const handleConfirmResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetItem) return;
    try {
      workforceAttendanceService.resolveReconciliationItem(targetItem.id, resolutionNotes, session);
      setIsResolveModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to resolve reconciliation item');
    }
  };

  const filteredItems = items.filter((item) => {
    return (
      searchQuery === '' ||
      item.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.issueType.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const getSeverityBadge = (severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW') => {
    switch (severity) {
      case 'CRITICAL':
        return (
          <Badge variant="rose" size="xs" dot>
            CRITICAL
          </Badge>
        );
      case 'HIGH':
        return (
          <Badge variant="rose" size="xs" dot>
            HIGH SEVERITY
          </Badge>
        );
      case 'MEDIUM':
        return (
          <Badge variant="amber" size="xs" dot>
            MEDIUM
          </Badge>
        );
      case 'LOW':
      default:
        return <Badge variant="slate" size="xs">LOW</Badge>;
    }
  };

  const getIssueLabel = (type: string) => {
    switch (type) {
      case 'LEAVE_WITH_CHECKIN':
        return 'Check-in on Approved Leave';
      case 'UNEXCUSED_ABSENCE':
        return 'Unexcused Absence (No Leave)';
      case 'MISSING_CHECKOUT':
        return 'Missing Check-Out Stamp';
      case 'OVERTIME_EXCEED':
        return 'Excess Overtime';
      case 'HOLIDAY_ATTENDANCE':
        return 'Unscheduled Holiday Check-in';
      default:
        return type.replace(/_/g, ' ');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Attendance & Leave Reconciliation Exceptions
            </h2>
            <Badge variant="rose" size="sm">
              {items.filter((i) => !i.isResolved).length} Unresolved
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated compliance engine detecting unexcused absences, check-ins during approved leaves, and missing checkout timestamps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={auditDate}
              onChange={(e) => setAuditDate(e.target.value)}
              className="text-xs font-semibold bg-transparent border-0 p-0 text-slate-800 cursor-pointer"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRunAudit}
            leftIcon={<RefreshCw className="w-3.5 h-3.5 text-emerald-600" />}
          >
            Run Audit for Date
          </Button>

          <Button
            variant={showResolved ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setShowResolved(!showResolved)}
          >
            {showResolved ? 'Viewing Resolved' : 'View Resolved Archive'}
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
        <input
          type="text"
          placeholder="Search by staff, code, or anomaly type..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
        />
      </div>

      {/* Exception List */}
      <div className="space-y-3">
        {filteredItems.length === 0 ? (
          <Card className="p-12 text-center border-slate-200">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">
              No Operational Discrepancies Found
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              All employee attendance records, shift schedules, and approved leave vouchers are in complete reconciliation for the selected scope.
            </p>
          </Card>
        ) : (
          filteredItems.map((item) => (
            <Card
              key={item.id}
              className={`p-4 border-l-4 transition-all ${
                item.isResolved
                  ? 'border-l-slate-300 bg-slate-50/50'
                  : item.severity === 'HIGH' || item.severity === 'CRITICAL'
                  ? 'border-l-rose-500 bg-white'
                  : 'border-l-amber-500 bg-white'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">
                      {item.employeeName} ({item.employeeCode})
                    </span>
                    <span className="text-[11px] text-slate-400">• {item.departmentName}</span>
                    <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                      {item.date}
                    </span>
                    {getSeverityBadge(item.severity)}
                    <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                      {getIssueLabel(item.issueType)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed font-medium">
                    {item.description}
                  </p>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      <strong className="text-slate-700">Proposed Action:</strong> {item.proposedResolution}
                    </span>
                  </div>

                  {item.isResolved && (
                    <p className="text-[10px] text-slate-400">
                      Resolved on {item.resolvedAt?.split('T')[0]} by {item.resolvedBy}
                    </p>
                  )}
                </div>

                {!item.isResolved && (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => handleOpenResolve(item)}
                    className="self-start text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                  >
                    Resolve Anomaly
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Resolve Modal */}
      {isResolveModalOpen && targetItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-base font-bold text-slate-900">
              Resolve Attendance Discrepancy
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {targetItem.employeeName} • {targetItem.date} ({getIssueLabel(targetItem.issueType)})
            </p>

            <form onSubmit={handleConfirmResolve} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resolution Remarks & Documentation
                </label>
                <textarea
                  rows={3}
                  required
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsResolveModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Mark as Resolved
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

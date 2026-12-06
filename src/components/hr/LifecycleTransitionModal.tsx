import React, { useState } from 'react';
import { X, Clock, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import { Employee, EmployeeLifecycleStatus } from '../../types/employee';
import { UserSession } from '../../types/auth';
import { employeeService } from '../../services/hr/employeeService';
import { Button } from '../ui/Button';

interface LifecycleTransitionModalProps {
  employee: Employee | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updated: Employee) => void;
  session: UserSession | null;
}

const LIFECYCLE_OPTIONS: { status: EmployeeLifecycleStatus; label: string; desc: string }[] = [
  { status: 'ACTIVE', label: 'Active', desc: 'In good standing, performing regular duties and campus assignments.' },
  { status: 'PROBATION', label: 'Probationary Period', desc: 'Initial evaluation term (typically 90 days) prior to formal confirmation.' },
  { status: 'ON_LEAVE', label: 'On Approved Leave', desc: 'Sabbatical, medical, parental, or authorized leave of absence.' },
  { status: 'NOTICE_PERIOD', label: 'Notice Period', desc: 'Serving contractual resignation or transition period.' },
  { status: 'OFFBOARDING', label: 'Offboarding Active', desc: 'Active clearance of departmental assets, key return, and exit checklist.' },
  { status: 'RESIGNED', label: 'Resigned', desc: 'Separated from institution following voluntary resignation.' },
  { status: 'RETIRED', label: 'Retired', desc: 'Honorably retired from full-time service with emeritus privileges.' },
  { status: 'TERMINATED', label: 'Terminated', desc: 'Employment contract terminated by institutional action.' },
];

export const LifecycleTransitionModal: React.FC<LifecycleTransitionModalProps> = ({
  employee,
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  if (!isOpen || !employee) return null;

  const [targetStatus, setTargetStatus] = useState<EmployeeLifecycleStatus>(employee.employmentStatus);
  const [effectiveDate, setEffectiveDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetStatus === employee.employmentStatus) {
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = employeeService.updateLifecycleStatus(
        employee.id,
        targetStatus,
        reason.trim(),
        effectiveDate,
        session
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to update employee status');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Employment Lifecycle Transition</h3>
              <p className="text-xs text-slate-500">
                Update status for <span className="font-semibold text-slate-800">{employee.fullName}</span> ({employee.employeeCode})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Current vs Target status */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Current Status</span>
              <span className="font-bold text-slate-800">{employee.employmentStatus.replace('_', ' ')}</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Proposed Status</span>
              <span className="font-bold text-indigo-600">{targetStatus.replace('_', ' ')}</span>
            </div>
          </div>

          {/* Select target status */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select New Employment Lifecycle State
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {LIFECYCLE_OPTIONS.map((opt) => {
                const isSelected = targetStatus === opt.status;
                const isCurrent = employee.employmentStatus === opt.status;
                return (
                  <label
                    key={opt.status}
                    className={`block p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/50'
                        : isCurrent
                        ? 'border-slate-300 bg-slate-50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="targetStatus"
                        value={opt.status}
                        checked={isSelected}
                        onChange={() => setTargetStatus(opt.status)}
                        className="text-indigo-600"
                      />
                      <span className="font-bold text-slate-900">{opt.label}</span>
                      {isCurrent && (
                        <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-sm font-semibold">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 pl-5">{opt.desc}</p>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Effective Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Effective Date</label>
            <input
              type="date"
              required
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white"
            />
          </div>

          {/* Reason / Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Transition Reason / Documentation Notes
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Successfully passed 90-day probationary review with department chair recommendation..."
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Required for institutional HR compliance and immutable audit logging.
            </p>
          </div>

          {/* Confirmation Notice */}
          {(targetStatus === 'OFFBOARDING' || targetStatus === 'RESIGNED' || targetStatus === 'TERMINATED') && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Important Notice</p>
                <p className="text-[11px] mt-0.5">
                  Transitioning to {targetStatus.replace('_', ' ')} will automatically initialize offboarding clearance workflows and schedule account de-provisioning.
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Recording...' : 'Confirm Transition'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

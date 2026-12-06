import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  DollarSign,
  Bus,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  FileCheck,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  ExitClearanceRecord,
  ClearanceDepartment,
  ClearanceStatus,
} from '../../types/studentOfficialRecords';
import { studentClearanceService } from '../../services/students/studentClearanceService';
import { authService } from '../../services/auth/authService';

interface ClearanceMatrixModalProps {
  isOpen: boolean;
  onClose: () => void;
  clearance: ExitClearanceRecord | null;
  onUpdated?: () => void;
}

export const ClearanceMatrixModal: React.FC<ClearanceMatrixModalProps> = ({
  isOpen,
  onClose,
  clearance,
  onUpdated,
}) => {
  const [activeDept, setActiveDept] = useState<ClearanceDepartment>('finance');
  const [remarks, setRemarks] = useState('');
  const [waiverReason, setWaiverReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!clearance) return null;

  const currentItem = clearance.departments[activeDept];

  const handleUpdateStatus = (newStatus: ClearanceStatus) => {
    setIsProcessing(true);
    const session = authService.getSession();

    try {
      studentClearanceService.updateDepartmentClearance(
        clearance.id,
        activeDept,
        newStatus,
        {
          remarks: remarks || undefined,
          waiverReason: newStatus === 'waived' ? (waiverReason || 'Administrative clearance waiver') : undefined,
        },
        session
      );

      setRemarks('');
      setWaiverReason('');
      setIsProcessing(false);
      onUpdated?.();
    } catch (e) {
      console.error(e);
      setIsProcessing(false);
    }
  };

  const getDeptIcon = (dept: ClearanceDepartment) => {
    switch (dept) {
      case 'finance':
        return <DollarSign className="w-4 h-4" />;
      case 'transport':
        return <Bus className="w-4 h-4" />;
      case 'library':
        return <BookOpen className="w-4 h-4" />;
      case 'academic':
        return <GraduationCap className="w-4 h-4" />;
      case 'administration':
        return <FileCheck className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: ClearanceStatus) => {
    switch (status) {
      case 'cleared':
        return <Badge variant="emerald" size="xs">CLEARED</Badge>;
      case 'waived':
        return <Badge variant="purple" size="xs">WAIVED</Badge>;
      case 'blocked':
        return <Badge variant="rose" size="xs">BLOCKED</Badge>;
      case 'pending':
        return <Badge variant="amber" size="xs">PENDING</Badge>;
    }
  };

  const departmentsList: ClearanceDepartment[] = [
    'finance',
    'transport',
    'library',
    'academic',
    'administration',
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Departure Clearance Matrix: ${clearance.studentName}`}
      description="Multi-department operational checklist ensuring complete reconciliation before student exit."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-xs text-slate-500 font-mono">
            Overall Matrix Status:{' '}
            <strong
              className={`uppercase ${
                clearance.overallStatus === 'cleared'
                  ? 'text-emerald-700'
                  : clearance.overallStatus === 'blocked'
                  ? 'text-rose-700'
                  : 'text-amber-700'
              }`}
            >
              {clearance.overallStatus}
            </strong>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Department Nav Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {departmentsList.map((d) => {
            const item = clearance.departments[d];
            const isSelected = activeDept === d;
            return (
              <button
                key={d}
                onClick={() => {
                  setActiveDept(d);
                  setRemarks('');
                  setWaiverReason('');
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50 shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="text-slate-700">{getDeptIcon(d)}</div>
                  {getStatusBadge(item.status)}
                </div>
                <span className="font-bold text-slate-800 capitalize text-[11px] truncate">
                  {d}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Department Detail Pane */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h4 className="font-bold text-sm text-slate-900 capitalize flex items-center gap-2">
                {getDeptIcon(activeDept)}
                {activeDept} Department Exit Review
              </h4>
              <p className="text-[11px] text-slate-500">
                Audited By: {currentItem.checkedByName || 'Pending Review'} {currentItem.checkedAt ? `(${currentItem.checkedAt.split('T')[0]})` : ''}
              </p>
            </div>
            <div>{getStatusBadge(currentItem.status)}</div>
          </div>

          {/* Pending items or blocker reasons */}
          {currentItem.itemsPending && currentItem.itemsPending.length > 0 && (
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg space-y-1.5">
              <span className="font-bold text-amber-900 block text-[11px]">
                Pending Actions / Outstanding Blockers:
              </span>
              <ul className="list-disc pl-4 space-y-0.5 text-amber-800 text-[11px]">
                {currentItem.itemsPending.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>
          )}

          {currentItem.remarks && (
            <div className="text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-800">Officer Notes: </span>
              {currentItem.remarks}
            </div>
          )}

          {currentItem.waiverReason && (
            <div className="text-[11px] text-purple-700 bg-purple-50 p-2.5 rounded-lg border border-purple-200">
              <span className="font-bold">Administrative Waiver: </span>
              {currentItem.waiverReason}
            </div>
          )}

          {/* Officer Action Form */}
          <div className="pt-2 border-t border-slate-200 space-y-3">
            <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
              Department Clearance Officer Sign-Off
            </span>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Clearance Remarks & Evidence
              </label>
              <textarea
                rows={2}
                placeholder="Enter verification notes (e.g. Textbooks accounted for, seat surrendered)..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Waiver Justification (Required only if granting Administrative Waiver)
              </label>
              <input
                type="text"
                placeholder="e.g. Principal approved book fee waiver under hardship provision"
                value={waiverReason}
                onChange={(e) => setWaiverReason(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs outline-none focus:border-slate-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleUpdateStatus('cleared')}
                disabled={isProcessing}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
              >
                Sign Off & Mark Cleared
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUpdateStatus('waived')}
                disabled={isProcessing}
                leftIcon={<ShieldCheck className="w-4 h-4 text-purple-600" />}
              >
                Grant Administrative Waiver
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUpdateStatus('blocked')}
                disabled={isProcessing}
                leftIcon={<XCircle className="w-4 h-4 text-rose-600" />}
              >
                Flag Blocker
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

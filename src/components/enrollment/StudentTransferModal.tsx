import React, { useState, useMemo } from 'react';
import {
  X,
  ArrowRightLeft,
  GraduationCap,
  Building2,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { classSectionService } from '../../services/academic/classSectionService';
import { authService } from '../../services/auth/authService';
import { StudentEnrollmentRecord, TransferType } from '../../types/enrollment';

interface StudentTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  enrollment: StudentEnrollmentRecord | null;
}

export const StudentTransferModal: React.FC<StudentTransferModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  enrollment,
}) => {
  const session = authService.getSession();
  const classes = useMemo(() => classSectionService.getClasses(session), [session]);
  const sections = useMemo(() => classSectionService.getSections(session), [session]);

  const [transferType, setTransferType] = useState<TransferType>('section_transfer');
  const [targetCampusId, setTargetCampusId] = useState<string>(enrollment?.campusId || 'campus_tgg_main');
  const [targetClassId, setTargetClassId] = useState<string>(enrollment?.classId || 'cls_g10');
  const [targetSectionId, setSectionId] = useState<string>('');
  const [targetRollNumber, setTargetRollNumber] = useState('');
  const [autoRoll, setAutoRoll] = useState(true);
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Available sections for target class & year
  const availableTargetSections = useMemo(() => {
    if (!enrollment) return [];
    return sections.filter(
      (s) =>
        s.classId === targetClassId &&
        s.academicYearId === enrollment.academicYearId &&
        s.id !== enrollment.sectionId
    );
  }, [sections, targetClassId, enrollment]);

  const selectedTargetSection = useMemo(() => {
    return sections.find((s) => s.id === targetSectionId) || null;
  }, [sections, targetSectionId]);

  if (!isOpen || !enrollment) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!targetSectionId) {
      setErrorMsg('Please select the destination section for transfer.');
      return;
    }

    if (!reason.trim()) {
      setErrorMsg('Please state a reason for this student transfer.');
      return;
    }

    try {
      studentEnrollmentService.transferStudent(
        {
          enrollmentId: enrollment.id,
          targetCampusId,
          targetClassId,
          targetSectionId,
          targetRollNumber: autoRoll ? undefined : targetRollNumber,
          effectiveDate,
          transferType,
          reason,
          notes,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to complete transfer.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Student Transfer & Reallocation</h2>
              <p className="text-xs text-slate-400">Section, Class & Campus Transfers with Immutable Trail</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Current Placement Context Card */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={enrollment.studentAvatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                alt={enrollment.studentName}
                className="w-11 h-11 rounded-xl object-cover border border-slate-200"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">{enrollment.studentName}</p>
                <p className="text-xs text-slate-500 font-mono">
                  Adm: {enrollment.admissionNumber} • Current Roll: {enrollment.rollNumber}
                </p>
              </div>
            </div>

            <div className="text-right">
              <Badge variant="blue" size="xs">
                {enrollment.className}
              </Badge>
              <p className="text-[11px] text-slate-600 font-medium mt-0.5">{enrollment.sectionName}</p>
            </div>
          </div>

          {/* Transfer Type Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Transfer Category</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTransferType('section_transfer');
                  setTargetClassId(enrollment.classId);
                }}
                className={`p-3 rounded-2xl border text-left transition ${
                  transferType === 'section_transfer'
                    ? 'border-purple-600 bg-purple-50/60 ring-2 ring-purple-600/20 text-purple-950 font-bold'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700 text-xs'
                }`}
              >
                <div className="font-bold text-xs">Section Transfer</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Change section within same grade</div>
              </button>

              <button
                type="button"
                onClick={() => setTransferType('class_transfer')}
                className={`p-3 rounded-2xl border text-left transition ${
                  transferType === 'class_transfer'
                    ? 'border-purple-600 bg-purple-50/60 ring-2 ring-purple-600/20 text-purple-950 font-bold'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700 text-xs'
                }`}
              >
                <div className="font-bold text-xs">Class Transfer</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Grade / Academic Level shift</div>
              </button>

              <button
                type="button"
                onClick={() => setTransferType('campus_transfer')}
                className={`p-3 rounded-2xl border text-left transition ${
                  transferType === 'campus_transfer'
                    ? 'border-purple-600 bg-purple-50/60 ring-2 ring-purple-600/20 text-purple-950 font-bold'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700 text-xs'
                }`}
              >
                <div className="font-bold text-xs">Campus Transfer</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Move to secondary campus</div>
              </button>
            </div>
          </div>

          {/* Destination Class & Section */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Class</label>
              <Select
                value={targetClassId}
                onChange={(e) => {
                  setTargetClassId(e.target.value);
                  setSectionId('');
                }}
                options={classes.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
                disabled={transferType === 'section_transfer'}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Section</label>
              <Select
                value={targetSectionId}
                onChange={(e) => setSectionId(e.target.value)}
                options={[
                  { value: '', label: '-- Select Target Section --' },
                  ...availableTargetSections.map((s) => ({
                    value: s.id,
                    label: `${s.name} (${s.enrolledCount}/${s.capacity} enrolled)`,
                  })),
                ]}
              />
            </div>
          </div>

          {/* Roll Number in New Section */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">New Roll Number</label>
            <div className="flex items-center gap-2 mb-1.5">
              <input
                type="checkbox"
                id="autoRollTransfer"
                checked={autoRoll}
                onChange={(e) => setAutoRoll(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500"
              />
              <label htmlFor="autoRollTransfer" className="text-xs text-slate-700 cursor-pointer">
                Auto-assign next sequential roll number
              </label>
            </div>
            {!autoRoll && (
              <Input
                placeholder="e.g. 10B-08"
                value={targetRollNumber}
                onChange={(e) => setTargetRollNumber(e.target.value)}
              />
            )}
          </div>

          {/* Effective Date & Justification */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Effective Date</label>
            <Input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Reason for Transfer *</label>
            <Input
              placeholder="e.g. Subject elective schedule alignment, parent relocation, capacity balancing..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>

          {/* Impact Overview Box */}
          <div className="p-3.5 bg-purple-50/70 border border-purple-200 rounded-2xl text-xs space-y-1">
            <p className="font-bold text-purple-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-purple-600" />
              Transfer Impact Summary
            </p>
            <p className="text-purple-800">
              The student's previous enrollment in <span className="font-bold">{enrollment.sectionName}</span> will be marked as <span className="font-semibold">Transferred</span> with effective end date {effectiveDate}.
            </p>
            <p className="text-purple-800">
              A new active enrollment record will be established in <span className="font-bold">{selectedTargetSection?.name || 'Selected Section'}</span>.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" leftIcon={<ArrowRightLeft className="w-4 h-4" />}>
              Execute Transfer
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - Phase 11B
 * Interactive 2D Exam Seating Plan Modal
 * Visual examination hall seating grid, policy-driven distribution, seat inspection,
 * student swap workflow, and hall roster printing.
 */

import React, { useState } from 'react';
import {
  Grid,
  Users,
  Lock,
  Unlock,
  ArrowLeftRight,
  Printer,
  RefreshCw,
  Sparkles,
  Info,
  CheckCircle2,
  AlertCircle,
  Eye,
  Settings2,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Select } from '../ui/Select';
import {
  ExamSession,
  ExamRoomAllocation,
  ExamSeatingPlan,
  ExamSeat,
  SeatingPolicy,
  SeatNumberingFormat,
} from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';
import { UserSession } from '../../types/auth';

interface ExamSeatingPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  examSession: ExamSession;
  allocation: ExamRoomAllocation;
}

export const ExamSeatingPlanModal: React.FC<ExamSeatingPlanModalProps> = ({
  isOpen,
  onClose,
  session,
  examSession,
  allocation,
}) => {
  const [seatingPlan, setSeatingPlan] = useState<ExamSeatingPlan | undefined>(() => {
    return examSchedulingService.getSeatingPlansForSession(examSession.id).find(
      (sp) => sp.roomId === allocation.roomId
    );
  });

  const [selectedSeat, setSelectedSeat] = useState<ExamSeat | null>(null);
  const [swapSourceSeat, setSwapSourceSeat] = useState<ExamSeat | null>(null);
  const [swapReason, setSwapReason] = useState('');
  const [showConfig, setShowConfig] = useState(!seatingPlan);
  const [selectedPolicy, setSelectedPolicy] = useState<SeatingPolicy>('alternating_sections');
  const [selectedFormat, setSelectedFormat] = useState<SeatNumberingFormat>('row_col');
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState(false);

  const refreshPlan = () => {
    const p = examSchedulingService.getSeatingPlansForSession(examSession.id).find(
      (sp) => sp.roomId === allocation.roomId
    );
    setSeatingPlan(p);
  };

  const handleGeneratePlan = () => {
    try {
      setIsProcessing(true);
      const generated = examSchedulingService.generateSeatingPlan(
        {
          sessionId: examSession.id,
          roomId: allocation.roomId,
          policy: selectedPolicy,
          numberingFormat: selectedFormat,
        },
        session
      );
      setSeatingPlan(generated);
      setShowConfig(false);
      setFeedbackMessage('Seating plan generated successfully!');
      setTimeout(() => setFeedbackMessage(null), 3500);
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to generate seating plan.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLockToggle = () => {
    if (!seatingPlan) return;
    try {
      const updated = examSchedulingService.lockSeatingPlan(
        seatingPlan.id,
        !seatingPlan.isLocked,
        session
      );
      setSeatingPlan(updated);
      setErrorBanner(null);
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to toggle lock.');
    }
  };

  const handleSeatClick = (seat: ExamSeat) => {
    if (swapSourceSeat) {
      if (swapSourceSeat.id === seat.id) {
        // Cancel swap
        setSwapSourceSeat(null);
        return;
      }
      // Execute swap
      try {
        if (!seatingPlan) return;
        examSchedulingService.swapSeats(
          {
            seatingPlanId: seatingPlan.id,
            seatIdA: swapSourceSeat.id,
            seatIdB: seat.id,
            reason: swapReason || 'Administrative desk adjustment',
          },
          session
        );
        setSwapSourceSeat(null);
        setSwapReason('');
        setErrorBanner(null);
        refreshPlan();
        setFeedbackMessage(`Swapped ${swapSourceSeat.seatNumber} and ${seat.seatNumber} successfully.`);
        setTimeout(() => setFeedbackMessage(null), 3000);
      } catch (err: any) {
        setErrorBanner(err.message || 'Failed to swap seats.');
      }
    } else {
      setSelectedSeat(seat);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Seating Plan: ${allocation.roomName}`}
      subtitle={`${examSession.subjectName} • ${examSession.sessionDate} (${examSession.startTime}–${examSession.endTime})`}
      size="xl"
    >
      <div className="space-y-4">
        {errorBanner && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center justify-between">
            <span>{errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner(null)} className="font-bold ml-3">✕</button>
          </div>
        )}
        {feedbackMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-800 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {/* Action Header & Indicators */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="flex items-center gap-2 text-xs">
            <Badge variant="blue">Capacity: {allocation.capacity}</Badge>
            <Badge variant="emerald">
              Allocated: {allocation.allocatedCount} Students
            </Badge>
            {seatingPlan && (
              <Badge variant={seatingPlan.isLocked ? 'purple' : 'amber'}>
                {seatingPlan.isLocked ? 'Locked (Official)' : 'Draft / Editable'}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowConfig(!showConfig)}
              className="text-xs"
            >
              <Settings2 className="w-3.5 h-3.5 mr-1" />
              {showConfig ? 'Hide Config' : 'Configuration'}
            </Button>

            {seatingPlan && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLockToggle}
                  className="text-xs"
                >
                  {seatingPlan.isLocked ? (
                    <>
                      <Unlock className="w-3.5 h-3.5 mr-1" />
                      Unlock Plan
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 mr-1" />
                      Lock Plan
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPrintMode(!printMode)}
                  className="text-xs"
                >
                  <Printer className="w-3.5 h-3.5 mr-1" />
                  {printMode ? 'Exit Print View' : 'Printable Chart'}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Generator Configuration Drawer */}
        {showConfig && (
          <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                Automated Seating Plan Generator
              </h4>
              <span className="text-[11px] text-emerald-800">
                Cohort: ~{allocation.allocatedCount} candidates
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Distribution Policy *
                </label>
                <Select
                  value={selectedPolicy}
                  onChange={(e: any) => setSelectedPolicy(e.target.value)}
                  className="w-full text-xs bg-white"
                >
                  <option value="alternating_sections">
                    Alternating Sections (Interleaved Sec A & B)
                  </option>
                  <option value="alphabetical">Alphabetical Order by Candidate Name</option>
                  <option value="roll_number">Sequential by Student Roll Number</option>
                  <option value="randomized">Deterministic Pseudo-Random Shuffle</option>
                  <option value="sequential">Pure Sequential (Admission Order)</option>
                </Select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Desk Numbering Format *
                </label>
                <Select
                  value={selectedFormat}
                  onChange={(e: any) => setSelectedFormat(e.target.value)}
                  className="w-full text-xs bg-white"
                >
                  <option value="row_col">Matrix Grid: Row Letter + Number (e.g. A-01, B-02)</option>
                  <option value="sequential">Sequential Continuous (e.g. SEAT-001, SEAT-002)</option>
                </Select>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleGeneratePlan}
                disabled={isProcessing}
                className="text-xs"
              >
                {isProcessing ? 'Calculating Optimal Layout...' : 'Generate Seating Plan'}
              </Button>
            </div>
          </div>
        )}

        {/* Swap Mode Notification Banner */}
        {swapSourceSeat && (
          <div className="p-3 bg-amber-100 border border-amber-300 rounded-xl flex items-center justify-between text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-amber-700 animate-pulse shrink-0" />
              <div>
                <span className="font-bold">Swap Mode Active:</span> Selected desk{' '}
                <strong>{swapSourceSeat.seatNumber}</strong> ({swapSourceSeat.studentName || 'Empty'}).
                Click any other desk to execute swap.
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSwapSourceSeat(null)}
              className="text-[11px] py-1 h-7 bg-white"
            >
              Cancel Swap
            </Button>
          </div>
        )}

        {/* Visual Seating Grid */}
        {seatingPlan ? (
          <div className="space-y-4">
            {/* Front of Hall Marker */}
            <div className="text-center">
              <div className="inline-block px-10 py-1.5 bg-slate-800 text-white rounded-t-lg text-[11px] font-bold uppercase tracking-widest shadow-sm">
                Front of Examination Hall / Invigilator Podium
              </div>
              <div className="h-0.5 w-full bg-slate-300" />
            </div>

            {/* 2D Grid Canvas */}
            <div className="p-4 bg-slate-100 rounded-xl border border-slate-300 overflow-x-auto">
              <div
                className="grid gap-2.5 mx-auto"
                style={{
                  gridTemplateColumns: `repeat(${seatingPlan.columns}, minmax(80px, 1fr))`,
                  maxWidth: `${seatingPlan.columns * 110}px`,
                }}
              >
                {seatingPlan.seats.map((seat) => {
                  const isSecA = seat.sectionName?.includes('10-A') || seat.sectionName?.includes('STEM');
                  const isSelected = selectedSeat?.id === seat.id;
                  const isSwapSource = swapSourceSeat?.id === seat.id;

                  return (
                    <div
                      key={seat.id}
                      onClick={() => !seat.isBlocked && handleSeatClick(seat)}
                      className={`relative p-2 rounded-lg border text-center transition-all select-none cursor-pointer flex flex-col justify-between h-20 ${
                        seat.isBlocked
                          ? 'bg-slate-300/60 border-slate-400 opacity-40 cursor-not-allowed'
                          : isSwapSource
                          ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-400 scale-105'
                          : isSelected
                          ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400 shadow-md'
                          : seat.studentId
                          ? isSecA
                            ? 'bg-white border-blue-200 hover:border-blue-400 shadow-xs'
                            : 'bg-white border-purple-200 hover:border-purple-400 shadow-xs'
                          : 'bg-slate-200/50 border-dashed border-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {/* Desk Number Header */}
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                        <span className="bg-slate-100 px-1 rounded text-[9px] text-slate-700">
                          {seat.seatNumber}
                        </span>
                        {seat.sectionName && (
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isSecA ? 'bg-blue-500' : 'bg-purple-500'
                            }`}
                            title={seat.sectionName}
                          />
                        )}
                      </div>

                      {/* Student Info */}
                      {seat.studentId ? (
                        <div className="my-auto truncate">
                          <p className="text-[11px] font-bold text-slate-800 truncate leading-tight">
                            {seat.studentName?.split(' ')[0]}
                          </p>
                          <p className="text-[9px] text-slate-500 truncate">{seat.rollNumber || seat.admissionNumber}</p>
                        </div>
                      ) : seat.isBlocked ? (
                        <p className="text-[10px] text-slate-500 font-semibold my-auto">BLOCKED</p>
                      ) : (
                        <p className="text-[10px] text-slate-400 italic my-auto">Vacant</p>
                      )}

                      {/* Special Notes Pin */}
                      {seat.notes && (
                        <span
                          className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full ring-1 ring-white"
                          title={seat.notes}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-500 inline-block" />
                <span>Section 10-A (Honors & STEM)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-purple-500 inline-block" />
                <span>Section 10-B (General)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-200 border border-slate-300 border-dashed inline-block" />
                <span>Vacant Desk</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-400 inline-block" />
                <span>Blocked / Out of Order</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <Grid className="w-8 h-8 text-slate-400 mx-auto" />
            <div>
              <p className="text-xs font-bold text-slate-800">No Seating Plan Generated Yet</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Configure distribution policies above and click "Generate Seating Plan" to layout {allocation.allocatedCount} candidates.
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleGeneratePlan}
              disabled={isProcessing}
            >
              Generate Seating Plan Now
            </Button>
          </div>
        )}

        {/* Selected Seat Inspector Sheet */}
        {selectedSeat && (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 border border-emerald-300 flex items-center justify-center font-extrabold text-emerald-800 text-sm">
                {selectedSeat.seatNumber}
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm">
                  {selectedSeat.studentName || 'Unassigned Desk'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Roll: {selectedSeat.rollNumber || 'N/A'} • Adm: {selectedSeat.admissionNumber || 'N/A'} •{' '}
                  {selectedSeat.sectionName || 'N/A'}
                </p>
                {selectedSeat.notes && (
                  <p className="text-[10px] text-amber-700 font-semibold mt-0.5">
                    Note: {selectedSeat.notes}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!seatingPlan?.isLocked && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSwapSourceSeat(selectedSeat);
                    setSelectedSeat(null);
                  }}
                  className="text-xs"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 mr-1 text-amber-600" />
                  Swap Candidate Desk
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedSeat(null)}
                className="text-xs text-slate-500"
              >
                Dismiss
              </Button>
            </div>
          </div>
        )}

        {/* Printable Attendance Hall Roster Mode */}
        {printMode && seatingPlan && (
          <div className="mt-4 p-5 bg-white border-2 border-slate-900 rounded-xl space-y-4 text-xs">
            <div className="border-b pb-3 flex justify-between items-start">
              <div>
                <h3 className="font-black text-base uppercase text-slate-900">
                  The Great Garden School — Candidate Seating Roster
                </h3>
                <p className="text-slate-600 text-xs">
                  {examSession.assessmentName} • {examSession.subjectName} ({examSession.sessionDate})
                </p>
                <p className="text-slate-600 text-xs font-semibold">
                  Hall: {allocation.roomName} ({allocation.buildingName})
                </p>
              </div>
              <div className="text-right text-[11px] text-slate-500">
                <p>Printed: {new Date().toLocaleDateString()}</p>
                <p>Total Seated: {seatingPlan.seatedStudentsCount}</p>
              </div>
            </div>

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
                  <th className="p-2 font-bold">Seat #</th>
                  <th className="p-2 font-bold">Candidate Name</th>
                  <th className="p-2 font-bold">Roll Number</th>
                  <th className="p-2 font-bold">Admission #</th>
                  <th className="p-2 font-bold">Section</th>
                  <th className="p-2 font-bold text-center">Candidate Signature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {seatingPlan.seats
                  .filter((s) => s.studentId)
                  .map((seat) => (
                    <tr key={seat.id} className="hover:bg-slate-50">
                      <td className="p-2 font-mono font-bold text-slate-800">{seat.seatNumber}</td>
                      <td className="p-2 font-semibold text-slate-900">{seat.studentName}</td>
                      <td className="p-2 text-slate-600 font-mono">{seat.rollNumber}</td>
                      <td className="p-2 text-slate-600 font-mono">{seat.admissionNumber}</td>
                      <td className="p-2 text-slate-600">{seat.sectionName}</td>
                      <td className="p-2 border-b border-slate-200 text-center text-slate-300">
                        ___________________
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};

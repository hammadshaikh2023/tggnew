import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  Search,
  Download,
  Edit2,
  CheckCircle,
  AlertCircle,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherLeaveService } from '../../../services/teachers/teacherLeaveService';
import { teacherService } from '../../../services/teachers/teacherService';
import { TeacherLeaveBalanceItem } from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface LeaveBalancesTabProps {
  session: UserSession | null;
  selectedCampus: string;
}

export const LeaveBalancesTab: React.FC<LeaveBalancesTabProps> = ({
  session,
  selectedCampus,
}) => {
  const [departmentId, setDepartmentId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBalance, setSelectedBalance] = useState<TeacherLeaveBalanceItem | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Adjustment Form State
  const [allocated, setAllocated] = useState<number>(0);
  const [carriedForward, setCarriedForward] = useState<number>(0);
  const [adjustmentAmount, setAdjustmentAmount] = useState<number>(0);
  const [adjustmentReason, setAdjustmentReason] = useState<string>('');

  const departments = useMemo(() => teacherService.getDepartments(), []);

  const balances = useMemo(() => {
    return teacherLeaveService.getAllBalances(selectedCampus, 'ay_2026_2027', departmentId).filter((b) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        b.teacherName.toLowerCase().includes(q) ||
        b.employeeId.toLowerCase().includes(q) ||
        b.leaveTypeName.toLowerCase().includes(q) ||
        b.departmentName.toLowerCase().includes(q)
      );
    });
  }, [selectedCampus, departmentId, searchQuery]);

  const handleOpenAdjust = (bal: TeacherLeaveBalanceItem) => {
    setSelectedBalance(bal);
    setAllocated(bal.allocated);
    setCarriedForward(bal.carriedForward);
    setAdjustmentAmount(bal.adjusted);
    setAdjustmentReason('');
    setIsAdjustModalOpen(true);
  };

  const handleSaveAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBalance || !adjustmentReason.trim()) {
      setFeedback({ text: 'Please provide a documented justification for adjusting leave balance.', type: 'error' });
      return;
    }

    try {
      setFeedback(null);
      teacherLeaveService.adjustBalance(
        {
          teacherId: selectedBalance.teacherId,
          leaveTypeId: selectedBalance.leaveTypeId,
          academicYearId: selectedBalance.academicYearId,
          newAllocated: allocated,
          newCarriedForward: carriedForward,
          adjustmentAmount: adjustmentAmount,
          reason: adjustmentReason,
        },
        session
      );

      setIsAdjustModalOpen(false);
      setSelectedBalance(null);
      setFeedback({ text: 'Faculty leave quota balance updated successfully.', type: 'success' });
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to adjust balance.', type: 'error' });
    }
  };

  const handleExportCsv = () => {
    const csv = teacherLeaveService.exportBalancesToCsv(selectedCampus);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Faculty_Leave_Balances_${selectedCampus}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Search & Action Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search faculty name, employee code, or leave type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-700 font-semibold"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          leftIcon={<Download className="w-4 h-4" />}
        >
          Export Balances (CSV)
        </Button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center gap-2.5 font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Balances Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Faculty Member</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Leave Policy</th>
                <th className="py-3.5 px-3 text-center">Allocated</th>
                <th className="py-3.5 px-3 text-center">Carried</th>
                <th className="py-3.5 px-3 text-center">Used</th>
                <th className="py-3.5 px-3 text-center">Pending</th>
                <th className="py-3.5 px-4 text-center">Remaining Balance</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {balances.map((b) => (
                <tr key={`${b.teacherId}_${b.leaveTypeId}`} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900 leading-tight">{b.teacherName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{b.employeeId}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{b.departmentName}</td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-800">{b.leaveTypeName}</span>
                  </td>
                  <td className="py-3 px-3 text-center font-mono">{b.allocated}d</td>
                  <td className="py-3 px-3 text-center font-mono">{b.carriedForward}d</td>
                  <td className="py-3 px-3 text-center font-mono text-rose-600 font-bold">{b.used}d</td>
                  <td className="py-3 px-3 text-center font-mono text-amber-600">{b.pending}d</td>
                  <td className="py-3 px-4 text-center">
                    <Badge variant={b.remaining > 3 ? 'emerald' : b.remaining > 0 ? 'amber' : 'rose'} size="md">
                      {b.remaining} Days Remaining
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenAdjust(b)}
                      leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                    >
                      Adjust
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Balance Modal */}
      {selectedBalance && (
        <Modal
          isOpen={isAdjustModalOpen}
          onClose={() => setIsAdjustModalOpen(false)}
          title={`Adjust Leave Balance: ${selectedBalance.teacherName}`}
        >
          <form onSubmit={handleSaveAdjustment} className="space-y-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <p className="font-bold text-slate-800">{selectedBalance.leaveTypeName}</p>
              <p className="text-slate-500 text-[11px]">Faculty: {selectedBalance.teacherName} ({selectedBalance.employeeId})</p>
              <p className="text-slate-500 text-[11px] mt-1">Current Balance: <strong>{selectedBalance.remaining} Days</strong></p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Base Allocation</label>
                <input
                  type="number"
                  value={allocated}
                  onChange={(e) => setAllocated(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Carried Forward</label>
                <input
                  type="number"
                  value={carriedForward}
                  onChange={(e) => setCarriedForward(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Manual Adjust (±)</label>
                <input
                  type="number"
                  value={adjustmentAmount}
                  onChange={(e) => setAdjustmentAmount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
            </div>

            <div className="p-3 bg-teal-50 border border-teal-200 rounded-2xl flex justify-between items-center text-teal-900 font-bold">
              <span>Resulting Balance:</span>
              <span className="text-sm">{allocated + carriedForward + adjustmentAmount - selectedBalance.used - selectedBalance.pending} Days</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Audit Reason for Adjustment <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                value={adjustmentReason}
                onChange={(e) => setAdjustmentReason(e.target.value)}
                placeholder="e.g. Compensatory credit granted for weekend STEM competition supervision..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" type="button" onClick={() => setIsAdjustModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Save Quota Adjustment
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

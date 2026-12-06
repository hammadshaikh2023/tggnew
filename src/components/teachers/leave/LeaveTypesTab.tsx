import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  Edit2,
  Archive,
  CheckCircle,
  XCircle,
  FileText,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherLeaveService } from '../../../services/teachers/teacherLeaveService';
import { TeacherLeaveTypeItem } from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface LeaveTypesTabProps {
  session: UserSession | null;
}

export const LeaveTypesTab: React.FC<LeaveTypesTabProps> = ({ session }) => {
  const [leaveTypes, setLeaveTypes] = useState<TeacherLeaveTypeItem[]>(teacherLeaveService.getLeaveTypes());
  const [selectedType, setSelectedType] = useState<TeacherLeaveTypeItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  // Form State
  const [name, setName] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [isPaid, setIsPaid] = useState<boolean>(true);
  const [requiresApproval, setRequiresApproval] = useState<boolean>(true);
  const [requiresDocument, setRequiresDocument] = useState<boolean>(false);
  const [maxConsecutiveDays, setMaxConsecutiveDays] = useState<number>(10);
  const [annualAllocation, setAnnualAllocation] = useState<number>(12);
  const [carryForwardAllowed, setCarryForwardAllowed] = useState<boolean>(false);
  const [carryForwardLimit, setCarryForwardLimit] = useState<number>(0);
  const [negativeBalanceAllowed, setNegativeBalanceAllowed] = useState<boolean>(false);
  const [reservePendingBalance, setReservePendingBalance] = useState<boolean>(true);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setSelectedType(null);
    setName('');
    setCode('');
    setDescription('');
    setIsPaid(true);
    setRequiresApproval(true);
    setRequiresDocument(false);
    setMaxConsecutiveDays(10);
    setAnnualAllocation(12);
    setCarryForwardAllowed(false);
    setCarryForwardLimit(0);
    setNegativeBalanceAllowed(false);
    setReservePendingBalance(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (lt: TeacherLeaveTypeItem) => {
    setIsEditing(true);
    setSelectedType(lt);
    setName(lt.name);
    setCode(lt.code);
    setDescription(lt.description);
    setIsPaid(lt.isPaid);
    setRequiresApproval(lt.requiresApproval);
    setRequiresDocument(lt.requiresDocument);
    setMaxConsecutiveDays(lt.maxConsecutiveDays);
    setAnnualAllocation(lt.annualAllocation);
    setCarryForwardAllowed(lt.carryForwardAllowed);
    setCarryForwardLimit(lt.carryForwardLimit);
    setNegativeBalanceAllowed(lt.negativeBalanceAllowed);
    setReservePendingBalance(lt.reservePendingBalance);
    setIsModalOpen(true);
  };

  const handleSaveType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;

    if (isEditing && selectedType) {
      teacherLeaveService.updateLeaveType(
        selectedType.id,
        {
          name,
          code: code.toUpperCase(),
          description,
          isPaid,
          requiresApproval,
          requiresDocument,
          maxConsecutiveDays,
          annualAllocation,
          carryForwardAllowed,
          carryForwardLimit,
          negativeBalanceAllowed,
          reservePendingBalance,
        },
        session
      );
    } else {
      teacherLeaveService.createLeaveType(
        {
          organizationId: 'org_the_great_garden',
          name,
          code: code.toUpperCase(),
          description,
          isPaid,
          requiresApproval,
          requiresDocument,
          maxConsecutiveDays,
          annualAllocation,
          carryForwardAllowed,
          carryForwardLimit,
          negativeBalanceAllowed,
          reservePendingBalance,
          status: 'Active',
        },
        session
      );
    }

    setLeaveTypes([...teacherLeaveService.getLeaveTypes()]);
    setIsModalOpen(false);
  };

  const handleArchive = (id: string) => {
    teacherLeaveService.archiveLeaveType(id, session);
    setLeaveTypes([...teacherLeaveService.getLeaveTypes()]);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Institutional Faculty Leave Policies</h3>
          <p className="text-slate-500 text-xs mt-0.5">
            Configure statutory and discretionary faculty leave categories, compensation status, annual allocations, and documentation requirements.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenCreate}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Create Leave Policy
        </Button>
      </div>

      {/* Leave Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {leaveTypes.map((lt) => (
          <div
            key={lt.id}
            className={`p-5 rounded-3xl border ${
              lt.status === 'Active' ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-60'
            } shadow-xs space-y-4 flex flex-col justify-between`}
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{lt.name}</h4>
                  <span className="text-[10px] font-mono font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md mt-1 inline-block">
                    {lt.code}
                  </span>
                </div>
                <Badge variant={lt.isPaid ? 'emerald' : 'slate'} size="sm">
                  {lt.isPaid ? 'PAID' : 'UNPAID'}
                </Badge>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2">{lt.description}</p>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
              <div className="grid grid-cols-2 gap-2 text-slate-600">
                <div className="bg-slate-50 p-2 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-bold block">Annual Quota</span>
                  <span className="font-black text-slate-800 text-sm">{lt.annualAllocation} Days</span>
                </div>
                <div className="bg-slate-50 p-2 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-bold block">Max Consecutive</span>
                  <span className="font-black text-slate-800 text-sm">{lt.maxConsecutiveDays} Days</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-500">
                {lt.requiresApproval && <span className="text-emerald-700 font-semibold">• Approval Req</span>}
                {lt.requiresDocument && <span className="text-blue-700 font-semibold">• Medical Doc Req</span>}
                {lt.carryForwardAllowed && (
                  <span className="text-purple-700 font-semibold">• Rollover: {lt.carryForwardLimit}d</span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleOpenEdit(lt)}
                leftIcon={<Edit2 className="w-3.5 h-3.5" />}
              >
                Configure
              </Button>
              {lt.status === 'Active' && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-slate-400 hover:text-rose-600"
                  onClick={() => handleArchive(lt.id)}
                >
                  <Archive className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditing ? 'Configure Leave Policy' : 'Create New Leave Policy'}
      >
        <form onSubmit={handleSaveType} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Policy Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sabbatical Leave"
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Policy Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. SABBATICAL"
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 uppercase"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Policy Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Institutional terms and prerequisites for this leave..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Annual Quota (Days)</label>
              <input
                type="number"
                value={annualAllocation}
                onChange={(e) => setAnnualAllocation(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Max Consecutive (Days)</label>
              <input
                type="number"
                value={maxConsecutiveDays}
                onChange={(e) => setMaxConsecutiveDays(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isPaid}
                onChange={(e) => setIsPaid(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              Paid Leave
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={requiresApproval}
                onChange={(e) => setRequiresApproval(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              Requires Admin Approval
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={requiresDocument}
                onChange={(e) => setRequiresDocument(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              Mandatory Certificate / File
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={carryForwardAllowed}
                onChange={(e) => setCarryForwardAllowed(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              Allow Annual Carry Forward
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              {isEditing ? 'Save Policy Changes' : 'Create Policy'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

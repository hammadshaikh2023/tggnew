import React, { useState } from 'react';
import { X, UserCheck, Shield, CheckCircle2 } from 'lucide-react';
import { SchoolAsset } from '../../../types/assetInventory';
import { assetService } from '../../../services/operations/assetService';
import { employeeService } from '../../../services/hr/employeeService';
import { studentService } from '../../../services/students/studentService';
import { UserSession } from '../../../types/auth';

interface AssetAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: SchoolAsset | null;
  onAssigned?: () => void;
  session?: UserSession | null;
}

export const AssetAssignmentModal: React.FC<AssetAssignmentModalProps> = ({
  isOpen,
  onClose,
  asset,
  onAssigned,
  session,
}) => {
  const [assigneeType, setAssigneeType] = useState<'EMPLOYEE' | 'STUDENT' | 'DEPARTMENT'>('EMPLOYEE');
  const employees = employeeService.getAllEmployees();
  const students = studentService.getAllStudents();

  const [selectedEmployeeId, setSelectedEmployeeId] = useState(employees[0]?.id || 'tch_001');
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || 'std_001');
  const [departmentName, setDepartmentName] = useState(asset?.departmentName || 'Science Department');
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !asset) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (assigneeType === 'EMPLOYEE') {
        const emp = employees.find((e) => e.id === selectedEmployeeId);
        assetService.assignAsset(
          {
            assetId: asset.id,
            assigneeType: 'EMPLOYEE',
            employeeId: emp?.id,
            employeeName: emp?.fullName || 'Faculty Member',
            employeeCode: emp?.employeeCode,
            departmentId: emp?.departmentId,
            departmentName: emp?.departmentName,
            expectedReturnDate: expectedReturnDate || undefined,
            notes: notes.trim() || undefined,
          },
          session
        );
      } else if (assigneeType === 'STUDENT') {
        const std = students.find((s) => s.id === selectedStudentId);
        assetService.assignAsset(
          {
            assetId: asset.id,
            assigneeType: 'STUDENT',
            studentId: std?.id,
            studentName: std?.fullName,
            studentRoll: std?.rollNumber,
            expectedReturnDate: expectedReturnDate || undefined,
            notes: notes.trim() || undefined,
          },
          session
        );
      } else {
        assetService.assignAsset(
          {
            assetId: asset.id,
            assigneeType: 'DEPARTMENT',
            departmentName: departmentName.trim(),
            expectedReturnDate: expectedReturnDate || undefined,
            notes: notes.trim() || undefined,
          },
          session
        );
      }

      onAssigned?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to complete asset assignment.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Assign Asset Custodian</h2>
              <p className="text-xs text-slate-500 font-mono">
                {asset.assetNumber} · {asset.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Assignee Type</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAssigneeType('EMPLOYEE')}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                  assigneeType === 'EMPLOYEE'
                    ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Faculty / Staff
              </button>
              <button
                type="button"
                onClick={() => setAssigneeType('STUDENT')}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                  assigneeType === 'STUDENT'
                    ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Student Loan
              </button>
              <button
                type="button"
                onClick={() => setAssigneeType('DEPARTMENT')}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                  assigneeType === 'DEPARTMENT'
                    ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Department
              </button>
            </div>
          </div>

          {assigneeType === 'EMPLOYEE' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Employee Custodian
              </label>
              <select
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.employeeCode} · {emp.designationName || emp.departmentName})
                  </option>
                ))}
              </select>
            </div>
          )}

          {assigneeType === 'STUDENT' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Student for Academic Loan
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                {students.map((std) => (
                  <option key={std.id} value={std.id}>
                    {std.fullName} ({std.admissionNumber} · Roll: {std.rollNumber})
                  </option>
                ))}
              </select>
            </div>
          )}

          {assigneeType === 'DEPARTMENT' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Managing Department / Facility
              </label>
              <input
                type="text"
                value={departmentName}
                onChange={(e) => setDepartmentName(e.target.value)}
                placeholder="e.g. Science Department, Media Lab, Physical Education"
                className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Expected Return Date (Optional)
            </label>
            <input
              type="date"
              value={expectedReturnDate}
              onChange={(e) => setExpectedReturnDate(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Handover Remarks / Accessories Checked
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Charger, USB dongle, protective case included. Device tested working."
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-blue-400" />
              Confirm Assignment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Building2, Plus, Users, GraduationCap, CheckCircle2 } from 'lucide-react';
import { Department, Designation } from '../../types/teacher';
import { StaffCategory } from '../../types/employee';
import { UserSession } from '../../types/auth';
import { employeeService } from '../../services/hr/employeeService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface DepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession | null;
}

export const DepartmentModal: React.FC<DepartmentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  if (!isOpen) return null;

  const [mode, setMode] = useState<'department' | 'designation'>('department');

  // Department Form State
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptType, setDeptType] = useState<'academic' | 'administrative' | 'operations' | 'support'>('academic');
  const [deptDescription, setDeptDescription] = useState('');

  // Designation Form State
  const departments = employeeService.getDepartments();
  const [desigTitle, setDesigTitle] = useState('');
  const [desigCode, setDesigCode] = useState('');
  const [desigDeptId, setDesigDeptId] = useState(departments[0]?.id || '');
  const [desigStaffCat, setDesigStaffCat] = useState<StaffCategory>('TEACHING_FACULTY');

  const handleCreateDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim() || !deptCode.trim()) return;

    try {
      employeeService.createDepartment(
        {
          name: deptName.trim(),
          code: deptCode.trim().toUpperCase(),
          type: deptType,
          description: deptDescription.trim(),
          status: 'Active',
          teacherCount: 0,
          staffCount: 0,
        },
        session
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to create department');
    }
  };

  const handleCreateDesig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desigTitle.trim() || !desigCode.trim()) return;

    try {
      employeeService.createDesignation(
        {
          name: desigTitle.trim(),
          code: desigCode.trim().toUpperCase(),
          departmentId: desigDeptId,
          staffCategory: desigStaffCat,
          status: 'Active',
          teacherCount: 0,
          staffCount: 0,
        },
        session
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to create designation');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Institutional Organization Unit</h3>
              <p className="text-xs text-slate-500">Configure departments and official designations</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="px-6 pt-3 flex gap-2 border-b border-slate-200 bg-white">
          <button
            onClick={() => setMode('department')}
            className={`pb-2 px-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              mode === 'department'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            New Department
          </button>
          <button
            onClick={() => setMode('designation')}
            className={`pb-2 px-3 text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              mode === 'designation'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            New Designation / Title
          </button>
        </div>

        {/* Body */}
        {mode === 'department' ? (
          <form onSubmit={handleCreateDept} className="p-6 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name *</label>
                <input
                  type="text"
                  required
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="e.g. Performing Arts & Music"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Code *</label>
                <input
                  type="text"
                  required
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  placeholder="PAM"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 uppercase font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department Type *</label>
              <select
                value={deptType}
                onChange={(e) => setDeptType(e.target.value as any)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white"
              >
                <option value="academic">Academic Faculty</option>
                <option value="administrative">Administrative & Leadership</option>
                <option value="operations">Campus Operations & Facilities</option>
                <option value="support">Student Support & Wellness</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={deptDescription}
                onChange={(e) => setDeptDescription(e.target.value)}
                placeholder="Responsibilities, scope, and institutional mission..."
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button variant="outline" size="sm" onClick={onClose} type="button">
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Create Department
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCreateDesig} className="p-6 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designation Title *</label>
                <input
                  type="text"
                  required
                  value={desigTitle}
                  onChange={(e) => setDesigTitle(e.target.value)}
                  placeholder="e.g. Lead Lab Instructor"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Code *</label>
                <input
                  type="text"
                  required
                  value={desigCode}
                  onChange={(e) => setDesigCode(e.target.value)}
                  placeholder="LLI"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 uppercase font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Department *</label>
              <select
                value={desigDeptId}
                onChange={(e) => setDesigDeptId(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Staff Category *</label>
              <select
                value={desigStaffCat}
                onChange={(e) => setDesigStaffCat(e.target.value as any)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white font-medium"
              >
                <option value="TEACHING_FACULTY">Teaching Faculty</option>
                <option value="ADMINISTRATIVE">Administrative</option>
                <option value="EXECUTIVE_LEADERSHIP">Executive Leadership</option>
                <option value="FINANCE_ACCOUNTS">Finance & Accounts</option>
                <option value="HUMAN_RESOURCES">Human Resources</option>
                <option value="IT_TECHNICAL">IT & Technical</option>
                <option value="OPERATIONS_MAINTENANCE">Operations & Maintenance</option>
                <option value="HEALTH_COUNSELING">Health & Counseling</option>
                <option value="TRANSPORT">Transport</option>
                <option value="SECURITY">Security</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button variant="outline" size="sm" onClick={onClose} type="button">
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Create Designation
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

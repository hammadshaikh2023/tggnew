import React, { useState } from 'react';
import { Building, CheckCircle, AlertCircle } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Department } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { authService } from '../../services/auth/authService';

interface DepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  department?: Department | null;
  onSuccess: () => void;
}

export const DepartmentModal: React.FC<DepartmentModalProps> = ({
  isOpen,
  onClose,
  department,
  onSuccess,
}) => {
  const session = authService.getSession();
  const teachers = teacherService.getTeachers({ page: 1, pageSize: 100 }, session).teachers;

  const [name, setName] = useState(department?.name || '');
  const [code, setCode] = useState(department?.code || '');
  const [description, setDescription] = useState(department?.description || '');
  const [headOfDepartmentId, setHeadOfDepartmentId] = useState(department?.headOfDepartmentId || '');
  const [campusId, setCampusId] = useState(department?.campusId || 'campus_tgg_main');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Department name is required.');
      return;
    }

    try {
      const selectedHod = teachers.find((t) => t.id === headOfDepartmentId);

      if (department) {
        teacherService.updateDepartment(
          department.id,
          {
            name: name.trim(),
            code: code.trim().toUpperCase(),
            description: description.trim(),
            headOfDepartmentId: headOfDepartmentId || undefined,
            headOfDepartmentName: selectedHod?.fullName,
            campusId,
          },
          session
        );
      } else {
        teacherService.createDepartment(
          {
            name: name.trim(),
            code: code.trim().toUpperCase(),
            description: description.trim(),
            headOfDepartmentId: headOfDepartmentId || undefined,
            headOfDepartmentName: selectedHod?.fullName,
            campusId,
          },
          session
        );
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save department.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={department ? `Edit Department — ${department.name}` : 'Create Academic Department'}
      description="Define organizational departments, departmental leadership, and campus associations."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Input
              label="Department Name"
              required
              placeholder="e.g. Science & STEM, Mathematics"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <Input
            label="Dept Code"
            placeholder="e.g. STEM"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Campus Location"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value)}
            options={[
              { value: 'campus_tgg_main', label: 'Main Campus (Senior & Middle)' },
              { value: 'campus_tgg_junior', label: 'Junior Campus (Primary & Early)' },
            ]}
          />
          <Select
            label="Head of Department (HOD)"
            value={headOfDepartmentId}
            onChange={(e) => setHeadOfDepartmentId(e.target.value)}
            options={[
              { value: '', label: '— Unassigned HOD —' },
              ...teachers.map((t) => ({ value: t.id, label: t.fullName })),
            ]}
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
            Department Scope & Curriculum Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Outline departmental objectives, subject coverage, and labs..."
            className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" leftIcon={<CheckCircle className="w-4 h-4" />}>
            {department ? 'Update Department' : 'Create Department'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

import React, { useState } from 'react';
import { Award, CheckCircle, AlertCircle } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Designation } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { authService } from '../../services/auth/authService';

interface DesignationModalProps {
  isOpen: boolean;
  onClose: () => void;
  designation?: Designation | null;
  onSuccess: () => void;
}

export const DesignationModal: React.FC<DesignationModalProps> = ({
  isOpen,
  onClose,
  designation,
  onSuccess,
}) => {
  const session = authService.getSession();
  const departments = teacherService.getDepartments();

  const [name, setName] = useState(designation?.name || '');
  const [code, setCode] = useState(designation?.code || '');
  const [description, setDescription] = useState(designation?.description || '');
  const [departmentId, setDepartmentId] = useState(designation?.departmentId || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Designation title is required.');
      return;
    }

    try {
      const selectedDept = departments.find((d) => d.id === departmentId);

      if (designation) {
        teacherService.updateDesignation(designation.id, {
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim(),
          departmentId: departmentId || undefined,
          departmentName: selectedDept?.name,
        });
      } else {
        teacherService.createDesignation(
          {
            name: name.trim(),
            code: code.trim().toUpperCase(),
            description: description.trim(),
            departmentId: departmentId || undefined,
            departmentName: selectedDept?.name,
          },
          session
        );
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save designation.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={designation ? `Edit Designation — ${designation.name}` : 'Create Faculty Designation'}
      description="Define academic job titles, faculty ranks, and departmental linkages."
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
              label="Designation Title"
              required
              placeholder="e.g. Senior Faculty Instructor, Assistant Dean"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <Input
            label="Rank Code"
            placeholder="e.g. SNR_TCH"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </div>

        <Select
          label="Associated Department (Optional)"
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          options={[
            { value: '', label: '— Universal / Across All Departments —' },
            ...departments.map((d) => ({ value: d.id, label: d.name })),
          ]}
        />

        <div>
          <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
            Role Responsibility Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Outline qualifications, teaching load expectations, and administrative scope..."
            className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" leftIcon={<CheckCircle className="w-4 h-4" />}>
            {designation ? 'Update Designation' : 'Create Designation'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

import React, { useState } from 'react';
import { X, Heart, Clock } from 'lucide-react';
import { studentServiceHoursService } from '../../../services/studentLife/studentServiceHoursService';
import { studentService } from '../../../services/students/studentService';
import { UserSession } from '../../../types/auth';

interface LogServiceHoursModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogged: () => void;
  session?: UserSession | null;
}

export const LogServiceHoursModal: React.FC<LogServiceHoursModalProps> = ({
  isOpen,
  onClose,
  onLogged,
  session,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState('std_001');
  const [activityTitle, setActivityTitle] = useState('');
  const [organizationServed, setOrganizationServed] = useState('');
  const [hours, setHours] = useState(4);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorContact, setSupervisorContact] = useState('');
  const [description, setDescription] = useState('');
  const [learningOutcomes, setLearningOutcomes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const allStudents = studentService.getAllStudents();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!activityTitle.trim() || !organizationServed.trim() || !supervisorName.trim()) {
      setError('Please fill in all mandatory supervisor and activity fields.');
      return;
    }
    if (hours <= 0) {
      setError('Service hours must be greater than zero.');
      return;
    }

    try {
      studentServiceHoursService.logServiceHours(
        {
          studentId: selectedStudentId,
          activityTitle: activityTitle.trim(),
          organizationServed: organizationServed.trim(),
          hours: Number(hours),
          date,
          supervisorName: supervisorName.trim(),
          supervisorContact: supervisorContact.trim(),
          description: description.trim(),
          learningOutcomes: learningOutcomes.trim(),
        },
        session
      );
      onLogged();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to log service hours.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center font-bold">
              <Heart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Log Community Service & Volunteering</h2>
              <p className="text-xs text-slate-500">Record civic volunteer hours towards graduation requirement</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Student
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              {allStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber} · {s.gradeLevel})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Activity Title
              </label>
              <input
                type="text"
                value={activityTitle}
                onChange={(e) => setActivityTitle(e.target.value)}
                placeholder="e.g. Youth Coding Mentor"
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Organization Served
              </label>
              <input
                type="text"
                value={organizationServed}
                onChange={(e) => setOrganizationServed(e.target.value)}
                placeholder="e.g. Public Library Digital Hub"
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Hours Completed
              </label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="w-full text-sm font-mono tabular-nums px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Date Completed
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full text-sm font-mono px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Supervisor Full Name
              </label>
              <input
                type="text"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                placeholder="e.g. Marcus Evans"
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Supervisor Contact (Email/Phone)
              </label>
              <input
                type="text"
                value={supervisorContact}
                onChange={(e) => setSupervisorContact(e.target.value)}
                placeholder="e.g. mevans@library.org"
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Service Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the duties performed..."
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 resize-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Reflective Learning Outcomes
            </label>
            <textarea
              rows={2}
              value={learningOutcomes}
              onChange={(e) => setLearningOutcomes(e.target.value)}
              placeholder="What did the student learn or contribute to the community?"
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 resize-none"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              Submit Service Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

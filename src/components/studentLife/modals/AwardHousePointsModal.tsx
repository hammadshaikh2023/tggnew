import React, { useState } from 'react';
import { X, Award, Shield, Sparkles } from 'lucide-react';
import { StudentHouse, HousePointCategory } from '../../../types/studentLife';
import { studentHouseService } from '../../../services/studentLife/studentHouseService';
import { studentService } from '../../../services/students/studentService';
import { UserSession } from '../../../types/auth';

interface AwardHousePointsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPointsAwarded: () => void;
  houses: StudentHouse[];
  preselectedHouseId?: string;
  session?: UserSession | null;
}

export const AwardHousePointsModal: React.FC<AwardHousePointsModalProps> = ({
  isOpen,
  onClose,
  onPointsAwarded,
  houses,
  preselectedHouseId,
  session,
}) => {
  const [selectedHouseId, setSelectedHouseId] = useState(preselectedHouseId || houses[0]?.id || '');
  const [points, setPoints] = useState(25);
  const [category, setCategory] = useState<HousePointCategory>('ACADEMIC_MERIT');
  const [reason, setReason] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const allStudents = studentService.getAllStudents();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedHouseId) {
      setError('Please select a student house.');
      return;
    }
    if (!reason.trim()) {
      setError('Please provide a specific justification/reason for awarding points.');
      return;
    }

    try {
      studentHouseService.awardHousePoints(
        {
          houseId: selectedHouseId,
          points: Number(points),
          category,
          reason: reason.trim(),
          studentId: selectedStudentId || undefined,
        },
        session
      );
      onPointsAwarded();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to award house points.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Award House Points & Merits</h2>
              <p className="text-xs text-slate-500">Add or deduct points for inter-house standing</p>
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
              Select House
            </label>
            <select
              value={selectedHouseId}
              onChange={(e) => setSelectedHouseId(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              {houses.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.houseName} ({h.totalPoints} pts · Rank #{h.rank})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Points (Delta)
              </label>
              <input
                type="number"
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                className="w-full text-sm font-mono tabular-nums px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                step="5"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Merit Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HousePointCategory)}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
              >
                <option value="ACADEMIC_MERIT">Academic Merit</option>
                <option value="SPORTS">Sports & Athletics</option>
                <option value="ARTS_CULTURE">Arts & Culture</option>
                <option value="COMMUNITY_SERVICE">Community Service</option>
                <option value="EVENT_WIN">Event Victory</option>
                <option value="DEBATE_ORATORY">Debate & Oratory</option>
                <option value="SPIRIT_FAIRPLAY">Spirit & Fairplay</option>
                <option value="DISCIPLINE_DEDUCTION">Discipline Deduction (-)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Specific Student (Optional)
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              <option value="">-- School-wide / General House Effort --</option>
              {allStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber} · {s.gradeLevel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Reason & Citation
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. 1st place in Inter-House Science Fair robotics demonstration..."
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
              <Sparkles className="w-3.5 h-3.5" />
              Award Points
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

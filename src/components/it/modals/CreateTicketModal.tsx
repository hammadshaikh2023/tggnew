import React, { useState } from 'react';
import {
  X,
  Headphones,
  AlertTriangle,
  Monitor,
  Laptop,
  Wifi,
  Printer,
  Tv,
  CheckCircle2,
} from 'lucide-react';
import {
  ITTicketType,
  ITTicketPriority,
  ITTicketImpact,
  ITTicketUrgency,
} from '../../../types/itServiceDesk';
import { itTicketService } from '../../../services/itServiceDesk';
import { UserSession } from '../../../types/auth';

interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const CreateTicketModal: React.FC<CreateTicketModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [type, setType] = useState<ITTicketType>('CLASSROOM_TECHNOLOGY');
  const [category, setCategory] = useState('Classroom Technology');
  const [subcategory, setSubcategory] = useState('Interactive Projector');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [impact, setImpact] = useState<ITTicketImpact>('CLASSROOM');
  const [urgency, setUrgency] = useState<ITTicketUrgency>('NORMAL');
  const [service, setService] = useState('Classroom Projector & Display Support');
  const [location, setLocation] = useState('Science Wing - Lab 201');
  const [department, setDepartment] = useState('Academic Faculty');
  const [assetTag, setAssetTag] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Please provide a title and detailed description.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      itTicketService.createTicket(
        {
          type,
          category,
          subcategory,
          title: title.trim(),
          description: description.trim(),
          impact,
          urgency,
          service,
          location: location.trim(),
          department,
          assetTag: assetTag.trim() || undefined,
          campusId: session.campusId || 'campus-main',
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create IT support ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Submit IT Support Ticket
              </h2>
              <p className="text-xs text-slate-500">
                Log a technology incident, classroom hardware defect, or software issue.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Ticket Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Ticket Category *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'CLASSROOM_TECHNOLOGY', label: 'Classroom AV / Projector', icon: Tv },
                { id: 'HARDWARE_SUPPORT', label: 'Laptop / PC Hardware', icon: Laptop },
                { id: 'NETWORK_SUPPORT', label: 'Wi-Fi & Network', icon: Wifi },
                { id: 'PRINTER_SUPPORT', label: 'Printer / Copier', icon: Printer },
                { id: 'SOFTWARE_SUPPORT', label: 'Software / Apps', icon: Monitor },
                { id: 'INCIDENT', label: 'System Outage', icon: AlertTriangle },
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = type === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setType(item.id as ITTicketType);
                      setCategory(item.label);
                    }}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-500'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="text-xs font-medium truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Issue Summary / Subject *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Ceiling projector in Room 302 not turning on"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Detailed Description & Steps to Reproduce *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue, any error messages displayed, and impact on teaching..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          {/* Impact and Urgency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Operational Impact *
              </label>
              <select
                value={impact}
                onChange={(e) => setImpact(e.target.value as ITTicketImpact)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="INDIVIDUAL">INDIVIDUAL (Single user affected)</option>
                <option value="CLASSROOM">CLASSROOM (Single class / teaching room)</option>
                <option value="DEPARTMENT">DEPARTMENT (Entire faculty wing / grade)</option>
                <option value="CAMPUS">CAMPUS (Entire campus facility)</option>
                <option value="SCHOOL_WIDE">SCHOOL_WIDE (All users / mission critical)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Urgency *
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as ITTicketUrgency)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="LOW">LOW (Can be resolved within several days)</option>
                <option value="NORMAL">NORMAL (Standard classroom requirement)</option>
                <option value="HIGH">HIGH (Impeding live active lesson)</option>
                <option value="CRITICAL">CRITICAL (Total disruption to teaching)</option>
              </select>
            </div>
          </div>

          {/* Location and Asset Tag */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Physical Location / Room Number *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Science Lab 204 or Main Staff Room"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Asset Tag (Optional)
              </label>
              <input
                type="text"
                value={assetTag}
                onChange={(e) => setAssetTag(e.target.value)}
                placeholder="e.g. TGG-AST-2024-000412"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 rounded-xl text-xs text-indigo-700 dark:text-indigo-300 flex items-center justify-between">
            <span>SLA Commitment: Tier 1 Helpdesk response target calculated on submit</span>
            <span className="font-bold">Auto-Triage Active</span>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Ticket'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

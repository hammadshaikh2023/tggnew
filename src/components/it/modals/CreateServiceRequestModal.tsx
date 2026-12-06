import React, { useState } from 'react';
import {
  X,
  Package,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { ITTicketUrgency, ITServiceCatalogItem } from '../../../types/itServiceDesk';
import { itServiceRequestService } from '../../../services/itServiceDesk';
import { UserSession } from '../../../types/auth';

interface CreateServiceRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const CreateServiceRequestModal: React.FC<CreateServiceRequestModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const catalog = itServiceRequestService.getCatalogItems();
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>(catalog[0]?.id || '');
  const [urgency, setUrgency] = useState<ITTicketUrgency>('NORMAL');
  const [businessJustification, setBusinessJustification] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentCatalogItem = catalog.find((c) => c.id === selectedCatalogId) || catalog[0];

  const handleCustomFieldChange = (fieldName: string, value: string) => {
    setCustomValues((prev) => ({
      ...prev,
      [fieldName]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessJustification.trim()) {
      setError('Please provide business/academic justification.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      itServiceRequestService.submitServiceRequest(
        {
          catalogItemId: currentCatalogItem.id,
          urgency,
          customFieldValues: customValues,
          businessJustification: businessJustification.trim(),
          targetCompletionDate: targetDate || undefined,
          campusId: session.campusId || 'campus-main',
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit service request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Request IT Service
              </h2>
              <p className="text-xs text-slate-500">
                Submit an approved catalog requisition for devices, software, or lab setup.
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Service Catalog Item *
            </label>
            <select
              value={selectedCatalogId}
              onChange={(e) => {
                setSelectedCatalogId(e.target.value);
                setCustomValues({});
              }}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {catalog.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  [{cat.category}] {cat.title} ({cat.approvalRequired ? 'Approval Required' : 'Direct'})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">
              {currentCatalogItem?.description}
            </p>
          </div>

          {/* Dynamic Required Fields */}
          {currentCatalogItem?.requiredFields.map((field) => (
            <div key={field.name}>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {field.label} {field.required && '*'}
              </label>
              {field.type === 'select' && field.options ? (
                <select
                  required={field.required}
                  value={customValues[field.name] || ''}
                  onChange={(e) => handleCustomFieldChange(field.name, e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="">-- Choose an option --</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type}
                  required={field.required}
                  value={customValues[field.name] || ''}
                  onChange={(e) => handleCustomFieldChange(field.name, e.target.value)}
                  placeholder={`Enter ${field.label.toLowerCase()}...`}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              )}
            </div>
          ))}

          {/* Business Justification */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Business / Pedagogical Justification *
            </label>
            <textarea
              required
              rows={2}
              value={businessJustification}
              onChange={(e) => setBusinessJustification(e.target.value)}
              placeholder="Explain how this equipment or service supports curriculum or administrative operations..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Urgency
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as ITTicketUrgency)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="LOW">LOW (Future Term)</option>
                <option value="NORMAL">NORMAL (Next 1-2 Weeks)</option>
                <option value="HIGH">HIGH (Immediate Lesson Requirement)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target Date (Optional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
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
              className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

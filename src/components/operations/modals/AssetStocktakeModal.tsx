import React, { useState } from 'react';
import { X, ClipboardCheck, CheckCircle2 } from 'lucide-react';
import { assetService } from '../../../services/operations/assetService';
import { UserSession } from '../../../types/auth';

interface AssetStocktakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStocktakeStarted?: () => void;
  session?: UserSession | null;
}

export const AssetStocktakeModal: React.FC<AssetStocktakeModalProps> = ({
  isOpen,
  onClose,
  onStocktakeStarted,
  session,
}) => {
  const [title, setTitle] = useState(`Q${Math.floor(new Date().getMonth() / 3) + 1} Equipment Stocktake`);
  const categories = assetService.getAllCategories();
  const [categoryId, setCategoryId] = useState('');
  const [targetLocationName, setTargetLocationName] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please provide a session title.');
      return;
    }

    try {
      assetService.createStocktakeSession(
        {
          campusId: session?.campusId || 'campus_tgg_main',
          campusName: session?.campusName || 'Main Campus',
          title: title.trim(),
          targetCategoryId: categoryId || undefined,
          targetLocationName: targetLocationName.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        session
      );

      onStocktakeStarted?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to start stocktake session.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Initiate Asset Stocktake</h2>
              <p className="text-xs text-slate-500">Scheduled equipment verification audit</p>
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
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Stocktake Session Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Science Pavilion Q3 Asset Audit"
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Category Scope (Optional)
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Categories (School-wide)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Building / Wing Scope (Optional)
            </label>
            <input
              type="text"
              value={targetLocationName}
              onChange={(e) => setTargetLocationName(e.target.value)}
              placeholder="e.g. Franklin Science Pavilion, All Labs"
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Audit Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Instructions for assigned counters, schedule windows..."
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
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
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-indigo-400" />
              Open Stocktake Session
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

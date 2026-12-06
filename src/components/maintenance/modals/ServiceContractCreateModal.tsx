import React, { useState } from 'react';
import { X, FileText, AlertTriangle, Building2, Calendar, DollarSign } from 'lucide-react';
import { serviceContractService } from '../../../services/maintenance/serviceContractService';
import { UserSession } from '../../../types/auth';

interface ServiceContractCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session?: UserSession | null;
}

export const ServiceContractCreateModal: React.FC<ServiceContractCreateModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [title, setTitle] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [vendorId, setVendorId] = useState('vnd_001');
  const [category, setCategory] = useState('HVAC & Cooling Systems');
  const [scopeOfWork, setScopeOfWork] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split('T')[0]
  );
  const [coverageDescription, setCoverageDescription] = useState('Full Parts & Labor Coverage');
  const [serviceFrequency, setServiceFrequency] = useState('Quarterly (4 visits/year)');
  const [includedVisitsCount, setIncludedVisitsCount] = useState(4);
  const [contractValueDollars, setContractValueDollars] = useState(3600);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !vendorName.trim()) {
      setError('Please provide both contract title and vendor name.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      serviceContractService.createContract(
        {
          title,
          vendorName,
          vendorId: `vnd_${Date.now()}`,
          category,
          scopeOfWork,
          startDate,
          endDate,
          coverageDescription,
          serviceFrequency,
          includedVisitsCount: Number(includedVisitsCount) || 4,
          contractValueReference: Math.round(Number(contractValueDollars) * 100),
          notes,
          campusId: session?.campusId || 'campus_main',
          campusName: 'Main Senior Campus',
          organizationId: session?.organizationId || 'org_the_great_garden',
        },
        session
      );

      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err?.message || 'Failed to create service contract.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Add Service Contract</h2>
              <p className="text-xs text-slate-400">
                Register vendor SLA agreement, warranty, or annual maintenance contract (AMC)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1.5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contract Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Annual Chillers & HVAC Comprehensive Maintenance"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vendor / Service Contractor <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="e.g. Trane Commercial HVAC Solutions"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. HVAC, Elevator, Fire Safety"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Frequency</label>
              <input
                type="text"
                value={serviceFrequency}
                onChange={(e) => setServiceFrequency(e.target.value)}
                placeholder="e.g. Quarterly"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Included Visits</label>
              <input
                type="number"
                min="1"
                value={includedVisitsCount}
                onChange={(e) => setIncludedVisitsCount(parseInt(e.target.value) || 1)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Value Reference ($)</label>
              <input
                type="number"
                min="0"
                value={contractValueDollars}
                onChange={(e) => setContractValueDollars(parseFloat(e.target.value) || 0)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Coverage & SLA Terms
            </label>
            <input
              type="text"
              value={coverageDescription}
              onChange={(e) => setCoverageDescription(e.target.value)}
              placeholder="e.g. 24/7 emergency response within 2 hours, all filters and refrigerant included"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Scope of Work & Notes
            </label>
            <textarea
              rows={2}
              value={scopeOfWork}
              onChange={(e) => setScopeOfWork(e.target.value)}
              placeholder="Summary of deliverables, covered equipment serials, and contact persons..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              {isSubmitting ? 'Saving...' : 'Register Contract'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

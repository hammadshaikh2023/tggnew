import React, { useState } from 'react';
import { X, Wrench, CheckCircle2, RotateCw } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { procurementDataQualityService } from '../../../services/procurement/procurementDataQualityService';

interface ProcurementCorrectionModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ProcurementCorrectionModal: React.FC<ProcurementCorrectionModalProps> = ({
  session,
  isOpen,
  onClose,
}) => {
  const [entityType, setEntityType] = useState<'REQUISITION' | 'VENDOR' | 'QUOTATION' | 'PO' | 'GOODS_RECEIPT'>('REQUISITION');
  const [entityIdentifier, setEntityIdentifier] = useState('');
  const [correctionField, setCorrectionField] = useState('');
  const [originalValue, setOriginalValue] = useState('');
  const [requestedValue, setRequestedValue] = useState('');
  const [reason, setReason] = useState('');

  const [corrections, setCorrections] = useState(() => procurementDataQualityService.getAllCorrections());

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityIdentifier || !correctionField || !reason.trim()) {
      alert('Please fill out all required correction fields.');
      return;
    }

    try {
      procurementDataQualityService.requestCorrection(
        {
          campusId: session?.campusId || 'campus_main',
          entityType,
          entityId: `entity_${Date.now()}`,
          entityIdentifier,
          correctionField,
          originalValue,
          requestedValue,
          reason,
        },
        session
      );
      setCorrections(procurementDataQualityService.getAllCorrections());
      setEntityIdentifier('');
      setCorrectionField('');
      setOriginalValue('');
      setRequestedValue('');
      setReason('');
      alert('Correction request logged for administrative review.');
    } catch (err: any) {
      alert(err.message || 'Error logging correction');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Procurement Data Correction Workflow</h2>
              <p className="text-xs text-slate-500">
                Controlled correction request for posted documents without silent mutations
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-4 flex-1 pr-1 text-xs">
          <form onSubmit={handleSubmit} className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Entity Domain *</label>
                <select
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value as any)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="REQUISITION">Requisition</option>
                  <option value="VENDOR">Vendor Profile</option>
                  <option value="PO">Purchase Order</option>
                  <option value="GOODS_RECEIPT">Goods Receipt</option>
                  <option value="QUOTATION">Quotation Record</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Record Number / Identifier *</label>
                <input
                  type="text"
                  required
                  value={entityIdentifier}
                  onChange={(e) => setEntityIdentifier(e.target.value)}
                  placeholder="e.g. TGG-PO-2026-000001"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Field for Correction *</label>
                <input
                  type="text"
                  required
                  value={correctionField}
                  onChange={(e) => setCorrectionField(e.target.value)}
                  placeholder="e.g. billingAddress, destinationLocation, lineItemNote"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Original Recorded Value</label>
                <input
                  type="text"
                  value={originalValue}
                  onChange={(e) => setOriginalValue(e.target.value)}
                  placeholder="Current value"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Requested Corrected Value *</label>
                <input
                  type="text"
                  required
                  value={requestedValue}
                  onChange={(e) => setRequestedValue(e.target.value)}
                  placeholder="New value"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Operational Justification *</label>
                <textarea
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="State the formal audit reason for this correction..."
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white h-16"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg shadow-xs"
              >
                Log Correction Request
              </button>
            </div>
          </form>

          {/* Past Correction Requests */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
              Past Correction Requests ({corrections.length})
            </h4>
            {corrections.map((c) => (
              <div key={c.id} className="p-3 bg-white rounded-lg border border-slate-200 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {c.entityType} ({c.entityIdentifier}) • Field: {c.correctionField}
                  </span>
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                    {c.status}
                  </span>
                </div>
                <div className="text-slate-600">
                  From <code className="bg-slate-100 px-1 py-0.2 rounded">{String(c.originalValue)}</code> to{' '}
                  <code className="bg-slate-100 px-1 py-0.2 rounded font-bold text-slate-900">{String(c.requestedValue)}</code>
                </div>
                <div className="text-[11px] text-slate-400">
                  By {c.requestedByUserName} on {new Date(c.requestedAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { X, Plus, Trash2, FileText, Package, Laptop, AlertCircle } from 'lucide-react';
import { RequisitionPriority, PurchaseRequisition } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { requisitionService } from '../../../services/procurement/requisitionService';
import { inventoryService } from '../../../services/operations/inventoryService';
import { assetService } from '../../../services/operations/assetService';
import { vendorService } from '../../../services/procurement/vendorService';
import { MoneyUtil } from '../../../utils/money';

interface PurchaseRequisitionCreateModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  onClose: () => void;
  onCreated: (req: PurchaseRequisition) => void;
}

interface TempLine {
  itemType: 'INVENTORY' | 'ASSET' | 'SERVICE' | 'NEW_ITEM_REQUESTED';
  inventoryItemId?: string;
  assetClassId?: string;
  description: string;
  quantity: number;
  unitOfMeasure: string;
  estimatedUnitPriceMajor: number; // e.g. 45.00
  destinationLocationId?: string;
  preferredVendorId?: string;
  notes?: string;
}

export const PurchaseRequisitionCreateModal: React.FC<PurchaseRequisitionCreateModalProps> = ({
  session,
  isOpen,
  onClose,
  onCreated,
}) => {
  const [departmentName, setDepartmentName] = useState('Information Technology');
  const [departmentId, setDepartmentId] = useState('dept_it');
  const [purpose, setPurpose] = useState('');
  const [priority, setPriority] = useState<RequisitionPriority>('NORMAL');
  const [requiredDate, setRequiredDate] = useState(
    new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split('T')[0]
  );
  const [budgetCode, setBudgetCode] = useState('BUD-2026-IT-CAPEX');
  const [costCenter, setCostCenter] = useState('CC-ACAD-IT');
  const [notes, setNotes] = useState('');

  const [lines, setLines] = useState<TempLine[]>([
    {
      itemType: 'INVENTORY',
      description: '',
      quantity: 1,
      unitOfMeasure: 'EACH',
      estimatedUnitPriceMajor: 0,
    },
  ]);

  if (!isOpen) return null;

  const inventoryItems = inventoryService.getAllItems();
  const assetClasses = assetService.getAllClasses();
  const vendors = vendorService.getAllVendors();

  const handleAddLine = () => {
    setLines([
      ...lines,
      {
        itemType: 'INVENTORY',
        description: '',
        quantity: 1,
        unitOfMeasure: 'EACH',
        estimatedUnitPriceMajor: 0,
      },
    ]);
  };

  const handleRemoveLine = (idx: number) => {
    if (lines.length <= 1) return;
    setLines(lines.filter((_, i) => i !== idx));
  };

  const handleUpdateLine = (idx: number, updates: Partial<TempLine>) => {
    const updated = [...lines];
    updated[idx] = { ...updated[idx], ...updates };

    // Auto-fill from inventory item if selected
    if (updates.inventoryItemId) {
      const inv = inventoryItems.find((i) => i.id === updates.inventoryItemId);
      if (inv) {
        updated[idx].description = inv.itemName;
        updated[idx].unitOfMeasure = inv.unitOfMeasure;
        if (inv.unitCostReference) {
          updated[idx].estimatedUnitPriceMajor = MoneyUtil.toMajorUnits(inv.unitCostReference);
        }
      }
    }

    // Auto-fill from asset class if selected
    if (updates.assetClassId) {
      const ac = assetClasses.find((c) => c.id === updates.assetClassId);
      if (ac && !updated[idx].description) {
        updated[idx].description = `${ac.name} unit`;
      }
    }

    setLines(updated);
  };

  const calculatedTotalMajor = lines.reduce(
    (acc, curr) => acc + (curr.quantity || 0) * (curr.estimatedUnitPriceMajor || 0),
    0
  );

  const handleSubmit = (submitImmediately: boolean) => {
    if (!purpose.trim()) {
      alert('Please state the purpose of this procurement request.');
      return;
    }

    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].description.trim()) {
        alert(`Please provide a description for line ${i + 1}.`);
        return;
      }
      if (lines[i].quantity <= 0) {
        alert(`Quantity must be greater than zero on line ${i + 1}.`);
        return;
      }
    }

    try {
      const newReq = requisitionService.createRequisition(
        {
          campusId: session?.campusId || 'campus_main',
          campusName: 'Main Campus',
          departmentId,
          departmentName,
          requiredDate,
          purpose,
          priority,
          budgetCode,
          costCenter,
          notes,
          submitImmediately,
          lines: lines.map((l) => ({
            itemType: l.itemType,
            inventoryItemId: l.inventoryItemId,
            inventoryItemCode: l.inventoryItemId
              ? inventoryItems.find((i) => i.id === l.inventoryItemId)?.itemCode
              : undefined,
            assetClassId: l.assetClassId,
            assetClassName: l.assetClassId
              ? assetClasses.find((c) => c.id === l.assetClassId)?.name
              : undefined,
            description: l.description,
            quantity: l.quantity,
            unitOfMeasure: l.unitOfMeasure,
            estimatedUnitCost: MoneyUtil.toMinorUnits(l.estimatedUnitPriceMajor),
            destinationLocationId: l.destinationLocationId,
            preferredVendorId: l.preferredVendorId,
            preferredVendorName: l.preferredVendorId
              ? vendors.find((v) => v.id === l.preferredVendorId)?.legalName
              : undefined,
            notes: l.notes,
          })),
        },
        session
      );

      onCreated(newReq);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error creating requisition');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-xl border border-slate-200 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">New Purchase Requisition</h2>
              <p className="text-xs text-slate-500">Draft or submit a departmental procurement request</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* Top Section: Header details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Department *</label>
              <select
                value={departmentName}
                onChange={(e) => {
                  setDepartmentName(e.target.value);
                  setDepartmentId(
                    e.target.value === 'Information Technology'
                      ? 'dept_it'
                      : e.target.value === 'Science Department'
                      ? 'dept_science'
                      : 'dept_admin'
                  );
                }}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Information Technology">Information Technology</option>
                <option value="Science Department">Science Department</option>
                <option value="Physical Education & Athletics">Physical Education & Athletics</option>
                <option value="Campus Administration">Campus Administration</option>
                <option value="Senior Library">Senior Library</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Required By Date *</label>
              <input
                type="date"
                required
                value={requiredDate}
                onChange={(e) => setRequiredDate(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as RequisitionPriority)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="LOW">Low Priority</option>
                <option value="NORMAL">Normal Priority</option>
                <option value="HIGH">High Priority</option>
                <option value="URGENT">Urgent Priority</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="font-semibold text-slate-700 block mb-1">Purpose / Justification *</label>
              <input
                type="text"
                required
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="e.g. Computer Lab 3 Hardware Refresh for Senior AI Curriculum"
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Budget Code Ref</label>
              <input
                type="text"
                value={budgetCode}
                onChange={(e) => setBudgetCode(e.target.value)}
                placeholder="e.g. BUD-2026-IT-CAPEX"
                className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Cost Center</label>
              <input
                type="text"
                value={costCenter}
                onChange={(e) => setCostCenter(e.target.value)}
                placeholder="e.g. CC-ACAD-IT"
                className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Internal Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any vendor or specification notes..."
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              />
            </div>
          </div>

          {/* Section 2: Requisition Line Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Requisition Line Items ({lines.length})
              </h3>
              <button
                type="button"
                onClick={handleAddLine}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line
              </button>
            </div>

            <div className="space-y-3">
              {lines.map((line, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 pb-1 border-b border-slate-100">
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center font-mono text-[11px]">
                        {idx + 1}
                      </span>
                      <span>Item Line</span>
                    </span>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(idx)}
                        className="text-rose-500 hover:text-rose-700 flex items-center gap-1 text-[11px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="text-slate-500 block mb-1">Item Category</label>
                      <select
                        value={line.itemType}
                        onChange={(e) =>
                          handleUpdateLine(idx, {
                            itemType: e.target.value as any,
                            inventoryItemId: undefined,
                            assetClassId: undefined,
                          })
                        }
                        className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs"
                      >
                        <option value="INVENTORY">Inventory / Consumable</option>
                        <option value="ASSET">Capital Asset / Equipment</option>
                        <option value="NEW_ITEM_REQUESTED">New Item (Unregistered)</option>
                        <option value="SERVICE">Service</option>
                      </select>
                    </div>

                    {line.itemType === 'INVENTORY' && (
                      <div className="sm:col-span-3">
                        <label className="text-slate-500 block mb-1">Select Existing Inventory Item</label>
                        <select
                          value={line.inventoryItemId || ''}
                          onChange={(e) => handleUpdateLine(idx, { inventoryItemId: e.target.value })}
                          className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs"
                        >
                          <option value="">Choose item or enter description below...</option>
                          {inventoryItems.map((inv) => (
                            <option key={inv.id} value={inv.id}>
                              {inv.itemCode} — {inv.itemName} ({inv.currentAvailableStock} {inv.unitOfMeasure} available)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {line.itemType === 'ASSET' && (
                      <div className="sm:col-span-3">
                        <label className="text-slate-500 block mb-1">Select Asset Class (Future Registration)</label>
                        <select
                          value={line.assetClassId || ''}
                          onChange={(e) => handleUpdateLine(idx, { assetClassId: e.target.value })}
                          className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs"
                        >
                          <option value="">Select Asset Class...</option>
                          {assetClasses.map((ac) => (
                            <option key={ac.id} value={ac.id}>
                              {ac.code} — {ac.name} ({ac.categoryName})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                    <div className="sm:col-span-3">
                      <label className="text-slate-500 block mb-1">Description / Spec *</label>
                      <input
                        type="text"
                        required
                        value={line.description}
                        onChange={(e) => handleUpdateLine(idx, { description: e.target.value })}
                        placeholder="Detailed specification or product model..."
                        className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-slate-500 block mb-1">Quantity *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={line.quantity}
                        onChange={(e) =>
                          handleUpdateLine(idx, { quantity: parseInt(e.target.value, 10) || 1 })
                        }
                        className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-slate-500 block mb-1">Unit</label>
                      <input
                        type="text"
                        value={line.unitOfMeasure}
                        onChange={(e) => handleUpdateLine(idx, { unitOfMeasure: e.target.value })}
                        className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-slate-500 block mb-1">Est. Unit Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={line.estimatedUnitPriceMajor}
                        onChange={(e) =>
                          handleUpdateLine(idx, {
                            estimatedUnitPriceMajor: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Total & Actions */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-slate-500 text-xs">Estimated Requisition Total: </span>
              <strong className="text-base font-bold text-slate-900 ml-1">
                ${calculatedTotalMajor.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                className="px-4 py-2 border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold rounded-lg shadow-2xs"
              >
                Save as Draft
              </button>
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-xs"
              >
                Submit Requisition
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

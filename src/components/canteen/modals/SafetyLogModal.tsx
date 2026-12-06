import React, { useState } from 'react';
import { EquipmentCategory } from '../../../types/canteen';
import { canteenService } from '../../../services/canteen/canteenService';

interface SafetyLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogged: () => void;
}

const EQUIPMENT_PRESETS: Array<{
  name: string;
  category: EquipmentCategory;
  location: string;
  min: number;
  max: number;
}> = [
  { name: 'Walk-In Meat & Poultry Chiller #1', category: 'CHILLER_REFRIGERATOR', location: 'Kitchen Cold Room', min: 0, max: 4 },
  { name: 'Deep Freeze Vault #1', category: 'FREEZER', location: 'Kitchen Cold Room', min: -24, max: -18 },
  { name: 'Dairy & Produce Reach-in Fridge', category: 'CHILLER_REFRIGERATOR', location: 'Prep Line', min: 1, max: 4 },
  { name: 'Main Hot Steam Bain-Marie Bar', category: 'BAIN_MARIE', location: 'Serving Counter 1', min: 65, max: 85 },
  { name: 'Holding Cabinet #2 (Bakery/Snacks)', category: 'HOT_HOLDING_CABINET', location: 'Serving Counter 2', min: 60, max: 80 },
];

export const SafetyLogModal: React.FC<SafetyLogModalProps> = ({ isOpen, onClose, onLogged }) => {
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const [temperature, setTemperature] = useState('');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const currentPreset = EQUIPMENT_PRESETS[selectedPresetIndex];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(temperature);
    if (isNaN(val)) return;

    canteenService.safety.recordTemperature({
      organizationId: 'org-tgg-main',
      campusId: 'campus-garden-high',
      outletId: 'out-1',
      equipmentName: currentPreset.name,
      equipmentCategory: currentPreset.category,
      location: currentPreset.location,
      recordedAt: new Date().toISOString(),
      measuredTemperatureC: val,
      targetTempMinC: currentPreset.min,
      targetTempMaxC: currentPreset.max,
      recordedByStaffId: 'emp-canteen-mgr',
      recordedByStaffName: 'Chef Antoine Laurent',
      correctiveActionTaken: notes.trim() || undefined,
    });

    onLogged();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-bold text-white">Log Appliance Temperature (HACCP)</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-sm">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Equipment Unit</label>
            <select
              value={selectedPresetIndex}
              onChange={(e) => setSelectedPresetIndex(parseInt(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
            >
              {EQUIPMENT_PRESETS.map((p, i) => (
                <option key={i} value={i}>
                  {p.name} ({p.min}°C to {p.max}°C)
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>Category:</span>
              <span className="text-white font-medium">{currentPreset.category}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Standard Safe Range:</span>
              <span className="text-emerald-400 font-mono font-bold">
                {currentPreset.min}°C to {currentPreset.max}°C
              </span>
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Measured Temperature (°C) *</label>
            <input
              type="number"
              step="0.1"
              required
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              placeholder="e.g. 2.4"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white font-mono text-base focus:outline-none"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Observations / Corrective Action (if out of range)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Defrost cycle active; monitored after 15m"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg"
            >
              Submit Temperature Log
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Bus, X, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { VehicleType, AccessibilityFeature } from '../../types/transport';
import { Button } from '../ui/Button';

interface CreateVehicleModalProps {
  vehicleTypes: VehicleType[];
  fleetPrefix: string;
  nextVehicleNumber: number;
  onClose: () => void;
  onSubmit: (data: {
    fleetNumber: string;
    registrationNumber: string;
    vehicleTypeId: string;
    make: string;
    model: string;
    year: number;
    seatingCapacity: number;
    operationalCapacity: number;
    accessibilityFeatures: AccessibilityFeature[];
    acAvailable: boolean;
    speedGovernorInstalled: boolean;
    registrationExpiryDate: string;
    insuranceExpiryDate: string;
    fitnessExpiryDate?: string;
  }) => void;
}

const ALL_FEATURES: { id: AccessibilityFeature; label: string }[] = [
  { id: 'wheelchair_lift', label: 'Wheelchair Lift / Ramp' },
  { id: 'child_safety_harness', label: 'Child Safety Harnesses' },
  { id: 'first_aid_kit', label: 'Certified First Aid Kit' },
  { id: 'fire_extinguisher', label: 'Fire Extinguisher' },
  { id: 'emergency_exit_buzzer', label: 'Emergency Door Buzzer' },
  { id: 'cctv_surveillance', label: 'Interior CCTV Camera' },
];

export const CreateVehicleModal: React.FC<CreateVehicleModalProps> = ({
  vehicleTypes,
  fleetPrefix,
  nextVehicleNumber,
  onClose,
  onSubmit,
}) => {
  const [fleetNumber, setFleetNumber] = useState(
    `${fleetPrefix}${String(nextVehicleNumber).padStart(3, '0')}`
  );
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [vehicleTypeId, setVehicleTypeId] = useState(vehicleTypes[0]?.id || '');
  const [make, setMake] = useState('Blue Bird');
  const [model, setModel] = useState('Vision Transit');
  const [year, setYear] = useState(2023);
  const [seatingCapacity, setSeatingCapacity] = useState(44);
  const [operationalCapacity, setOperationalCapacity] = useState(38);
  const [accessibilityFeatures, setAccessibilityFeatures] = useState<AccessibilityFeature[]>([
    'first_aid_kit',
    'fire_extinguisher',
    'child_safety_harness',
  ]);
  const [acAvailable, setAcAvailable] = useState(true);
  const [speedGovernorInstalled, setSpeedGovernorInstalled] = useState(true);
  const [registrationExpiryDate, setRegistrationExpiryDate] = useState('2027-06-30');
  const [insuranceExpiryDate, setInsuranceExpiryDate] = useState('2027-05-15');
  const [fitnessExpiryDate, setFitnessExpiryDate] = useState('2027-04-10');

  const toggleFeature = (feat: AccessibilityFeature) => {
    setAccessibilityFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat]
    );
  };

  const handlePhysicalSeatsChange = (val: number) => {
    setSeatingCapacity(val);
    if (operationalCapacity > val) {
      setOperationalCapacity(val);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fleetNumber.trim() || !registrationNumber.trim() || !vehicleTypeId) return;

    onSubmit({
      fleetNumber: fleetNumber.trim().toUpperCase(),
      registrationNumber: registrationNumber.trim().toUpperCase(),
      vehicleTypeId,
      make: make.trim(),
      model: model.trim(),
      year,
      seatingCapacity,
      operationalCapacity: Math.min(operationalCapacity, seatingCapacity),
      accessibilityFeatures,
      acAvailable,
      speedGovernorInstalled,
      registrationExpiryDate,
      insuranceExpiryDate,
      fitnessExpiryDate: fitnessExpiryDate || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Register Fleet Vehicle
              </h2>
              <p className="text-xs text-slate-500">
                Enroll school bus, van, or shuttle with certified operational capacity.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Identifiers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Fleet Number *</label>
              <input
                type="text"
                required
                value={fleetNumber}
                onChange={(e) => setFleetNumber(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Plate / Registration # *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. CA-SCH-7721"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Vehicle Type *</label>
              <select
                value={vehicleTypeId}
                onChange={(e) => setVehicleTypeId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                {vehicleTypes.map((vt) => (
                  <option key={vt.id} value={vt.id}>
                    {vt.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Make, Model, Year */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Make / Brand</label>
              <input
                type="text"
                value={make}
                onChange={(e) => setMake(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Model</label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Manufacture Year</label>
              <input
                type="number"
                min="2000"
                max="2030"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* Seating Capacities */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">
                Seating & Safe Operational Capacity
              </span>
              <span className="text-[11px] text-slate-500">
                Physical seats vs student safety quota
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Physical Seating Capacity
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={seatingCapacity}
                  onChange={(e) => handlePhysicalSeatsChange(Number(e.target.value))}
                  className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
                />
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  Total factory-installed seat belts/cushions.
                </span>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Safe Operational Student Capacity *
                </label>
                <input
                  type="number"
                  min="1"
                  max={seatingCapacity}
                  value={operationalCapacity}
                  onChange={(e) => setOperationalCapacity(Number(e.target.value))}
                  className="w-full p-2.5 border border-slate-200 rounded-lg bg-white font-bold text-emerald-700"
                />
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  Capped for backpacks, safety comfort, or aisle clearance.
                </span>
              </div>
            </div>
          </div>

          {/* Safety Equipment & Features */}
          <div className="space-y-2">
            <label className="block text-slate-700 font-semibold">
              Safety Equipment & Accessibility Features
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_FEATURES.map((feat) => (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => toggleFeature(feat.id)}
                  className={`p-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                    accessibilityFeatures.includes(feat.id)
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      accessibilityFeatures.includes(feat.id)
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300'
                    }`}
                  >
                    {accessibilityFeatures.includes(feat.id) && (
                      <CheckCircle2 className="w-3 h-3" />
                    )}
                  </div>
                  <span className="text-[11px] font-medium leading-tight">{feat.label}</span>
                </button>
              ))}
            </div>

            <div className="flex gap-4 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acAvailable}
                  onChange={(e) => setAcAvailable(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-slate-800 font-semibold">Air Conditioning (A/C)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={speedGovernorInstalled}
                  onChange={(e) => setSpeedGovernorInstalled(e.target.checked)}
                  className="rounded text-purple-600 focus:ring-purple-500"
                />
                <span className="text-slate-800 font-semibold">Speed Governor / Limiter</span>
              </label>
            </div>
          </div>

          {/* Compliance & Regulatory Expiries */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Registration Expiry *
              </label>
              <input
                type="date"
                required
                value={registrationExpiryDate}
                onChange={(e) => setRegistrationExpiryDate(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Insurance Expiry *
              </label>
              <input
                type="date"
                required
                value={insuranceExpiryDate}
                onChange={(e) => setInsuranceExpiryDate(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Fitness Cert Expiry</label>
              <input
                type="date"
                value={fitnessExpiryDate}
                onChange={(e) => setFitnessExpiryDate(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!fleetNumber || !registrationNumber}
            >
              Register Vehicle
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { MapPin, X, Navigation } from 'lucide-react';
import { TransportStop } from '../../types/transport';
import { Button } from '../ui/Button';

interface CreateStopModalProps {
  initialStop?: TransportStop | null;
  stopPrefix: string;
  nextStopNumber: number;
  onClose: () => void;
  onSubmit: (data: {
    stopCode: string;
    name: string;
    address: string;
    landmark?: string;
    latitude?: number;
    longitude?: number;
    pickupEnabled: boolean;
    dropoffEnabled: boolean;
    status: TransportStop['status'];
  }) => void;
}

export const CreateStopModal: React.FC<CreateStopModalProps> = ({
  initialStop,
  stopPrefix,
  nextStopNumber,
  onClose,
  onSubmit,
}) => {
  const [stopCode, setStopCode] = useState(
    initialStop?.stopCode || `${stopPrefix}${String(nextStopNumber).padStart(3, '0')}`
  );
  const [name, setName] = useState(initialStop?.name || '');
  const [address, setAddress] = useState(initialStop?.address || '');
  const [landmark, setLandmark] = useState(initialStop?.landmark || '');
  const [latitude, setLatitude] = useState<string>(
    initialStop?.latitude ? String(initialStop.latitude) : ''
  );
  const [longitude, setLongitude] = useState<string>(
    initialStop?.longitude ? String(initialStop.longitude) : ''
  );
  const [pickupEnabled, setPickupEnabled] = useState(
    initialStop ? initialStop.pickupEnabled : true
  );
  const [dropoffEnabled, setDropoffEnabled] = useState(
    initialStop ? initialStop.dropoffEnabled : true
  );
  const [status, setStatus] = useState<TransportStop['status']>(
    initialStop?.status || 'ACTIVE'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stopCode.trim() || !name.trim() || !address.trim()) return;

    onSubmit({
      stopCode: stopCode.trim().toUpperCase(),
      name: name.trim(),
      address: address.trim(),
      landmark: landmark.trim() || undefined,
      latitude: latitude ? parseFloat(latitude) : undefined,
      longitude: longitude ? parseFloat(longitude) : undefined,
      pickupEnabled,
      dropoffEnabled,
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {initialStop ? 'Edit Waypoint Stop' : 'Register Transport Stop'}
              </h2>
              <p className="text-xs text-slate-500">
                Official boarding point for student transit and route sequencing.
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Stop Code *</label>
              <input
                type="text"
                required
                value={stopCode}
                onChange={(e) => setStopCode(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-semibold mb-1">Stop Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Maple Heights Junction"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Street Address *</label>
            <input
              type="text"
              required
              placeholder="e.g. 742 Evergreen Terrace, North Gate"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Prominent Landmark / Waiting Point
            </label>
            <input
              type="text"
              placeholder="e.g. In front of Community Library shelter"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg"
            />
          </div>

          {/* Coordinates (Optional) */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
              <Navigation className="w-3.5 h-3.5 text-slate-500" />
              <span>GPS Coordinates (Optional)</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 text-[11px] mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. 37.7749"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-slate-500 text-[11px] mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. -122.4194"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>
          </div>

          {/* Capabilities & Status */}
          <div className="space-y-2 pt-1">
            <label className="block text-slate-700 font-semibold">Stop Capabilities</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pickupEnabled}
                  onChange={(e) => setPickupEnabled(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-slate-800">Morning Pickup Point</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dropoffEnabled}
                  onChange={(e) => setDropoffEnabled(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-slate-800">Afternoon Drop-off Point</span>
              </label>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Operational Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
            >
              <option value="ACTIVE">Active (Available for routes)</option>
              <option value="SUSPENDED">Suspended (Under road maintenance/closed)</option>
            </select>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={!name || !address}>
              {initialStop ? 'Update Stop' : 'Save Stop'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

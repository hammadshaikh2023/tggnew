import React, { useState } from 'react';
import { X, Building, Check } from 'lucide-react';
import { RoomModel, RoomType, RoomFeature, RoomFeatureKey, BuildingModel, FloorModel } from '../../types/timetable';
import { SEED_ROOM_FEATURES } from '../../db/timetableSeeds';
import { Button } from '../ui/Button';

interface RoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (roomData: Partial<RoomModel>) => void;
  initialData?: RoomModel | null;
  buildings: BuildingModel[];
  floors: FloorModel[];
}

export const RoomModal: React.FC<RoomModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  buildings,
  floors,
}) => {
  const [name, setName] = useState(initialData?.name || '');
  const [roomNumber, setRoomNumber] = useState(initialData?.roomNumber || '');
  const [code, setCode] = useState(initialData?.code || '');
  const [buildingId, setBuildingId] = useState(initialData?.buildingId || buildings[0]?.id || '');
  const [floorNumber, setFloorNumber] = useState(initialData?.floorNumber ?? 0);
  const [capacity, setCapacity] = useState<number>(initialData?.capacity || 30);
  const [roomType, setRoomType] = useState<RoomType>(initialData?.roomType || 'classroom');
  const [features, setFeatures] = useState<RoomFeature[]>(initialData?.features || ['projector', 'wifi']);
  const [status, setStatus] = useState<'available' | 'maintenance' | 'reserved'>(
    initialData?.status || 'available'
  );
  const [wingOrBlock, setWingOrBlock] = useState(initialData?.wingOrBlock || '');
  const [description, setDescription] = useState(initialData?.description || '');

  if (!isOpen) return null;

  const toggleFeature = (feat: RoomFeature) => {
    if (features.includes(feat)) {
      setFeatures(features.filter((f) => f !== feat));
    } else {
      setFeatures([...features, feat]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedBld = buildings.find((b) => b.id === buildingId);
    const floorLabel = floorNumber === 0 ? 'Ground Floor' : `${floorNumber}st Floor`;

    onSave({
      name,
      roomNumber,
      code: code || `RM-${roomNumber}`,
      building: selectedBld ? selectedBld.name : 'Main Academic Hall',
      buildingId,
      floor: floorLabel,
      floorNumber: Number(floorNumber),
      capacity: Number(capacity),
      roomType,
      features,
      status,
      wingOrBlock,
      description,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 my-8 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {initialData ? 'Edit Room / Facility' : 'Register New Room / Facility'}
              </h3>
              <p className="text-xs text-slate-500">Define classroom, lab, auditorium capacity and equipment</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Room Display Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Faraday Physics Lab 1, Room 101"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Room / Door Number *</label>
              <input
                type="text"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="e.g. 101, PHY-01"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Facility Type *</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as RoomType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              >
                <option value="classroom">Classroom (General)</option>
                <option value="laboratory">Science Laboratory</option>
                <option value="computer_lab">Computer & Tech Lab</option>
                <option value="auditorium">Auditorium / Theatre</option>
                <option value="library">Library & Reading</option>
                <option value="sports_hall">Sports Hall / Gymnasium</option>
                <option value="art_studio">Fine Art Studio</option>
                <option value="music_room">Acoustic Music Room</option>
                <option value="seminar_room">Seminar Suite</option>
                <option value="other">Other Facility</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Seating Capacity *</label>
              <input
                type="number"
                min="1"
                max="1000"
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Operating Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              >
                <option value="available">Available / Active</option>
                <option value="maintenance">Under Maintenance</option>
                <option value="reserved">Reserved / Restricted</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Building</label>
              <select
                value={buildingId}
                onChange={(e) => setBuildingId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Floor Level</label>
              <select
                value={floorNumber}
                onChange={(e) => setFloorNumber(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              >
                <option value={0}>Ground Floor (GF)</option>
                <option value={1}>1st Floor (F1)</option>
                <option value={2}>2nd Floor (F2)</option>
                <option value={3}>3rd Floor (F3)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Wing / Block Tag</label>
              <input
                type="text"
                value={wingOrBlock}
                onChange={(e) => setWingOrBlock(e.target.value)}
                placeholder="e.g. North Wing, STEM Block"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>
          </div>

          {/* Features / Amenities */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Room Equipment & Amenities ({features.length} selected)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl">
              {SEED_ROOM_FEATURES.map((feat) => {
                const isSelected = features.includes(feat.key);
                return (
                  <button
                    key={feat.key}
                    type="button"
                    onClick={() => toggleFeature(feat.key as RoomFeatureKey)}
                    className={`flex items-center gap-1.5 p-2 rounded-lg text-left text-xs font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 text-emerald-950 border-emerald-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div
                      className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center border text-white ${
                        isSelected ? 'bg-emerald-600 border-emerald-600' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5" />}
                    </div>
                    <span className="truncate">{feat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Facility Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Equipped with fume extraction hoods and high-definition laser projector..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-emerald-600 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {initialData ? 'Update Room' : 'Register Room'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

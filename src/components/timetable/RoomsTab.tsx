import React, { useState } from 'react';
import {
  Building,
  Plus,
  Search,
  Filter,
  Users,
  Edit2,
  Trash2,
  CheckCircle2,
  Wrench,
  Sparkles,
  Layers,
  Archive,
} from 'lucide-react';
import { RoomModel, RoomType, RoomFeature, BuildingModel, FloorModel } from '../../types/timetable';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { RoomModal } from './RoomModal';

interface RoomsTabProps {
  rooms: RoomModel[];
  buildings: BuildingModel[];
  floors: FloorModel[];
  onCreateRoom: (roomData: Partial<RoomModel>) => void;
  onUpdateRoom: (id: string, roomData: Partial<RoomModel>) => void;
  onDeleteRoom: (id: string) => void;
  onToggleStatus: (id: string, currentStatus: string) => void;
}

export const RoomsTab: React.FC<RoomsTabProps> = ({
  rooms,
  buildings,
  floors,
  onCreateRoom,
  onUpdateRoom,
  onDeleteRoom,
  onToggleStatus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomModel | null>(null);

  const filteredRooms = rooms.filter((r) => {
    if (selectedBuilding !== 'all' && r.buildingId !== selectedBuilding) return false;
    if (selectedType !== 'all' && r.roomType !== selectedType) return false;
    if (selectedStatus !== 'all' && r.status !== selectedStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = r.name.toLowerCase().includes(q);
      const matchCode = r.code.toLowerCase().includes(q);
      const matchBld = r.building.toLowerCase().includes(q);
      const matchNum = r.roomNumber.toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchBld && !matchNum) return false;
    }
    return true;
  });

  const handleOpenCreate = () => {
    setEditingRoom(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (room: RoomModel) => {
    setEditingRoom(room);
    setIsModalOpen(true);
  };

  const handleSaveModal = (data: Partial<RoomModel>) => {
    if (editingRoom) {
      onUpdateRoom(editingRoom.id, data);
    } else {
      onCreateRoom(data);
    }
  };

  const totalSeats = rooms.reduce((acc, r) => acc + r.capacity, 0);
  const totalLabs = rooms.filter(
    (r) => r.roomType === 'laboratory' || r.roomType === 'computer_lab'
  ).length;

  const getRoomTypeBadge = (type: RoomType) => {
    switch (type) {
      case 'laboratory':
        return <Badge variant="purple" size="xs">Science Lab</Badge>;
      case 'computer_lab':
        return <Badge variant="blue" size="xs">Tech / IT Lab</Badge>;
      case 'auditorium':
        return <Badge variant="amber" size="xs">Auditorium</Badge>;
      case 'art_studio':
        return <Badge variant="emerald" size="xs">Art Studio</Badge>;
      case 'sports_hall':
        return <Badge variant="slate" size="xs">Sports Hall</Badge>;
      default:
        return <Badge variant="slate" size="xs">Classroom</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Building className="w-5 h-5 text-emerald-600" />
            Rooms & Campus Facilities Inventory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Classrooms, scientific laboratories, tech labs, auditoriums, seating capacities, and equipment tags.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={handleOpenCreate} leftIcon={<Plus className="w-4 h-4" />}>
            Register Facility
          </Button>
        </div>
      </div>

      {/* Overview Stat Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-emerald-800">Total Facilities</span>
            <div className="text-xl font-black text-emerald-950 mt-0.5">{rooms.length} Units</div>
          </div>
          <Building className="w-5 h-5 text-emerald-600" />
        </div>

        <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-blue-800">Seating Capacity</span>
            <div className="text-xl font-black text-blue-950 mt-0.5">{totalSeats} Students</div>
          </div>
          <Users className="w-5 h-5 text-blue-600" />
        </div>

        <div className="p-4 bg-purple-50/60 border border-purple-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-purple-800">Specialized Labs</span>
            <div className="text-xl font-black text-purple-950 mt-0.5">{totalLabs} Labs</div>
          </div>
          <Sparkles className="w-5 h-5 text-purple-600" />
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-600">Active Buildings</span>
            <div className="text-xl font-black text-slate-900 mt-0.5">{buildings.length} Structures</div>
          </div>
          <Layers className="w-5 h-5 text-slate-500" />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-3">
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search room name, code, or number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-xl text-xs font-medium focus:outline-emerald-600"
          />
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto flex-wrap justify-end">
          <select
            value={selectedBuilding}
            onChange={(e) => setSelectedBuilding(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
          >
            <option value="all">All Buildings</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
          >
            <option value="all">All Facility Types</option>
            <option value="classroom">Classroom</option>
            <option value="laboratory">Science Lab</option>
            <option value="computer_lab">Computer Lab</option>
            <option value="auditorium">Auditorium</option>
            <option value="sports_hall">Sports Hall</option>
            <option value="art_studio">Art Studio</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="maintenance">Under Maintenance</option>
            <option value="reserved">Reserved</option>
          </select>
        </div>
      </div>

      {/* Room Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredRooms.map((room) => {
          const isAvailable = room.status === 'available';
          return (
            <div
              key={room.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 ${
                isAvailable
                  ? 'bg-white border-slate-200 shadow-xs hover:border-emerald-300'
                  : 'bg-slate-50/80 border-slate-200 opacity-80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm text-slate-900">{room.name}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {room.building} • {room.floor} ({room.roomNumber})
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      title="Edit Room"
                      onClick={() => handleOpenEdit(room)}
                      className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      title="Delete Room"
                      onClick={() => onDeleteRoom(room.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-2.5">
                  {getRoomTypeBadge(room.roomType)}
                  <Badge
                    variant={isAvailable ? 'emerald' : room.status === 'maintenance' ? 'amber' : 'slate'}
                    size="xs"
                    className="capitalize"
                  >
                    {room.status}
                  </Badge>
                  <span className="text-xs font-bold text-slate-700 ml-auto flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    {room.capacity} Seats
                  </span>
                </div>

                {/* Features Badges */}
                {room.features.length > 0 && (
                  <div className="mt-3 flex items-center gap-1 flex-wrap">
                    {room.features.map((f) => (
                      <span
                        key={f}
                        className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-semibold"
                      >
                        {f.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer Toggle */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-mono text-[10px] text-slate-400">{room.code}</span>
                <button
                  type="button"
                  onClick={() => onToggleStatus(room.id, room.status)}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  {isAvailable ? 'Mark Under Maintenance' : 'Set as Available'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Room Modal */}
      <RoomModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveModal}
        initialData={editingRoom}
        buildings={buildings}
        floors={floors}
      />
    </div>
  );
};

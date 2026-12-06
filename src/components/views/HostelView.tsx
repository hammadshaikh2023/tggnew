import React, { useState } from 'react';
import {
  Home,
  Search,
  Plus,
  Users,
  Building,
  CheckCircle2,
  Download,
  Moon,
  Clock,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';

interface HostelBlock {
  id: string;
  name: string;
  type: 'Boys Residence' | 'Girls Residence' | 'Senior Boarding';
  wardenName: string;
  wardenPhone: string;
  totalRooms: number;
  occupiedRooms: number;
  totalResidents: number;
  curfewTime: string;
}

const INITIAL_BLOCKS: HostelBlock[] = [
  {
    id: 'blk_1',
    name: 'Cedar Hall (Senior Boys Dormitory)',
    type: 'Boys Residence',
    wardenName: 'Garrison Finch',
    wardenPhone: '+1 (555) 819-9021',
    totalRooms: 40,
    occupiedRooms: 36,
    totalResidents: 72,
    curfewTime: '21:30 PM',
  },
  {
    id: 'blk_2',
    name: 'Magnolia Lodge (Senior Girls Dormitory)',
    type: 'Girls Residence',
    wardenName: 'Martha Sterling',
    wardenPhone: '+1 (555) 819-9022',
    totalRooms: 40,
    occupiedRooms: 38,
    totalResidents: 76,
    curfewTime: '21:30 PM',
  },
  {
    id: 'blk_3',
    name: 'Evergreen International House',
    type: 'Senior Boarding',
    wardenName: 'Dr. Michael Chen',
    wardenPhone: '+1 (555) 819-9025',
    totalRooms: 30,
    occupiedRooms: 28,
    totalResidents: 56,
    curfewTime: '22:00 PM',
  },
];

export const HostelView: React.FC = () => {
  const [blocks, setBlocks] = useState<HostelBlock[]>(INITIAL_BLOCKS);
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Form State
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<HostelBlock['type']>('Boys Residence');
  const [newWarden, setNewWarden] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRooms, setNewRooms] = useState(30);

  const filteredBlocks = blocks.filter((b) => {
    return (
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.wardenName.toLowerCase().includes(search.toLowerCase())
    );
  });

  const handleAddBlock = () => {
    if (!newName.trim()) return;
    const newBlk: HostelBlock = {
      id: `blk_${Date.now()}`,
      name: newName.trim(),
      type: newType,
      wardenName: newWarden.trim() || 'Assigned Warden',
      wardenPhone: newPhone.trim() || '+1 (555) 000-0000',
      totalRooms: newRooms,
      occupiedRooms: 0,
      totalResidents: 0,
      curfewTime: '21:30 PM',
    };
    setBlocks([...blocks, newBlk]);
    setIsAddOpen(false);
    setNewName('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Home className="w-6 h-6 text-emerald-600" />
            Hostel & Residential Boarding
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Residential hall allocations, evening curfew roll calls, meal passes, and boarding wardens.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={<Download className="w-4 h-4" />}>
            Export Resident Manifest
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Hostel Block
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Total Boarders</span>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {blocks.reduce((acc, b) => acc + b.totalResidents, 0)} Students
          </p>
          <span className="text-[10px] text-emerald-600 font-bold mt-1 block">Full Boarding Resident</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Room Occupancy</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">92.7%</p>
          <span className="text-[10px] text-slate-400 mt-1 block">102 / 110 Rooms</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Night Curfew Status</span>
          <p className="text-2xl font-black text-blue-600 mt-1">100% Present</p>
          <span className="text-[10px] text-slate-400 mt-1 block">Biometric Roll Call</span>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-500 font-semibold">Active Wardens</span>
          <p className="text-2xl font-black text-purple-600 mt-1">{blocks.length}</p>
          <span className="text-[10px] text-purple-600 font-bold mt-1 block">24/7 Supervision</span>
        </Card>
      </div>

      {/* Hostel Blocks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filteredBlocks.map((blk) => {
          const occPercent = Math.round((blk.occupiedRooms / blk.totalRooms) * 100);

          return (
            <Card key={blk.id} className="hover:border-emerald-300 transition-all">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="blue" size="xs">
                      {blk.type}
                    </Badge>
                    <h3 className="font-bold text-sm text-slate-900 mt-1">{blk.name}</h3>
                  </div>
                  <span className="text-xs font-bold text-emerald-700">{occPercent}% Full</span>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Total Residents</span>
                    <span className="font-bold text-slate-900">{blk.totalResidents} students</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Rooms Occupied</span>
                    <span className="font-semibold text-slate-800">
                      {blk.occupiedRooms} / {blk.totalRooms} rooms
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-slate-400">
                      <Moon className="w-3.5 h-3.5" /> Evening Curfew
                    </span>
                    <span className="font-bold text-amber-700">{blk.curfewTime}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                  <span>Warden: {blk.wardenName}</span>
                  <span className="font-mono text-[11px]">{blk.wardenPhone}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Add Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Residential Hostel Block"
        description="Establish a dormitory wing and assign residential wardens."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddBlock}>
              Create Dormitory Block
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Hostel Block Name"
            placeholder="e.g. Willow House (Junior Boarding)"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Input
            label="Lead Hostel Warden Name"
            placeholder="e.g. Garrison Finch"
            value={newWarden}
            onChange={(e) => setNewWarden(e.target.value)}
          />
          <Input
            label="Warden Emergency Phone"
            placeholder="+1 (555) 019-9801"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
          />
          <Input
            label="Total Available Rooms"
            type="number"
            value={newRooms}
            onChange={(e) => setNewRooms(Number(e.target.value))}
          />
        </div>
      </Modal>
    </div>
  );
};

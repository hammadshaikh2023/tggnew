/**
 * The Great Garden School OS - Multi-Campus Branches & Shelf Architecture (Phase 14A)
 * Physical architecture management: multi-campus library facilities, zones,
 * racks, shelves, call number classifications, and capacity monitoring.
 */

import React, { useState, useEffect } from 'react';
import {
  Building2,
  MapPin,
  Layers,
  Plus,
  Edit2,
  CheckCircle,
  AlertTriangle,
  FolderTree,
  Hash,
  Clock,
  User,
  ExternalLink,
  BookOpen,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { LibraryBranch, LibraryLocation, LibraryCopy } from '../../types/library';
import { libraryService } from '../../services/library/libraryService';
import { UserSession } from '../../types/auth';

interface BranchAndShelfViewProps {
  session?: UserSession | null;
  selectedBranchId?: string;
}

export const BranchAndShelfView: React.FC<BranchAndShelfViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [branches, setBranches] = useState<LibraryBranch[]>(libraryService.getAllBranches());
  const [locations, setLocations] = useState<LibraryLocation[]>(libraryService.getAllLocations());
  const [copies, setCopies] = useState<LibraryCopy[]>(libraryService.getAllCopies());

  const [activeBranchId, setActiveBranchId] = useState<string>(
    selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : branches[0]?.id || ''
  );

  // Add Branch Modal
  const [isAddBranchModalOpen, setIsAddBranchModalOpen] = useState(false);
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchBuilding, setBranchBuilding] = useState('');
  const [branchRoom, setBranchRoom] = useState('');
  const [branchLibrarian, setBranchLibrarian] = useState('');
  const [branchHours, setBranchHours] = useState('Mon-Fri 08:00 - 17:00');

  // Add Shelf Location Modal
  const [isAddLocationModalOpen, setIsAddLocationModalOpen] = useState(false);
  const [locSection, setLocSection] = useState('Science & Nature');
  const [locRack, setLocRack] = useState('Rack SCI-05');
  const [locShelf, setLocShelf] = useState('Shelf A');
  const [locPosition, setLocPosition] = useState('Tier 1');
  const [locCapacity, setLocCapacity] = useState<number>(40);
  const [locDescription, setLocDescription] = useState('');

  useEffect(() => {
    const refresh = () => {
      setBranches(libraryService.getAllBranches());
      setLocations(libraryService.getAllLocations());
      setCopies(libraryService.getAllCopies());
    };
    const unsub = libraryService.subscribe(refresh);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (selectedBranchId && selectedBranchId !== 'ALL') {
      setActiveBranchId(selectedBranchId);
    }
  }, [selectedBranchId]);

  const currentBranch = branches.find((b) => b.id === activeBranchId) || branches[0];
  const branchLocations = locations.filter((l) => l.branchId === currentBranch?.id);

  const handleCreateBranch = () => {
    if (!branchName.trim() || !branchCode.trim()) {
      alert('Please provide Branch Name and Unique Code.');
      return;
    }

    libraryService.createBranch(
      {
        organizationId: currentBranch?.organizationId || 'org_tgg_main',
        campusId: currentBranch?.campusId || 'campus_main',
        campusName: currentBranch?.campusName || 'Main Campus',
        name: branchName.trim(),
        code: branchCode.trim().toUpperCase(),
        location: branchBuilding.trim() || 'Main Library Complex',
        buildingName: branchBuilding.trim() || undefined,
        roomNumber: branchRoom.trim() || undefined,
        headLibrarianName: branchLibrarian.trim() || undefined,
        contactEmail: 'library@greatgardenschool.edu',
        contactPhone: '+1-555-0199',
        openingHours: branchHours.trim() || 'Mon-Fri 08:00 - 17:00',
        status: 'ACTIVE',
      },
      session
    );

    setIsAddBranchModalOpen(false);
    setBranchName('');
    setBranchCode('');
  };

  const handleCreateLocation = () => {
    if (!currentBranch || !locSection.trim() || !locRack.trim() || !locShelf.trim()) {
      alert('Please specify Section, Rack, and Shelf identifiers.');
      return;
    }

    // Auto-generate standardized code: e.g. MC-SCI-05-A
    const branchPrefix = currentBranch?.code || 'LIB';
    const rackShort = locRack.replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase();
    const shelfShort = locShelf.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
    const generatedCode = `${branchPrefix}-${rackShort}-${shelfShort}`;

    libraryService.createLocation(
      {
        organizationId: currentBranch.organizationId,
        branchId: currentBranch.id,
        branchName: currentBranch.name,
        code: generatedCode,
        section: locSection.trim(),
        rack: locRack.trim(),
        shelf: locShelf.trim(),
        position: locPosition.trim() || undefined,
        capacity: locCapacity || 30,
        displayOrder: 1,
        status: 'ACTIVE',
        notes: locDescription.trim() || undefined,
      },
      session
    );

    setIsAddLocationModalOpen(false);
    setLocDescription('');
  };

  return (
    <div className="space-y-6">
      {/* Branch Tabs & Selector */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto">
          {branches.map((b) => {
            const bCopiesCount = copies.filter((c) => c.branchId === b.id).length;
            const isSelected = b.id === currentBranch?.id;

            return (
              <button
                key={b.id}
                onClick={() => setActiveBranchId(b.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Building2 className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{b.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                    isSelected ? 'bg-slate-800 text-emerald-300' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {bCopiesCount} items
                </span>
              </button>
            );
          })}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsAddBranchModalOpen(true)}
          className="gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Campus Branch</span>
        </Button>
      </div>

      {/* Selected Branch Overview Card */}
      {currentBranch && (
        <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-sm border border-slate-800 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                BRANCH CODE: {currentBranch.code}
              </span>
              <Badge variant="emerald" size="xs">
                {currentBranch.status}
              </Badge>
            </div>

            <h2 className="text-xl font-bold tracking-tight">{currentBranch.name}</h2>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              {currentBranch.buildingName && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {currentBranch.buildingName} {currentBranch.roomNumber ? `• ${currentBranch.roomNumber}` : ''}
                  </span>
                </div>
              )}

              {currentBranch.headLibrarianName && (
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Librarian: {currentBranch.headLibrarianName}</span>
                </div>
              )}

              {currentBranch.openingHours && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{currentBranch.openingHours}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 bg-slate-800/80 p-4 rounded-xl border border-slate-700 text-center">
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-semibold">Active Racks</span>
              <span className="text-xl font-bold text-white mt-0.5 block">{branchLocations.length}</span>
            </div>
            <div className="border-l border-slate-700 h-8" />
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-semibold">Shelved Items</span>
              <span className="text-xl font-bold text-emerald-400 mt-0.5 block">
                {copies.filter((c) => c.branchId === currentBranch.id).length}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Shelf Locations Architecture Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Shelf Locations & Rack Allocation Register
            </h3>
            <p className="text-xs text-slate-500">
              Hierarchical physical organization (Section &gt; Rack &gt; Shelf &gt; Tier).
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddLocationModalOpen(true)}
            className="gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Shelf Location</span>
          </Button>
        </div>

        {branchLocations.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
            <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">No shelf locations recorded for this branch</p>
            <p className="text-xs text-slate-500 mt-1">
              Click "Add Shelf Location" above to define sections, book stacks, and shelves.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {branchLocations.map((loc) => {
              const shelvedCopies = copies.filter((c) => c.locationId === loc.id);
              const capacity = loc.capacity || 35;
              const fillPercentage = Math.min(100, Math.round((shelvedCopies.length / capacity) * 100));

              return (
                <div
                  key={loc.id}
                  className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3 hover:border-emerald-500 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {loc.code}
                      </span>
                      <h4 className="font-bold text-slate-800 text-sm mt-1.5">{loc.section}</h4>
                    </div>

                    <Badge
                      variant={fillPercentage > 90 ? 'rose' : fillPercentage > 70 ? 'amber' : 'emerald'}
                      size="xs"
                    >
                      {fillPercentage}% full
                    </Badge>
                  </div>

                  <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Rack Identifier:</span>
                      <span className="font-semibold text-slate-800">{loc.rack}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Shelf Tier:</span>
                      <span className="font-semibold text-slate-800">{loc.shelf}</span>
                    </div>
                    {loc.position && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Position:</span>
                        <span className="font-semibold text-slate-800">{loc.position}</span>
                      </div>
                    )}
                  </div>

                  {/* Progress / Capacity Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Occupied Capacity</span>
                      <span className="font-bold text-slate-700">
                        {shelvedCopies.length} / {capacity} books
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all rounded-full ${
                          fillPercentage > 90
                            ? 'bg-rose-500'
                            : fillPercentage > 70
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${fillPercentage}%` }}
                      />
                    </div>
                  </div>

                  {loc.description && (
                    <p className="text-[11px] text-slate-500 italic line-clamp-1">{loc.description}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Branch Modal */}
      <Modal
        isOpen={isAddBranchModalOpen}
        onClose={() => setIsAddBranchModalOpen(false)}
        title="Register New Campus Library Branch"
        description="Establish a physical facility for book storage, cataloging, and circulation."
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setIsAddBranchModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateBranch}>
              Register Branch
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Input
                label="Branch Facility Name *"
                placeholder="e.g. Science & STEM Library Wing"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                required
              />
            </div>
            <Input
              label="Branch Code *"
              placeholder="e.g. STEM"
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Building Name"
              placeholder="e.g. Franklin Hall"
              value={branchBuilding}
              onChange={(e) => setBranchBuilding(e.target.value)}
            />
            <Input
              label="Room / Floor"
              placeholder="e.g. Floor 2, Room 204"
              value={branchRoom}
              onChange={(e) => setBranchRoom(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Head Librarian"
              placeholder="e.g. Dr. Arthur Finch"
              value={branchLibrarian}
              onChange={(e) => setBranchLibrarian(e.target.value)}
            />
            <Input
              label="Operating Hours"
              value={branchHours}
              onChange={(e) => setBranchHours(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      {/* Add Shelf Location Modal */}
      <Modal
        isOpen={isAddLocationModalOpen}
        onClose={() => setIsAddLocationModalOpen(false)}
        title={`Add Shelf Location: ${currentBranch?.name}`}
        description="Define a specific physical rack and shelf position for accurate book retrieval."
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setIsAddLocationModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateLocation}>
              Save Shelf Location
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Section / Department *"
            placeholder="e.g. Pure & Applied Sciences"
            value={locSection}
            onChange={(e) => setLocSection(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Rack / Bookcase Identifier *"
              placeholder="e.g. Rack SCI-08"
              value={locRack}
              onChange={(e) => setLocRack(e.target.value)}
              required
            />
            <Input
              label="Shelf Identifier *"
              placeholder="e.g. Shelf C"
              value={locShelf}
              onChange={(e) => setLocShelf(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Tier / Position (Optional)"
              placeholder="e.g. Eye-Level Tier"
              value={locPosition}
              onChange={(e) => setLocPosition(e.target.value)}
            />
            <Input
              label="Nominal Book Capacity"
              type="number"
              value={locCapacity}
              onChange={(e) => setLocCapacity(Number(e.target.value))}
            />
          </div>

          <Input
            label="Description / Special Notes"
            placeholder="e.g. Designated for Advanced Chemistry & Organic Synthesis monographs."
            value={locDescription}
            onChange={(e) => setLocDescription(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
};

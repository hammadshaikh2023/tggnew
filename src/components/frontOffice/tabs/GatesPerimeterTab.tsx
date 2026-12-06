import React, { useState } from 'react';
import {
  Building,
  Shield,
  ArrowRight,
  ArrowLeft,
  Car,
  User,
  Clock,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
} from 'lucide-react';
import { CampusGate, GateEntryLog, GateOperationalStatus, GateDirection } from '../../../types/frontOffice';
import { gateService } from '../../../services/frontOffice/gateService';
import { UserSession } from '../../../types/auth';

interface GatesPerimeterTabProps {
  session: UserSession;
}

export const GatesPerimeterTab: React.FC<GatesPerimeterTabProps> = ({ session }) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGate, setSelectedGate] = useState<string>('ALL');
  const [selectedDirection, setSelectedDirection] = useState<string>('ALL');
  const [selectedEntityType, setSelectedEntityType] = useState<string>('ALL');

  const gates = gateService.getGates(organizationId, campusId);
  const logs = gateService.getGateLogs(organizationId, {
    campusId,
    gateId: selectedGate !== 'ALL' ? selectedGate : undefined,
    direction: selectedDirection !== 'ALL' ? (selectedDirection as GateDirection) : undefined,
    entityType: selectedEntityType !== 'ALL' ? selectedEntityType : undefined,
    searchQuery,
  });

  const handleUpdateStatus = (gateId: string, status: GateOperationalStatus) => {
    gateService.updateGateStatus(gateId, status, undefined, session);
  };

  const handleChangeOfficer = (gate: CampusGate) => {
    const newOfficer = window.prompt(
      `Update duty security officer for ${gate.name}:`,
      gate.assignedOfficerName || 'Officer Marcus Chen'
    );
    if (newOfficer !== null) {
      gateService.updateGateStatus(gate.id, gate.status, newOfficer, session);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-slate-900">Perimeter Gates & Operational Entry Logs</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Perimeter access control points, assigned security guards, and bi-directional vehicular and pedestrian logs
        </p>
      </div>

      {/* Campus Gates Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {gates.map((gate) => {
          const isOpen = gate.status === 'OPEN';
          const isRestricted = gate.status === 'RESTRICTED';

          return (
            <div
              key={gate.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                    {gate.gateType}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 ${
                      isOpen
                        ? 'bg-emerald-100 text-emerald-800'
                        : isRestricted
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {isOpen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    {gate.status}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-slate-900 mt-2 leading-tight">
                  {gate.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{gate.location}</p>

                <div className="mt-3 p-2 bg-slate-50 rounded-lg text-xs space-y-1 text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Hours:</span>
                    <span className="font-medium text-slate-700">{gate.operationalHours}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">On Duty:</span>
                    <button
                      onClick={() => handleChangeOfficer(gate)}
                      className="font-bold text-slate-900 hover:text-emerald-700 underline text-right truncate max-w-[130px]"
                    >
                      {gate.assignedOfficerName || 'Assign Officer'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Status Switcher Buttons */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-1">
                <button
                  onClick={() => handleUpdateStatus(gate.id, 'OPEN')}
                  className={`flex-1 py-1 text-[11px] font-bold rounded ${
                    isOpen ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Open
                </button>
                <button
                  onClick={() => handleUpdateStatus(gate.id, 'RESTRICTED')}
                  className={`flex-1 py-1 text-[11px] font-bold rounded ${
                    isRestricted ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Restricted
                </button>
                <button
                  onClick={() => handleUpdateStatus(gate.id, 'CLOSED')}
                  className={`flex-1 py-1 text-[11px] font-bold rounded ${
                    gate.status === 'CLOSED' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Close
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Perimeter Activity Feed Header & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search perimeter entry/exit activity logs..."
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={selectedGate}
              onChange={(e) => setSelectedGate(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Gates</option>
              {gates.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name.split('—')[0]}
                </option>
              ))}
            </select>

            <select
              value={selectedDirection}
              onChange={(e) => setSelectedDirection(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Directions</option>
              <option value="ENTRY">ENTRY (Entering Campus)</option>
              <option value="EXIT">EXIT (Departing Campus)</option>
            </select>

            <select
              value={selectedEntityType}
              onChange={(e) => setSelectedEntityType(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Entity Types</option>
              <option value="VISITOR">Visitor</option>
              <option value="STUDENT_RELEASE">Student Release</option>
              <option value="DELIVERY">Delivery</option>
              <option value="VENDOR">Vendor</option>
              <option value="OFFICIAL_GUEST">Official Guest</option>
            </select>
          </div>
        </div>

        {/* Real-time Activity Feed List */}
        <div className="divide-y divide-slate-100 overflow-y-auto max-h-[500px]">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <Shield className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-medium">No perimeter logs recorded.</p>
            </div>
          ) : (
            logs.map((log) => {
              const isEntry = log.direction === 'ENTRY';
              const logDate = new Date(log.timestamp);

              return (
                <div key={log.id} className="py-3 px-2 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isEntry
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {isEntry ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-900 truncate">
                          {log.entityName}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            isEntry
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {log.direction}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-600">
                          {log.entityType}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          Ref: {log.referenceNumber}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {log.gateName} • Officer: {log.officerName}
                        {log.vehiclePlate && (
                          <span className="font-mono text-slate-600"> • [{log.vehiclePlate}]</span>
                        )}
                        {log.notes && <span> • {log.notes}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 font-mono shrink-0">
                    {logDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

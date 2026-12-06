import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Search,
  Filter,
  Plus,
  Calendar,
  Clock,
  MapPin,
  User,
  Shield,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  StudentDisciplineIncident,
  IncidentLocation,
  CaseSeverity,
  IncidentStatus,
} from '../../../types/studentServices';
import { studentDisciplineIncidentService } from '../../../services/studentServices/studentDisciplineIncidentService';
import { DisciplineIncidentModal } from './DisciplineIncidentModal';

interface IncidentRegisterViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const IncidentRegisterView: React.FC<IncidentRegisterViewProps> = ({
  session,
  campusId,
}) => {
  const [incidents, setIncidents] = useState<StudentDisciplineIncident[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [selectedLocation, setSelectedLocation] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const loadData = () => {
    const list = studentDisciplineIncidentService.getIncidents({
      organizationId: orgId,
      campusId: effectiveCampusId,
      severity: selectedSeverity === 'ALL' ? undefined : (selectedSeverity as CaseSeverity),
    });
    setIncidents(list);
  };

  useEffect(() => {
    loadData();
    const unsub = studentDisciplineIncidentService.subscribe(loadData);
    return unsub;
  }, [effectiveCampusId, selectedSeverity]);

  const filtered = incidents.filter((i) => {
    if (selectedLocation !== 'ALL' && i.location !== selectedLocation) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        i.incidentNumber.toLowerCase().includes(q) ||
        i.studentName.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Top Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search incidents by #, student, category, details..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            className="text-xs font-semibold px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 cursor-pointer"
          >
            <option value="ALL">All Locations</option>
            <option value="CLASSROOM">Classroom</option>
            <option value="HALLWAY">Hallway</option>
            <option value="PLAYGROUND">Playground</option>
            <option value="CAFETERIA">Cafeteria</option>
            <option value="TRANSPORT">Transport</option>
            <option value="SCIENCE_LAB">Science Lab</option>
            <option value="LIBRARY">Library</option>
          </select>

          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="text-xs font-semibold px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 cursor-pointer"
          >
            <option value="ALL">All Severities</option>
            <option value="LOW">Low</option>
            <option value="MODERATE">Moderate</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" /> Record Incident
          </button>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <AlertTriangle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-700">No Incidents Recorded</p>
            <p className="text-slate-400 mt-0.5">No discipline incidents matching the selected criteria were found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Incident #</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Reported By</th>
                  <th className="py-3 px-4">Immediate Action</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filtered.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {inc.incidentNumber}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {inc.studentName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-mono">
                      {inc.incidentDate} · {inc.incidentTime}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {inc.location}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 font-medium">
                      {inc.category}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          inc.severity === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-800'
                            : inc.severity === 'HIGH'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {inc.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {inc.reportedByUserName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                      {inc.immediateActionTaken}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                        {inc.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DisciplineIncidentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        session={session}
        campusId={effectiveCampusId}
        onCreated={loadData}
      />
    </div>
  );
};

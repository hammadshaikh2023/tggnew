import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Activity,
  Plus,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentHealthService } from '../../services/health/studentHealthService';
import { SchoolClinicVisit } from '../../types/health';

interface ClinicVisitRegisterProps {
  session: UserSession | null;
  campusId?: string;
  onOpenCreateModal: () => void;
}

export const ClinicVisitRegister: React.FC<ClinicVisitRegisterProps> = ({
  session,
  campusId,
  onOpenCreateModal,
}) => {
  const [visits, setVisits] = useState<SchoolClinicVisit[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedVisit, setSelectedVisit] = useState<SchoolClinicVisit | null>(null);

  const loadData = () => {
    const list = studentHealthService.getClinicVisits({ campusId });
    setVisits(list);
  };

  useEffect(() => {
    loadData();
    const unsub = studentHealthService.subscribe(loadData);
    return unsub;
  }, [campusId]);

  const filtered = visits.filter((v) => {
    if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        v.studentName.toLowerCase().includes(q) ||
        v.admissionNumber.toLowerCase().includes(q) ||
        v.visitNumber.toLowerCase().includes(q) ||
        v.visitReason.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleUpdateStatus = (id: string, newStatus: SchoolClinicVisit['status']) => {
    const nowTime = new Date().toTimeString().split(' ')[0].substring(0, 5);
    studentHealthService.updateClinicVisitStatus(id, newStatus, nowTime, undefined, session);
    loadData();
  };

  return (
    <div className="space-y-4">
      {/* Search & Actions Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student, admission #, visit #, or symptom..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 transition"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
          >
            <option value="ALL">All Visit States</option>
            <option value="OPEN">Open (Waiting)</option>
            <option value="IN_PROGRESS">In Progress (Cot/Triage)</option>
            <option value="COMPLETED">Completed & Discharged</option>
            <option value="FOLLOW_UP_REQUIRED">Follow-up Required</option>
          </select>

          <button
            onClick={onOpenCreateModal}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Presentation
          </button>
        </div>
      </div>

      {/* Visits List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No clinic visits found matching query criteria.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {filtered.map((visit) => (
              <div
                key={visit.id}
                className="p-4 hover:bg-slate-50/60 transition flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{visit.studentName}</span>
                    <span className="font-mono text-slate-400 text-[11px]">({visit.admissionNumber})</span>
                    <span className="font-mono text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-bold">
                      {visit.classSection}
                    </span>
                    <span className="font-mono text-[10px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded-md font-bold">
                      #{visit.visitNumber}
                    </span>
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                        visit.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : visit.status === 'FOLLOW_UP_REQUIRED'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-rose-50 text-rose-800'
                      }`}
                    >
                      {visit.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <p className="text-slate-700 font-medium">
                    <span className="text-slate-500">Reason:</span> {visit.visitReason}
                  </p>

                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    <span className="font-semibold text-slate-500">Action:</span> {visit.actionTaken}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-1">
                    <span>Date: {visit.visitDate}</span>
                    <span>Arrived: {visit.arrivalTime}</span>
                    {visit.departureTime && <span>Departed: {visit.departureTime}</span>}
                    {visit.temperatureCelsius && <span>Temp: {visit.temperatureCelsius}°C</span>}
                    {visit.pulseBpm && <span>Pulse: {visit.pulseBpm} BPM</span>}
                    <span className="font-semibold text-slate-600">
                      Outcome: {visit.returnToClassStatus.replace(/_/g, ' ')}
                    </span>
                    <span>Staff: {visit.attendingStaffUserName}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {visit.status !== 'COMPLETED' && (
                    <button
                      onClick={() => handleUpdateStatus(visit.id, 'COMPLETED')}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs transition cursor-pointer"
                    >
                      Mark Discharged
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedVisit(visit)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition cursor-pointer"
                  >
                    View Chart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Visit Detail Modal */}
      {selectedVisit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="font-mono text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                  #{selectedVisit.visitNumber}
                </span>
                <h3 className="font-bold text-slate-900 text-sm mt-1">
                  Clinic Record: {selectedVisit.studentName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedVisit(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600">
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl">
                <div><strong>Class:</strong> {selectedVisit.classSection}</div>
                <div><strong>Admission:</strong> {selectedVisit.admissionNumber}</div>
                <div><strong>Date:</strong> {selectedVisit.visitDate}</div>
                <div><strong>Time:</strong> {selectedVisit.arrivalTime} - {selectedVisit.departureTime || 'Active'}</div>
                {selectedVisit.temperatureCelsius && (
                  <div><strong>Temperature:</strong> {selectedVisit.temperatureCelsius}°C</div>
                )}
                {selectedVisit.pulseBpm && <div><strong>Pulse:</strong> {selectedVisit.pulseBpm} BPM</div>}
              </div>

              <div>
                <strong className="block text-slate-800 mb-0.5">Symptoms Reported:</strong>
                <p className="p-2.5 bg-slate-50 rounded-xl">{selectedVisit.symptomsReported || 'None reported.'}</p>
              </div>

              <div>
                <strong className="block text-slate-800 mb-0.5">Observed Notes:</strong>
                <p className="p-2.5 bg-slate-50 rounded-xl">{selectedVisit.observedNotes}</p>
              </div>

              <div>
                <strong className="block text-slate-800 mb-0.5">Action Taken & Care:</strong>
                <p className="p-2.5 bg-slate-50 rounded-xl">{selectedVisit.actionTaken}</p>
              </div>

              {selectedVisit.firstAidProvided && (
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-900">
                  <strong>First Aid Rendered:</strong> {selectedVisit.firstAidDetails || 'Applied'}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                <span>Attending: {selectedVisit.attendingStaffUserName}</span>
                <span>Outcome: {selectedVisit.returnToClassStatus}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedVisit(null)}
                className="px-4 py-2 bg-slate-900 text-white font-semibold rounded-xl text-xs hover:bg-slate-800"
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

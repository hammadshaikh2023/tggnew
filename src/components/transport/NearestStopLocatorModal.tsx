/**
 * The Great Garden School OS - Nearest Stop & Distance Locator Modal (Phase 13B)
 * Enables transport administrators to locate the closest bus stops to a student's
 * address or coordinates, calculate distance & walking estimates, and inspect sequenced routes.
 */

import React, { useState, useMemo } from 'react';
import {
  X,
  MapPin,
  Navigation,
  Clock,
  Bus,
  Search,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { transportService } from '../../services/transport/transportService';
import { studentTransportService } from '../../services/transport/studentTransportService';
import { studentService } from '../../services/students/studentService';
import { StudentStopRecommendation, TransportStop } from '../../types/transport';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface NearestStopLocatorModalProps {
  onClose: () => void;
  onSelectStop?: (stop: TransportStop) => void;
}

export const NearestStopLocatorModal: React.FC<NearestStopLocatorModalProps> = ({
  onClose,
  onSelectStop,
}) => {
  const students = useMemo(() => studentService.getAllStudents(), []);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [customLat, setCustomLat] = useState('37.7749');
  const [customLon, setCustomLon] = useState('-122.4194');
  const [selectedRouteFilter, setSelectedRouteFilter] = useState('');

  const routes = useMemo(
    () => transportService.getAllRoutes().filter((r) => r.status === 'ACTIVE'),
    []
  );

  // Approximate coordinates lookup for students or manual entry
  const coordinates = useMemo(() => {
    if (selectedStudentId) {
      const std = students.find((s) => s.id === selectedStudentId);
      // Derive deterministic coordinates based on student ID hash for demo realism
      const seed = std ? std.fullName.charCodeAt(0) + std.fullName.length : 10;
      return {
        latitude: 37.7749 + (seed % 10) * 0.005,
        longitude: -122.4194 + (seed % 8) * 0.005,
      };
    }

    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    if (!isNaN(lat) && !isNaN(lon)) {
      return { latitude: lat, longitude: lon };
    }
    return undefined;
  }, [selectedStudentId, customLat, customLon, students]);

  const recommendations: StudentStopRecommendation[] = useMemo(() => {
    return studentTransportService.findSuitableStops(
      coordinates,
      selectedRouteFilter || undefined
    );
  }, [coordinates, selectedRouteFilter]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">
                Nearest Stop & Corridor Distance Finder
              </h2>
              <p className="text-xs text-slate-500">
                Calculate proximity and walking times to designate the safest boarding stop.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Select Enrolled Student
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
            >
              <option value="">-- Choose Student to Auto-Calculate --</option>
              {students.slice(0, 30).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Filter by Route
            </label>
            <select
              value={selectedRouteFilter}
              onChange={(e) => setSelectedRouteFilter(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
            >
              <option value="">All Operational Routes</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.routeCode} — {r.routeName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Recommendations List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>Recommended Stops ({recommendations.length})</span>
            <span>Sorted by approximate distance</span>
          </div>

          <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {recommendations.slice(0, 10).map(({ stop, approximateDistanceKm, approximateDistanceMiles, walkingMinutesEstimate, isNearest }) => (
              <div
                key={stop.id}
                className={`p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 text-xs ${
                  isNearest
                    ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-200'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      {stop.name}
                    </span>
                    <Badge variant={isNearest ? 'emerald' : 'slate'} size="xs">
                      {stop.stopCode}
                    </Badge>
                    {isNearest && (
                      <Badge variant="emerald" size="xs">
                        Nearest Stop
                      </Badge>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    {stop.address}
                  </p>

                  <div className="pt-1 flex items-center gap-4 text-[11px] text-slate-600">
                    {approximateDistanceKm !== undefined && (
                      <span>Distance: <strong>{approximateDistanceKm} km</strong> ({approximateDistanceMiles} mi)</span>
                    )}
                    {walkingMinutesEstimate !== undefined && (
                      <span className="flex items-center gap-1 text-slate-700 font-bold">
                        <Clock className="w-3 h-3 text-sky-600" />
                        ~{walkingMinutesEstimate} min walk
                      </span>
                    )}
                  </div>
                </div>

                {onSelectStop && (
                  <Button
                    variant={isNearest ? 'primary' : 'outline'}
                    size="xs"
                    onClick={() => {
                      onSelectStop(stop);
                      onClose();
                    }}
                  >
                    Select Stop
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

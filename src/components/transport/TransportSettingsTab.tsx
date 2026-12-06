import React, { useState } from 'react';
import {
  Settings,
  Save,
  Clock,
  Bus,
  ShieldCheck,
  Phone,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { TransportSettings, OperatingDay } from '../../types/transport';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';

interface TransportSettingsTabProps {
  settings: TransportSettings;
  onSaveSettings: (updates: Partial<TransportSettings>) => void;
}

const ALL_DAYS: { id: OperatingDay; label: string }[] = [
  { id: 'monday', label: 'Monday' },
  { id: 'tuesday', label: 'Tuesday' },
  { id: 'wednesday', label: 'Wednesday' },
  { id: 'thursday', label: 'Thursday' },
  { id: 'friday', label: 'Friday' },
  { id: 'saturday', label: 'Saturday' },
  { id: 'sunday', label: 'Sunday' },
];

export const TransportSettingsTab: React.FC<TransportSettingsTabProps> = ({
  settings,
  onSaveSettings,
}) => {
  const [formData, setFormData] = useState<TransportSettings>({ ...settings });
  const [savedSuccess, setSavedSuccess] = useState(false);

  const toggleDay = (day: OperatingDay) => {
    setFormData((prev) => {
      const exists = prev.operatingDays.includes(day);
      const updated = exists
        ? prev.operatingDays.filter((d) => d !== day)
        : [...prev.operatingDays, day];
      return { ...prev, operatingDays: updated };
    });
  };

  const handleAddEmergencyContact = () => {
    setFormData((prev) => ({
      ...prev,
      emergencyContacts: [
        ...prev.emergencyContacts,
        { role: 'Emergency Contact', name: '', phone: '' },
      ],
    }));
  };

  const handleUpdateContact = (index: number, field: string, val: string) => {
    setFormData((prev) => {
      const contacts = [...prev.emergencyContacts];
      contacts[index] = { ...contacts[index], [field]: val };
      return { ...prev, emergencyContacts: contacts };
    });
  };

  const handleRemoveContact = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      emergencyContacts: prev.emergencyContacts.filter((_, i) => i !== index),
    }));
  };

  const handleSave = () => {
    onSaveSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 w-full max-w-6xl">
      {/* Header with Save Button */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Transport Foundation & Safety Configuration
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Campus-wide scheduling buffers, fleet compliance limits, prefix codes, and safety mandates.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedSuccess && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 flex items-center gap-1 animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" /> Settings Saved!
            </span>
          )}
          <Button variant="primary" size="sm" onClick={handleSave} className="h-9">
            <Save className="w-4 h-4 mr-1.5" />
            Save Configuration
          </Button>
        </div>
      </div>

      {/* Card 1: Operating Days & Scheduling Buffers */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardHeader className="border-b border-slate-100 pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" />
            Operating Days & Scheduling Buffers
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-2">
              Default Operational Route Days
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.map((d) => {
                const isChecked = formData.operatingDays.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDay(d.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Morning Arrival Buffer (Minutes before bell)
              </label>
              <input
                type="number"
                min="0"
                max="60"
                value={formData.defaultPickupBufferMinutes}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    defaultPickupBufferMinutes: Number(e.target.value),
                  }))
                }
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Target minutes buses arrive at campus prior to morning homeroom bell.
              </span>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Afternoon Dismissal Buffer (Minutes after bell)
              </label>
              <input
                type="number"
                min="0"
                max="60"
                value={formData.defaultDropoffBufferMinutes}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    defaultDropoffBufferMinutes: Number(e.target.value),
                  }))
                }
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Target staging minutes for student boarding prior to afternoon departure.
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Fleet Compliance & Safety Rules */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardHeader className="border-b border-slate-100 pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Bus className="w-4 h-4 text-blue-600" />
            Fleet Compliance & Inspection Limits
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Max Vehicle Age (Years)
              </label>
              <input
                type="number"
                min="1"
                max="25"
                value={formData.maxVehicleAgeYears}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    maxVehicleAgeYears: Number(e.target.value),
                  }))
                }
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Buses older than this trigger compliance warnings.
              </span>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Mandatory Inspection Frequency (Days)
              </label>
              <input
                type="number"
                min="30"
                max="365"
                value={formData.mandatoryInspectionFrequencyDays}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    mandatoryInspectionFrequencyDays: Number(e.target.value),
                  }))
                }
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Standard safety audit cycle (e.g. 90 days).
              </span>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Safe Student Capacity Cap (%)
              </label>
              <input
                type="number"
                min="50"
                max="100"
                value={formData.studentCapacitySafetyThresholdPercent}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    studentCapacitySafetyThresholdPercent: Number(e.target.value),
                  }))
                }
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Safety margin threshold against physical seating.
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.requireAttendantOnBoard}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    requireAttendantOnBoard: e.target.checked,
                  }))
                }
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-semibold text-slate-800">
                Mandate certified bus attendant on board all school routes
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.requireAttendantForPrimaryStudents}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    requireAttendantForPrimaryStudents: e.target.checked,
                  }))
                }
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-semibold text-slate-800">
                Strict enforcement for Kindergarten & Primary school students
              </span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Card 3: Naming Prefixes */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardHeader className="border-b border-slate-100 pb-3">
          <CardTitle className="text-sm font-bold text-slate-900">
            System Auto-Generation Code Prefixes
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-600 mb-1">Route Prefix</label>
              <input
                type="text"
                value={formData.routeCodePrefix}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, routeCodePrefix: e.target.value }))
                }
                className="w-full p-2 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Stop Prefix</label>
              <input
                type="text"
                value={formData.stopCodePrefix}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, stopCodePrefix: e.target.value }))
                }
                className="w-full p-2 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Fleet Prefix</label>
              <input
                type="text"
                value={formData.vehicleFleetPrefix}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, vehicleFleetPrefix: e.target.value }))
                }
                className="w-full p-2 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Driver Prefix</label>
              <input
                type="text"
                value={formData.driverCodePrefix}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, driverCodePrefix: e.target.value }))
                }
                className="w-full p-2 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Card 4: Emergency Contacts */}
      <Card className="border-slate-200 shadow-sm bg-white">
        <CardHeader className="border-b border-slate-100 pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Phone className="w-4 h-4 text-purple-600" />
            Dispatch & Emergency Contacts
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-8"
            onClick={handleAddEmergencyContact}
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Contact
          </Button>
        </CardHeader>
        <CardContent className="p-5 space-y-3 text-xs">
          {formData.emergencyContacts.map((contact, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 items-center"
            >
              <div>
                <input
                  type="text"
                  placeholder="Role / Title"
                  value={contact.role}
                  onChange={(e) => handleUpdateContact(idx, 'role', e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="Full Name"
                  value={contact.name}
                  onChange={(e) => handleUpdateContact(idx, 'name', e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={contact.phone}
                  onChange={(e) => handleUpdateContact(idx, 'phone', e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => handleRemoveContact(idx)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  title="Remove Contact"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

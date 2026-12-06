import React, { useState } from 'react';
import {
  FilePlus,
  X,
  HeartPulse,
  Clock,
  User,
  AlertCircle,
  Thermometer,
  Activity,
  Send,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentService } from '../../services/students/studentService';
import { studentHealthService } from '../../services/health/studentHealthService';
import { ClinicReturnStatus, ClinicVisitStatus } from '../../types/health';

interface ClinicVisitCreateModalProps {
  session: UserSession | null;
  campusId?: string;
  onClose: () => void;
  onSaved: () => void;
}

export const ClinicVisitCreateModal: React.FC<ClinicVisitCreateModalProps> = ({
  session,
  campusId,
  onClose,
  onSaved,
}) => {
  const effectiveCampus = campusId === 'all' ? undefined : campusId;
  const availableStudents = studentService.getStudents({ campusId: effectiveCampus }).students;

  const [selectedStudentId, setSelectedStudentId] = useState(availableStudents[0]?.id || '');
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [arrivalTime, setArrivalTime] = useState(
    new Date().toTimeString().split(' ')[0].substring(0, 5)
  );
  const [departureTime, setDepartureTime] = useState('');
  const [visitReason, setVisitReason] = useState('');
  const [symptomsReported, setSymptomsReported] = useState('');
  const [observedNotes, setObservedNotes] = useState('');
  const [temperatureCelsius, setTemperatureCelsius] = useState('');
  const [pulseBpm, setPulseBpm] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [firstAidProvided, setFirstAidProvided] = useState(false);
  const [firstAidDetails, setFirstAidDetails] = useState('');
  const [parentNotificationStatus, setParentNotificationStatus] = useState<
    'NOTIFIED_PHONE' | 'NOTIFIED_EMAIL' | 'PORTAL_ADVISED' | 'NOT_REQUIRED' | 'PENDING'
  >('PORTAL_ADVISED');
  const [returnToClassStatus, setReturnToClassStatus] = useState<ClinicReturnStatus>(
    'RETURNED_TO_CLASS'
  );
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [status, setStatus] = useState<ClinicVisitStatus>('COMPLETED');

  const selectedStudent = availableStudents.find((s) => s.id === selectedStudentId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !visitReason || !actionTaken) return;

    studentHealthService.recordClinicVisit(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: selectedStudent.campusId || session?.campusId || 'campus_tgg_main',
        studentId: selectedStudent.id,
        studentName: selectedStudent.fullName,
        admissionNumber: selectedStudent.admissionNumber,
        classSection: selectedStudent.classSectionName || 'Classroom',
        visitDate,
        arrivalTime,
        departureTime: departureTime || undefined,
        visitReason,
        symptomsReported,
        observedNotes: observedNotes || 'Patient examined in clinic.',
        temperatureCelsius: temperatureCelsius ? parseFloat(temperatureCelsius) : undefined,
        pulseBpm: pulseBpm ? parseInt(pulseBpm, 10) : undefined,
        actionTaken,
        firstAidProvided,
        firstAidDetails: firstAidProvided ? firstAidDetails : undefined,
        parentNotificationStatus,
        returnToClassStatus,
        followUpRequired,
        followUpDate: followUpRequired ? followUpDate : undefined,
        followUpNotes: followUpRequired ? followUpNotes : undefined,
        attendingStaffUserId: session?.userId || 'usr_nurse_01',
        attendingStaffUserName: session?.fullName || 'Nurse Rachel Adams, RN',
        attendingStaffUserRole: session?.activeRole || 'medical_nurse',
        status,
      },
      session
    );

    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-4 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Log School Clinic Presentation
              </h3>
              <p className="text-[11px] text-slate-500">
                Official clinical attendance and care administration log
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {/* Student Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Select Student *
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              required
            >
              {availableStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber}) - {s.gradeLevel} {s.classSectionName || ''}
                </option>
              ))}
            </select>
          </div>

          {/* Date, Arrival, Departure */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Visit Date *</label>
              <input
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Arrival Time *</label>
              <input
                type="time"
                required
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Departure Time</label>
              <input
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Vitals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
            <div>
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-rose-500" /> Temperature (°C)
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="36.8"
                value={temperatureCelsius}
                onChange={(e) => setTemperatureCelsius(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-blue-500" /> Pulse (BPM)
              </label>
              <input
                type="number"
                placeholder="78"
                value={pulseBpm}
                onChange={(e) => setPulseBpm(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* Visit Reason & Symptoms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Reason for Clinic Visit *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Headache and dizziness during math class"
                value={visitReason}
                onChange={(e) => setVisitReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Symptoms Reported by Student
              </label>
              <input
                type="text"
                placeholder="e.g. Nausea, skipped breakfast"
                value={symptomsReported}
                onChange={(e) => setSymptomsReported(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Clinical Observation Notes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Objective Staff Observations
            </label>
            <textarea
              rows={2}
              placeholder="Objective physical observations (skin color, hydration, alertness)..."
              value={observedNotes}
              onChange={(e) => setObservedNotes(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          {/* Action Taken */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Care & Action Taken *
            </label>
            <textarea
              rows={2}
              required
              placeholder="e.g. Provided electrolyte hydration and 20 mins rest on clinic cot."
              value={actionTaken}
              onChange={(e) => setActionTaken(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          {/* First Aid Toggle */}
          <div className="p-3 bg-amber-50/40 rounded-xl border border-amber-200 space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="faToggle"
                checked={firstAidProvided}
                onChange={(e) => setFirstAidProvided(e.target.checked)}
                className="rounded text-slate-900"
              />
              <label htmlFor="faToggle" className="font-semibold text-slate-800">
                First Aid / Wound Care Applied
              </label>
            </div>
            {firstAidProvided && (
              <input
                type="text"
                placeholder="Details of first aid (e.g. Sterile saline flush, non-stick dressing applied)..."
                value={firstAidDetails}
                onChange={(e) => setFirstAidDetails(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
              />
            )}
          </div>

          {/* Outcome & Notification */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Return to Class Outcome *
              </label>
              <select
                value={returnToClassStatus}
                onChange={(e) => setReturnToClassStatus(e.target.value as ClinicReturnStatus)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="RETURNED_TO_CLASS">Returned to Classroom</option>
                <option value="RESTING_IN_CLINIC">Resting in Clinic Cot</option>
                <option value="PARENT_COLLECTED">Parent Collected / Dismissed Home</option>
                <option value="LEFT_SCHOOL">Left School Premises</option>
                <option value="REFERRED_FOR_FURTHER_REVIEW">Referred for Clinical Review</option>
                <option value="EMERGENCY_DISPATCH">Emergency EMS Dispatch</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Parent Notification
              </label>
              <select
                value={parentNotificationStatus}
                onChange={(e) => setParentNotificationStatus(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="PORTAL_ADVISED">Automated Parent Portal Summary</option>
                <option value="NOTIFIED_PHONE">Direct Phone Call to Guardian</option>
                <option value="NOTIFIED_EMAIL">Email Advisory Sent</option>
                <option value="NOT_REQUIRED">Minor / Not Required</option>
                <option value="PENDING">Pending Staff Follow-up</option>
              </select>
            </div>
          </div>

          {/* Follow-up Toggle */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="fuToggle"
              checked={followUpRequired}
              onChange={(e) => setFollowUpRequired(e.target.checked)}
              className="rounded text-slate-900"
            />
            <label htmlFor="fuToggle" className="font-semibold text-slate-700">
              Schedule mandatory clinic follow-up / dressing inspection
            </label>
          </div>

          {followUpRequired && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-200">
              <div>
                <label className="block font-semibold text-blue-900 mb-1">Follow-up Date</label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-blue-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-blue-900 mb-1">Follow-up Instructions</label>
                <input
                  type="text"
                  placeholder="e.g. Inspect abrasion clean condition"
                  value={followUpNotes}
                  onChange={(e) => setFollowUpNotes(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-blue-200 rounded-lg"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition"
            >
              Save Clinic Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

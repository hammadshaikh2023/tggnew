import React, { useState } from 'react';
import { X, AlertTriangle, User, MapPin, Calendar, Clock, Shield } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  StudentDisciplineIncident,
  IncidentLocation,
  CaseSeverity,
} from '../../../types/studentServices';
import { studentDisciplineIncidentService } from '../../../services/studentServices/studentDisciplineIncidentService';
import { studentServiceCaseService } from '../../../services/studentServices/studentServiceCaseService';
import { studentService } from '../../../services/students/studentService';

interface DisciplineIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  campusId?: string;
  onCreated: () => void;
}

export const DisciplineIncidentModal: React.FC<DisciplineIncidentModalProps> = ({
  isOpen,
  onClose,
  session,
  campusId,
  onCreated,
}) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const availableStudents = studentService.getStudents({ campusId: effectiveCampusId }).students;
  const cases = studentServiceCaseService.getCases({ organizationId: orgId, campusId: effectiveCampusId });

  const [selectedStudentId, setSelectedStudentId] = useState(availableStudents[0]?.id || '');
  const [selectedCaseId, setSelectedCaseId] = useState(cases[0]?.id || '');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().split('T')[0]);
  const [incidentTime, setIncidentTime] = useState('09:00');
  const [location, setLocation] = useState<IncidentLocation>('CLASSROOM');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState<CaseSeverity>('MODERATE');
  const [description, setDescription] = useState('');
  const [immediateActionTaken, setImmediateActionTaken] = useState('');
  const [witnessesText, setWitnessesText] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!category.trim() || !description.trim()) {
      alert('Please fill out the incident category and factual description.');
      return;
    }

    const student = availableStudents.find((s) => s.id === selectedStudentId) || availableStudents[0];
    if (!student) return;

    studentDisciplineIncidentService.createIncident(
      {
        caseId: selectedCaseId || 'case_standalone',
        caseNumber: cases.find((c) => c.id === selectedCaseId)?.caseNumber,
        organizationId: student.organizationId,
        campusId: student.campusId,
        campusName: student.campusName,
        studentId: student.id,
        studentName: student.fullName,
        admissionNumber: student.admissionNumber,
        incidentDate,
        incidentTime,
        location,
        category: category.trim(),
        description: description.trim(),
        observedByUserId: session?.userId || 'usr_staff',
        observedByUserName: session?.fullName || 'Staff Member',
        reportedByUserId: session?.userId || 'usr_staff',
        reportedByUserName: session?.fullName || 'Staff Member',
        witnesses: witnessesText ? witnessesText.split(',').map((w) => w.trim()) : [],
        severity,
        immediateActionTaken: immediateActionTaken.trim() || 'Verbal instruction & student redirected.',
        evidenceReferences: [],
        status: 'RECORDED',
      },
      session
    );

    onCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Record Discipline Incident</h2>
            <p className="text-xs text-slate-400 mt-0.5">Objective, non-speculative factual reporting of behavioral events</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-slate-700">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Student *</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
            >
              {availableStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber}) · {s.gradeLevel} · {s.campusName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Associate with Case (Optional)</label>
              <select
                value={selectedCaseId}
                onChange={(e) => setSelectedCaseId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono"
              >
                <option value="">None (Standalone Incident)</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.caseNumber} - {c.studentName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Severity *</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="LOW">LOW</option>
                <option value="MODERATE">MODERATE</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Time *</label>
              <input
                type="time"
                value={incidentTime}
                onChange={(e) => setIncidentTime(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Location *</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
              >
                <option value="CLASSROOM">CLASSROOM</option>
                <option value="HALLWAY">HALLWAY</option>
                <option value="PLAYGROUND">PLAYGROUND</option>
                <option value="CAFETERIA">CAFETERIA</option>
                <option value="TRANSPORT">TRANSPORT</option>
                <option value="SCIENCE_LAB">SCIENCE_LAB</option>
                <option value="LIBRARY">LIBRARY</option>
                <option value="ONLINE_PORTAL">ONLINE_PORTAL</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Category *</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Classroom Disruption, Property Misuse, Conflict with Peer"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Objective Incident Description *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State factually what occurred without assuming mental states or speculative intentions..."
              rows={3}
              className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Immediate Action Taken</label>
            <input
              type="text"
              value={immediateActionTaken}
              onChange={(e) => setImmediateActionTaken(e.target.value)}
              placeholder="e.g. Verbal redirection given; student separated from group."
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Witnesses (Neutral Reference)</label>
            <input
              type="text"
              value={witnessesText}
              onChange={(e) => setWitnessesText(e.target.value)}
              placeholder="e.g. 2 classroom peers, Hallway monitor"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs"
            >
              Save Incident Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

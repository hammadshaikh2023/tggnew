import React, { useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  User,
  Building,
  CheckCircle2,
  AlertTriangle,
  Users,
  ShieldCheck,
} from 'lucide-react';
import {
  VisitorType,
  AppointmentApprovalRequirement,
} from '../../../types/frontOffice';
import { visitorService } from '../../../services/frontOffice/visitorService';
import { appointmentService } from '../../../services/frontOffice/appointmentService';
import { UserSession } from '../../../types/auth';

interface CreateAppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onSuccess: () => void;
}

export const CreateAppointmentModal: React.FC<CreateAppointmentModalProps> = ({
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const organizationId = session.organizationId;
  const existingVisitors = visitorService.getVisitors(organizationId);

  const [isNewVisitor, setIsNewVisitor] = useState(false);
  const [selectedVisitorId, setSelectedVisitorId] = useState(existingVisitors[0]?.id || '');

  // New visitor fields
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [visitorType, setVisitorType] = useState<VisitorType>('PARENT_GUARDIAN');
  const [visitorOrg, setVisitorOrg] = useState('');

  // Host Employee
  const [hostEmployeeName, setHostEmployeeName] = useState('Dr. Elizabeth Thornton');
  const [hostDepartment, setHostDepartment] = useState('Senior Academic Leadership');
  const [hostEmail, setHostEmail] = useState('e.thornton@thegreatgarden.edu');

  // Context & Details
  const [studentContextName, setStudentContextName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [building, setBuilding] = useState('Main Administration Block');
  const [room, setRoom] = useState('Executive Conference Room B');
  const [purpose, setPurpose] = useState('Term Academic Progress Review');
  const [notes, setNotes] = useState('');
  const [expectedAttendeesCount, setExpectedAttendeesCount] = useState(1);
  const [approvalRequirement, setApprovalRequirement] =
    useState<AppointmentApprovalRequirement>('NONE');

  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let vId = selectedVisitorId;
    let vNumber = '';
    let vName = visitorName;
    let vPhone = visitorPhone;
    let vEmail = visitorEmail;
    let vType = visitorType;
    let vOrg = visitorOrg;

    if (isNewVisitor) {
      if (!visitorName.trim()) {
        setError('Please provide the visitor full name.');
        return;
      }
      if (!visitorPhone.trim()) {
        setError('Please provide the visitor contact phone.');
        return;
      }

      const created = visitorService.createVisitor(
        {
          organizationId,
          fullName: visitorName.trim(),
          phone: visitorPhone.trim(),
          email: visitorEmail.trim() || undefined,
          visitorType,
          organizationOrCompany: visitorOrg.trim() || undefined,
          idVerificationStatus: 'UNVERIFIED',
        },
        session
      );

      vId = created.id;
      vNumber = created.visitorNumber;
      vName = created.fullName;
      vPhone = created.phone;
      vEmail = created.email || '';
      vType = created.visitorType;
      vOrg = created.organizationOrCompany || '';
    } else {
      const existing = existingVisitors.find((v) => v.id === selectedVisitorId);
      if (!existing) {
        setError('Please select a valid visitor profile.');
        return;
      }
      vId = existing.id;
      vNumber = existing.visitorNumber;
      vName = existing.fullName;
      vPhone = existing.phone;
      vEmail = existing.email || '';
      vType = existing.visitorType;
      vOrg = existing.organizationOrCompany || '';
    }

    if (!hostEmployeeName.trim()) {
      setError('Please provide the host staff member name.');
      return;
    }
    if (!purpose.trim()) {
      setError('Please specify the meeting purpose.');
      return;
    }

    try {
      appointmentService.createAppointment(
        {
          organizationId,
          campusId: session.campusId || 'campus_tgg_main',
          campusName: 'Main Campus',
          visitorId: vId,
          visitorNumber: vNumber,
          visitorName: vName,
          visitorType: vType,
          visitorPhone: vPhone,
          visitorEmail: vEmail || undefined,
          visitorOrganization: vOrg || undefined,
          hostEmployeeId: 'emp_host_lead',
          hostEmployeeName: hostEmployeeName.trim(),
          hostDepartment: hostDepartment.trim(),
          hostEmail: hostEmail.trim() || undefined,
          studentContextName: studentContextName.trim() || undefined,
          building: building.trim(),
          room: room.trim(),
          date,
          startTime,
          endTime,
          purpose: purpose.trim(),
          notes: notes.trim() || undefined,
          expectedAttendeesCount,
          approvalRequirement,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create appointment.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="px-6 py-4 bg-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-800/80 rounded-lg">
              <Calendar className="w-6 h-6 text-indigo-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Schedule Visitor Appointment</h2>
              <p className="text-xs text-indigo-200">
                Book authorized host meeting, generate pre-registration pass, and configure approvals
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-indigo-200 hover:text-white hover:bg-indigo-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-3 text-rose-800 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Visitor Mode Selection */}
          <div className="flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setIsNewVisitor(false)}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all ${
                !isNewVisitor
                  ? 'bg-white text-indigo-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Registered Visitor ({existingVisitors.length})
            </button>
            <button
              type="button"
              onClick={() => setIsNewVisitor(true)}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all ${
                isNewVisitor
                  ? 'bg-white text-indigo-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              + New Guest / Pre-Registration
            </button>
          </div>

          {!isNewVisitor ? (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Select Visitor *
              </label>
              <select
                value={selectedVisitorId}
                onChange={(e) => setSelectedVisitorId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                {existingVisitors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.fullName} ({v.visitorNumber}) — {v.visitorType} {v.organizationOrCompany ? `[${v.organizationOrCompany}]` : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Visitor Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="e.g. Samuel Alastair"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    placeholder="e.g. +1 (555) 489-1122"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Visitor Type
                  </label>
                  <select
                    value={visitorType}
                    onChange={(e) => setVisitorType(e.target.value as VisitorType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="PARENT_GUARDIAN">Parent / Guardian</option>
                    <option value="OFFICIAL_GUEST">Official Guest</option>
                    <option value="VENDOR">Vendor / Contractor</option>
                    <option value="PROSPECTIVE_PARENT">Prospective Parent</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={visitorEmail}
                    onChange={(e) => setVisitorEmail(e.target.value)}
                    placeholder="e.g. guest@example.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Host Employee Section */}
          <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-4">
            <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-indigo-600" />
              Designated Host Employee
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Host Name *
                </label>
                <input
                  type="text"
                  required
                  value={hostEmployeeName}
                  onChange={(e) => setHostEmployeeName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={hostDepartment}
                  onChange={(e) => setHostDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Host Email
                </label>
                <input
                  type="email"
                  value={hostEmail}
                  onChange={(e) => setHostEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                Appointment Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                Start Time *
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                End Time *
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
          </div>

          {/* Location & Context */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-slate-500" />
                Building / Facility
              </label>
              <input
                type="text"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Meeting Room / Office
              </label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Linked Student Context (Optional)
              </label>
              <input
                type="text"
                value={studentContextName}
                onChange={(e) => setStudentContextName(e.target.value)}
                placeholder="e.g. Maya Lin (Grade 8-A)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Approval Policy
              </label>
              <select
                value={approvalRequirement}
                onChange={(e) =>
                  setApprovalRequirement(e.target.value as AppointmentApprovalRequirement)
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                <option value="NONE">Pre-Approved / Automatic Confirmation</option>
                <option value="HOST_APPROVAL">Host Staff Approval Required</option>
                <option value="ADMIN_APPROVAL">Administration Security Sign-off</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Purpose & Agenda *
            </label>
            <input
              type="text"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Official campus visit and classroom observation"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Schedule Appointment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

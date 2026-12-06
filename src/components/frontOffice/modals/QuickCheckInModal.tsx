import React, { useState } from 'react';
import {
  X,
  UserCheck,
  Building,
  Shield,
  Car,
  FileText,
  User,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { VisitorType, IdVerificationStatus } from '../../../types/frontOffice';
import { visitorService } from '../../../services/frontOffice/visitorService';
import { checkInService } from '../../../services/frontOffice/checkInService';
import { gateService } from '../../../services/frontOffice/gateService';
import { frontOfficeSettingsService } from '../../../services/frontOffice/frontOfficeSettingsService';
import { UserSession } from '../../../types/auth';

interface QuickCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onSuccess: () => void;
  preselectedVisitorId?: string;
  preselectedAppointmentId?: string;
}

export const QuickCheckInModal: React.FC<QuickCheckInModalProps> = ({
  isOpen,
  onClose,
  session,
  onSuccess,
  preselectedVisitorId,
  preselectedAppointmentId,
}) => {
  const organizationId = session.organizationId;
  const gates = gateService.getGates(organizationId, session.campusId);
  const accessZones = frontOfficeSettingsService.getAccessZones(organizationId, session.campusId);
  const existingVisitors = visitorService.getVisitors(organizationId);

  // Tab: Existing Visitor vs Walk-in New Visitor
  const [isNewVisitor, setIsNewVisitor] = useState(!preselectedVisitorId);
  const [selectedVisitorId, setSelectedVisitorId] = useState(preselectedVisitorId || (existingVisitors[0]?.id || ''));

  // Visitor fields (for new visitor)
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [visitorType, setVisitorType] = useState<VisitorType>('PARENT_GUARDIAN');
  const [organizationOrCompany, setOrganizationOrCompany] = useState('');
  const [designation, setDesignation] = useState('');
  const [identificationRef, setIdentificationRef] = useState('');
  const [idVerificationState, setIdVerificationState] = useState<IdVerificationStatus>('VERIFIED');

  // Check-in specifics
  const [entryGateId, setEntryGateId] = useState(gates[0]?.id || 'gate_main_01');
  const [purpose, setPurpose] = useState('Parent-Teacher Academic Consultation');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [escortRequired, setEscortRequired] = useState(false);
  const [escortEmployeeName, setEscortEmployeeName] = useState('');
  const [selectedZones, setSelectedZones] = useState<string[]>(['ZONE-REC', 'ZONE-ADM']);
  const [issueBadgeImmediate, setIssueBadgeImmediate] = useState(true);
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleToggleZone = (code: string) => {
    setSelectedZones((prev) =>
      prev.includes(code) ? prev.filter((z) => z !== code) : [...prev, code]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const selectedGate = gates.find((g) => g.id === entryGateId) || gates[0];
    const gateName = selectedGate?.name || 'Gate 1 — Main Ceremonial Gate';

    let visitorId = selectedVisitorId;
    let visitorNumber = '';
    let visitorName = '';
    let resolvedVisitorType: VisitorType = visitorType;
    let resolvedCompany: string | undefined = organizationOrCompany;

    if (isNewVisitor) {
      if (!fullName.trim()) {
        setError('Please provide the visitor full name.');
        return;
      }
      if (!phone.trim()) {
        setError('Please provide the visitor contact phone number.');
        return;
      }

      const created = visitorService.createVisitor(
        {
          organizationId,
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          visitorType,
          organizationOrCompany: organizationOrCompany.trim() || undefined,
          designation: designation.trim() || undefined,
          identificationRef: identificationRef.trim() || undefined,
          idVerificationStatus: idVerificationState,
          notes: notes.trim() || undefined,
        },
        session
      );

      visitorId = created.id;
      visitorNumber = created.visitorNumber;
      visitorName = created.fullName;
      resolvedVisitorType = created.visitorType;
      resolvedCompany = created.organizationOrCompany;
    } else {
      const existing = existingVisitors.find((v) => v.id === selectedVisitorId);
      if (!existing) {
        setError('Please select a valid visitor profile.');
        return;
      }
      visitorId = existing.id;
      visitorNumber = existing.visitorNumber;
      visitorName = existing.fullName;
      resolvedVisitorType = existing.visitorType;
      resolvedCompany = existing.organizationOrCompany;
    }

    if (!purpose.trim()) {
      setError('Please state the visit purpose.');
      return;
    }

    try {
      checkInService.checkInVisitor(
        {
          organizationId,
          campusId: session.campusId || 'campus_tgg_main',
          campusName: selectedGate?.campusName || 'Main Campus',
          visitorId,
          visitorNumber,
          visitorName,
          visitorType: resolvedVisitorType,
          organizationOrCompany: resolvedCompany,
          appointmentId: preselectedAppointmentId,
          entryGateId: selectedGate?.id || 'gate_main_01',
          entryGateName: gateName,
          idVerificationState,
          purpose: purpose.trim(),
          vehiclePlate: vehiclePlate.trim() || undefined,
          escortRequired,
          escortEmployeeName: escortRequired ? escortEmployeeName.trim() || 'Front Desk Officer' : undefined,
          allowedZones: selectedZones,
          notes: notes.trim() || undefined,
          issueBadgeImmediate,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to complete check-in.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-800/80 rounded-lg">
              <UserCheck className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Visitor Reception Check-In</h2>
              <p className="text-xs text-emerald-200">
                Register on-campus arrival, verify identity, and issue secure visitor badge
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-800 transition-colors"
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
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Select Existing Visitor ({existingVisitors.length})
            </button>
            <button
              type="button"
              onClick={() => setIsNewVisitor(true)}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all ${
                isNewVisitor
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              + Quick Walk-In / New Profile
            </button>
          </div>

          {!isNewVisitor ? (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Select Visitor Profile *
              </label>
              <select
                value={selectedVisitorId}
                onChange={(e) => setSelectedVisitorId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white"
              >
                {existingVisitors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.fullName} ({v.visitorNumber}) — {v.visitorType} {v.organizationOrCompany ? `[${v.organizationOrCompany}]` : ''} - {v.phone}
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
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Eleanor Vance"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +1 (555) 345-9821"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Visitor Category
                  </label>
                  <select
                    value={visitorType}
                    onChange={(e) => setVisitorType(e.target.value as VisitorType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="PARENT_GUARDIAN">Parent / Guardian</option>
                    <option value="VENDOR">Vendor / Supplier</option>
                    <option value="CONTRACTOR">Contractor / Facility</option>
                    <option value="OFFICIAL_GUEST">Official Guest / Board</option>
                    <option value="PROSPECTIVE_PARENT">Prospective Parent</option>
                    <option value="SERVICE_PROVIDER">Service Provider</option>
                    <option value="OTHER">Other Visitor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Organization / Company
                  </label>
                  <input
                    type="text"
                    value={organizationOrCompany}
                    onChange={(e) => setOrganizationOrCompany(e.target.value)}
                    placeholder="e.g. Apex Safety Ltd"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ID Reference / Ending
                  </label>
                  <input
                    type="text"
                    value={identificationRef}
                    onChange={(e) => setIdentificationRef(e.target.value)}
                    placeholder="e.g. DL-Ending-9812"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Check-In Details */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Operational Gate Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Arrival Gate Location *
                </label>
                <select
                  value={entryGateId}
                  onChange={(e) => setEntryGateId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  {gates.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.gateType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Identity Verification Status
                </label>
                <select
                  value={idVerificationState}
                  onChange={(e) => setIdVerificationState(e.target.value as IdVerificationStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="VERIFIED">Government ID Checked & Verified</option>
                  <option value="UNVERIFIED">Unverified / ID Pending</option>
                  <option value="EXEMPT">Exempt (Known Faculty / VIP)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Specific Visit Purpose *
              </label>
              <input
                type="text"
                required
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="e.g. Meeting with Grade 5 Class Teacher regarding field trip"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-slate-500" />
                  Vehicle License Plate (Optional)
                </label>
                <input
                  type="text"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  placeholder="e.g. GR-294-KY"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 cursor-pointer p-2.5 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={escortRequired}
                    onChange={(e) => setEscortRequired(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Mandatory Escort Required On-Campus
                  </span>
                </label>
              </div>
            </div>

            {escortRequired && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Designated Staff Escort
                </label>
                <input
                  type="text"
                  value={escortEmployeeName}
                  onChange={(e) => setEscortEmployeeName(e.target.value)}
                  placeholder="e.g. Officer Marcus Chen (Facilities Lead)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>
            )}

            {/* Allowed Access Zones */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-slate-500" />
                Permitted Campus Access Zones
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {accessZones.map((z) => {
                  const isChecked = selectedZones.includes(z.code);
                  return (
                    <button
                      type="button"
                      key={z.id}
                      onClick={() => handleToggleZone(z.code)}
                      className={`px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors flex items-center justify-between ${
                        isChecked
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{z.name}</span>
                      {isChecked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto Issue Badge toggle */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-emerald-950">Issue Physical / QR Visitor Badge</div>
                <div className="text-[11px] text-emerald-700">
                  Generates an opaque cryptographic QR token and allocates next sequence badge number
                </div>
              </div>
              <input
                type="checkbox"
                checked={issueBadgeImmediate}
                onChange={(e) => setIssueBadgeImmediate(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
            </div>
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
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Complete Check-In
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  User,
  MapPin,
  GraduationCap,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Search,
  Plus,
  Trash2,
  Shield,
  Send,
  Info,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { ParentCreatePayload, ParentRelationshipType, CommunicationChannelPreference } from '../../types/parent';
import { studentService } from '../../services/students/studentService';
import { Student } from '../../types/student';
import { UserSession } from '../../types/auth';

interface AddParentWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (payload: ParentCreatePayload) => void;
  session: UserSession | null;
}

export const AddParentWizardModal: React.FC<AddParentWizardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Demographics
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [occupation, setOccupation] = useState('');
  const [employer, setEmployer] = useState('');

  // Step 2: Address
  const [address, setAddress] = useState('45 Orchard Hill Lane');
  const [city, setCity] = useState('Metropolis');
  const [state, setState] = useState('CA');
  const [country, setCountry] = useState('United States');
  const [postalCode, setPostalCode] = useState('90210');
  const [campusId, setCampusId] = useState(session?.campusId || 'campus_tgg_main');

  // Step 3: Linked Students & Permissions
  const [primaryRelationship, setPrimaryRelationship] = useState<ParentRelationshipType>('Mother');
  const [communicationPreference, setCommunicationPreference] = useState<CommunicationChannelPreference>('in_app');
  const [studentSearch, setStudentSearch] = useState('');
  const [linkedStudents, setLinkedStudents] = useState<
    {
      studentId: string;
      studentName: string;
      grade: string;
      admissionNo: string;
      relationship: ParentRelationshipType;
      isPrimaryGuardian: boolean;
      isEmergencyContact: boolean;
      canPickup: boolean;
      canReceiveNotifications: boolean;
      canViewAcademicInformation: boolean;
      canViewAttendance: boolean;
      canViewFees: boolean;
      canViewResults: boolean;
      canCommunicate: boolean;
    }[]
  >([]);

  // Form error
  const [error, setError] = useState<string | null>(null);

  // Available students for linking
  const allStudents = studentService.getStudents({ page: 1, pageSize: 50 }, session).students;
  const filteredStudents = allStudents.filter(
    (s) =>
      !linkedStudents.some((ls) => ls.studentId === s.id) &&
      (s.fullName.toLowerCase().includes(studentSearch.toLowerCase()) ||
        s.admissionNumber.toLowerCase().includes(studentSearch.toLowerCase()))
  );

  const handleAddStudentLink = (student: Student) => {
    setLinkedStudents([
      ...linkedStudents,
      {
        studentId: student.id,
        studentName: student.fullName,
        grade: student.gradeLevel,
        admissionNo: student.admissionNumber,
        relationship: primaryRelationship,
        isPrimaryGuardian: true,
        isEmergencyContact: true,
        canPickup: true,
        canReceiveNotifications: true,
        canViewAcademicInformation: true,
        canViewAttendance: true,
        canViewFees: true,
        canViewResults: true,
        canCommunicate: true,
      },
    ]);
    setStudentSearch('');
  };

  const handleRemoveStudentLink = (studentId: string) => {
    setLinkedStudents(linkedStudents.filter((ls) => ls.studentId !== studentId));
  };

  const handleTogglePermission = (
    studentId: string,
    key:
      | 'isPrimaryGuardian'
      | 'isEmergencyContact'
      | 'canPickup'
      | 'canReceiveNotifications'
      | 'canViewAcademicInformation'
      | 'canViewAttendance'
      | 'canViewFees'
      | 'canViewResults'
      | 'canCommunicate'
  ) => {
    setLinkedStudents(
      linkedStudents.map((ls) => (ls.studentId === studentId ? { ...ls, [key]: !ls[key] } : ls))
    );
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!firstName.trim() || !lastName.trim()) {
        setError('Please provide First and Last Name.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setError('Please provide a valid Email Address.');
        return;
      }
      if (!phone.trim()) {
        setError('Please provide a Primary Phone Number.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!address.trim() || !city.trim()) {
        setError('Please specify the complete street address and city.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    }
  };

  const handleSubmit = () => {
    const payload: ParentCreatePayload = {
      firstName: firstName.trim(),
      middleName: middleName.trim() || undefined,
      lastName: lastName.trim(),
      preferredName: preferredName.trim() || undefined,
      gender,
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      alternatePhone: alternatePhone.trim() || undefined,
      occupation: occupation.trim() || undefined,
      employer: employer.trim() || undefined,
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      country: country.trim(),
      postalCode: postalCode.trim(),
      primaryRelationship,
      communicationPreference,
      campusId,
      linkedStudents: linkedStudents.map((ls) => ({
        studentId: ls.studentId,
        relationship: ls.relationship,
        isPrimaryGuardian: ls.isPrimaryGuardian,
        isEmergencyContact: ls.isEmergencyContact,
        canPickup: ls.canPickup,
        canReceiveNotifications: ls.canReceiveNotifications,
        canViewAcademicInformation: ls.canViewAcademicInformation,
        canViewAttendance: ls.canViewAttendance,
        canViewFees: ls.canViewFees,
        canViewResults: ls.canViewResults,
        canCommunicate: ls.canCommunicate,
      })),
    };

    onSuccess(payload);
    handleReset();
    onClose();
  };

  const handleReset = () => {
    setStep(1);
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setOccupation('');
    setEmployer('');
    setLinkedStudents([]);
    setError(null);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Register Parent & Guardian Dossier"
      description="Create a multi-child guardian account with granular authorization policies."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div>
            {step > 1 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
              >
                Back
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            {step < 4 ? (
              <Button
                variant="primary"
                size="sm"
                onClick={handleNext}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={handleSubmit}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
              >
                Complete Registration
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Step Indicator */}
        <div className="flex items-center justify-between px-2 pt-1 border-b border-slate-100 pb-4">
          {[
            { num: 1, label: 'Demographics', icon: User },
            { num: 2, label: 'Residence', icon: MapPin },
            { num: 3, label: 'Child Linkage', icon: GraduationCap },
            { num: 4, label: 'Portal Access', icon: Shield },
          ].map((s) => {
            const Icon = s.icon;
            const isCompleted = step > s.num;
            const isCurrent = step === s.num;
            return (
              <div key={s.num} className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                    isCurrent
                      ? 'bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-200'
                      : isCompleted
                      ? 'bg-emerald-100 text-emerald-700 font-bold'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {isCompleted ? '✓' : s.num}
                </div>
                <div className="hidden sm:block text-left">
                  <span
                    className={`text-[11px] block font-bold leading-tight ${
                      isCurrent ? 'text-emerald-700' : isCompleted ? 'text-slate-700' : 'text-slate-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: DEMOGRAPHICS */}
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="First Name"
                placeholder="e.g. Amanda"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <Input
                label="Middle Name"
                placeholder="e.g. Claire"
                value={middleName}
                onChange={(e) => setMiddleName(e.target.value)}
              />
              <Input
                label="Last Name"
                placeholder="e.g. Lawrence"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Email Address (Portal Username)"
                type="email"
                placeholder="guardian@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Primary Phone Number"
                placeholder="+1 (555) 392-1084"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Alternate Phone"
                placeholder="+1 (555) 392-1085"
                value={alternatePhone}
                onChange={(e) => setAlternatePhone(e.target.value)}
              />
              <Input
                label="Occupation / Title"
                placeholder="e.g. Biomedical Researcher"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
              />
              <Input
                label="Employer / Organization"
                placeholder="e.g. BioHealth Corp"
                value={employer}
                onChange={(e) => setEmployer(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Female', 'Male', 'Other'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        gender === g
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-1 ring-emerald-400'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Relationship Type
                </label>
                <select
                  value={primaryRelationship}
                  onChange={(e) => setPrimaryRelationship(e.target.value as ParentRelationshipType)}
                  className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:border-emerald-500 outline-none"
                >
                  <option value="Mother">Mother</option>
                  <option value="Father">Father</option>
                  <option value="Legal Guardian">Legal Guardian</option>
                  <option value="Grandparent">Grandparent</option>
                  <option value="Uncle/Aunt">Uncle / Aunt</option>
                  <option value="Foster Parent">Foster Parent</option>
                  <option value="Sibling">Adult Sibling</option>
                  <option value="Other Authorized Guardian">Other Authorized Guardian</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: RESIDENCE & CAMPUS */}
        {step === 2 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <Input
              label="Street Address"
              placeholder="e.g. 45 Orchard Hill Lane"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Input
                label="City"
                placeholder="Metropolis"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <Input
                label="State / Province"
                placeholder="CA"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
              <Input
                label="Postal Code"
                placeholder="90210"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
              />
              <Input
                label="Country"
                placeholder="United States"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                Primary School Campus Assignment
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCampusId('campus_tgg_main')}
                  className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                    campusId === 'campus_tgg_main'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-400'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold">Main Campus (Grades 6–12)</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">High School & Middle School Facility</p>
                </button>

                <button
                  type="button"
                  onClick={() => setCampusId('campus_tgg_junior')}
                  className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                    campusId === 'campus_tgg_junior'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-400'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold">Junior Campus (Grades K–5)</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Primary & Early Childhood Facility</p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: CHILD LINKAGE & PERMISSIONS */}
        {step === 3 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  Link one or multiple enrolled students to this parent dossier. You can configure granular permission gates per child.
                </span>
              </div>
              <Badge variant="emerald" size="xs">
                {linkedStudents.length} Linked
              </Badge>
            </div>

            {/* Student Search & Quick Add */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Search Student Admissions</label>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search student by name or admission number (e.g. Lucas, Sophia)..."
                  className="w-full text-xs bg-transparent outline-none text-slate-800"
                />
              </div>

              {studentSearch.trim() && (
                <div className="max-h-40 overflow-y-auto bg-white border border-slate-200 rounded-xl p-1 shadow-md divide-y divide-slate-100">
                  {filteredStudents.length === 0 ? (
                    <p className="p-2 text-xs text-slate-400 text-center">No unlinked students matched.</p>
                  ) : (
                    filteredStudents.map((stu) => (
                      <div
                        key={stu.id}
                        className="p-2 flex items-center justify-between hover:bg-slate-50 rounded-lg text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-800">{stu.fullName}</span>
                          <span className="text-[10px] text-slate-500 ml-2">
                            {stu.gradeLevel} ({stu.admissionNumber})
                          </span>
                        </div>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleAddStudentLink(stu)}
                          leftIcon={<Plus className="w-3 h-3" />}
                        >
                          Link Child
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Linked Students List with Granular Permissions */}
            <div className="space-y-3">
              {linkedStudents.length === 0 ? (
                <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50">
                  <p className="text-xs text-slate-500 font-semibold">
                    No students linked yet. Search and link at least one child above.
                  </p>
                </div>
              ) : (
                linkedStudents.map((child) => (
                  <div
                    key={child.studentId}
                    className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs">
                          {child.studentName[0]}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{child.studentName}</p>
                          <p className="text-[10px] text-slate-500">
                            {child.grade} • Adm: {child.admissionNo} • Rel: {child.relationship}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveStudentLink(child.studentId)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        title="Remove Link"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Permissions Grid */}
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Granular Relationship Permissions
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {[
                          { key: 'isPrimaryGuardian', label: 'Primary Guardian' },
                          { key: 'isEmergencyContact', label: 'Emergency Contact' },
                          { key: 'canPickup', label: 'Authorized Pickup' },
                          { key: 'canViewAttendance', label: 'View Attendance' },
                          { key: 'canViewResults', label: 'View Exams & Results' },
                          { key: 'canViewFees', label: 'View Fees & Invoices' },
                          { key: 'canCommunicate', label: 'Message Teachers' },
                          { key: 'canReceiveNotifications', label: 'Receive Alerts' },
                        ].map((perm) => {
                          const active = (child as any)[perm.key];
                          return (
                            <button
                              key={perm.key}
                              type="button"
                              onClick={() => handleTogglePermission(child.studentId, perm.key as any)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center justify-between transition-all cursor-pointer ${
                                active
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                  : 'bg-slate-50 border-slate-200 text-slate-400 line-through'
                              }`}
                            >
                              <span>{perm.label}</span>
                              <span className="text-[10px]">{active ? '✓' : '✕'}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* STEP 4: CONFIRMATION & PORTAL CHANNELS */}
        {step === 4 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-black flex items-center justify-center text-sm shadow-md">
                    {firstName[0]}
                    {lastName[0]}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      {firstName} {lastName}
                    </h4>
                    <p className="text-xs text-slate-400">
                      {email} • {phone}
                    </p>
                  </div>
                </div>
                <Badge variant="emerald" size="sm">
                  Active
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-800">
                <div>
                  <span className="text-slate-400 block text-[10px]">Relationship</span>
                  <span className="font-semibold text-slate-200">{primaryRelationship}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Linked Children</span>
                  <span className="font-semibold text-emerald-400">{linkedStudents.length} Students</span>
                </div>
              </div>
            </div>

            {/* Preferred Communication Channel */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Preferred Notification & Delivery Channel
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'in_app', label: 'In-App Portal', desc: 'Real-time feed' },
                  { id: 'email', label: 'Email Digest', desc: 'Daily summary' },
                  { id: 'whatsapp', label: 'WhatsApp', desc: 'Instant alerts' },
                  { id: 'sms', label: 'SMS Carrier', desc: 'Direct text' },
                ].map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setCommunicationPreference(ch.id as CommunicationChannelPreference)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      communicationPreference === ch.id
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-400'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-xs font-bold block">{ch.label}</span>
                    <span className="text-[10px] text-slate-400">{ch.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-center gap-2">
              <Send className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                An official invitation email and portal activation link will be automatically dispatched to{' '}
                <strong>{email}</strong> upon registration.
              </span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

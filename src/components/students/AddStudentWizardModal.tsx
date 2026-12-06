import React, { useState } from 'react';
import {
  User,
  MapPin,
  GraduationCap,
  Users,
  HeartPulse,
  Bus,
  Home,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Save,
  Upload,
  Plus,
  Trash2,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';
import { BloodGroup, Gender, GuardianRelationship } from '../../types/student';

interface AddStudentWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const STEPS = [
  { id: 1, label: 'Basic Info', icon: User },
  { id: 2, label: 'Contact', icon: MapPin },
  { id: 3, label: 'Academic', icon: GraduationCap },
  { id: 4, label: 'Guardians', icon: Users },
  { id: 5, label: 'Medical', icon: HeartPulse },
  { id: 6, label: 'Transport', icon: Bus },
  { id: 7, label: 'Hostel', icon: Home },
  { id: 8, label: 'Documents', icon: FileText },
  { id: 9, label: 'Review', icon: CheckCircle2 },
];

export const AddStudentWizardModal: React.FC<AddStudentWizardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Step 1: Basic Information
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [dob, setDob] = useState('2010-05-14');
  const [gender, setGender] = useState<Gender>('Male');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [nationality, setNationality] = useState('American');
  const [religion, setReligion] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80');

  // Step 2: Contact
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('45 Orchard Hill Lane');
  const [city, setCity] = useState('Metropolis');
  const [state, setState] = useState('CA');
  const [country, setCountry] = useState('United States');
  const [postalCode, setPostalCode] = useState('90210');

  // Step 3: Academic Information
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [campus, setCampus] = useState('Main Campus');
  const [gradeLevel, setGradeLevel] = useState('Grade 10');
  const [classSection, setClassSection] = useState('Section 10-A');
  const [admissionNo, setAdmissionNo] = useState(`TGG-2026-${Math.floor(1000 + Math.random() * 9000)}`);
  const [rollNo, setRollNo] = useState('10A-24');
  const [admissionDate, setAdmissionDate] = useState(new Date().toISOString().split('T')[0]);
  const [previousSchool, setPreviousSchool] = useState('');
  const [previousGrade, setPreviousGrade] = useState('');

  // Step 4: Parent / Guardian
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState<GuardianRelationship>('Father');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [guardianOccupation, setGuardianOccupation] = useState('');

  // Step 5: Medical
  const [allergies, setAllergies] = useState('None');
  const [chronicConditions, setChronicConditions] = useState('None');
  const [dietaryRestrictions, setDietaryRestrictions] = useState('None');
  const [emergencyMedicalInstructions, setEmergencyMedicalInstructions] = useState('Standard school nurse protocol.');

  // Step 6: Transport
  const [transportRequired, setTransportRequired] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState('Route #4 (North Valley Loop)');
  const [pickupStop, setPickupStop] = useState('Orchard Hill & 5th Ave');

  // Step 7: Hostel
  const [hostelRequired, setHostelRequired] = useState(false);
  const [hostelBlock, setHostelBlock] = useState('Cedar Hall (Boys Dorm)');
  const [roomNumber, setRoomNumber] = useState('Room 102');

  // Step 8: Documents
  const [uploadedDocNames, setUploadedDocNames] = useState<string[]>([
    'birth_certificate_scan.pdf',
    'previous_transcript_2025.pdf',
  ]);

  const handleNext = () => {
    if (currentStep < 9) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = (isDraft: boolean = false) => {
    const session = authService.getSession();
    studentService.createStudent(
      {
        firstName: firstName.trim() || 'New',
        middleName: middleName.trim(),
        lastName: lastName.trim() || 'Student',
        preferredName: preferredName.trim(),
        gender,
        dateOfBirth: dob,
        bloodGroup,
        nationality,
        religion,
        avatarUrl,
        email: email.trim() || `${firstName.toLowerCase() || 'student'}@student.thegreatgarden.edu`,
        phone: phone.trim(),
        address,
        city,
        state,
        country,
        postalCode,
        academicYear,
        gradeLevel,
        classSectionName: classSection,
        admissionNumber: admissionNo,
        rollNumber: rollNo,
        admissionDate,
        status: isDraft ? 'draft' : 'active',
        previousSchool,
        previousGrade,
        guardians: guardianName.trim()
          ? [
              {
                id: `rel_${Date.now()}`,
                studentId: '',
                guardianId: `par_${Date.now()}`,
                relationship: guardianRelation,
                isPrimary: true,
                isEmergencyContact: true,
                canPickup: true,
                guardian: {
                  id: `par_${Date.now()}`,
                  organizationId: 'org_the_great_garden',
                  campusId: 'campus_tgg_main',
                  fullName: guardianName.trim(),
                  relationship: guardianRelation,
                  email: guardianEmail.trim(),
                  phone: guardianPhone.trim(),
                  occupation: guardianOccupation.trim(),
                  address,
                  city,
                  state,
                  postalCode,
                  isPrimary: true,
                  isEmergencyContact: true,
                  canPickup: true,
                  portalAccessEnabled: true,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
              },
            ]
          : [],
        medicalProfile: {
          id: `med_${Date.now()}`,
          studentId: '',
          organizationId: 'org_the_great_garden',
          bloodGroup,
          allergies: allergies !== 'None' ? allergies.split(',').map((a) => a.trim()) : [],
          chronicConditions: chronicConditions !== 'None' ? chronicConditions.split(',').map((c) => c.trim()) : [],
          dietaryRestrictions: dietaryRestrictions !== 'None' ? [dietaryRestrictions] : [],
          medications: [],
          emergencyInstructions: emergencyMedicalInstructions,
          vaccinationRecords: [],
          lastUpdated: new Date().toISOString().split('T')[0],
          updatedBy: session?.fullName || 'Registrar',
        },
        transport: {
          enrolled: transportRequired,
          routeName: transportRequired ? selectedRoute : undefined,
          pickupStop: transportRequired ? pickupStop : undefined,
        },
        hostel: {
          resident: hostelRequired,
          hostelBlockName: hostelRequired ? hostelBlock : undefined,
          roomNumber: hostelRequired ? roomNumber : undefined,
        },
      },
      session
    );

    onSuccess?.();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Student Admission Wizard"
      description="Multi-step institutional admission application with validation and document processing."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrev}
            disabled={currentStep === 1}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
          >
            Previous
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSubmit(true)}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Save Draft
            </Button>

            {currentStep < 9 ? (
              <Button
                variant="primary"
                size="sm"
                onClick={handleNext}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Continue Step {currentStep + 1}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleSubmit(false)}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
              >
                Submit Complete Admission
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Step Indicator Bar */}
        <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2 border-b border-slate-200">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isCompleted = currentStep > s.id;
            const isCurrent = currentStep === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setCurrentStep(s.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : isCompleted
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{s.id}. {s.label}</span>
              </button>
            );
          })}
        </div>

        {/* STEP 1: Basic Information */}
        {currentStep === 1 && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="First Name"
                placeholder="e.g. Lucas"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <Input
                label="Middle Name"
                placeholder="e.g. Alexander"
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Preferred / Nickname"
                placeholder="e.g. Luke"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
              />
              <Input
                label="Date of Birth"
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />
              <Select
                label="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                options={[
                  { value: 'Male', label: 'Male' },
                  { value: 'Female', label: 'Female' },
                  { value: 'Other', label: 'Other' },
                  { value: 'Prefer not to say', label: 'Prefer not to say' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label="Blood Group"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                options={[
                  { value: 'A+', label: 'A+' },
                  { value: 'A-', label: 'A-' },
                  { value: 'B+', label: 'B+' },
                  { value: 'B-', label: 'B-' },
                  { value: 'AB+', label: 'AB+' },
                  { value: 'AB-', label: 'AB-' },
                  { value: 'O+', label: 'O+' },
                  { value: 'O-', label: 'O-' },
                  { value: 'Unknown', label: 'Unknown' },
                ]}
              />
              <Input
                label="Nationality"
                placeholder="e.g. American"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
              />
              <Input
                label="Religion (Optional)"
                placeholder="Optional"
                value={religion}
                onChange={(e) => setReligion(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* STEP 2: Contact Information */}
        {currentStep === 2 && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Student Personal / Primary Email"
                type="email"
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Direct Phone Number"
                placeholder="+1 (555) 019-2810"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <Input
              label="Street Residential Address"
              placeholder="e.g. 45 Orchard Hill Lane"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <Input
                label="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <Input
                label="State / Province"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
              <Input
                label="Country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
              <Input
                label="Postal / Zip Code"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* STEP 3: Academic Information */}
        {currentStep === 3 && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Admission Number"
                required
                value={admissionNo}
                onChange={(e) => setAdmissionNo(e.target.value)}
              />
              <Input
                label="Roll Number / Cohort ID"
                required
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
              />
              <Input
                label="Admission Enrollment Date"
                type="date"
                required
                value={admissionDate}
                onChange={(e) => setAdmissionDate(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label="Target Campus"
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                options={[
                  { value: 'Main Campus', label: 'Main Campus (Metropolis)' },
                  { value: 'West Wing Campus', label: 'West Wing Campus' },
                  { value: 'East Botanical Campus', label: 'East Botanical Campus' },
                ]}
              />
              <Select
                label="Grade Level"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                options={[
                  { value: 'Grade 9', label: 'Grade 9 (Freshmen)' },
                  { value: 'Grade 10', label: 'Grade 10 (Sophomores)' },
                  { value: 'Grade 11', label: 'Grade 11 (Juniors)' },
                  { value: 'Grade 12', label: 'Grade 12 (Seniors)' },
                ]}
              />
              <Select
                label="Class & Section Cohort"
                value={classSection}
                onChange={(e) => setClassSection(e.target.value)}
                options={[
                  { value: 'Section 10-A', label: 'Section 10-A (Honors STEM)' },
                  { value: 'Section 10-B', label: 'Section 10-B (Humanities)' },
                  { value: 'Section 11-A', label: 'Section 11-A (AP Advanced)' },
                  { value: 'Section 9-A', label: 'Section 9-A (Foundation)' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Previous School Name (If Transfer)"
                placeholder="e.g. Greenwood Middle School"
                value={previousSchool}
                onChange={(e) => setPreviousSchool(e.target.value)}
              />
              <Input
                label="Previous Grade Completed"
                placeholder="e.g. Grade 9"
                value={previousGrade}
                onChange={(e) => setPreviousGrade(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* STEP 4: Parent / Guardian */}
        {currentStep === 4 && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Primary Parent / Legal Guardian Profile Registration</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Guardian Full Name"
                placeholder="e.g. Amanda Lawrence"
                required
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
              />
              <Select
                label="Relationship to Student"
                value={guardianRelation}
                onChange={(e) => setGuardianRelation(e.target.value as GuardianRelationship)}
                options={[
                  { value: 'Father', label: 'Father' },
                  { value: 'Mother', label: 'Mother' },
                  { value: 'Legal Guardian', label: 'Legal Guardian' },
                  { value: 'Grandparent', label: 'Grandparent' },
                  { value: 'Foster Parent', label: 'Foster Parent' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Guardian Phone Number"
                placeholder="+1 (555) 392-1084"
                required
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
              />
              <Input
                label="Guardian Email"
                type="email"
                placeholder="guardian@example.com"
                value={guardianEmail}
                onChange={(e) => setGuardianEmail(e.target.value)}
              />
              <Input
                label="Occupation / Employer"
                placeholder="e.g. Biomedical Researcher"
                value={guardianOccupation}
                onChange={(e) => setGuardianOccupation(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* STEP 5: Medical Information */}
        {currentStep === 5 && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Confidential medical alerts are strictly protected and restricted to clinic staff.</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Known Allergies (Comma separated)"
                placeholder="e.g. Peanuts, Penicillin"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
              />
              <Input
                label="Chronic Conditions (e.g. Asthma, Diabetes)"
                placeholder="e.g. Mild Asthma"
                value={chronicConditions}
                onChange={(e) => setChronicConditions(e.target.value)}
              />
            </div>

            <Input
              label="Dietary Restrictions"
              placeholder="e.g. Vegetarian, Halal, Nut-Free"
              value={dietaryRestrictions}
              onChange={(e) => setDietaryRestrictions(e.target.value)}
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Emergency Medical Response Instructions
              </label>
              <textarea
                rows={3}
                value={emergencyMedicalInstructions}
                onChange={(e) => setEmergencyMedicalInstructions(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        )}

        {/* STEP 6: Transport */}
        {currentStep === 6 && (
          <div className="space-y-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer p-3 bg-slate-50 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                checked={transportRequired}
                onChange={(e) => setTransportRequired(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span className="font-bold text-slate-800">
                Enroll student in School Bus Fleet Transport Services
              </span>
            </label>

            {transportRequired && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Select
                  label="Designated Bus Route"
                  value={selectedRoute}
                  onChange={(e) => setSelectedRoute(e.target.value)}
                  options={[
                    { value: 'Route #4 (North Valley Loop)', label: 'Route #4 (North Valley Loop)' },
                    { value: 'Route #2 (Downtown Express)', label: 'Route #2 (Downtown Express)' },
                    { value: 'Route #7 (Coastal Hills)', label: 'Route #7 (Coastal Hills)' },
                  ]}
                />
                <Input
                  label="Pickup & Drop Stop Location"
                  value={pickupStop}
                  onChange={(e) => setPickupStop(e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {/* STEP 7: Hostel */}
        {currentStep === 7 && (
          <div className="space-y-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer p-3 bg-slate-50 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                checked={hostelRequired}
                onChange={(e) => setHostelRequired(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span className="font-bold text-slate-800">
                Request On-Campus Residential Hostel Dormitory Allocation
              </span>
            </label>

            {hostelRequired && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Select
                  label="Hostel Dormitory Wing"
                  value={hostelBlock}
                  onChange={(e) => setHostelBlock(e.target.value)}
                  options={[
                    { value: 'Cedar Hall (Boys Dorm)', label: 'Cedar Hall (Senior Boys Dormitory)' },
                    { value: 'Magnolia Lodge (Girls Dorm)', label: 'Magnolia Lodge (Senior Girls Dormitory)' },
                    { value: 'Evergreen International House', label: 'Evergreen International House' },
                  ]}
                />
                <Input
                  label="Assigned Room / Bed Number"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {/* STEP 8: Documents */}
        {currentStep === 8 && (
          <div className="space-y-4 text-xs">
            <div className="p-4 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50 text-center space-y-2">
              <Upload className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="font-bold text-slate-800">Upload Certified Enrollment Documents</p>
              <p className="text-[11px] text-slate-500">
                Accepted formats: PDF, JPG, PNG (Max 15MB per file). Encrypted on upload.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setUploadedDocNames([
                    ...uploadedDocNames,
                    `document_upload_${Date.now()}.pdf`,
                  ])
                }
              >
                Attach Document
              </Button>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Attached Documents ({uploadedDocNames.length})
              </span>
              {uploadedDocNames.map((name, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <span className="font-medium text-slate-800">{name}</span>
                  </div>
                  <Badge variant="emerald" size="xs">
                    VERIFIED
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 9: Review & Confirmation */}
        {currentStep === 9 && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-sm text-emerald-950">
                  Admission Dossier Summary Ready for Submission
                </h4>
              </div>
              <p className="text-xs text-emerald-900 leading-relaxed">
                Please verify all demographic, academic placement, and guardian contact records before enrolling.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Student Profile
                </span>
                <p><strong>Name:</strong> {firstName} {lastName}</p>
                <p><strong>DOB:</strong> {dob} ({gender})</p>
                <p><strong>Admission No:</strong> {admissionNo}</p>
                <p><strong>Cohort:</strong> {gradeLevel} - {classSection}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Guardian & Operations
                </span>
                <p><strong>Primary Guardian:</strong> {guardianName || 'Unassigned'} ({guardianRelation})</p>
                <p><strong>Phone:</strong> {guardianPhone || 'N/A'}</p>
                <p><strong>Transport:</strong> {transportRequired ? selectedRoute : 'No'}</p>
                <p><strong>Hostel:</strong> {hostelRequired ? hostelBlock : 'Day Scholar'}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

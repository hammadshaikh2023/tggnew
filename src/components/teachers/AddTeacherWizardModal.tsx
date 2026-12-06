import React, { useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  User,
  MapPin,
  Briefcase,
  GraduationCap,
  BookOpen,
  FileText,
  Phone,
  ShieldCheck,
  Upload,
  Plus,
  Trash2,
  AlertCircle,
  Lock,
  Mail,
  Building,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Teacher, EmploymentType, EmploymentStatus } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { authService } from '../../services/auth/authService';

interface AddTeacherWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (teacher: Teacher) => void;
}

export const AddTeacherWizardModal: React.FC<AddTeacherWizardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const session = authService.getSession();
  const departments = teacherService.getDepartments();
  const designations = teacherService.getDesignations();

  const [currentStep, setCurrentStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Personal Info
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1990-05-15');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [nationality, setNationality] = useState('American');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+1 (555) ');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'
  );

  // Step 2: Address
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Metropolis');
  const [state, setState] = useState('CA');
  const [country, setCountry] = useState('United States');
  const [postalCode, setPostalCode] = useState('90210');

  // Step 3: Employment Info
  const [employeeId, setEmployeeId] = useState(
    `EMP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`
  );
  const [campusId, setCampusId] = useState(session?.campusId || 'campus_tgg_main');
  const [departmentId, setDepartmentId] = useState(departments[0]?.id || 'dept_stem');
  const [designationId, setDesignationId] = useState(designations[0]?.id || 'desig_faculty');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full Time');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split('T')[0]);
  const [contractStartDate, setContractStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [contractEndDate, setContractEndDate] = useState('2028-07-31');
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>('Active');
  const [workEmail, setWorkEmail] = useState('');

  // Step 4: Academic / Professional
  const [highestQualification, setHighestQualification] = useState('M.Sc. Education / Subject Specialization');
  const [yearsOfExperience, setYearsOfExperience] = useState(5);
  const [previousInstitution, setPreviousInstitution] = useState('');
  const [specialization, setSpecialization] = useState('STEM & Molecular Biology');
  const [bio, setBio] = useState('');

  // Step 5: Subject Specialization Tags
  const [subjectTags, setSubjectTags] = useState<string[]>(['Advanced Biology', 'STEM Lab']);
  const [newSubjectInput, setNewSubjectInput] = useState('');

  // Step 6: Documents
  const [uploadedDocs, setUploadedDocs] = useState<Array<{ title: string; type: string; fileName: string }>>([
    { title: 'Degree Certificate', type: 'degree', fileName: 'masters_degree_certificate.pdf' },
  ]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState('degree');

  // Step 7: Emergency Contact
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRelationship, setEmergencyRelationship] = useState('Spouse');
  const [emergencyPhone, setEmergencyPhone] = useState('+1 (555) ');

  // Step 8: Account & Invitation
  const [createLogin, setCreateLogin] = useState(true);
  const [sendInvitationEmail, setSendInvitationEmail] = useState(true);

  const handleAddSubjectTag = () => {
    if (newSubjectInput.trim() && !subjectTags.includes(newSubjectInput.trim())) {
      setSubjectTags([...subjectTags, newSubjectInput.trim()]);
      setNewSubjectInput('');
    }
  };

  const handleRemoveSubjectTag = (tag: string) => {
    setSubjectTags(subjectTags.filter((t) => t !== tag));
  };

  const handleAddDoc = () => {
    if (newDocTitle.trim()) {
      setUploadedDocs([
        ...uploadedDocs,
        {
          title: newDocTitle.trim(),
          type: newDocType,
          fileName: `${newDocTitle.toLowerCase().replace(/\s+/g, '_')}.pdf`,
        },
      ]);
      setNewDocTitle('');
    }
  };

  const validateStep = (step: number): boolean => {
    setErrorMsg(null);
    if (step === 1) {
      if (!firstName.trim() || !lastName.trim()) {
        setErrorMsg('First Name and Last Name are required.');
        return false;
      }
      if (!email.trim()) {
        setErrorMsg('Personal/Contact email address is required.');
        return false;
      }
    }
    if (step === 3) {
      if (!employeeId.trim()) {
        setErrorMsg('Unique Employee ID is required.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 9));
    }
  };

  const handleBack = () => {
    setErrorMsg(null);
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = (isDraft = false) => {
    try {
      const selectedDept = departments.find((d) => d.id === departmentId);
      const selectedDesig = designations.find((d) => d.id === designationId);

      const payload: Partial<Teacher> = {
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        lastName: lastName.trim(),
        preferredName: preferredName.trim() || firstName.trim(),
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        avatarUrl,
        dateOfBirth,
        gender,
        nationality,
        email: email.trim(),
        phone: phone.trim(),
        alternatePhone: alternatePhone.trim(),
        address: {
          street: street.trim() || '100 Great Garden Boulevard',
          city: city.trim(),
          state: state.trim(),
          country: country.trim(),
          postalCode: postalCode.trim(),
        },
        employeeId: employeeId.trim(),
        campusId,
        campusName: campusId === 'campus_tgg_main' ? 'Main Campus (Senior & Middle)' : 'Junior Campus (Primary)',
        departmentId,
        departmentName: selectedDept?.name || 'Science & STEM',
        designationId,
        designationName: selectedDesig?.name || 'Teacher / Faculty Instructor',
        employmentType,
        joiningDate,
        contractStartDate,
        contractEndDate,
        employmentStatus: isDraft ? 'Pending' : employmentStatus,
        workEmail: workEmail.trim() || `${firstName.toLowerCase()}.${lastName.toLowerCase()}@thegreatgarden.edu`,
        highestQualification,
        specialization,
        yearsOfExperience: Number(yearsOfExperience),
        previousInstitution,
        bio,
        subjectSpecializations: subjectTags.map((s, idx) => ({
          id: `spec_${Date.now()}_${idx}`,
          subjectName: s,
          subjectCode: s.substring(0, 3).toUpperCase() + '-101',
          category: 'Core',
          isPrimary: idx === 0,
          yearsTeaching: Number(yearsOfExperience),
        })),
        documents: uploadedDocs.map((doc, idx) => ({
          id: `doc_${Date.now()}_${idx}`,
          organizationId: session?.organizationId || 'org_the_great_garden',
          campusId,
          teacherId: '',
          title: doc.title,
          documentType: doc.type as any,
          fileName: doc.fileName,
          fileSize: 1540000,
          fileUrl: `/documents/secure/teachers/${doc.fileName}`,
          mimeType: 'application/pdf',
          isVerified: true,
          uploadedAt: new Date().toISOString(),
        })),
        emergencyContact: {
          name: emergencyName.trim() || 'Primary Contact',
          relationship: emergencyRelationship,
          phone: emergencyPhone.trim() || phone.trim(),
        },
        portalAccessEnabled: createLogin,
        inviteStatus: sendInvitationEmail ? 'Invited' : 'Active',
      };

      const created = teacherService.createTeacher(payload, session);
      onSuccess(created);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to register teacher.');
    }
  };

  const stepsList = [
    { num: 1, label: 'Personal', icon: User },
    { num: 2, label: 'Address', icon: MapPin },
    { num: 3, label: 'Employment', icon: Briefcase },
    { num: 4, label: 'Academic', icon: GraduationCap },
    { num: 5, label: 'Subjects', icon: BookOpen },
    { num: 6, label: 'Documents', icon: FileText },
    { num: 7, label: 'Emergency', icon: Phone },
    { num: 8, label: 'Account', icon: ShieldCheck },
    { num: 9, label: 'Review', icon: CheckCircle },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Teacher Onboarding & Faculty Registration"
      description="Multi-step credentialing wizard to register new faculty, assign departments, and configure portal credentials."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={currentStep === 1 ? onClose : handleBack}
            leftIcon={<ChevronLeft className="w-4 h-4" />}
          >
            {currentStep === 1 ? 'Cancel' : 'Back'}
          </Button>

          <div className="flex items-center gap-2">
            {currentStep === 9 ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSubmit(true)}
                >
                  Save as Draft
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleSubmit(false)}
                  leftIcon={<CheckCircle className="w-4 h-4" />}
                >
                  Complete Registration
                </Button>
              </>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={handleNext}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                Next Step
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Step Progress Bar */}
        <div className="overflow-x-auto pb-2 scrollbar-none">
          <div className="flex items-center justify-between min-w-[620px] px-2">
            {stepsList.map((s, idx) => {
              const Icon = s.icon;
              const isDone = currentStep > s.num;
              const isCurrent = currentStep === s.num;

              return (
                <React.Fragment key={s.num}>
                  <div
                    onClick={() => {
                      if (s.num < currentStep) setCurrentStep(s.num);
                    }}
                    className={`flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                      isCurrent
                        ? 'text-emerald-600 font-bold scale-105'
                        : isDone
                        ? 'text-slate-700 font-semibold'
                        : 'text-slate-400 opacity-60'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs transition-all shadow-xs ${
                        isCurrent
                          ? 'bg-emerald-600 text-white ring-4 ring-emerald-100 font-black'
                          : isDone
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isDone ? <CheckCircle className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <span className="text-[10px] uppercase tracking-wider">{s.label}</span>
                  </div>
                  {idx < stepsList.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-1 transition-all ${
                        isDone ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form Body */}
        <div className="min-h-[360px] bg-slate-50/50 p-4 sm:p-6 rounded-2xl border border-slate-200 text-xs">
          {/* STEP 1: Personal Information */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 1 — Personal Information</h3>
                  <p className="text-slate-500 text-[11px]">
                    Collect foundational identifying credentials for faculty onboarding.
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 1/9</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="First Name"
                  required
                  placeholder="e.g. Sarah"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <Input
                  label="Middle Name"
                  placeholder="e.g. Jane (optional)"
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                />
                <Input
                  label="Last Name"
                  required
                  placeholder="e.g. Jenkins"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Preferred / Display Name"
                  placeholder="e.g. Dr. Jenkins"
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                />
                <Input
                  label="Date of Birth"
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
                <Select
                  label="Gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  options={[
                    { value: 'Female', label: 'Female' },
                    { value: 'Male', label: 'Male' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Nationality"
                  placeholder="e.g. American, Canadian, British"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                />
                <Input
                  label="Personal Contact Email"
                  type="email"
                  required
                  placeholder="sarah.personal@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Input
                  label="Primary Phone Number"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Alternate Phone"
                  placeholder="+1 (555) 000-0001 (optional)"
                  value={alternatePhone}
                  onChange={(e) => setAlternatePhone(e.target.value)}
                />
                <Input
                  label="Profile Avatar URL"
                  placeholder="https://..."
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* STEP 2: Address */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 2 — Residential Address</h3>
                  <p className="text-slate-500 text-[11px]">
                    Residential contact address for institutional records and payroll documentation.
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 2/9</Badge>
              </div>

              <Input
                label="Street Address"
                placeholder="142 University Gardens Road, Apt 4B"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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

          {/* STEP 3: Employment Information */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 3 — Employment & Department</h3>
                  <p className="text-slate-500 text-[11px]">
                    Configure organizational placement, designation, contract terms, and unique employee ID.
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 3/9</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Employee ID (Unique)"
                  required
                  placeholder="EMP-2026-084"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                />
                <Select
                  label="Campus Placement"
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                  options={[
                    { value: 'campus_tgg_main', label: 'The Great Garden - Main Campus' },
                    { value: 'campus_tgg_junior', label: 'The Great Garden - Junior Campus' },
                  ]}
                />
                <Select
                  label="Academic Department"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  options={departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label="Designation / Academic Rank"
                  value={designationId}
                  onChange={(e) => setDesignationId(e.target.value)}
                  options={designations.map((d) => ({ value: d.id, label: d.name }))}
                />
                <Select
                  label="Employment Type"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value as any)}
                  options={[
                    { value: 'Full Time', label: 'Full Time' },
                    { value: 'Part Time', label: 'Part Time' },
                    { value: 'Contract', label: 'Contract' },
                    { value: 'Visiting', label: 'Visiting' },
                    { value: 'Substitute', label: 'Substitute' },
                    { value: 'Temporary', label: 'Temporary' },
                  ]}
                />
                <Select
                  label="Employment Status"
                  value={employmentStatus}
                  onChange={(e) => setEmploymentStatus(e.target.value as any)}
                  options={[
                    { value: 'Active', label: 'Active' },
                    { value: 'Pending', label: 'Pending' },
                    { value: 'On Leave', label: 'On Leave' },
                    { value: 'Inactive', label: 'Inactive' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Joining Date"
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                />
                <Input
                  label="Contract Start Date"
                  type="date"
                  value={contractStartDate}
                  onChange={(e) => setContractStartDate(e.target.value)}
                />
                <Input
                  label="Contract End Date"
                  type="date"
                  value={contractEndDate}
                  onChange={(e) => setContractEndDate(e.target.value)}
                />
              </div>

              <Input
                label="Official Institutional Work Email"
                placeholder="sarah.jenkins@thegreatgarden.edu"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
              />
            </div>
          )}

          {/* STEP 4: Academic & Professional */}
          {currentStep === 4 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 4 — Academic & Professional Background</h3>
                  <p className="text-slate-500 text-[11px]">
                    Educator credentials, highest academic qualifications, and pedagogical history.
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 4/9</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Highest Qualification"
                  placeholder="e.g. M.Sc. Molecular Biology (Stanford)"
                  value={highestQualification}
                  onChange={(e) => setHighestQualification(e.target.value)}
                />
                <Input
                  label="Years of Experience"
                  type="number"
                  min="0"
                  max="50"
                  value={yearsOfExperience}
                  onChange={(e) => setYearsOfExperience(Number(e.target.value))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Specialization Domain"
                  placeholder="e.g. Cellular Genetics & AP Biology"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                />
                <Input
                  label="Previous Institution"
                  placeholder="e.g. Silicon Valley Preparatory Academy"
                  value={previousInstitution}
                  onChange={(e) => setPreviousInstitution(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Professional Bio & Philosophy
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Brief summary of teaching philosophy, research interests, and mentoring record..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>
          )}

          {/* STEP 5: Subject Specialization */}
          {currentStep === 5 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 5 — Subject Specializations</h3>
                  <p className="text-slate-500 text-[11px]">
                    Specify subjects this educator is qualified to teach across school cohorts.
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 5/9</Badge>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Enter subject name (e.g. AP Calculus BC, Molecular Biology, World History)"
                  value={newSubjectInput}
                  onChange={(e) => setNewSubjectInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddSubjectTag()}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleAddSubjectTag}
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  Add Subject
                </Button>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Assigned Specialization Badges:
                </span>
                <div className="flex flex-wrap gap-2 min-h-[48px] p-3 bg-white rounded-xl border border-slate-200">
                  {subjectTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveSubjectTag(tag)}
                        className="text-emerald-500 hover:text-emerald-800 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                  {subjectTags.length === 0 && (
                    <span className="text-slate-400 italic text-xs">No subjects added yet.</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: Documents */}
          {currentStep === 6 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 6 — Verified Documents & Credentials</h3>
                  <p className="text-slate-500 text-[11px]">
                    Encrypted HR document records (Degrees, Licenses, Certifications, IDs).
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 6/9</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Input
                  placeholder="Document Title (e.g. Master Degree)"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                />
                <Select
                  value={newDocType}
                  onChange={(e) => setNewDocType(e.target.value)}
                  options={[
                    { value: 'degree', label: 'Academic Degree' },
                    { value: 'certificate', label: 'Teaching Certificate / License' },
                    { value: 'id_card', label: 'National ID / CNIC' },
                    { value: 'passport', label: 'Passport' },
                    { value: 'contract', label: 'Signed Contract' },
                    { value: 'resume', label: 'Curriculum Vitae / Resume' },
                  ]}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleAddDoc}
                  leftIcon={<Upload className="w-4 h-4" />}
                >
                  Attach Record
                </Button>
              </div>

              <div className="space-y-2">
                {uploadedDocs.map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      <div>
                        <p className="font-semibold text-slate-800">{doc.title}</p>
                        <span className="text-[10px] text-slate-400 font-mono">{doc.fileName}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadedDocs(uploadedDocs.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 7: Emergency Contact */}
          {currentStep === 7 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 7 — Emergency Protocols</h3>
                  <p className="text-slate-500 text-[11px]">
                    Emergency contact details in the event of an urgent medical or campus incident.
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 7/9</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Contact Full Name"
                  placeholder="e.g. Thomas Jenkins"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                />
                <Select
                  label="Relationship"
                  value={emergencyRelationship}
                  onChange={(e) => setEmergencyRelationship(e.target.value)}
                  options={[
                    { value: 'Spouse', label: 'Spouse / Partner' },
                    { value: 'Parent', label: 'Parent' },
                    { value: 'Sibling', label: 'Sibling' },
                    { value: 'Relative', label: 'Relative' },
                    { value: 'Friend', label: 'Family Friend' },
                  ]}
                />
                <Input
                  label="Emergency Phone"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* STEP 8: Account & Invitation */}
          {currentStep === 8 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 8 — User Account & Portal Provisioning</h3>
                  <p className="text-slate-500 text-[11px]">
                    Secure invitation and credential issuance workflow. No plaintext passwords stored.
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 8/9</Badge>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-emerald-900">Zero-Trust Password Provisioning</h4>
                  <p className="text-emerald-800 text-[11px] leading-relaxed">
                    An encrypted magic setup invitation link will be dispatched to the educator's work email.
                    Plaintext passwords are never generated or transmitted across the wire.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createLogin}
                    onChange={(e) => setCreateLogin(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                  />
                  <span className="font-semibold text-slate-800">
                    Enable Teacher Portal Access with assigned role <Badge size="sm" variant="emerald">teacher</Badge>
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendInvitationEmail}
                    onChange={(e) => setSendInvitationEmail(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                  />
                  <span className="font-semibold text-slate-800">
                    Dispatch automated setup instructions to <span className="font-mono text-emerald-700">{workEmail || email || 'educator email'}</span>
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* STEP 9: Final Review & Submit */}
          {currentStep === 9 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Step 9 — Final Review & Verification</h3>
                  <p className="text-slate-500 text-[11px]">
                    Verify all onboarding parameters prior to committing to institutional database.
                  </p>
                </div>
                <Badge variant="emerald" size="sm">Step 9/9</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-600" />
                    Faculty Profile
                  </h4>
                  <div className="space-y-1 text-[11px] text-slate-600">
                    <p><strong className="text-slate-800">Full Name:</strong> {firstName} {lastName}</p>
                    <p><strong className="text-slate-800">Employee ID:</strong> {employeeId}</p>
                    <p><strong className="text-slate-800">Work Email:</strong> {workEmail || email}</p>
                    <p><strong className="text-slate-800">Phone:</strong> {phone}</p>
                  </div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                    Placement & Department
                  </h4>
                  <div className="space-y-1 text-[11px] text-slate-600">
                    <p><strong className="text-slate-800">Department:</strong> {departments.find((d) => d.id === departmentId)?.name}</p>
                    <p><strong className="text-slate-800">Designation:</strong> {designations.find((d) => d.id === designationId)?.name}</p>
                    <p><strong className="text-slate-800">Employment Type:</strong> {employmentType}</p>
                    <p><strong className="text-slate-800">Status:</strong> {employmentStatus}</p>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                  Subject Specializations & Documents
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {subjectTags.map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                      {s}
                    </span>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400 pt-1">
                  {uploadedDocs.length} credential document(s) attached and verified.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

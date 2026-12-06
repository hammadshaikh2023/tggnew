import React, { useState } from 'react';
import {
  X,
  UserPlus,
  Briefcase,
  Building2,
  Calendar,
  Mail,
  Phone,
  User,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { Employee, StaffCategory, EmployeeLifecycleStatus } from '../../types/employee';
import { UserSession } from '../../types/auth';
import { employeeService } from '../../services/hr/employeeService';
import { Button } from '../ui/Button';

interface CreateEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newEmployee: Employee) => void;
  session: UserSession | null;
}

export const CreateEmployeeModal: React.FC<CreateEmployeeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  if (!isOpen) return null;

  const departments = employeeService.getDepartments();
  const designations = employeeService.getDesignations();

  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('FEMALE');
  const [dateOfBirth, setDateOfBirth] = useState('1990-05-15');
  const [nationalIdMasked, setNationalIdMasked] = useState('***-**-4589');
  const [workEmail, setWorkEmail] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [workPhone, setWorkPhone] = useState('+1 (555) 019-2830');
  const [personalPhone, setPersonalPhone] = useState('+1 (555) 342-9102');

  const [departmentId, setDepartmentId] = useState(departments[0]?.id || 'dept_stem');
  const [designationId, setDesignationId] = useState(designations[0]?.id || 'desig_sci_lead');
  const [staffCategory, setStaffCategory] = useState<StaffCategory>('TEACHING_FACULTY');
  const [employmentType, setEmploymentType] = useState<any>('FULL_TIME');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split('T')[0]);
  const [isTeachingFaculty, setIsTeachingFaculty] = useState(true);
  const [probationMonths, setProbationMonths] = useState(3);
  const [emergencyName, setEmergencyName] = useState('Marcus Vance');
  const [emergencyRel, setEmergencyRel] = useState('Spouse');
  const [emergencyPhone, setEmergencyPhone] = useState('+1 (555) 998-1234');

  const handleDepartmentChange = (newDeptId: string) => {
    setDepartmentId(newDeptId);
    // Find matching designations for this department if applicable
    const matched = designations.find((d) => d.departmentId === newDeptId);
    if (matched) {
      setDesignationId(matched.id);
    }
  };

  const handleDesignationChange = (newDesigId: string) => {
    setDesignationId(newDesigId);
    const desig = designations.find((d) => d.id === newDesigId);
    if (desig) {
      if (desig.staffCategory) {
        setStaffCategory(desig.staffCategory);
        setIsTeachingFaculty(desig.staffCategory === 'TEACHING_FACULTY');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedDept = departments.find((d) => d.id === departmentId);
    const selectedDesig = designations.find((d) => d.id === designationId);

    // Calculate probation end date
    const joinDateObj = new Date(joiningDate);
    const probationEndObj = new Date(joinDateObj);
    probationEndObj.setMonth(probationEndObj.getMonth() + probationMonths);
    const probationEndDate = probationEndObj.toISOString().split('T')[0];

    const generatedCode = `EMP-2026-${Math.floor(100 + Math.random() * 900)}`;

    const newEmp: Omit<Employee, 'id' | 'createdAt' | 'updatedAt' | 'lifecycleHistory'> = {
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      campusName: session?.campusName || 'Main Campus',
      employeeCode: generatedCode,
      firstName: firstName.trim(),
      middleName: middleName.trim() || undefined,
      lastName: lastName.trim(),
      fullName: `${firstName.trim()} ${lastName.trim()}`,
      gender,
      dateOfBirth,
      nationalIdMasked,
      nationality: 'United States',
      maritalStatus: 'SINGLE',
      workEmail: workEmail.trim() || `${firstName.trim().toLowerCase()}.${lastName.trim().toLowerCase()}@tggschool.edu`,
      personalEmail: personalEmail.trim() || undefined,
      workPhone,
      personalPhone,
      address: {
        street: '100 School Lane',
        city: 'Greenfield',
        state: 'CA',
        postalCode: '90210',
        country: 'United States',
      },
      departmentId,
      departmentName: selectedDept?.name || 'Science & STEM',
      designationId,
      designationName: selectedDesig?.name || 'Faculty',
      staffCategory,
      isTeachingFaculty,
      employmentType,
      employmentStatus: 'PROBATION',
      joiningDate,
      probationEndDate,
      noticePeriodDays: 30,
      workLocation: 'Main Campus, Building A',
      workShift: 'Standard Day (08:00 - 16:30)',
      isSystemAccessEnabled: true,
      systemRole: isTeachingFaculty ? 'teacher' : 'maintenance_staff',
      highestQualification: 'Bachelor of Science',
      qualifications: [
        {
          id: `q_${Date.now()}`,
          degree: 'Bachelor of Science',
          institution: 'State University',
          yearCompleted: 2018,
          fieldOfStudy: 'Education & Sciences',
        },
      ],
      certifications: [],
      workExperience: [],
      skills: ['Classroom Management', 'Curriculum Design', 'Student Mentoring'],
      documents: [],
      onboardingChecklist: [],
      offboardingChecklist: [],
      backgroundCheckStatus: 'PENDING',
      bio: `${firstName.trim()} joined The Great Garden School as ${selectedDesig?.name || 'Staff'}.`,
      emergencyContacts: [
        {
          id: `ec_${Date.now()}`,
          name: emergencyName.trim(),
          relationship: emergencyRel.trim(),
          phone: emergencyPhone.trim(),
          isPrimary: true,
        },
      ],
    };

    try {
      const created = employeeService.createEmployee(newEmp, session);
      onSuccess(created);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to create employee');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Add New Employee</h3>
              <p className="text-xs text-slate-500">
                Register faculty, administrative, operations, or support staff into HR Master
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-6 py-2 bg-slate-100/70 border-b border-slate-200 flex items-center gap-4 text-xs font-semibold text-slate-600">
          <button
            onClick={() => setStep(1)}
            className={`flex items-center gap-1.5 py-1 px-2.5 rounded-lg ${
              step === 1 ? 'bg-white shadow-xs text-emerald-700 font-bold' : 'hover:text-slate-900'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">
              1
            </span>
            <span>Personal & Contact</span>
          </button>
          <span>→</span>
          <button
            onClick={() => setStep(2)}
            className={`flex items-center gap-1.5 py-1 px-2.5 rounded-lg ${
              step === 2 ? 'bg-white shadow-xs text-emerald-700 font-bold' : 'hover:text-slate-900'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Department & Employment</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {step === 1 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. Elena"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Middle Name</label>
                  <input
                    type="text"
                    value={middleName}
                    onChange={(e) => setMiddleName(e.target.value)}
                    placeholder="e.g. Marie"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Rostova"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="FEMALE">Female</option>
                    <option value="MALE">Male</option>
                    <option value="OTHER">Other / Non-binary</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">National ID Mask</label>
                  <input
                    type="text"
                    value={nationalIdMasked}
                    onChange={(e) => setNationalIdMasked(e.target.value)}
                    placeholder="***-**-1234"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
                  <input
                    type="email"
                    value={workEmail}
                    onChange={(e) => setWorkEmail(e.target.value)}
                    placeholder="auto-generated if blank"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Personal Email</label>
                  <input
                    type="email"
                    value={personalEmail}
                    onChange={(e) => setPersonalEmail(e.target.value)}
                    placeholder="personal@gmail.com"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Desk Phone</label>
                  <input
                    type="text"
                    value={workPhone}
                    onChange={(e) => setWorkPhone(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Phone</label>
                  <input
                    type="text"
                    value={personalPhone}
                    onChange={(e) => setPersonalPhone(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block mb-2">
                  Emergency Contact (Primary)
                </span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Contact Name</label>
                    <input
                      type="text"
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Relationship</label>
                    <input
                      type="text"
                      value={emergencyRel}
                      onChange={(e) => setEmergencyRel(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Phone</label>
                    <input
                      type="text"
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
                  <select
                    value={departmentId}
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white font-medium"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Designation / Role *</label>
                  <select
                    value={designationId}
                    onChange={(e) => handleDesignationChange(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white font-medium"
                  >
                    {designations.map((desig) => (
                      <option key={desig.id} value={desig.id}>
                        {desig.name} {desig.staffCategory ? `[${desig.staffCategory}]` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Staff Category *</label>
                  <select
                    value={staffCategory}
                    onChange={(e) => {
                      const cat = e.target.value as StaffCategory;
                      setStaffCategory(cat);
                      setIsTeachingFaculty(cat === 'TEACHING' || (cat as string) === 'TEACHING_FACULTY');
                    }}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white font-medium"
                  >
                    <option value="TEACHING_FACULTY">Teaching Faculty</option>
                    <option value="ADMINISTRATIVE">Administrative</option>
                    <option value="EXECUTIVE_LEADERSHIP">Executive Leadership</option>
                    <option value="FINANCE_ACCOUNTS">Finance & Accounts</option>
                    <option value="HUMAN_RESOURCES">Human Resources</option>
                    <option value="IT_TECHNICAL">IT & Technical</option>
                    <option value="OPERATIONS_MAINTENANCE">Operations & Maintenance</option>
                    <option value="HEALTH_COUNSELING">Health & Counseling</option>
                    <option value="TRANSPORT">Transport</option>
                    <option value="SECURITY">Security</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type *</label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value as any)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="FULL_TIME">Full-Time (Tenured/Regular)</option>
                    <option value="PART_TIME">Part-Time</option>
                    <option value="CONTRACTUAL">Contractual</option>
                    <option value="VISITING_FACULTY">Visiting Faculty / Adjunct</option>
                    <option value="PROBATIONARY">Probationary Trainee</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Joining / Start Date *</label>
                  <input
                    type="date"
                    required
                    value={joiningDate}
                    onChange={(e) => setJoiningDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Probation Duration</label>
                  <select
                    value={probationMonths}
                    onChange={(e) => setProbationMonths(Number(e.target.value))}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value={0}>No Probation (Immediate Active)</option>
                    <option value={1}>1 Month (30 Days)</option>
                    <option value={3}>3 Months (90 Days standard)</option>
                    <option value={6}>6 Months (180 Days executive)</option>
                  </select>
                </div>
              </div>

              {/* Faculty toggle reminder */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900 block">Teaching Faculty Academic Sync</span>
                  <span className="text-slate-500 text-[11px]">
                    If enabled, creates an academic teacher assignment profile synchronized with curriculum & timetables.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isTeachingFaculty}
                  onChange={(e) => setIsTeachingFaculty(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-sm"
                />
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 -mx-6 -mb-6 flex items-center justify-between">
            {step === 1 ? (
              <>
                <Button variant="outline" size="sm" onClick={onClose} type="button">
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="button"
                  onClick={() => {
                    if (!firstName.trim() || !lastName.trim()) {
                      alert('Please provide first and last name.');
                      return;
                    }
                    setStep(2);
                  }}
                >
                  Continue to Employment Info →
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={() => setStep(1)} type="button">
                  ← Back
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Complete Employee Registration
                </Button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

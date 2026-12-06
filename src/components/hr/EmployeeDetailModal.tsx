import React, { useState } from 'react';
import {
  X,
  User,
  Briefcase,
  GraduationCap,
  FileText,
  Clock,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Upload,
  ExternalLink,
  Edit3,
  Save,
  Trash2,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { Employee, EmployeeLifecycleStatus, StaffCategory, EmployeeDocument } from '../../types/employee';
import { UserSession } from '../../types/auth';
import { employeeService } from '../../services/hr/employeeService';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface EmployeeDetailModalProps {
  employee: Employee;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (updated: Employee) => void;
  session: UserSession | null;
  onOpenLifecycleModal: (emp: Employee) => void;
}

export const EmployeeDetailModal: React.FC<EmployeeDetailModalProps> = ({
  employee,
  isOpen,
  onClose,
  onUpdate,
  session,
  onOpenLifecycleModal,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'employment' | 'qualifications' | 'documents' | 'lifecycle'>(
    'profile'
  );
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Employee>(employee);
  const [uploadDocModalOpen, setUploadDocModalOpen] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<any>('EMPLOYMENT_CONTRACT');

  if (!isOpen) return null;

  const handleSave = () => {
    try {
      const updated = employeeService.updateEmployee(formData.id, formData, session);
      onUpdate(updated);
      setIsEditing(false);
    } catch (e: any) {
      alert(e.message || 'Failed to update employee profile');
    }
  };

  const handleVerifyDoc = (docId: string, isVerified: boolean) => {
    try {
      const updated = employeeService.verifyDocument(employee.id, docId, isVerified, session);
      onUpdate(updated);
      setFormData(updated);
    } catch (e: any) {
      alert(e.message || 'Failed to update document verification');
    }
  };

  const handleUploadDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim()) return;

    try {
      const updated = employeeService.uploadDocument(
        employee.id,
        {
          title: newDocTitle.trim(),
          documentType: newDocType,
          fileName: `${newDocTitle.trim().replace(/\s+/g, '_')}.pdf`,
          fileSize: 320000,
          status: 'PENDING',
        },
        session
      );
      onUpdate(updated);
      setFormData(updated);
      setNewDocTitle('');
      setUploadDocModalOpen(false);
    } catch (err: any) {
      alert(err.message || 'Failed to upload document');
    }
  };

  const getStatusBadgeVariant = (status: EmployeeLifecycleStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'emerald';
      case 'PROBATION':
        return 'amber';
      case 'ONBOARDING':
        return 'blue';
      case 'ON_LEAVE':
        return 'purple';
      case 'NOTICE_PERIOD':
      case 'OFFBOARDING':
        return 'amber';
      case 'RESIGNED':
      case 'TERMINATED':
      case 'RETIRED':
        return 'slate';
      default:
        return 'slate';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img
              src={employee.avatarUrl || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=256&auto=format&fit=crop'}
              alt={employee.fullName}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">{employee.fullName}</h2>
                <Badge variant={getStatusBadgeVariant(employee.employmentStatus)} size="sm">
                  {employee.employmentStatus.replace('_', ' ')}
                </Badge>
                {employee.isTeachingFaculty && (
                  <Badge variant="blue" size="sm">
                    Faculty
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                <span className="font-mono font-medium text-slate-700">{employee.employeeCode}</span>
                <span>•</span>
                <span>{employee.designationName}</span>
                <span>•</span>
                <span>{employee.departmentName}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenLifecycleModal(employee)}
              leftIcon={<Clock className="w-3.5 h-3.5 text-indigo-600" />}
            >
              Transition Status
            </Button>
            {isEditing ? (
              <Button variant="primary" size="sm" onClick={handleSave} leftIcon={<Save className="w-3.5 h-3.5" />}>
                Save Changes
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                leftIcon={<Edit3 className="w-3.5 h-3.5" />}
              >
                Edit Profile
              </Button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="px-6 border-b border-slate-200 flex gap-2 bg-white shrink-0 overflow-x-auto">
          {[
            { id: 'profile', label: 'Personal & Contact', icon: User },
            { id: 'employment', label: 'Employment & Position', icon: Briefcase },
            { id: 'qualifications', label: 'Qualifications & Skills', icon: GraduationCap },
            { id: 'documents', label: `Documents (${employee.documents.length})`, icon: FileText },
            { id: 'lifecycle', label: `Lifecycle History (${employee.lifecycleHistory.length})`, icon: Clock },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: PERSONAL & CONTACT */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">First Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                    />
                  ) : (
                    <p className="text-xs font-medium text-slate-800 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                      {employee.firstName}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Middle Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.middleName || ''}
                      onChange={(e) => setFormData({ ...formData, middleName: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                    />
                  ) : (
                    <p className="text-xs font-medium text-slate-800 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                      {employee.middleName || '—'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Last Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                    />
                  ) : (
                    <p className="text-xs font-medium text-slate-800 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                      {employee.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Gender</label>
                  <p className="text-xs font-medium text-slate-800 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    {employee.gender}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Date of Birth</label>
                  <p className="text-xs font-medium text-slate-800 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    {employee.dateOfBirth}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Blood Group</label>
                  <p className="text-xs font-medium text-slate-800 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    {employee.bloodGroup || '—'}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">National ID / SSN Mask</label>
                  <p className="text-xs font-mono font-medium text-slate-800 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    {employee.nationalIdMasked || '***-**-****'}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Contact Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Institutional Work Email</label>
                    <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800">
                      <Mail className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{employee.workEmail}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Personal Email</label>
                    <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800">
                      <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{employee.personalEmail || '—'}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Campus Desk Phone</label>
                    <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800">
                      <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{employee.workPhone || '—'}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Personal Mobile Phone</label>
                    <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{employee.personalPhone || '—'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Emergency Contacts */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Emergency Contacts ({employee.emergencyContacts.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {employee.emergencyContacts.map((contact) => (
                    <div key={contact.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{contact.name}</span>
                        {contact.isPrimary && (
                          <Badge variant="emerald" size="xs">
                            Primary
                          </Badge>
                        )}
                      </div>
                      <p className="text-slate-500 text-[11px] mt-0.5">Relationship: {contact.relationship}</p>
                      <div className="mt-2 text-slate-700 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{contact.phone}</span>
                      </div>
                      {contact.alternatePhone && (
                        <div className="mt-1 text-slate-500 text-[11px] flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>Alt: {contact.alternatePhone}</span>
                        </div>
                      )}
                    </div>
                  ))}
                  {employee.emergencyContacts.length === 0 && (
                    <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 text-xs text-amber-800 flex items-center gap-2 col-span-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>No emergency contact on file. Please update to satisfy institutional safety compliance.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bio */}
              <div className="border-t border-slate-200 pt-4">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Staff Biography / Summary</label>
                {isEditing ? (
                  <textarea
                    rows={3}
                    value={formData.bio || ''}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300"
                  />
                ) : (
                  <p className="text-xs text-slate-700 leading-relaxed p-3 bg-slate-50 rounded-xl border border-slate-200">
                    {employee.bio || 'No personal biography on file.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: EMPLOYMENT & POSITION */}
          {activeTab === 'employment' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Department</label>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800">
                    {employee.departmentName}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Designation / Job Title</label>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800">
                    {employee.designationName}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Staff Category</label>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800">
                    {employee.staffCategory}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Direct Supervisor / Reports To</label>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800">
                    <p className="font-semibold">{employee.reportsToEmployeeName || 'Dr. Evelyn Hawthorne, Ph.D.'}</p>
                    <p className="text-[11px] text-slate-500">{employee.reportsToDesignation || 'School Principal'}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Assigned Work Location</label>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{employee.workLocation || 'Main Campus'}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Shift & Work Hours</label>
                  <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{employee.workShift || 'Standard Schedule'}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Contractual Milestones
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-semibold block">Joining Date</span>
                    <span className="text-xs font-bold text-slate-900 mt-1 block">{employee.joiningDate}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-semibold block">Probation End Date</span>
                    <span className="text-xs font-bold text-slate-900 mt-1 block">
                      {employee.probationEndDate || 'Confirmed'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-semibold block">Contract Start</span>
                    <span className="text-xs font-bold text-slate-900 mt-1 block">
                      {employee.contractStartDate || 'Permanent'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-semibold block">Contract Expiry</span>
                    <span className="text-xs font-bold text-slate-900 mt-1 block">
                      {employee.contractEndDate || 'Indefinite'}
                    </span>
                  </div>
                </div>
              </div>

              {/* System & Identity Authorization */}
              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Identity & System Access
                </h3>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-900 block">School OS System Account</span>
                    <span className="text-slate-500 text-[11px]">
                      Linked Login: <code className="font-mono text-emerald-700">{employee.userId || 'Not Linked'}</code> • Role: <Badge variant="blue" size="xs">{employee.systemRole || 'staff'}</Badge>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={employee.isSystemAccessEnabled ? 'emerald' : 'rose'} size="sm" dot>
                      {employee.isSystemAccessEnabled ? 'Access Active' : 'Access Suspended'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: QUALIFICATIONS & SKILLS */}
          {activeTab === 'qualifications' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Academic Degrees & Formal Credentials
                </h3>
                <div className="space-y-3">
                  {employee.qualifications.map((q) => (
                    <div key={q.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{q.degree}</span>
                        <span className="text-slate-500 font-mono text-[11px]">{q.yearCompleted}</span>
                      </div>
                      <p className="text-slate-600 mt-1">{q.institution}</p>
                      <p className="text-slate-500 text-[11px]">Field: {q.fieldOfStudy} {q.gradeOrGpa && `• GPA: ${q.gradeOrGpa}`}</p>
                    </div>
                  ))}
                  {employee.qualifications.length === 0 && (
                    <p className="text-xs text-slate-400 italic">No formal qualifications entered.</p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Professional Certifications & Licenses
                </h3>
                <div className="space-y-3">
                  {employee.certifications.map((c) => (
                    <div key={c.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{c.title}</span>
                        {c.isVerified && (
                          <Badge variant="emerald" size="xs" dot>
                            Verified
                          </Badge>
                        )}
                      </div>
                      <p className="text-slate-600 mt-1">{c.issuingOrganization}</p>
                      <p className="text-slate-500 text-[11px]">
                        Issued: {c.issueDate} {c.expiryDate && `• Expires: ${c.expiryDate}`}{' '}
                        {c.credentialId && `• Reg ID: ${c.credentialId}`}
                      </p>
                    </div>
                  ))}
                  {employee.certifications.length === 0 && (
                    <p className="text-xs text-slate-400 italic">No professional certifications on file.</p>
                  )}
                </div>
              </div>

              {/* Skills */}
              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Core Competencies & Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {employee.skills.map((skill, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-semibold border border-emerald-200/80"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DOCUMENTS & VERIFICATION */}
          {activeTab === 'documents' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Official Employee Documents
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Contracts, background checks, teaching licenses, and statutory records.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setUploadDocModalOpen(true)}
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                >
                  Upload Document
                </Button>
              </div>

              {/* Upload mini-form */}
              {uploadDocModalOpen && (
                <form onSubmit={handleUploadDoc} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-900">Add New Official Document</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Document Title</label>
                      <input
                        type="text"
                        required
                        value={newDocTitle}
                        onChange={(e) => setNewDocTitle(e.target.value)}
                        placeholder="e.g. 2026 Direct Deposit Authorization"
                        className="w-full text-xs p-2 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Document Type</label>
                      <select
                        value={newDocType}
                        onChange={(e) => setNewDocType(e.target.value as any)}
                        className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="EMPLOYMENT_CONTRACT">Employment Contract</option>
                        <option value="NATIONAL_ID">National ID / Passport</option>
                        <option value="BACKGROUND_CHECK">Background Check Clearance</option>
                        <option value="DEGREE_CERTIFICATE">Degree Transcript / Certificate</option>
                        <option value="TEACHING_LICENSE">Teaching / Professional License</option>
                        <option value="TAX_FORM">Tax / Withholding Form</option>
                        <option value="MEDICAL_FITNESS">Medical Fitness Report</option>
                        <option value="OTHER">Other Official Document</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="xs" onClick={() => setUploadDocModalOpen(false)}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="xs" type="submit">
                      Confirm Upload
                    </Button>
                  </div>
                </form>
              )}

              {/* Documents List */}
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {employee.documents.map((doc) => (
                  <div key={doc.id} className="p-4 bg-white hover:bg-slate-50/60 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                        PDF
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{doc.title}</span>
                          <Badge
                            variant={
                              doc.status === 'VERIFIED' ? 'emerald' : doc.status === 'REJECTED' ? 'rose' : 'amber'
                            }
                            size="xs"
                          >
                            {doc.status}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {doc.fileName} • {(doc.fileSize / 1024).toFixed(0)} KB • Uploaded {doc.uploadedAt.split('T')[0]}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {doc.status !== 'VERIFIED' && (
                        <button
                          onClick={() => handleVerifyDoc(doc.id, true)}
                          className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          Verify
                        </button>
                      )}
                      {doc.status !== 'REJECTED' && (
                        <button
                          onClick={() => handleVerifyDoc(doc.id, false)}
                          className="px-2.5 py-1.5 bg-rose-50 text-rose-700 rounded-lg text-xs font-semibold hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {employee.documents.length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No documents uploaded yet. Upload contract, licenses, and verified proofs above.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: LIFECYCLE HISTORY */}
          {activeTab === 'lifecycle' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Employment Lifecycle Audit Trail
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Chronological events: status transitions, promotions, confirmations, and milestones.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenLifecycleModal(employee)}
                  leftIcon={<Clock className="w-3.5 h-3.5 text-indigo-600" />}
                >
                  Record New Transition
                </Button>
              </div>

              <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
                {employee.lifecycleHistory.map((evt) => (
                  <div key={evt.id} className="relative">
                    {/* Event Dot */}
                    <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-white border-2 border-emerald-600 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    </div>

                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                          {evt.eventType.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">{evt.effectiveDate}</span>
                      </div>
                      {evt.notes && <p className="text-xs text-slate-700 mt-1">{evt.notes}</p>}
                      {evt.reason && (
                        <p className="text-[11px] text-slate-500 mt-1 italic">Reason: {evt.reason}</p>
                      )}
                      <div className="mt-2 text-[10px] text-slate-400 flex items-center gap-2">
                        <span>Recorded by {evt.actorName || 'System'}</span>
                        <span>•</span>
                        <span>{new Date(evt.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-400">
            Internal ID: <code className="font-mono text-slate-600">{employee.id}</code>
          </span>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

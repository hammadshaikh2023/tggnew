/**
 * The Great Garden School OS - Qualifications, Certifications & Licenses Tab
 * Tracks accredited university degrees, IB/AP/specialized certifications, and regulatory licenses.
 */

import React, { useState, useEffect } from 'react';
import {
  DetailedQualification,
  DetailedCertification,
  DetailedLicense,
  QualificationLevel,
  LicenseCategory,
} from '../../../types/hrIntelligence';
import { hrDocumentService } from '../../../services/hr/hrDocumentService';
import { employeeService } from '../../../services/hr/employeeService';
import { useAuth } from '../../../context/AuthContext';
import {
  GraduationCap,
  Award,
  BadgeCheck,
  Plus,
  CheckCircle2,
  XCircle,
  Calendar,
  Building,
  Shield,
  Trash2,
  Search,
} from 'lucide-react';

export const QualificationsCertificationsTab: React.FC = () => {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'QUALIFICATIONS' | 'CERTIFICATIONS' | 'LICENSES'>('QUALIFICATIONS');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [qualifications, setQualifications] = useState<DetailedQualification[]>([]);
  const [certifications, setCertifications] = useState<DetailedCertification[]>([]);
  const [licenses, setLicenses] = useState<DetailedLicense[]>([]);

  // Add Modals
  const [isAddQualOpen, setIsAddQualOpen] = useState(false);
  const [isAddCertOpen, setIsAddCertOpen] = useState(false);
  const [isAddLicOpen, setIsAddLicOpen] = useState(false);

  const allEmployees = employeeService.getAllEmployees();

  const loadData = () => {
    const empId = selectedEmployeeId !== 'ALL' ? selectedEmployeeId : undefined;
    setQualifications(hrDocumentService.getQualifications(empId));
    setCertifications(hrDocumentService.getCertifications(empId));
    setLicenses(hrDocumentService.getLicenses(empId));
  };

  useEffect(() => {
    loadData();
    const unsub = hrDocumentService.subscribe(loadData);
    return unsub;
  }, [selectedEmployeeId]);

  // Form states for Add Qualification
  const [qualEmpId, setQualEmpId] = useState(allEmployees[0]?.id || '');
  const [qualLevel, setQualLevel] = useState<QualificationLevel>('BACHELORS');
  const [degreeTitle, setDegreeTitle] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [institution, setInstitution] = useState('');
  const [issuingCountry, setIssuingCountry] = useState('United States');
  const [gradYear, setGradYear] = useState(2020);
  const [credentialNum, setCredentialNum] = useState('');

  // Form states for Add Certification
  const [certEmpId, setCertEmpId] = useState(allEmployees[0]?.id || '');
  const [certName, setCertName] = useState('');
  const [certIssuingBody, setCertIssuingBody] = useState('');
  const [certCredId, setCertCredId] = useState('');
  const [certIssueDate, setCertIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [certExpiryDate, setCertExpiryDate] = useState('');

  // Form states for Add License
  const [licEmpId, setLicEmpId] = useState(allEmployees[0]?.id || '');
  const [licCategory, setLicCategory] = useState<LicenseCategory>('TEACHING_LICENSE');
  const [licTitle, setLicTitle] = useState('');
  const [licAuthority, setLicAuthority] = useState('');
  const [licNum, setLicNum] = useState('');
  const [licIssueDate, setLicIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [licExpiryDate, setLicExpiryDate] = useState('');

  const handleAddQualification = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = allEmployees.find((x) => x.id === qualEmpId);
    if (!emp) return;

    hrDocumentService.addQualification(
      {
        organizationId: emp.organizationId,
        campusId: emp.campusId,
        employeeId: emp.id,
        qualificationLevel: qualLevel,
        degreeTitle,
        fieldOfStudy,
        institution,
        issuingCountry,
        graduationYear: Number(gradYear),
        credentialNumber: credentialNum || undefined,
        verificationStatus: 'VERIFIED',
        verifiedByName: user?.fullName || 'HR Administrator',
        verifiedAt: new Date().toISOString(),
      },
      user
    );

    setIsAddQualOpen(false);
    setDegreeTitle('');
    setFieldOfStudy('');
    setInstitution('');
  };

  const handleAddCertification = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = allEmployees.find((x) => x.id === certEmpId);
    if (!emp) return;

    hrDocumentService.addCertification(
      {
        organizationId: emp.organizationId,
        campusId: emp.campusId,
        employeeId: emp.id,
        certificationName: certName,
        issuingBody: certIssuingBody,
        credentialId: certCredId || undefined,
        issueDate: certIssueDate,
        expiryDate: certExpiryDate || undefined,
        verificationStatus: 'VERIFIED',
        renewalStatus: 'ACTIVE',
      },
      user
    );

    setIsAddCertOpen(false);
    setCertName('');
    setCertIssuingBody('');
  };

  const handleAddLicense = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = allEmployees.find((x) => x.id === licEmpId);
    if (!emp) return;

    hrDocumentService.addLicense(
      {
        organizationId: emp.organizationId,
        campusId: emp.campusId,
        employeeId: emp.id,
        licenseCategory: licCategory,
        licenseTitle: licTitle,
        issuingAuthority: licAuthority,
        licenseNumber: licNum,
        issueDate: licIssueDate,
        expiryDate: licExpiryDate,
        verificationStatus: 'VERIFIED',
        status: 'ACTIVE',
      },
      user
    );

    setIsAddLicOpen(false);
    setLicTitle('');
    setLicAuthority('');
    setLicNum('');
  };

  return (
    <div id="qualifications_certifications_tab" className="space-y-6">
      {/* Top Header & Navigation Sub-Tabs */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="tab_quals"
            onClick={() => setActiveSubTab('QUALIFICATIONS')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeSubTab === 'QUALIFICATIONS'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Academic Qualifications ({qualifications.length})</span>
          </button>

          <button
            type="button"
            id="tab_certs"
            onClick={() => setActiveSubTab('CERTIFICATIONS')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeSubTab === 'CERTIFICATIONS'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Professional Certifications ({certifications.length})</span>
          </button>

          <button
            type="button"
            id="tab_lics"
            onClick={() => setActiveSubTab('LICENSES')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeSubTab === 'LICENSES'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Regulatory Licenses ({licenses.length})</span>
          </button>
        </div>

        {/* Filter by employee */}
        <div className="flex items-center gap-3">
          <select
            id="filter_qual_employee"
            value={selectedEmployeeId}
            onChange={(e) => setSelectedEmployeeId(e.target.value)}
            className="px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Staff Members</option>
            {allEmployees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.fullName} ({emp.employeeCode})
              </option>
            ))}
          </select>

          {activeSubTab === 'QUALIFICATIONS' && (
            <button
              type="button"
              id="btn_add_qual"
              onClick={() => setIsAddQualOpen(true)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Degree</span>
            </button>
          )}

          {activeSubTab === 'CERTIFICATIONS' && (
            <button
              type="button"
              id="btn_add_cert"
              onClick={() => setIsAddCertOpen(true)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Certification</span>
            </button>
          )}

          {activeSubTab === 'LICENSES' && (
            <button
              type="button"
              id="btn_add_lic"
              onClick={() => setIsAddLicOpen(true)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add License</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Academic Qualifications List */}
      {activeSubTab === 'QUALIFICATIONS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {qualifications.map((q) => {
            const emp = allEmployees.find((e) => e.id === q.employeeId);
            return (
              <div
                key={q.id}
                className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 uppercase tracking-wider">
                        {q.qualificationLevel}
                      </span>
                      <h4 className="text-sm font-bold text-stone-900 mt-1">{q.degreeTitle}</h4>
                      <p className="text-xs text-stone-600">{q.fieldOfStudy}</p>
                    </div>
                    {q.verificationStatus === 'VERIFIED' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                        Pending
                      </span>
                    )}
                  </div>

                  <div className="mt-3 text-xs text-stone-600 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-stone-400" />
                      <span>{q.institution} ({q.issuingCountry})</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      <span>Graduated {q.graduationYear} {q.gradeOrGpa ? `• ${q.gradeOrGpa}` : ''}</span>
                    </div>
                    {q.credentialNumber && (
                      <div className="text-[11px] font-mono text-stone-500">Cred ID: {q.credentialNumber}</div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                  <span>Faculty: <strong className="text-stone-800">{emp?.fullName || q.employeeId}</strong></span>
                  <button
                    type="button"
                    onClick={() => hrDocumentService.deleteQualification(q.id, user)}
                    className="text-stone-400 hover:text-rose-600 p-1"
                    title="Delete Record"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Professional Certifications List */}
      {activeSubTab === 'CERTIFICATIONS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certifications.map((c) => {
            const emp = allEmployees.find((e) => e.id === c.employeeId);
            return (
              <div
                key={c.id}
                className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-stone-900">{c.certificationName}</h4>
                      <p className="text-xs text-stone-600">{c.issuingBody}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Active
                    </span>
                  </div>

                  <div className="mt-3 text-xs text-stone-600 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      <span>Issued: {c.issueDate} {c.expiryDate ? `• Expires: ${c.expiryDate}` : ''}</span>
                    </div>
                    {c.credentialId && (
                      <div className="text-[11px] font-mono text-stone-500">ID: {c.credentialId}</div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                  <span>Employee: <strong className="text-stone-800">{emp?.fullName || c.employeeId}</strong></span>
                  <button
                    type="button"
                    onClick={() => hrDocumentService.deleteCertification(c.id, user)}
                    className="text-stone-400 hover:text-rose-600 p-1"
                    title="Delete Record"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Regulatory Licenses List */}
      {activeSubTab === 'LICENSES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {licenses.map((lic) => {
            const emp = allEmployees.find((e) => e.id === lic.employeeId);
            return (
              <div
                key={lic.id}
                className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 uppercase tracking-wider">
                        {lic.licenseCategory}
                      </span>
                      <h4 className="text-sm font-bold text-stone-900 mt-1">{lic.licenseTitle}</h4>
                      <p className="text-xs text-stone-600">{lic.issuingAuthority}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Active
                    </span>
                  </div>

                  <div className="mt-3 text-xs text-stone-600 space-y-1">
                    <div className="font-mono text-xs font-semibold text-stone-800">
                      License #: {lic.licenseNumber}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      <span>Valid: {lic.issueDate} to <strong>{lic.expiryDate}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                  <span>Holder: <strong className="text-stone-800">{emp?.fullName || lic.employeeId}</strong></span>
                  <button
                    type="button"
                    onClick={() => hrDocumentService.deleteLicense(lic.id, user)}
                    className="text-stone-400 hover:text-rose-600 p-1"
                    title="Delete Record"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Qualification Modal */}
      {isAddQualOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-stone-200">
            <h3 className="text-base font-bold text-stone-900 mb-4">Add Academic Qualification</h3>
            <form onSubmit={handleAddQualification} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Employee</label>
                <select
                  value={qualEmpId}
                  onChange={(e) => setQualEmpId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                >
                  {allEmployees.map((e) => (
                    <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Degree Level</label>
                <select
                  value={qualLevel}
                  onChange={(e) => setQualLevel(e.target.value as any)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                >
                  <option value="DOCTORATE">Doctorate (Ph.D., Ed.D.)</option>
                  <option value="POSTGRADUATE">Postgraduate (Master's)</option>
                  <option value="BACHELORS">Bachelor's Degree</option>
                  <option value="DIPLOMA">Diploma</option>
                  <option value="VOCATIONAL">Vocational</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Degree Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master of Science in Pure Mathematics"
                  value={degreeTitle}
                  onChange={(e) => setDegreeTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Field of Study</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mathematics & Applied Statistics"
                  value={fieldOfStudy}
                  onChange={(e) => setFieldOfStudy(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Institution & Country</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Institution"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Country"
                    value={issuingCountry}
                    onChange={(e) => setIssuingCountry(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Graduation Year</label>
                <input
                  type="number"
                  required
                  value={gradYear}
                  onChange={(e) => setGradYear(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddQualOpen(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                >
                  Save Degree
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Certification Modal */}
      {isAddCertOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-stone-200">
            <h3 className="text-base font-bold text-stone-900 mb-4">Add Professional Certification</h3>
            <form onSubmit={handleAddCertification} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Employee</label>
                <select
                  value={certEmpId}
                  onChange={(e) => setCertEmpId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                >
                  {allEmployees.map((e) => (
                    <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Certification Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. IBDP Biology Category 2"
                  value={certName}
                  onChange={(e) => setCertName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">Issuing Body</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. International Baccalaureate Organization"
                  value={certIssuingBody}
                  onChange={(e) => setCertIssuingBody(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={certIssueDate}
                    onChange={(e) => setCertIssueDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase">Expiry Date</label>
                  <input
                    type="date"
                    value={certExpiryDate}
                    onChange={(e) => setCertExpiryDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddCertOpen(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                >
                  Save Certification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add License Modal */}
      {isAddLicOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-stone-200">
            <h3 className="text-base font-bold text-stone-900 mb-4">Add Regulatory License</h3>
            <form onSubmit={handleAddLicense} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">License Holder</label>
                <select
                  value={licEmpId}
                  onChange={(e) => setLicEmpId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                >
                  {allEmployees.map((e) => (
                    <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">License Category</label>
                <select
                  value={licCategory}
                  onChange={(e) => setLicCategory(e.target.value as any)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                >
                  <option value="TEACHING_LICENSE">Teaching License</option>
                  <option value="DRIVER_COMMERCIAL">Commercial Driver (Bus/Transit)</option>
                  <option value="NURSE_PRACTITIONER">Nursing / Healthcare License</option>
                  <option value="SAFETY_OFFICER">Safety / Environmental Officer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase">License Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. State Board Professional Educator License"
                  value={licTitle}
                  onChange={(e) => setLicTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase">Authority</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ministry of Education"
                    value={licAuthority}
                    onChange={(e) => setLicAuthority(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase">License #</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PEL-884102"
                    value={licNum}
                    onChange={(e) => setLicNum(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={licIssueDate}
                    onChange={(e) => setLicIssueDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase">Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={licExpiryDate}
                    onChange={(e) => setLicExpiryDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddLicOpen(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                >
                  Save License
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

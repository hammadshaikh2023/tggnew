import React, { useState, useEffect } from 'react';
import {
  Award,
  Search,
  Plus,
  Printer,
  ShieldCheck,
  ShieldAlert,
  Ban,
  CheckCircle2,
  FileText,
  QrCode,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  OfficialCertificate,
  OfficialCertificateType,
} from '../../types/studentOfficialRecords';
import { studentCertificateService } from '../../services/students/studentCertificateService';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';
import { CertificatePrintModal } from './CertificatePrintModal';
import { CertificateVerificationModal } from './CertificateVerificationModal';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';

export const CertificatesTab: React.FC = () => {
  const [certificates, setCertificates] = useState<OfficialCertificate[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'issued' | 'revoked'>('all');
  const [typeFilter, setTypeFilter] = useState<OfficialCertificateType | 'all'>('all');

  // Modals
  const [selectedForPrint, setSelectedForPrint] = useState<OfficialCertificate | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [verifyInitialQuery, setVerifyInitialQuery] = useState('');
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);

  // Issue Form State
  const allStudents = studentService.getAllStudents();
  const templates = studentCertificateService.getTemplates();
  const [targetStudentId, setTargetStudentId] = useState(allStudents[0]?.id || '');
  const [selectedCertType, setSelectedCertType] = useState<OfficialCertificateType>('bonafide');
  const [certTitle, setCertTitle] = useState('Bonafide Student Certificate');
  const [signatoryName, setSignatoryName] = useState('Dr. Evelyn Hawthorne');
  const [signatoryRole, setSignatoryRole] = useState('Principal & Head of School');
  const [customRemarks, setCustomRemarks] = useState('');

  const reload = () => {
    const list = studentCertificateService.getCertificates({
      status: statusFilter,
      type: typeFilter,
      search: search.trim() || undefined,
    });
    setCertificates(list);
  };

  useEffect(() => {
    reload();
    const unsub = studentCertificateService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [search, statusFilter, typeFilter]);

  const handleTypeChange = (t: OfficialCertificateType) => {
    setSelectedCertType(t);
    switch (t) {
      case 'bonafide':
        setCertTitle('Bonafide Student Certificate');
        break;
      case 'character':
        setCertTitle('Conduct & Character Certificate');
        break;
      case 'enrollment':
        setCertTitle('Certificate of Active Academic Enrollment');
        break;
      case 'transfer_certificate':
        setCertTitle('Official School Transfer Certificate (TC)');
        break;
      case 'school_leaving':
        setCertTitle('Institutional School Leaving Certificate');
        break;
      case 'attendance_award':
        setCertTitle('Academic Attendance Award');
        break;
      case 'academic_completion':
        setCertTitle('Diploma of Academic Completion');
        break;
      default:
        setCertTitle('Official Institutional Certificate');
    }
  };

  const handleIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetStudentId) return;

    const session = authService.getSession();
    const cert = studentCertificateService.issueCertificate(
      {
        studentId: targetStudentId,
        certificateType: selectedCertType,
        title: certTitle,
        signatoryName,
        signatoryRole,
        customRemarks: customRemarks || undefined,
      },
      session
    );

    setIsIssueModalOpen(false);
    setSelectedForPrint(cert);
    reload();
  };

  const handleRevoke = (cert: OfficialCertificate) => {
    const reason = window.prompt(`Enter revocation reason for certificate #${cert.certificateNumber}:`, 'Issued with incorrect grade level notation.');
    if (reason) {
      const session = authService.getSession();
      studentCertificateService.revokeCertificate(cert.id, reason, session);
      reload();
    }
  };

  const handleOpenVerify = (certNum?: string) => {
    setVerifyInitialQuery(certNum || '');
    setIsVerifyModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Search, Filter & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search certificate number, student, admission number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-slate-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">All Statuses</option>
            <option value="issued">Issued & Active</option>
            <option value="revoked">Revoked</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">All Certificate Types</option>
            <option value="bonafide">Bonafide Certificate</option>
            <option value="character">Character & Conduct</option>
            <option value="enrollment">Enrollment Verification</option>
            <option value="transfer_certificate">Transfer Certificate (TC)</option>
            <option value="school_leaving">School Leaving Certificate</option>
            <option value="academic_completion">Academic Completion</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleOpenVerify()}
            leftIcon={<QrCode className="w-4 h-4" />}
          >
            Verify Credential
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsIssueModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Issue Certificate
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <CardHeader className="py-4 px-6 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold">Official Certificate Registry & Cryptographic Audit</CardTitle>
            <CardDescription className="text-xs">
              Every certificate carries an immutable sequential reference (TGG-CERT-[YEAR]-[SEQ]) and public QR verification hash.
            </CardDescription>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            {certificates.filter((c) => c.status === 'issued').length} Active Credentials
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3 px-4">Certificate Reference & Title</th>
                  <th className="py-3 px-4">Student & Admission</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Signatory & Role</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.length > 0 ? (
                  certificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-2.5">
                          <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-slate-900 block">{cert.title}</span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              #{cert.certificateNumber}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono">
                        <span className="font-bold text-slate-800 block">{cert.studentName}</span>
                        <span className="text-[11px] text-slate-500">{cert.admissionNumber} · {cert.classSectionName}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-slate-700 capitalize font-mono text-[11px]">
                          {cert.certificateType.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[11px] text-slate-700">
                        <span className="font-semibold block">{cert.signatoryName}</span>
                        <span className="text-[10px] text-slate-400">{cert.signatoryRole}</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {cert.issuedDate}
                      </td>

                      <td className="py-3.5 px-4">
                        {cert.status === 'issued' ? (
                          <Badge variant="emerald" size="xs">ACTIVE ISSUED</Badge>
                        ) : cert.status === 'revoked' ? (
                          <div>
                            <Badge variant="rose" size="xs">REVOKED</Badge>
                            {cert.revocationReason && (
                              <span className="text-[10px] text-rose-600 block mt-0.5 italic max-w-xs truncate" title={cert.revocationReason}>
                                {cert.revocationReason}
                              </span>
                            )}
                          </div>
                        ) : (
                          <Badge variant="slate" size="xs">DRAFT</Badge>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedForPrint(cert)}
                            className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                            title="Preview / Print Official Certificate"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleOpenVerify(cert.certificateNumber)}
                            className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            title="Verify in Public Registry"
                          >
                            <QrCode className="w-4 h-4" />
                          </button>

                          {cert.status === 'issued' && (
                            <button
                              onClick={() => handleRevoke(cert)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Revoke Certificate"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No certificates matching the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Issue Certificate Modal */}
      <Modal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        title="Author & Issue Official Certificate"
        description="Select a student and certificate template. Generates unique verifiable serial number with cryptographic signature."
        size="lg"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setIsIssueModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleIssueSubmit}
              leftIcon={<Award className="w-4 h-4" />}
            >
              Generate & Issue
            </Button>
          </div>
        }
      >
        <form onSubmit={handleIssueSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Recipient Student"
              value={targetStudentId}
              onChange={(e) => setTargetStudentId(e.target.value)}
              options={allStudents.map((s) => ({
                value: s.id,
                label: `${s.fullName} (${s.admissionNumber} · ${s.classSectionName})`,
              }))}
            />

            <Select
              label="Certificate Class"
              value={selectedCertType}
              onChange={(e) => handleTypeChange(e.target.value as any)}
              options={[
                { value: 'bonafide', label: 'Bonafide Student Certificate' },
                { value: 'character', label: 'Conduct & Character Certificate' },
                { value: 'enrollment', label: 'Active Enrollment Verification' },
                { value: 'transfer_certificate', label: 'Transfer Certificate (TC)' },
                { value: 'school_leaving', label: 'School Leaving Certificate' },
                { value: 'attendance_award', label: 'Attendance Honor' },
                { value: 'academic_completion', label: 'Diploma of Academic Completion' },
              ]}
            />
          </div>

          <Input
            label="Certificate Document Title"
            value={certTitle}
            onChange={(e) => setCertTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Signatory Full Name"
              value={signatoryName}
              onChange={(e) => setSignatoryName(e.target.value)}
              required
            />
            <Input
              label="Signatory Designation"
              value={signatoryRole}
              onChange={(e) => setSignatoryRole(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Custom Endorsement / Special Purpose Remarks (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Issued for submission to Youth Leadership Conference..."
              value={customRemarks}
              onChange={(e) => setCustomRemarks(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 outline-none focus:border-slate-900"
            />
          </div>
        </form>
      </Modal>

      {/* Print Modal */}
      <CertificatePrintModal
        isOpen={!!selectedForPrint}
        onClose={() => setSelectedForPrint(null)}
        certificate={selectedForPrint}
      />

      {/* Verification Modal */}
      <CertificateVerificationModal
        isOpen={isVerifyModalOpen}
        onClose={() => setIsVerifyModalOpen(false)}
        initialQuery={verifyInitialQuery}
      />
    </div>
  );
};

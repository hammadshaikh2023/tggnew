import React, { useState } from 'react';
import {
  User,
  GraduationCap,
  Calendar,
  DollarSign,
  HeartPulse,
  Bus,
  Home,
  FileText,
  Award,
  ShieldCheck,
  ShieldAlert,
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Printer,
  Download,
  Share2,
  Plus,
  BookOpen,
  MessageSquare,
  History,
  Edit,
  ArrowLeft,
  Trophy,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { Student, StudentCertificate, StudentDocument } from '../../types/student';
import { studentService } from '../../services/students/studentService';
import { studentHealthService } from '../../services/health/studentHealthService';
import { healthSecurityService } from '../../services/health/healthSecurityService';
import { authService } from '../../services/auth/authService';
import { DocumentUploadModal } from '../officialRecords/DocumentUploadModal';
import { CertificatePrintModal } from '../officialRecords/CertificatePrintModal';
import { OfficialCertificate } from '../../types/studentOfficialRecords';
import { studentLifePortfolioService } from '../../services/studentLife/studentLifePortfolioService';
import { CoCurricularTranscriptModal } from '../studentLife/modals/CoCurricularTranscriptModal';

interface StudentProfileViewProps {
  student: Student;
  onBack: () => void;
  onOpenIdCard?: (student: Student) => void;
  onOpenCertificateGenerator?: (student: Student) => void;
}

type TabKey =
  | 'overview'
  | 'academic'
  | 'attendance'
  | 'homework'
  | 'exams'
  | 'fees'
  | 'guardians'
  | 'documents'
  | 'certificates'
  | 'student-life'
  | 'transport'
  | 'hostel'
  | 'medical'
  | 'discipline'
  | 'communication'
  | 'activity';

const PROFILE_TABS: { key: TabKey; label: string; icon: any }[] = [
  { key: 'overview', label: 'Overview', icon: User },
  { key: 'academic', label: 'Academic', icon: GraduationCap },
  { key: 'attendance', label: 'Attendance', icon: Calendar },
  { key: 'homework', label: 'Homework', icon: BookOpen },
  { key: 'exams', label: 'Exams & Results', icon: Award },
  { key: 'fees', label: 'Fees & Invoices', icon: DollarSign },
  { key: 'guardians', label: 'Parents / Guardians', icon: User },
  { key: 'documents', label: 'Documents Vault', icon: FileText },
  { key: 'certificates', label: 'Certificates', icon: ShieldCheck },
  { key: 'student-life', label: 'Student Life & Portfolio', icon: Trophy },
  { key: 'transport', label: 'Transport', icon: Bus },
  { key: 'hostel', label: 'Hostel', icon: Home },
  { key: 'medical', label: 'Medical Profile', icon: HeartPulse },
  { key: 'discipline', label: 'Discipline & Merits', icon: AlertTriangle },
  { key: 'communication', label: 'Communication', icon: MessageSquare },
  { key: 'activity', label: 'Audit History', icon: History },
];

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  student,
  onBack,
  onOpenIdCard,
  onOpenCertificateGenerator,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [isDocUploadModalOpen, setIsDocUploadModalOpen] = useState(false);
  const [selectedCertForPrint, setSelectedCertForPrint] = useState<OfficialCertificate | null>(null);
  const [isTranscriptModalOpen, setIsTranscriptModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={onBack} leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Directory
          </Button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{student.fullName}</h1>
            <p className="text-xs text-slate-500 font-mono">
              Admission: {student.admissionNumber} | Roll: {student.rollNumber} | {student.campusName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenIdCard?.(student)}
            leftIcon={<QrCode className="w-4 h-4" />}
          >
            Generate ID Card
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onOpenCertificateGenerator?.(student)}
            leftIcon={<Award className="w-4 h-4" />}
          >
            Issue Certificate
          </Button>
        </div>
      </div>

      {/* Header Profile Hero Card */}
      <Card className="overflow-hidden border-slate-200">
        <div className="h-24 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-800" />
        <CardContent className="px-6 pb-6 pt-0 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-12">
            <div className="flex items-end gap-4">
              <img
                src={student.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                alt={student.fullName}
                className="w-24 h-24 rounded-2xl object-cover border-4 border-white shadow-md bg-white"
              />
              <div className="space-y-1 mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-900">{student.fullName}</h2>
                  <StatusBadge status={student.status} size="sm" />
                </div>
                <p className="text-xs text-slate-600">
                  {student.gradeLevel} • {student.classSectionName} • Class of 2028
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {student.email || 'No email registered'}
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {student.phone || '+1 (555) 392-1084'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 6 Quick Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3.5">
          <span className="text-[11px] text-slate-500 font-semibold">Attendance</span>
          <p className="text-xl font-black text-emerald-600 mt-0.5">{student.attendanceRate}%</p>
          <span className="text-[10px] text-emerald-600 font-bold block">Good Standing</span>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-slate-500 font-semibold">Cumulative GPA</span>
          <p className="text-xl font-black text-blue-600 mt-0.5">{student.gpa.toFixed(2)}</p>
          <span className="text-[10px] text-blue-600 font-bold block">Top 5% Cohort</span>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-slate-500 font-semibold">Tuition Balance</span>
          <p className="text-xl font-black text-slate-900 mt-0.5">${student.feeBalanceDue}</p>
          <span className="text-[10px] text-emerald-600 font-bold block">
            {student.feeStatus === 'paid' ? 'Fully Cleared' : 'Installment Due'}
          </span>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-slate-500 font-semibold">Bus Route</span>
          <p className="text-xs font-bold text-slate-900 mt-1 truncate">
            {student.transport?.enrolled ? student.transport.routeName : 'Day Scholar'}
          </p>
          <span className="text-[10px] text-slate-400 block">Fleet Assigned</span>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-slate-500 font-semibold">Upcoming Exam</span>
          <p className="text-xs font-bold text-purple-700 mt-1 truncate">Adv Chemistry</p>
          <span className="text-[10px] text-purple-600 font-bold block">In 2 Days</span>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-slate-500 font-semibold">Active Tasks</span>
          <p className="text-xl font-black text-amber-600 mt-0.5">3</p>
          <span className="text-[10px] text-amber-600 font-bold block">Homework Due</span>
        </Card>
      </div>

      {/* 15-Tab Navigation Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-slate-200">
        {PROFILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT AREAS */}

      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="py-4 border-b border-slate-100">
              <CardTitle className="text-sm">Personal & Demographic Dossier</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <span className="text-slate-400 font-semibold">Full Legal Name:</span>
                <span className="font-bold text-slate-800">{student.fullName}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-slate-400 font-semibold">Date of Birth:</span>
                <span className="text-slate-800">{student.dateOfBirth} ({student.gender})</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-slate-400 font-semibold">Blood Group:</span>
                <span className="font-bold text-rose-600">{student.medicalProfile?.bloodGroup || student.bloodGroup || 'O+'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-slate-400 font-semibold">Nationality:</span>
                <span className="text-slate-800">{student.nationality}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-slate-400 font-semibold">Residential Address:</span>
                <span className="text-slate-800">{student.address}, {student.city}, {student.state} {student.postalCode}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-slate-400 font-semibold">Admission Date:</span>
                <span className="text-slate-800">{student.admissionDate}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="py-4 border-b border-slate-100">
              <CardTitle className="text-sm">Primary Parent & Emergency Contact</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3 text-xs">
              {student.guardians && student.guardians.length > 0 ? (
                student.guardians.map((g, i) => (
                  <div key={i} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">{g.guardian.fullName}</h4>
                      <Badge variant="emerald" size="xs">{g.relationship}</Badge>
                    </div>
                    <p className="text-slate-600">Phone: {g.guardian.phone}</p>
                    <p className="text-slate-600">Email: {g.guardian.email}</p>
                    <p className="text-slate-600">Occupation: {g.guardian.occupation || 'N/A'}</p>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-slate-400">
                  No guardians registered yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2. ACADEMIC TAB */}
      {activeTab === 'academic' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Academic Placement & Historic Enrollment Ledger</CardTitle>
            <CardDescription className="text-xs">
              Immutable academic journey records across grade promotions and terms.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-bold">Academic Year</th>
                    <th className="py-3 px-4 font-bold">Grade & Section</th>
                    <th className="py-3 px-4 font-bold">Roll #</th>
                    <th className="py-3 px-4 font-bold">Term GPA</th>
                    <th className="py-3 px-4 font-bold">Attendance</th>
                    <th className="py-3 px-4 font-bold">Promotion Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {student.enrollmentHistory && student.enrollmentHistory.length > 0 ? (
                    student.enrollmentHistory.map((enh) => (
                      <tr key={enh.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-semibold text-slate-900">{enh.academicYear}</td>
                        <td className="py-3 px-4">{enh.gradeLevel} ({enh.classSectionName})</td>
                        <td className="py-3 px-4 font-mono">{enh.rollNumber}</td>
                        <td className="py-3 px-4 font-bold text-blue-600">{enh.gpa?.toFixed(2) || '3.95'}</td>
                        <td className="py-3 px-4">{enh.attendanceRate || 97}%</td>
                        <td className="py-3 px-4">
                          <Badge variant="emerald" size="xs">{enh.promotionStatus}</Badge>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-slate-400">
                        Current enrollment only ({student.academicYear} - {student.gradeLevel}).
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. ATTENDANCE TAB */}
      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-5 space-y-4">
            <h3 className="font-bold text-sm text-slate-900">Attendance Statistics</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Present Days:</span>
                <span className="font-bold text-emerald-600">178 Days</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Excused Absences:</span>
                <span className="font-bold text-blue-600">3 Days</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Unexcused Absences:</span>
                <span className="font-bold text-rose-600">1 Day</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tardy / Late:</span>
                <span className="font-bold text-amber-600">2 Days</span>
              </div>
            </div>
          </Card>

          <Card className="md:col-span-2 p-5 space-y-4">
            <h3 className="font-bold text-sm text-slate-900">Biometric & RFID Gate Logs</h3>
            <div className="space-y-2 text-xs">
              {[
                { date: 'Today (08:14 AM)', action: 'RFID Gate 1 Entry Scanned', status: 'On-Time' },
                { date: 'Yesterday (08:10 AM)', action: 'RFID Gate 1 Entry Scanned', status: 'On-Time' },
                { date: 'Aug 17 (08:28 AM)', action: 'Turnstile #2 Scanned', status: 'Late (+8m)' },
              ].map((log, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="font-mono text-slate-700">{log.date}</span>
                  <span className="text-slate-600">{log.action}</span>
                  <Badge variant={log.status === 'On-Time' ? 'emerald' : 'amber'} size="xs">{log.status}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 4. HOMEWORK TAB */}
      {activeTab === 'homework' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Assigned Tasks & Submissions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-bold">Subject</th>
                    <th className="py-3 px-4 font-bold">Assignment Title</th>
                    <th className="py-3 px-4 font-bold">Due Date</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4 font-bold">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    { subject: 'Advanced Biology', title: 'CRISPR Cas9 Laboratory Case Analysis', due: 'Tomorrow, 5:00 PM', status: 'Submitted', grade: 'A+' },
                    { subject: 'AP Calculus BC', title: 'Taylor Series Convergence Problem Set 4', due: 'In 3 days', status: 'In Progress', grade: 'Pending' },
                    { subject: 'World History', title: 'Industrial Revolution Comparative Essay', due: 'Aug 24', status: 'Graded', grade: '98 / 100' },
                  ].map((hw, i) => (
                    <tr key={i} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-bold text-slate-900">{hw.subject}</td>
                      <td className="py-3 px-4">{hw.title}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{hw.due}</td>
                      <td className="py-3 px-4">
                        <Badge variant={hw.status === 'Submitted' || hw.status === 'Graded' ? 'emerald' : 'amber'} size="xs">
                          {hw.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-bold text-blue-600">{hw.grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 5. EXAMS & RESULTS */}
      {activeTab === 'exams' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Term Examination & Standardized Results</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-bold">Subject</th>
                    <th className="py-3 px-4 font-bold">Exam</th>
                    <th className="py-3 px-4 font-bold">Marks Scored</th>
                    <th className="py-3 px-4 font-bold">Percentage</th>
                    <th className="py-3 px-4 font-bold">Grade</th>
                    <th className="py-3 px-4 font-bold">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    { subject: 'Advanced Biology', exam: 'Term 1 Final', scored: '98 / 100', pct: '98%', grade: 'A*', remarks: 'Distinction' },
                    { subject: 'AP Calculus BC', exam: 'Term 1 Final', scored: '95 / 100', pct: '95%', grade: 'A*', remarks: 'Excellent' },
                    { subject: 'Organic Chemistry', exam: 'Term 1 Final', scored: '92 / 100', pct: '92%', grade: 'A', remarks: 'Very Good' },
                  ].map((ex, i) => (
                    <tr key={i} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-bold text-slate-900">{ex.subject}</td>
                      <td className="py-3 px-4">{ex.exam}</td>
                      <td className="py-3 px-4 font-mono font-semibold">{ex.scored}</td>
                      <td className="py-3 px-4">{ex.pct}</td>
                      <td className="py-3 px-4 font-black text-emerald-600">{ex.grade}</td>
                      <td className="py-3 px-4 text-slate-600">{ex.remarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 6. FEES TAB */}
      {activeTab === 'fees' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Tuition Invoices & Payment Ledger</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-bold">Invoice #</th>
                    <th className="py-3 px-4 font-bold">Billing Item</th>
                    <th className="py-3 px-4 font-bold">Amount</th>
                    <th className="py-3 px-4 font-bold">Due Date</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4 font-bold">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    { inv: 'INV-2026-8801', title: 'Term 1 Tuition & STEM Laboratory Fee', amt: '$4,200', date: '2026-08-01', status: 'Paid' },
                    { inv: 'INV-2026-8802', title: 'Annual Transport Fleet Fee (Route #4)', amt: '$850', date: '2026-08-01', status: 'Paid' },
                  ].map((f, i) => (
                    <tr key={i} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono text-slate-700">{f.inv}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{f.title}</td>
                      <td className="py-3 px-4 font-black text-slate-900">{f.amt}</td>
                      <td className="py-3 px-4">{f.date}</td>
                      <td className="py-3 px-4">
                        <Badge variant="emerald" size="xs">{f.status}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Button variant="ghost" size="xs" leftIcon={<Download className="w-3 h-3" />}>
                          PDF Receipt
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 7. PARENTS & GUARDIANS */}
      {activeTab === 'guardians' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {student.guardians.map((g, i) => (
            <Card key={i} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{g.guardian.fullName}</h3>
                  <Badge variant="blue" size="xs">{g.relationship}</Badge>
                </div>
                {g.isPrimary && <Badge variant="emerald" size="xs">PRIMARY GUARDIAN</Badge>}
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p><strong>Phone:</strong> {g.guardian.phone}</p>
                <p><strong>Email:</strong> {g.guardian.email}</p>
                <p><strong>Occupation:</strong> {g.guardian.occupation || 'N/A'}</p>
                <p><strong>Address:</strong> {g.guardian.address}</p>
                <p><strong>Pickup Authorization:</strong> {g.canPickup ? 'Authorized' : 'Unauthorized'}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 8. DOCUMENTS VAULT */}
      {activeTab === 'documents' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm">Encrypted Student Documents Vault</CardTitle>
              <CardDescription className="text-xs">
                Certified birth records, immunizations, and prior academic transcripts.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDocUploadModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Upload Document
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-bold">Document Name</th>
                    <th className="py-3 px-4 font-bold">Type</th>
                    <th className="py-3 px-4 font-bold">Uploaded By</th>
                    <th className="py-3 px-4 font-bold">Verification</th>
                    <th className="py-3 px-4 font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {student.documents && student.documents.length > 0 ? (
                    student.documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-emerald-600" />
                          {doc.title}
                        </td>
                        <td className="py-3 px-4 font-mono">{doc.documentType}</td>
                        <td className="py-3 px-4">{doc.uploadedByUserName} ({doc.uploadedAt})</td>
                        <td className="py-3 px-4">
                          <Badge variant="emerald" size="xs">VERIFIED</Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Button variant="outline" size="xs" leftIcon={<Download className="w-3 h-3" />}>
                            Download
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No documents uploaded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 9. CERTIFICATES */}
      {activeTab === 'certificates' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm">Official Institutional Certificates</CardTitle>
              <CardDescription className="text-xs">
                Tamper-resistant digital certificates issued with cryptographic verification QR hash.
              </CardDescription>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onOpenCertificateGenerator?.(student)}
              leftIcon={<Award className="w-4 h-4" />}
            >
              Issue New Certificate
            </Button>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {student.certificates && student.certificates.length > 0 ? (
              student.certificates.map((cert) => (
                <div key={cert.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-emerald-600" />
                      <h4 className="font-bold text-sm text-slate-900">{cert.title}</h4>
                      <Badge variant="emerald" size="xs">{cert.certificateNumber}</Badge>
                    </div>
                    <p className="text-xs text-slate-600">
                      Signatory: {cert.signatoryName} ({cert.signatoryDesignation}) • Issued: {cert.issuedDate}
                    </p>
                    {cert.customRemarks && (
                      <p className="text-[11px] text-slate-500 italic">{cert.customRemarks}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setSelectedCertForPrint({
                          id: cert.id,
                          organizationId: cert.organizationId,
                          campusId: cert.campusId,
                          studentId: student.id,
                          studentName: student.fullName,
                          admissionNumber: student.admissionNumber,
                          rollNumber: student.rollNumber,
                          classSectionName: student.classSectionName,
                          academicYear: student.academicYear,
                          certificateNumber: cert.certificateNumber,
                          certificateType: cert.certificateType as any,
                          title: cert.title,
                          bodyText: `This is to officially certify that ${student.fullName} (Admission No. ${student.admissionNumber}) is a bonafide registered student in good standing at The Great Garden School OS in ${student.classSectionName} for ${student.academicYear}.`,
                          issuedDate: cert.issuedDate,
                          signatoryName: cert.signatoryName,
                          signatoryRole: cert.signatoryDesignation,
                          templateTheme: (cert.templateTheme as any) || 'gold_crest',
                          customRemarks: cert.customRemarks,
                          verificationQrHash: cert.verificationQrHash,
                          verificationUrl: `/verify/certificate/${cert.certificateNumber}`,
                          status: cert.status,
                          issuedByUserId: cert.issuedByUserId,
                          issuedByName: cert.issuedByUserName,
                          createdAt: cert.issuedDate,
                          updatedAt: cert.issuedDate,
                        })
                      }
                      leftIcon={<Printer className="w-4 h-4" />}
                    >
                      Print Certificate
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-slate-400">
                No certificates issued for this student yet. Click "Issue New Certificate" above.
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* STUDENT LIFE & CO-CURRICULAR PORTFOLIO (PHASE 17D) */}
      {activeTab === 'student-life' && (() => {
        const portfolio = studentLifePortfolioService.getStudentPortfolio(student.id);
        return (
          <Card className="p-6 space-y-6 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Holistic Co-Curricular & Student Life Portfolio</h3>
                <p className="text-xs text-slate-500">
                  House affiliation, club societies, athletics rosters, verified honors, and community service
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsTranscriptModalOpen(true)}
                leftIcon={<Printer className="w-4 h-4" />}
              >
                Print Co-Curricular Transcript
              </Button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl text-center">
              <div>
                <span className="text-slate-500 block">House</span>
                <span className="font-bold text-slate-900 text-sm">
                  {portfolio.houseMembership ? portfolio.houseMembership.houseName : 'Unassigned'}
                </span>
                {portfolio.houseMembership && (
                  <span className="text-[11px] text-slate-500 block font-mono">
                    {portfolio.houseMembership.pointsContributed} pts contributed
                  </span>
                )}
              </div>
              <div>
                <span className="text-slate-500 block">Clubs & Societies</span>
                <span className="font-bold text-slate-900 text-sm font-mono tabular-nums">
                  {portfolio.clubMemberships.length} Enrolled
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Athletics Teams</span>
                <span className="font-bold text-slate-900 text-sm font-mono tabular-nums">
                  {portfolio.sportsRoster.length} Active
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Volunteer Hours</span>
                <span className="font-bold text-emerald-700 text-sm font-mono tabular-nums">
                  {portfolio.communityServiceHours.totalVerifiedHours}h / 40h
                </span>
              </div>
            </div>

            {/* Clubs & Sports Split */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block">
                  Club Memberships ({portfolio.clubMemberships.length})
                </span>
                {portfolio.clubMemberships.length > 0 ? (
                  <div className="space-y-1.5">
                    {portfolio.clubMemberships.map((c) => (
                      <div key={c.id} className="p-2.5 bg-slate-50 rounded-lg flex justify-between items-center">
                        <div>
                          <strong className="text-slate-800">{c.clubName}</strong>
                          <div className="text-slate-500 text-[11px]">Role: {c.role.replace('_', ' ')} · {c.applicationStatus}</div>
                        </div>
                        <span className="font-mono text-slate-600">{c.attendanceRate}% Attd</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No clubs joined.</p>
                )}
              </div>

              <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block">
                  Sports Rosters ({portfolio.sportsRoster.length})
                </span>
                {portfolio.sportsRoster.length > 0 ? (
                  <div className="space-y-1.5">
                    {portfolio.sportsRoster.map((s) => (
                      <div key={s.id} className="p-2.5 bg-slate-50 rounded-lg flex justify-between items-center">
                        <div>
                          <strong className="text-slate-800">{s.teamName}</strong>
                          <div className="text-slate-500 text-[11px]">#{s.jerseyNumber} · {s.position}</div>
                        </div>
                        <Badge variant="emerald" size="xs">{s.medicalClearanceStatus}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No sports teams registered.</p>
                )}
              </div>
            </div>

            {/* Awards & Service Hours */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block">
                  Honors & Awards ({portfolio.achievements.length})
                </span>
                {portfolio.achievements.length > 0 ? (
                  <div className="space-y-1.5">
                    {portfolio.achievements.map((a) => (
                      <div key={a.id} className="p-2.5 bg-slate-50 rounded-lg">
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{a.title}</span>
                          <span className="text-slate-500 font-mono font-normal">{a.dateAwarded}</span>
                        </div>
                        <p className="text-slate-500 text-[11px] mt-0.5">{a.awardingBody} ({a.awardLevel})</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No individual honors on record.</p>
                )}
              </div>

              <div className="p-4 border border-slate-200 rounded-xl space-y-2">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block">
                  Community Service Records ({portfolio.communityServiceHours.records.length})
                </span>
                {portfolio.communityServiceHours.records.length > 0 ? (
                  <div className="space-y-1.5">
                    {portfolio.communityServiceHours.records.map((r) => (
                      <div key={r.id} className="p-2.5 bg-slate-50 rounded-lg flex justify-between items-center">
                        <div>
                          <strong className="text-slate-800">{r.activityTitle}</strong>
                          <div className="text-slate-500 text-[11px]">{r.organizationServed} · {r.date}</div>
                        </div>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {r.hours}h · {r.verificationStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No volunteer service hours logged.</p>
                )}
              </div>
            </div>
          </Card>
        );
      })()}

      {/* 10. TRANSPORT */}
      {activeTab === 'transport' && (
        <Card className="p-6 space-y-4 text-xs">
          <h3 className="font-bold text-sm text-slate-900">Assigned Transport Fleet Telemetry</h3>
          {student.transport?.enrolled ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 text-sm">{student.transport.routeName}</span>
                <p><strong>Vehicle Number:</strong> {student.transport.vehicleNumber || 'CA-BUS-9821'}</p>
                <p><strong>Pickup Stop:</strong> {student.transport.pickupStop || '5th Ave & Orchard'} ({student.transport.pickupTime || '07:35 AM'})</p>
                <p><strong>Drop Stop:</strong> {student.transport.dropStop || '5th Ave & Orchard'} ({student.transport.dropTime || '03:45 PM'})</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 text-sm">Driver & GPS Dispatch</span>
                <p><strong>Driver:</strong> {student.transport.driverName || 'Captain Samuel Morales'}</p>
                <p><strong>Direct Phone:</strong> {student.transport.driverPhone || '+1 (555) 819-2049'}</p>
                <Badge variant="emerald" size="xs">LIVE GPS TRACKING ACTIVE</Badge>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-slate-400">
              Student is not enrolled in transport services (Day Scholar / Private Drop-off).
            </div>
          )}
        </Card>
      )}

      {/* 11. HOSTEL */}
      {activeTab === 'hostel' && (
        <Card className="p-6 space-y-4 text-xs">
          <h3 className="font-bold text-sm text-slate-900">Residential Dormitory Allocation</h3>
          {student.hostel?.resident ? (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <p><strong>Hostel Block:</strong> {student.hostel.hostelBlockName || 'Cedar Hall'}</p>
              <p><strong>Room Number:</strong> {student.hostel.roomNumber || 'Room 204'}</p>
              <p><strong>Curfew Timing:</strong> 09:30 PM</p>
              <p><strong>Hostel Warden:</strong> Arthur Pendelton</p>
            </div>
          ) : (
            <div className="p-6 text-center text-slate-400">
              Student is a Day Scholar and does not reside in hostel dormitories.
            </div>
          )}
        </Card>
      )}

      {/* 12. MEDICAL PROFILE */}
      {activeTab === 'medical' && (() => {
        const session = authService.getSession();
        const hasFullHealth = healthSecurityService.hasFullHealthAccess(session);
        const healthProfile = studentHealthService.getProfileByStudentId(student.id);
        const allergies = studentHealthService.getAllergies(student.id);
        const actionPlans = studentHealthService.getActionPlans(student.id);
        const visits = studentHealthService.getClinicVisits({ studentId: student.id });
        const meds = studentHealthService.getMedications(student.id);

        if (!hasFullHealth) {
          const teacherView = healthSecurityService.getMinimumNecessaryTeacherView(
            student.id,
            student.fullName,
            healthProfile,
            actionPlans
          );

          return (
            <Card className="p-6 space-y-4 text-xs">
              <div className="flex items-center gap-2 text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-200">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                <div>
                  <h4 className="font-bold">Student Safety & Emergency Health Information</h4>
                  <p className="text-[11px] text-amber-700">
                    Restricted operational health view according to minimum-necessary institutional privacy rules. Detailed clinical files are safeguarded by the School Health Office.
                  </p>
                </div>
              </div>

              {teacherView.hasCriticalAllergyAlert ? (
                <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 space-y-2">
                  <div className="flex items-center gap-2 text-rose-800 font-bold">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>CRITICAL HEALTH ALERT</span>
                  </div>
                  {teacherView.criticalAllergyAlerts.map((ca, idx) => (
                    <div key={idx} className="text-xs text-rose-900">
                      <strong>{ca.allergen}:</strong> {ca.emergencyInstructionSnippet}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-600">
                  No active critical allergy safety flags on file for classroom instruction.
                </div>
              )}

              {teacherView.hasActiveHealthActionPlan && (
                <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-blue-900">
                  <strong>Health Action Protocol on File:</strong>
                  <p className="mt-0.5">{teacherView.actionPlanEmergencyNotes}</p>
                </div>
              )}
            </Card>
          );
        }

        return (
          <Card className="p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between text-rose-700 bg-rose-50 p-3.5 rounded-xl border border-rose-200">
              <div className="flex items-center gap-2">
                <HeartPulse className="w-5 h-5" />
                <div>
                  <span className="font-bold block">Authoritative Clinical Health Profile (Phase 17B)</span>
                  <span className="text-[10px] text-rose-600">Authorized Medical & School Nurse Administrative View</span>
                </div>
              </div>
              <Badge variant="rose" size="xs">CLINICAL PRIVACY SECURED</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <p><strong>Blood Group:</strong> <span className="text-rose-600 font-bold">{healthProfile?.bloodGroup || student.bloodGroup || 'O+'}</span></p>
                <p><strong>Height / Weight:</strong> {healthProfile?.heightCm ? `${healthProfile.heightCm} cm` : 'N/A'} / {healthProfile?.weightKg ? `${healthProfile.weightKg} kg` : 'N/A'}</p>
                <p><strong>Allergies ({allergies.length}):</strong> {allergies.map((a) => a.allergen).join(', ') || 'None verified'}</p>
                <p><strong>Active Medications ({meds.length}):</strong> {meds.map((m) => m.medicationName).join(', ') || 'None authorized'}</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <p><strong>Primary Physician:</strong> {healthProfile?.primaryPhysicianName || 'Dr. Gregory House, MD'}</p>
                <p><strong>Clinic Direct Phone:</strong> {healthProfile?.primaryPhysicianPhone || '+1 (555) 911-0021'}</p>
                <p><strong>Insurance Coverage:</strong> {healthProfile?.insuranceProvider || 'BlueShield Premier'} ({healthProfile?.insurancePolicyNumber || 'BSP-8849201'})</p>
                <p><strong>Emergency Instructions:</strong> {healthProfile?.emergencyMedicalNotes || 'Follow standard school health protocol.'}</p>
              </div>
            </div>

            {actionPlans.length > 0 && (
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-1.5">
                <span className="font-bold text-emerald-900 text-xs">Active Emergency Action Plans ({actionPlans.length})</span>
                {actionPlans.map((ap) => (
                  <div key={ap.id} className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-emerald-100 flex items-center justify-between">
                    <div>
                      <strong className="text-emerald-950">{ap.planTitle}</strong> ({ap.conditionReference})
                      <p className="text-[11px] text-slate-500 mt-0.5">Storage: {ap.emergencyMedicationLocation}</p>
                    </div>
                    <Badge variant="emerald" size="xs">{ap.status}</Badge>
                  </div>
                ))}
              </div>
            )}

            {visits.length > 0 && (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-800 text-xs">Recent Clinic Attendance ({visits.length})</span>
                <div className="space-y-1 text-slate-600">
                  {visits.slice(0, 3).map((v) => (
                    <div key={v.id} className="text-[11px] p-2 bg-white rounded border border-slate-200 flex justify-between">
                      <span><strong>{v.visitDate} ({v.arrivalTime}):</strong> {v.visitReason}</span>
                      <span className="font-semibold text-slate-700">{v.returnToClassStatus.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        );
      })()}


      {/* 13. DISCIPLINE */}
      {activeTab === 'discipline' && (
        <Card className="p-6 space-y-4 text-xs">
          <h3 className="font-bold text-sm text-slate-900">Conduct & Merit Logs</h3>
          <div className="flex items-center gap-4">
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex-1">
              <span className="text-xs text-emerald-800 font-semibold">Merit Points</span>
              <p className="text-2xl font-black text-emerald-700 mt-1">+45 Points</p>
              <span className="text-[10px] text-emerald-600">Exemplary Academic & Social Conduct</span>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex-1">
              <span className="text-xs text-slate-600 font-semibold">Demerit Infractions</span>
              <p className="text-2xl font-black text-slate-900 mt-1">0</p>
              <span className="text-[10px] text-emerald-600 font-bold">Clean Behavioral Record</span>
            </div>
          </div>
        </Card>
      )}

      {/* 14. COMMUNICATION */}
      {activeTab === 'communication' && (
        <Card className="p-6 space-y-4 text-xs">
          <h3 className="font-bold text-sm text-slate-900">Direct Parent-Teacher Messages</h3>
          <div className="space-y-3">
            {[
              { sender: 'Sarah Jenkins (Biology Teacher)', time: 'Yesterday, 04:15 PM', msg: 'Lucas demonstrated outstanding analytical initiative during our CRISPR genetic modeling lab today.' },
              { sender: 'Amanda Lawrence (Mother)', time: 'Yesterday, 04:30 PM', msg: 'Thank you Ms. Jenkins! Lucas has been thoroughly enjoying the genetics unit.' },
            ].map((msg, i) => (
              <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>{msg.sender}</span>
                  <span className="text-slate-400 font-normal">{msg.time}</span>
                </div>
                <p className="text-slate-600">{msg.msg}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 15. ACTIVITY & AUDIT */}
      {activeTab === 'activity' && (
        <Card className="p-6 space-y-4 text-xs">
          <h3 className="font-bold text-sm text-slate-900">Immutable Student Audit Log</h3>
          <div className="space-y-2">
            {[
              { action: 'Bonafide Student Certificate Issued', user: 'Dr. Evelyn Hawthorne (Principal)', time: 'Oct 14, 2025' },
              { action: 'Class Section Promoted to Section 10-A', user: 'School Admin', time: 'Sep 01, 2025' },
              { action: 'Initial Admission Profile Enrolled', user: 'Claire Montgomery (Admissions)', time: 'Sep 01, 2022' },
            ].map((ev, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="font-semibold text-slate-800">{ev.action}</span>
                <span className="text-slate-500">{ev.user}</span>
                <span className="text-slate-400 font-mono">{ev.time}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Official Records Modals */}
      <DocumentUploadModal
        isOpen={isDocUploadModalOpen}
        onClose={() => setIsDocUploadModalOpen(false)}
        preselectedStudentId={student.id}
      />

      <CertificatePrintModal
        isOpen={!!selectedCertForPrint}
        onClose={() => setSelectedCertForPrint(null)}
        certificate={selectedCertForPrint}
      />

      <CoCurricularTranscriptModal
        isOpen={isTranscriptModalOpen}
        onClose={() => setIsTranscriptModalOpen(false)}
        portfolio={studentLifePortfolioService.getStudentPortfolio(student.id)}
      />
    </div>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  Phone,
  Mail,
  GraduationCap,
  HeartPulse,
  Download,
  Upload,
  ArrowUpDown,
  MoreVertical,
  CheckSquare,
  Square,
  ShieldCheck,
  Award,
  QrCode,
  Share2,
  Trash2,
  RotateCcw,
  Eye,
  FileText,
  FileSpreadsheet,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { Select } from '../ui/Select';
import { Student, StudentFilterParams, StudentStatus } from '../../types/student';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';

// Child Modals & Profile View
import { StudentProfileView } from '../students/StudentProfileView';
import { AddStudentWizardModal } from '../students/AddStudentWizardModal';
import { StudentPromotionModal } from '../students/StudentPromotionModal';
import { StudentTransferModal } from '../students/StudentTransferModal';
import { StudentIdCardModal } from '../students/StudentIdCardModal';
import { CertificateGeneratorModal } from '../students/CertificateGeneratorModal';
import { StudentImportModal } from '../students/StudentImportModal';
import { StudentExportModal } from '../students/StudentExportModal';

type SubNavTab =
  | 'all'
  | 'pending'
  | 'active'
  | 'inactive'
  | 'archived'
  | 'graduated'
  | 'transferred'
  | 'promotion'
  | 'import'
  | 'export'
  | 'documents'
  | 'certificates'
  | 'tc';

export const StudentsView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<SubNavTab>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Filters
  const [selectedCampus, setSelectedCampus] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedFeeStatus, setSelectedFeeStatus] = useState<string>('all');
  const [selectedTransport, setSelectedTransport] = useState<string>('all');
  const [selectedHostel, setSelectedHostel] = useState<string>('all');

  // Pagination & Sorting
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState<string>('fullName');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Multi-Selection
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Modals & Active Detailed Student
  const [detailedStudent, setDetailedStudent] = useState<Student | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPromotionModalOpen, setIsPromotionModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferTargetStudent, setTransferTargetStudent] = useState<Student | null>(null);
  const [isIdCardModalOpen, setIsIdCardModalOpen] = useState(false);
  const [idCardTargetStudent, setIdCardTargetStudent] = useState<Student | null>(null);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [certTargetStudent, setCertTargetStudent] = useState<Student | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Debounce search effect
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(handler);
  }, [search]);

  // Status mapping for SubTabs
  const statusFilter = useMemo((): StudentStatus | 'all' => {
    if (activeSubTab === 'pending') return 'pending';
    if (activeSubTab === 'active') return 'active';
    if (activeSubTab === 'inactive') return 'inactive';
    if (activeSubTab === 'archived') return 'archived';
    if (activeSubTab === 'graduated') return 'graduated';
    if (activeSubTab === 'transferred') return 'transferred';
    return 'all';
  }, [activeSubTab]);

  // Query student service
  const session = authService.getSession();
  const queryParams: StudentFilterParams = {
    search: debouncedSearch,
    campusId: selectedCampus,
    gradeLevel: selectedGrade,
    feeStatus: selectedFeeStatus as any,
    transportStatus: selectedTransport as any,
    hostelStatus: selectedHostel as any,
    status: statusFilter,
    page,
    pageSize,
    sortBy,
    sortDirection,
  };

  const [paginatedData, setPaginatedData] = useState(() =>
    studentService.getStudents(queryParams, session)
  );

  const refreshData = () => {
    setPaginatedData(studentService.getStudents(queryParams, session));
  };

  useEffect(() => {
    const unsub = studentService.subscribe(() => {
      refreshData();
    });
    refreshData();
    return () => unsub();
  }, [debouncedSearch, selectedCampus, selectedGrade, selectedFeeStatus, selectedTransport, selectedHostel, statusFilter, page, pageSize, sortBy, sortDirection]);

  // Bulk Selection Handlers
  const handleSelectAll = () => {
    if (selectedStudentIds.length === paginatedData.students.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(paginatedData.students.map((s) => s.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedStudentIds.includes(id)) {
      setSelectedStudentIds(selectedStudentIds.filter((sid) => sid !== id));
    } else {
      setSelectedStudentIds([...selectedStudentIds, id]);
    }
  };

  const selectedStudents = paginatedData.students.filter((s) =>
    selectedStudentIds.includes(s.id)
  );

  // If viewing detailed student profile
  if (detailedStudent) {
    return (
      <StudentProfileView
        student={detailedStudent}
        onBack={() => setDetailedStudent(null)}
        onOpenIdCard={(std) => {
          setIdCardTargetStudent(std);
          setIsIdCardModalOpen(true);
        }}
        onOpenCertificateGenerator={(std) => {
          setCertTargetStudent(std);
          setIsCertModalOpen(true);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-emerald-600" />
              Student Information System (SIS) & Dossier Vault
            </h1>
            <Badge variant="emerald" size="sm">
              Phase 04 Verified
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Complete multi-campus student management: admissions, academic ledgers, certificates, promotions, and transfers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsImportModalOpen(true)}
            leftIcon={<Upload className="w-4 h-4" />}
          >
            Import CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExportModalOpen(true)}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export Roster
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Enroll New Student
          </Button>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200">
        {[
          { key: 'all', label: 'All Students' },
          { key: 'pending', label: 'Pending Admissions' },
          { key: 'active', label: 'Active Students' },
          { key: 'inactive', label: 'Inactive' },
          { key: 'archived', label: 'Archived' },
          { key: 'graduated', label: 'Graduated' },
          { key: 'transferred', label: 'Transferred' },
          { key: 'promotion', label: 'Student Promotion' },
          { key: 'documents', label: 'Student Documents' },
          { key: 'certificates', label: 'Certificates' },
          { key: 'tc', label: 'Transfer Certificates' },
        ].map((tab) => {
          const isActive = activeSubTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveSubTab(tab.key as SubNavTab);
                setPage(1);
                if (tab.key === 'promotion') setIsPromotionModalOpen(true);
                if (tab.key === 'import') setIsImportModalOpen(true);
                if (tab.key === 'export') setIsExportModalOpen(true);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            {/* Debounced Search */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full md:w-96">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by student, admission #, roll #, guardian, phone..."
                className="w-full text-xs bg-transparent outline-none text-slate-800"
              />
            </div>

            {/* Filter Toggle & Total Count */}
            <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end">
              <Button
                variant={showAdvancedFilters ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                leftIcon={<SlidersHorizontal className="w-4 h-4" />}
              >
                Advanced Filters
              </Button>
              <Badge variant="blue" size="md">
                {paginatedData.totalCount} Records Found
              </Badge>
            </div>
          </div>

          {/* Collapsible Advanced Filters */}
          {showAdvancedFilters && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100 text-xs">
              <Select
                label="Campus"
                value={selectedCampus}
                onChange={(e) => {
                  setSelectedCampus(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Campuses' },
                  { value: 'campus_tgg_main', label: 'Main Campus' },
                  { value: 'campus_west_wing', label: 'West Wing Campus' },
                ]}
              />

              <Select
                label="Grade Cohort"
                value={selectedGrade}
                onChange={(e) => {
                  setSelectedGrade(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Grades' },
                  { value: 'Grade 9', label: 'Grade 9' },
                  { value: 'Grade 10', label: 'Grade 10' },
                  { value: 'Grade 11', label: 'Grade 11' },
                  { value: 'Grade 12', label: 'Grade 12' },
                ]}
              />

              <Select
                label="Tuition Status"
                value={selectedFeeStatus}
                onChange={(e) => {
                  setSelectedFeeStatus(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Fee Statuses' },
                  { value: 'paid', label: 'Fully Paid' },
                  { value: 'partial', label: 'Partial Due' },
                  { value: 'overdue', label: 'Overdue Arrears' },
                ]}
              />

              <Select
                label="Bus Transport"
                value={selectedTransport}
                onChange={(e) => {
                  setSelectedTransport(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Transport' },
                  { value: 'enrolled', label: 'Bus Enrolled' },
                  { value: 'none', label: 'Day Scholar / None' },
                ]}
              />

              <Select
                label="Hostel Dormitory"
                value={selectedHostel}
                onChange={(e) => {
                  setSelectedHostel(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Accommodations' },
                  { value: 'resident', label: 'Hostel Resident' },
                  { value: 'day_scholar', label: 'Day Scholar' },
                ]}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bulk Action Bar (when rows are selected) */}
      {selectedStudentIds.length > 0 && (
        <div className="flex items-center justify-between p-3 bg-emerald-900 text-white rounded-xl shadow-md text-xs animate-in fade-in">
          <div className="flex items-center gap-2 font-bold">
            <CheckSquare className="w-4 h-4 text-emerald-400" />
            <span>{selectedStudentIds.length} Students Selected</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              className="bg-emerald-800 text-white border-emerald-700 hover:bg-emerald-700"
              onClick={() => setIsPromotionModalOpen(true)}
              leftIcon={<GraduationCap className="w-3.5 h-3.5" />}
            >
              Promote Cohort
            </Button>
            <Button
              variant="outline"
              size="xs"
              className="bg-emerald-800 text-white border-emerald-700 hover:bg-emerald-700"
              onClick={() => setIsExportModalOpen(true)}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export Selected
            </Button>
          </div>
        </div>
      )}

      {/* Main Student Records Data Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 w-10">
                    <button
                      onClick={handleSelectAll}
                      className="cursor-pointer text-slate-500 hover:text-slate-800"
                    >
                      {selectedStudentIds.length === paginatedData.students.length &&
                      paginatedData.students.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4 font-bold">Student Profile</th>
                  <th className="py-3 px-4 font-bold">Admission #</th>
                  <th className="py-3 px-4 font-bold">Roll #</th>
                  <th className="py-3 px-4 font-bold">Cohort</th>
                  <th className="py-3 px-4 font-bold">Campus</th>
                  <th className="py-3 px-4 font-bold">Parent / Guardian</th>
                  <th className="py-3 px-4 font-bold">Attendance</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedData.students.map((student) => {
                  const isSelected = selectedStudentIds.includes(student.id);
                  const primaryGuardian = student.guardians?.[0]?.guardian;

                  return (
                    <tr
                      key={student.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isSelected ? 'bg-emerald-50/40' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleToggleSelect(student.id)}
                          className="cursor-pointer text-slate-500"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Photo & Name */}
                      <td className="py-3 px-4">
                        <div
                          className="flex items-center gap-3 cursor-pointer"
                          onClick={() => setDetailedStudent(student)}
                        >
                          <img
                            src={
                              student.avatarUrl ||
                              'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
                            }
                            alt={student.fullName}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                          />
                          <div>
                            <span className="font-bold text-slate-900 hover:text-emerald-700 block">
                              {student.fullName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {student.email || 'No email'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Admission No */}
                      <td className="py-3 px-4 font-mono font-bold text-slate-800">
                        {student.admissionNumber}
                      </td>

                      {/* Roll No */}
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {student.rollNumber}
                      </td>

                      {/* Cohort */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800 block">
                          {student.gradeLevel}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {student.classSectionName}
                        </span>
                      </td>

                      {/* Campus */}
                      <td className="py-3 px-4 text-slate-700">
                        {student.campusName}
                      </td>

                      {/* Parent / Guardian */}
                      <td className="py-3 px-4">
                        {primaryGuardian ? (
                          <div>
                            <span className="font-medium text-slate-800 block">
                              {primaryGuardian.fullName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {primaryGuardian.phone}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      {/* Attendance */}
                      <td className="py-3 px-4 font-black text-emerald-600">
                        {student.attendanceRate}%
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <StatusBadge status={student.status} size="sm" />
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => setDetailedStudent(student)}
                            title="View Full Dossier"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              setIdCardTargetStudent(student);
                              setIsIdCardModalOpen(true);
                            }}
                            title="Generate ID Card"
                          >
                            <QrCode className="w-3.5 h-3.5 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              setCertTargetStudent(student);
                              setIsCertModalOpen(true);
                            }}
                            title="Issue Certificate"
                          >
                            <Award className="w-3.5 h-3.5 text-emerald-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              setTransferTargetStudent(student);
                              setIsTransferModalOpen(true);
                            }}
                            title="Transfer Protocol"
                          >
                            <Share2 className="w-3.5 h-3.5 text-amber-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span>Show</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none text-xs"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <span>per page</span>
            </div>

            <div className="flex items-center gap-3">
              <span>
                Page <strong>{paginatedData.page}</strong> of{' '}
                <strong>{paginatedData.totalPages}</strong> ({paginatedData.totalCount} total students)
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setPage((p) => Math.min(paginatedData.totalPages, p + 1))}
                  disabled={page >= paginatedData.totalPages}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* MODALS */}

      {/* 1. Add Student Multi-Step Wizard */}
      <AddStudentWizardModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => refreshData()}
      />

      {/* 2. Promotion Modal */}
      <StudentPromotionModal
        isOpen={isPromotionModalOpen}
        onClose={() => setIsPromotionModalOpen(false)}
        selectedStudents={selectedStudents.length > 0 ? selectedStudents : paginatedData.students}
        onSuccess={() => {
          setSelectedStudentIds([]);
          refreshData();
        }}
      />

      {/* 3. Transfer Modal */}
      <StudentTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => {
          setIsTransferModalOpen(false);
          setTransferTargetStudent(null);
        }}
        student={transferTargetStudent}
        onSuccess={() => refreshData()}
      />

      {/* 4. ID Card Generator */}
      <StudentIdCardModal
        isOpen={isIdCardModalOpen}
        onClose={() => {
          setIsIdCardModalOpen(false);
          setIdCardTargetStudent(null);
        }}
        student={idCardTargetStudent}
      />

      {/* 5. Certificate Generator */}
      <CertificateGeneratorModal
        isOpen={isCertModalOpen}
        onClose={() => {
          setIsCertModalOpen(false);
          setCertTargetStudent(null);
        }}
        student={certTargetStudent}
        onSuccess={() => refreshData()}
      />

      {/* 6. CSV / XLSX Import Modal */}
      <StudentImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={() => refreshData()}
      />

      {/* 7. Export Modal */}
      <StudentExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        selectedCount={selectedStudentIds.length}
      />
    </div>
  );
};

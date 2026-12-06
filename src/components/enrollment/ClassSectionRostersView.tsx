import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  GraduationCap,
  Building2,
  Phone,
  Mail,
  Printer,
  Download,
  Search,
  Filter,
  UserPlus,
  ArrowRightLeft,
  History,
  ShieldAlert,
  CheckCircle2,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { classSectionService } from '../../services/academic/classSectionService';
import { academicYearService } from '../../services/academic/academicYearService';
import { authService } from '../../services/auth/authService';
import { SectionRosterSummary, SectionRosterStudentItem, StudentEnrollmentRecord } from '../../types/enrollment';
import { StudentTransferModal } from './StudentTransferModal';
import { EnrollmentHistoryTimelineModal } from './EnrollmentHistoryTimelineModal';

interface ClassSectionRostersViewProps {
  onOpenEnrollWizard: (sectionId?: string) => void;
}

export const ClassSectionRostersView: React.FC<ClassSectionRostersViewProps> = ({
  onOpenEnrollWizard,
}) => {
  const session = authService.getSession();
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);
  const classes = useMemo(() => classSectionService.getClasses(session), [session]);
  const sections = useMemo(() => classSectionService.getSections(session), [session]);

  const [selectedYearId, setSelectedYearId] = useState<string>(currentYear?.id || 'ay_2026_2027');
  const [selectedCampusId, setSelectedCampusId] = useState<string>(session?.campusId || 'campus_tgg_main');
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || 'cls_g10');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec_10a');
  const [search, setSearch] = useState('');

  // Modals state
  const [transferRecord, setTransferRecord] = useState<StudentEnrollmentRecord | null>(null);
  const [historyStudentId, setHistoryStudentId] = useState<string | null>(null);

  // Sections matching class
  const classSections = useMemo(() => {
    return sections.filter((s) => s.classId === selectedClassId && (!selectedCampusId || s.campusId === selectedCampusId));
  }, [sections, selectedClassId, selectedCampusId]);

  // Load roster
  const roster: SectionRosterSummary | null = useMemo(() => {
    return studentEnrollmentService.getRoster(
      selectedYearId,
      selectedCampusId,
      selectedClassId,
      selectedSectionId,
      session
    );
  }, [selectedYearId, selectedCampusId, selectedClassId, selectedSectionId, session]);

  // Filtered roster students
  const filteredStudents = useMemo(() => {
    if (!roster) return [];
    if (!search.trim()) return roster.students;
    const q = search.toLowerCase().trim();
    return roster.students.filter(
      (s) =>
        s.studentName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q)
    );
  }, [roster, search]);

  const handlePrintRoster = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (!roster) return;
    const headers = ['Roll Number', 'Student Name', 'Admission Number', 'Gender', 'Status', 'Guardian Name', 'Guardian Phone', 'House'];
    const rows = roster.students.map((s) => [
      s.rollNumber,
      `"${s.studentName}"`,
      s.admissionNumber,
      s.gender || 'N/A',
      s.enrollmentStatus,
      `"${s.guardianName}"`,
      s.guardianPhone,
      s.house || 'N/A',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Roster_${roster.className}_${roster.sectionName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Filter Bar */}
      <Card className="p-4 bg-white border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Academic Session</label>
            <Select
              value={selectedYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              options={academicYears.map((ay) => ({
                value: ay.id,
                label: ay.name,
              }))}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Campus</label>
            <Select
              value={selectedCampusId}
              onChange={(e) => setSelectedCampusId(e.target.value)}
              options={[
                { value: 'campus_tgg_main', label: 'Main Campus' },
                { value: 'campus_tgg_junior', label: 'North Valley Junior Campus' },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Class / Grade</label>
            <Select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                const matching = sections.find((s) => s.classId === e.target.value);
                if (matching) setSelectedSectionId(matching.id);
              }}
              options={classes.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Section Cohort</label>
            <Select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              options={classSections.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.enrolledCount}/${s.capacity})`,
              }))}
            />
          </div>
        </div>
      </Card>

      {/* Roster Header Card */}
      {roster && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs font-mono">
                  {roster.sectionCode || 'SEC'}
                </span>
                <h2 className="text-xl font-black text-slate-900">
                  {roster.className} — {roster.sectionName}
                </h2>
                <Badge
                  variant={
                    roster.capacityStatus === 'over_capacity'
                      ? 'rose'
                      : roster.capacityStatus === 'full'
                      ? 'amber'
                      : 'emerald'
                  }
                  size="sm"
                >
                  {roster.capacityStatus === 'over_capacity'
                    ? 'Over Capacity'
                    : roster.capacityStatus === 'full'
                    ? 'Full'
                    : `${roster.availableCapacity} Seats Available`}
                </Badge>
              </div>

              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Faculty Lead:</span> {roster.primaryTeacherName || 'Not Assigned'} •{' '}
                <span className="font-semibold text-slate-800">Assistant:</span> {roster.assistantTeacherName || 'None'} •{' '}
                <span className="font-semibold text-slate-800">Room:</span> {roster.roomNumber || 'B-204'} •{' '}
                <span className="font-semibold text-slate-800">Campus:</span> {roster.campusName}
              </p>
            </div>

            {/* Capacity Gauge & Quick Actions */}
            <div className="flex items-center gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 px-5 text-right">
                <p className="text-[10px] text-slate-500 uppercase font-black tracking-wider">
                  Capacity Utilization
                </p>
                <div className="flex items-baseline gap-1.5 justify-end">
                  <span className="text-2xl font-black text-slate-900 font-mono">
                    {roster.enrolledCount}
                  </span>
                  <span className="text-xs text-slate-400 font-mono font-bold">/ {roster.capacity}</span>
                </div>
                <div className="w-28 bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full ${
                      roster.enrolledCount >= roster.capacity ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, (roster.enrolledCount / roster.capacity) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCSV}
                  leftIcon={<Download className="w-4 h-4" />}
                >
                  Export CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrintRoster}
                  leftIcon={<Printer className="w-4 h-4" />}
                >
                  Print Manifest
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenEnrollWizard(selectedSectionId)}
                  leftIcon={<UserPlus className="w-4 h-4" />}
                >
                  Add Student
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Roster Manifest Table */}
      <Card className="overflow-hidden border-slate-200 bg-white">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="w-80">
            <Input
              placeholder="Search student, roll number, guardian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="w-3.5 h-3.5 text-slate-400" />}
            />
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Showing {filteredStudents.length} of {roster?.enrolledCount || 0} students
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px]">
                <th className="py-3 px-4 w-20">Roll #</th>
                <th className="py-3 px-4">Student Profile</th>
                <th className="py-3 px-4">Admission #</th>
                <th className="py-3 px-4">Gender</th>
                <th className="py-3 px-4">House</th>
                <th className="py-3 px-4">Primary Guardian</th>
                <th className="py-3 px-4">Attendance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((st) => (
                  <tr key={st.enrollmentId} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 font-mono font-black text-slate-900 bg-slate-50/60">
                      {st.rollNumber}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={st.studentAvatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                          alt={st.studentName}
                          className="w-9 h-9 rounded-xl object-cover border border-slate-200"
                        />
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{st.studentName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">Enrolled: {st.enrollmentDate}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono text-slate-700">{st.admissionNumber}</td>
                    <td className="py-3 px-4 text-slate-600">{st.gender || '—'}</td>

                    <td className="py-3 px-4">
                      <Badge variant="neutral" size="xs">
                        {st.house || 'Emerald Falcon'}
                      </Badge>
                    </td>

                    <td className="py-3 px-4">
                      <div>
                        <p className="font-semibold text-slate-800">{st.guardianName}</p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono mt-0.5">
                          <span className="flex items-center gap-1">
                            <Phone className="w-2.5 h-2.5" />
                            {st.guardianPhone}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-emerald-600">{st.attendanceRate}%</span>
                    </td>

                    <td className="py-3 px-4">
                      <Badge
                        variant={st.enrollmentStatus === 'active' ? 'emerald' : 'amber'}
                        size="xs"
                      >
                        {st.enrollmentStatus.toUpperCase()}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setHistoryStudentId(st.studentId)}
                          title="View Historical Academic Timeline"
                        >
                          <History className="w-3.5 h-3.5 text-slate-500" />
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            const rec = studentEnrollmentService.getEnrollmentById(st.enrollmentId);
                            if (rec) setTransferRecord(rec);
                          }}
                          title="Transfer or Reassign Student"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5 text-purple-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400 text-xs">
                    No students currently placed in this section roster.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Transfer Modal */}
      {transferRecord && (
        <StudentTransferModal
          isOpen={!!transferRecord}
          onClose={() => setTransferRecord(null)}
          onSuccess={() => setTransferRecord(null)}
          enrollment={transferRecord}
        />
      )}

      {/* History Timeline Modal */}
      {historyStudentId && (
        <EnrollmentHistoryTimelineModal
          isOpen={!!historyStudentId}
          onClose={() => setHistoryStudentId(null)}
          studentId={historyStudentId}
        />
      )}
    </div>
  );
};

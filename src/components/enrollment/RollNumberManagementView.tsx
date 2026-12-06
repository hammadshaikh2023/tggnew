import React, { useState, useMemo, useEffect } from 'react';
import {
  Hash,
  Sparkles,
  ArrowUpDown,
  CheckCircle2,
  AlertTriangle,
  History,
  RotateCcw,
  Edit2,
  Check,
  X,
  Search,
  Filter,
  Users,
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
import { StudentEnrollmentRecord, RollNumberHistory } from '../../types/enrollment';

export const RollNumberManagementView: React.FC = () => {
  const session = authService.getSession();
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);
  const classes = useMemo(() => classSectionService.getClasses(session), [session]);
  const sections = useMemo(() => classSectionService.getSections(session), [session]);

  const [selectedYearId, setSelectedYearId] = useState<string>(currentYear?.id || 'ay_2026_2027');
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || 'cls_g10');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec_10a');

  // Sequencing configuration state
  const [prefix, setPrefix] = useState('10A-');
  const [startingNum, setStartingNum] = useState<number>(1);
  const [zeroPadding, setZeroPadding] = useState<number>(2);
  const [sortBy, setSortBy] = useState<'admission_number' | 'alphabetical' | 'current_roll'>('alphabetical');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Inline editing state
  const [editingEnrollmentId, setEditingEnrollmentId] = useState<string | null>(null);
  const [inlineRollVal, setInlineRollVal] = useState('');
  const [inlineReason, setInlineReason] = useState('');

  // History modal
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [histories, setHistories] = useState<RollNumberHistory[]>([]);

  // Feedback messages
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Available sections for chosen class
  const classSections = useMemo(() => {
    return sections.filter((s) => s.classId === selectedClassId);
  }, [sections, selectedClassId]);

  // Active section object
  const activeSection = useMemo(() => {
    return sections.find((s) => s.id === selectedSectionId) || classSections[0] || null;
  }, [sections, selectedSectionId, classSections]);

  // Update default prefix when section changes
  useEffect(() => {
    if (activeSection) {
      const code = activeSection.code || activeSection.name.split(' ')[0];
      setPrefix(`${code}-`);
    }
  }, [activeSection]);

  // Enrollments in this section
  const sectionEnrollments = useMemo(() => {
    const res = studentEnrollmentService.getEnrollments({
      academicYearId: selectedYearId,
      sectionId: selectedSectionId,
      status: 'active',
      pageSize: 100,
    }, session);
    return res.enrollments;
  }, [selectedYearId, selectedSectionId, refreshTrigger, session]);

  // Load roll histories
  useEffect(() => {
    const h = studentEnrollmentService.getRollNumberHistories({
      sectionId: selectedSectionId,
      academicYearId: selectedYearId,
    }, session);
    setHistories(h);
  }, [selectedSectionId, selectedYearId, refreshTrigger, session]);

  const handleAutoAssign = () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = studentEnrollmentService.autoAssignRollNumbers(
        {
          academicYearId: selectedYearId,
          campusId: activeSection?.campusId || 'campus_tgg_main',
          classId: selectedClassId,
          sectionId: selectedSectionId,
          mode: 'custom_prefix',
          prefix,
          startingNumber: startingNum,
          zeroPadding,
          sortBy,
          sortDirection,
        },
        session
      );

      setSuccessMsg(`Successfully generated and assigned ${res.updatedCount} roll numbers!`);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to auto-assign roll numbers.');
    }
  };

  const handleInlineSave = (enrollmentId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      studentEnrollmentService.updateSingleRollNumber(
        enrollmentId,
        inlineRollVal,
        inlineReason || 'Manual adjustment via Roll Number Management',
        session
      );
      setEditingEnrollmentId(null);
      setInlineRollVal('');
      setInlineReason('');
      setSuccessMsg('Roll number updated successfully.');
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: any) {
      setErrorMsg(err.message || 'Roll number collision or invalid input.');
    }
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
                label: `${s.name} (${s.enrolledCount} enrolled)`,
              }))}
            />
          </div>

          <div className="flex items-end gap-2 pt-5">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setShowHistoryModal(true)}
              leftIcon={<History className="w-4 h-4 text-slate-500" />}
            >
              Audit Trail ({histories.length})
            </Button>
          </div>
        </div>
      </Card>

      {/* Notifications */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-rose-700 hover:text-rose-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Auto-Sequencing Panel */}
      <Card className="p-5 bg-gradient-to-br from-slate-900 to-slate-800 text-white border-none shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-700/80 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Automated Batch Roll Number Sequencer</h3>
              <p className="text-xs text-slate-300">
                Generate formatted, collision-free roll numbers for {activeSection?.name || 'Section'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleAutoAssign}
              disabled={sectionEnrollments.length === 0}
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Generate & Apply Sequence
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-slate-200">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Prefix String</label>
            <Input
              placeholder="e.g. 10A-"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              className="bg-slate-800 border-slate-700 text-white placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Starting Number</label>
            <Input
              type="number"
              min="1"
              value={startingNum}
              onChange={(e) => setStartingNum(parseInt(e.target.value) || 1)}
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Zero Padding</label>
            <Select
              value={String(zeroPadding)}
              onChange={(e) => setZeroPadding(parseInt(e.target.value) || 2)}
              options={[
                { value: '1', label: '1 (1, 2, 3...)' },
                { value: '2', label: '2 (01, 02, 03...)' },
                { value: '3', label: '3 (001, 002, 003...)' },
              ]}
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Sorting Order</label>
            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              options={[
                { value: 'alphabetical', label: 'Alphabetical (A to Z)' },
                { value: 'admission_number', label: 'Admission Number' },
                { value: 'current_roll', label: 'Current Roll Sequence' },
              ]}
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Direction</label>
            <Select
              value={sortDirection}
              onChange={(e) => setSortDirection(e.target.value as any)}
              options={[
                { value: 'asc', label: 'Ascending (1 → N)' },
                { value: 'desc', label: 'Descending (N → 1)' },
              ]}
              className="bg-slate-800 border-slate-700 text-white"
            />
          </div>
        </div>
      </Card>

      {/* Roster Table with Inline Roll Number Editor */}
      <Card className="overflow-hidden border-slate-200 bg-white">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">
              {activeSection?.name || 'Section'} Roll Roster ({sectionEnrollments.length} active students)
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px]">
                <th className="py-3 px-4 w-28">Current Roll #</th>
                <th className="py-3 px-4">Student Name & Photo</th>
                <th className="py-3 px-4">Admission Number</th>
                <th className="py-3 px-4">Gender</th>
                <th className="py-3 px-4">House</th>
                <th className="py-3 px-4 text-right">Quick Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sectionEnrollments.length > 0 ? (
                sectionEnrollments.map((enr) => {
                  const isEditing = editingEnrollmentId === enr.id;
                  return (
                    <tr key={enr.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        {isEditing ? (
                          <Input
                            value={inlineRollVal}
                            onChange={(e) => setInlineRollVal(e.target.value)}
                            placeholder="New roll"
                            className="h-8 text-xs font-mono font-bold w-24"
                            autoFocus
                          />
                        ) : (
                          <span className="font-mono font-black text-slate-900 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200">
                            {enr.rollNumber || '—'}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={enr.studentAvatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                            alt={enr.studentName}
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{enr.studentName}</p>
                            <p className="text-[10px] text-slate-400 font-mono">ID: {enr.studentId}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-700">{enr.admissionNumber}</td>
                      <td className="py-3 px-4 text-slate-600">{enr.gender || '—'}</td>
                      <td className="py-3 px-4">
                        <Badge variant="neutral" size="xs">
                          {enr.house || 'Emerald Falcon'}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 text-right">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="primary"
                              size="xs"
                              onClick={() => handleInlineSave(enr.id)}
                              leftIcon={<Check className="w-3.5 h-3.5" />}
                            >
                              Save
                            </Button>
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => setEditingEnrollmentId(null)}
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setEditingEnrollmentId(enr.id);
                              setInlineRollVal(enr.rollNumber);
                              setInlineReason('');
                            }}
                            leftIcon={<Edit2 className="w-3 h-3 text-slate-500" />}
                          >
                            Edit
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                    No active students enrolled in this section. Enroll students to assign roll numbers.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Roll Number Audit History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <History className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold">Roll Number Modification Audit Trail</h3>
                  <p className="text-xs text-slate-400">Complete historical changelog of all roll allocations</p>
                </div>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-96 overflow-y-auto divide-y divide-slate-100">
              {histories.length > 0 ? (
                histories.map((h) => (
                  <div key={h.id} className="py-3 flex items-start justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{h.studentName}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {h.className} • {h.sectionName} (Adm: {h.admissionNumber})
                      </p>
                      <p className="text-[11px] text-slate-600 mt-1 italic">
                        Reason: {h.reason || 'Manual override'}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="flex items-center gap-1.5 justify-end font-mono font-bold">
                        <span className="line-through text-slate-400">{h.oldRollNumber}</span>
                        <span className="text-emerald-600">→ {h.newRollNumber}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        By {h.changedByUserName} • {new Date(h.changedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No historical roll number changes logged for this section.
                </div>
              )}
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowHistoryModal(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

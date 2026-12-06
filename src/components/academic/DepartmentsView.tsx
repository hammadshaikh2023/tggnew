import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Plus,
  Search,
  Edit2,
  Archive,
  UserCheck,
  Users,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { UserSession } from '../../types/auth';
import { Department } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { subjectService } from '../../services/academic/subjectService';
import { useToast } from '../ui/Toast';

interface DepartmentsViewProps {
  session: UserSession;
  onNavigateToSubjects?: (deptId: string) => void;
}

export const DepartmentsView: React.FC<DepartmentsViewProps> = ({
  session,
  onNavigateToSubjects,
}) => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCampus, setSelectedCampus] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [assigningHeadDept, setAssigningHeadDept] = useState<Department | null>(null);
  const [inspectingDept, setInspectingDept] = useState<Department | null>(null);

  const { toast } = useToast();
  const [confirmDeactivateDept, setConfirmDeactivateDept] = useState<Department | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Forms
  const [deptForm, setDeptForm] = useState<Partial<Department>>({
    name: '',
    code: '',
    description: '',
    campusId: 'campus_tgg_main',
    headOfDepartmentId: '',
    status: 'Active',
  });

  const [selectedHeadId, setSelectedHeadId] = useState<string>('');

  const loadData = () => {
    setDepartments(teacherService.getDepartments());
    setTeachers(teacherService.getAllTeachers());
    setSubjects(subjectService.getSubjects());
  };

  useEffect(() => {
    loadData();
    const unsubTeacher = teacherService.subscribe(() => loadData());
    const unsubSub = subjectService.subscribe(() => loadData());
    return () => {
      unsubTeacher();
      unsubSub();
    };
  }, []);

  const handleOpenCreate = () => {
    setError(null);
    setDeptForm({
      name: '',
      code: '',
      description: '',
      campusId: selectedCampus !== 'all' ? selectedCampus : 'campus_tgg_main',
      headOfDepartmentId: '',
      status: 'Active',
    });
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (dept: Department) => {
    setError(null);
    setEditingDept(dept);
    setDeptForm({
      name: dept.name,
      code: dept.code,
      description: dept.description,
      campusId: dept.campusId,
      headOfDepartmentId: dept.headOfDepartmentId || '',
      status: dept.status,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingDept) {
        teacherService.updateDepartment(
          editingDept.id,
          {
            ...deptForm,
            campusName: deptForm.campusId === 'campus_tgg_main' ? 'Main Campus' : 'Junior Campus',
          },
          session
        );
        setSuccessMessage(`Department "${deptForm.name}" updated successfully.`);
        setEditingDept(null);
      } else {
        teacherService.createDepartment(
          {
            ...deptForm,
            campusName: deptForm.campusId === 'campus_tgg_main' ? 'Main Campus' : 'Junior Campus',
          },
          session
        );
        setSuccessMessage(`Department "${deptForm.name}" created successfully.`);
        setIsCreateModalOpen(false);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    }
  };

  const handleOpenAssignHead = (dept: Department) => {
    setError(null);
    setAssigningHeadDept(dept);
    setSelectedHeadId(dept.headOfDepartmentId || '');
  };

  const handleSaveHeadAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningHeadDept) return;
    try {
      teacherService.assignHeadOfDepartment(
        assigningHeadDept.id,
        selectedHeadId || null,
        session
      );
      setSuccessMessage(`Head of Department for "${assigningHeadDept.name}" updated.`);
      setAssigningHeadDept(null);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to assign head of department.');
    }
  };

  const handleArchive = (dept: Department) => {
    setConfirmDeactivateDept(dept);
  };

  const handleConfirmDeactivate = () => {
    if (!confirmDeactivateDept) return;
    try {
      teacherService.archiveDepartment(confirmDeactivateDept.id, session);
      setSuccessMessage(`Department "${confirmDeactivateDept.name}" deactivated.`);
      toast.success('Department Deactivated', `"${confirmDeactivateDept.name}" deactivated.`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      toast.error('Action Failed', err.message || 'Could not deactivate department.');
    } finally {
      setConfirmDeactivateDept(null);
    }
  };

  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      const matchesCampus = selectedCampus === 'all' || d.campusId === selectedCampus || !d.campusId;
      const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
      const matchesSearch =
        d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (d.headOfDepartmentName && d.headOfDepartmentName.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesCampus && matchesStatus && matchesSearch;
    });
  }, [departments, selectedCampus, statusFilter, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            {successMessage}
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-800 text-xs font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Header & Main Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-600" />
            Academic Departments & Faculty Leadership
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Subject domain governance, curriculum oversight, and department head designations.
          </p>
        </div>

        <Button onClick={handleOpenCreate} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
          <Plus className="w-4 h-4 mr-1.5" />
          Add Department
        </Button>
      </div>

      {/* Filters Bar */}
      <Card className="bg-white border-slate-200 shadow-xs">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search departments by name, code, or department head..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 bg-slate-50 border-slate-200"
              />
            </div>
            <div className="md:col-span-3">
              <Select
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="bg-slate-50 border-slate-200"
              >
                <option value="all">All Campuses</option>
                <option value="campus_tgg_main">Main Campus</option>
                <option value="campus_tgg_junior">Junior Campus</option>
              </Select>
            </div>
            <div className="md:col-span-3">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="Active">Active Departments</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Departments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDepartments.map((dept) => {
          const deptSubjects = subjects.filter((s) => s.departmentId === dept.id && s.status !== 'archived');
          const deptTeachers = teachers.filter((t) => t.departmentId === dept.id && t.employmentStatus === 'Active');

          return (
            <Card
              key={dept.id}
              className={`border transition-all duration-200 shadow-2xs hover:shadow-md ${
                dept.status === 'Inactive' ? 'opacity-70 bg-slate-50 border-slate-300' : 'bg-white border-slate-200'
              }`}
            >
              <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-sm shadow-2xs border border-emerald-200">
                    {dept.code}
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      {dept.name}
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500 mt-0.5">
                      {dept.campusName || 'Main Campus'}
                    </CardDescription>
                  </div>
                </div>
                <Badge variant={dept.status === 'Active' ? 'success' : 'neutral'}>
                  {dept.status.toUpperCase()}
                </Badge>
              </CardHeader>

              <CardContent className="pt-4 pb-4 space-y-4">
                <p className="text-xs text-slate-600 line-clamp-2 min-h-[32px] leading-relaxed">
                  {dept.description || 'Subject domain leadership and curriculum coordination.'}
                </p>

                {/* Head of Department Box */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <span className="text-slate-400 font-medium flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Head of Department:
                    </span>
                    <span className="font-bold text-slate-900 block">
                      {dept.headOfDepartmentName || 'Position Vacant'}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenAssignHead(dept)}
                    className="h-7 px-2 text-xs font-semibold"
                  >
                    Assign
                  </Button>
                </div>

                {/* Metric Summary */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-slate-400 font-medium flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Active Teachers
                    </div>
                    <div className="text-base font-black text-slate-800 mt-0.5">
                      {deptTeachers.length}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-slate-400 font-medium flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                      Subjects Offered
                    </div>
                    <div className="text-base font-black text-slate-800 mt-0.5">
                      {deptSubjects.length}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setInspectingDept(dept)}
                    className="h-8 px-2.5 text-xs text-emerald-700 hover:bg-emerald-50 font-semibold"
                  >
                    View Faculty ({deptTeachers.length})
                  </Button>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenEdit(dept)}
                      className="h-8 px-2.5 text-xs font-semibold"
                    >
                      <Edit2 className="w-3.5 h-3.5 mr-1" />
                      Edit
                    </Button>
                    {dept.status === 'Active' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleArchive(dept)}
                        className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50"
                        title="Deactivate Department"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredDepartments.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Departments Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            Try adjusting your search criteria or click "Add Department" to create one.
          </p>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: CREATE / EDIT DEPARTMENT */}
      {/* ============================================================ */}
      {(isCreateModalOpen || editingDept) && (
        <Modal
          isOpen={true}
          onClose={() => {
            setIsCreateModalOpen(false);
            setEditingDept(null);
          }}
          title={editingDept ? `Edit Department: ${editingDept.name}` : 'Add Academic Department'}
        >
          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Department Name *
              </label>
              <Input
                required
                placeholder="e.g. Science & STEM, Humanities & Languages"
                value={deptForm.name}
                onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Code * (Unique)
                </label>
                <Input
                  required
                  placeholder="e.g. STEM, MATH, HUM"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Campus *
                </label>
                <Select
                  value={deptForm.campusId}
                  onChange={(e) => setDeptForm({ ...deptForm, campusId: e.target.value })}
                >
                  <option value="campus_tgg_main">Main Campus</option>
                  <option value="campus_tgg_junior">Junior Campus</option>
                </Select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Head of Department (Faculty Lead)
              </label>
              <Select
                value={deptForm.headOfDepartmentId || ''}
                onChange={(e) => {
                  const teacher = teachers.find((t) => t.id === e.target.value);
                  setDeptForm({
                    ...deptForm,
                    headOfDepartmentId: e.target.value,
                    headOfDepartmentName: teacher?.fullName || undefined,
                  });
                }}
              >
                <option value="">-- No Head Assigned --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.designationName || 'Teacher'})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Description / Curriculum Mandate
              </label>
              <textarea
                rows={3}
                placeholder="Overview of subject domain, faculty qualifications, pedagogical goals..."
                value={deptForm.description}
                onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setEditingDept(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                {editingDept ? 'Save Changes' : 'Create Department'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL: ASSIGN HEAD OF DEPARTMENT */}
      {/* ============================================================ */}
      {assigningHeadDept && (
        <Modal
          isOpen={true}
          onClose={() => setAssigningHeadDept(null)}
          title={`Assign Head of Department: ${assigningHeadDept.name}`}
        >
          <form onSubmit={handleSaveHeadAssignment} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Select Lead Faculty Member
              </label>
              <Select
                value={selectedHeadId}
                onChange={(e) => setSelectedHeadId(e.target.value)}
                className="bg-white border-slate-200"
              >
                <option value="">-- Remove Current Head (Vacant) --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} — {t.departmentName || 'General Faculty'} ({t.qualification || 'B.Ed.'})
                  </option>
                ))}
              </Select>
            </div>

            <p className="text-xs text-slate-500">
              The assigned Head of Department will have administrative oversight over curriculum pacing, teacher lesson plans, and subject mark validations for this department.
            </p>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => setAssigningHeadDept(null)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                Confirm Assignment
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* DRAWER / MODAL: DEPARTMENT INSPECTION */}
      {/* ============================================================ */}
      {inspectingDept && (
        <Modal
          isOpen={true}
          onClose={() => setInspectingDept(null)}
          title={`Department Roster: ${inspectingDept.name}`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Head of Department:</span>
                <span className="font-bold text-emerald-800">{inspectingDept.headOfDepartmentName || 'Position Vacant'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Campus:</span>
                <span className="font-bold text-slate-900">{inspectingDept.campusName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Department Code:</span>
                <span className="font-bold text-slate-900 font-mono">{inspectingDept.code}</span>
              </div>
            </div>

            {/* Faculty Members List */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Faculty Members Assigned ({teachers.filter((t) => t.departmentId === inspectingDept.id).length})
              </h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {teachers
                  .filter((t) => t.departmentId === inspectingDept.id)
                  .map((t) => (
                    <div key={t.id} className="p-3 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{t.fullName}</div>
                        <div className="text-slate-500 mt-0.5">{t.designationName || 'Teacher'} • {t.qualification}</div>
                      </div>
                      <Badge variant="success">Active</Badge>
                    </div>
                  ))}
                {teachers.filter((t) => t.departmentId === inspectingDept.id).length === 0 && (
                  <div className="text-center py-6 text-xs text-slate-400">
                    No faculty members currently assigned to this department.
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-200">
              <Button variant="outline" onClick={() => setInspectingDept(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {confirmDeactivateDept && (
        <Modal
          isOpen={Boolean(confirmDeactivateDept)}
          onClose={() => setConfirmDeactivateDept(null)}
          title="Deactivate Department"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Deactivate department <strong className="text-slate-900">&quot;{confirmDeactivateDept.name}&quot;</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDeactivateDept(null)}>
                Cancel
              </Button>
              <Button type="button" variant="danger" size="sm" onClick={handleConfirmDeactivate}>
                Confirm Deactivate
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

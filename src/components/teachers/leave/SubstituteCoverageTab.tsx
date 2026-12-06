import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  Search,
  CheckCircle,
  Clock,
  UserCheck,
  Calendar,
  AlertCircle,
  Building2,
  Users,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherLeaveService } from '../../../services/teachers/teacherLeaveService';
import { teacherService } from '../../../services/teachers/teacherService';
import { SubstituteCoverageAlert } from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface SubstituteCoverageTabProps {
  session: UserSession | null;
  selectedCampus: string;
}

export const SubstituteCoverageTab: React.FC<SubstituteCoverageTabProps> = ({
  session,
  selectedCampus,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedAlert, setSelectedAlert] = useState<SubstituteCoverageAlert | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');
  const [substituteTeacherId, setSubstituteTeacherId] = useState<string>('');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const allTeachers = useMemo(() => teacherService.getTeachers({ page: 1, pageSize: 200 }).teachers, []);

  const alerts = useMemo(() => {
    return teacherLeaveService.getSubstituteAlerts(selectedCampus, statusFilter);
  }, [selectedCampus, statusFilter]);

  const handleOpenAssign = (alert: SubstituteCoverageAlert, periodId: string) => {
    setSelectedAlert(alert);
    setSelectedPeriodId(periodId);
    setSubstituteTeacherId('');
    setIsAssignModalOpen(true);
  };

  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlert || !selectedPeriodId || !substituteTeacherId) {
      setFeedback({ text: 'Please select a substitute faculty instructor.', type: 'error' });
      return;
    }

    const subTeacher = allTeachers.find((t) => t.id === substituteTeacherId);
    if (!subTeacher) return;

    try {
      setFeedback(null);
      teacherLeaveService.assignSubstitute(
        selectedAlert.id,
        selectedPeriodId,
        subTeacher.id,
        subTeacher.fullName,
        session
      );

      setIsAssignModalOpen(false);
      setSelectedAlert(null);
      setFeedback({ text: `Assigned ${subTeacher.fullName} as substitute instructor.`, type: 'success' });
    } catch (err: any) {
      setFeedback({ text: err.message || 'Error allocating substitute teacher.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Substitute Staffing & Class Coverage Center</h3>
          <p className="text-slate-500 text-xs mt-0.5">
            Manage instructional coverage alerts automatically triggered when faculty leave applications are authorized.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
          >
            <option value="all">All Coverage Statuses</option>
            <option value="Unassigned">Unassigned (Action Required)</option>
            <option value="Partially Covered">Partially Covered</option>
            <option value="Fully Covered">Fully Covered</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center gap-2.5 font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Alerts Cards */}
      {alerts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
          <ShieldAlert className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-xs font-semibold">No active substitute coverage alerts for selected campus.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {alert.teacherName} — {alert.departmentName}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Scheduled Absence Date: <strong className="text-slate-800">{alert.date} ({alert.dayOfWeek})</strong>
                    </p>
                  </div>
                </div>

                <Badge
                  variant={
                    alert.status === 'Fully Covered'
                      ? 'emerald'
                      : alert.status === 'Partially Covered'
                      ? 'amber'
                      : 'rose'
                  }
                  size="md"
                >
                  {alert.status.toUpperCase()}
                </Badge>
              </div>

              {/* Impacted Timetable Classes Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Period</th>
                      <th className="py-2.5 px-3">Class & Section</th>
                      <th className="py-2.5 px-3">Subject & Room</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3">Assigned Substitute</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {alert.impactedClasses.map((cls) => (
                      <tr key={cls.timetablePeriodId} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                          {cls.periodName} ({cls.startTime} - {cls.endTime})
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {cls.classSectionName}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {cls.subjectName} • <span className="font-mono">{cls.roomNumber}</span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <Badge
                            variant={cls.status === 'Assigned' ? 'emerald' : 'rose'}
                            size="sm"
                          >
                            {cls.status.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3">
                          {cls.assignedSubstituteTeacherName ? (
                            <span className="font-bold text-emerald-800">
                              {cls.assignedSubstituteTeacherName}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">Unassigned</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <Button
                            variant={cls.status === 'Assigned' ? 'outline' : 'primary'}
                            size="sm"
                            onClick={() => handleOpenAssign(alert, cls.timetablePeriodId)}
                          >
                            {cls.status === 'Assigned' ? 'Reassign' : 'Allocate Substitute'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assign Modal */}
      {selectedAlert && (
        <Modal
          isOpen={isAssignModalOpen}
          onClose={() => setIsAssignModalOpen(false)}
          title={`Allocate Substitute Instructor`}
        >
          <form onSubmit={handleSaveAssignment} className="space-y-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <p>Primary Faculty on Leave: <strong>{selectedAlert.teacherName}</strong></p>
              <p>Date: <strong>{selectedAlert.date} ({selectedAlert.dayOfWeek})</strong></p>
              <p>Department: <strong>{selectedAlert.departmentName}</strong></p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Select Available Substitute Faculty <span className="text-rose-500">*</span>
              </label>
              <select
                value={substituteTeacherId}
                onChange={(e) => setSubstituteTeacherId(e.target.value)}
                className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
                required
              >
                <option value="">Select Faculty Substitute...</option>
                {allTeachers
                  .filter((t) => t.id !== selectedAlert.teacherId && t.employmentStatus === 'Active')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.departmentName} - {t.designationName})
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" type="button" onClick={() => setIsAssignModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Confirm Allocation
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  Clock,
  Calendar,
  Building,
  CheckCircle2,
  AlertTriangle,
  Send,
  Sliders,
  Printer,
  Download,
  ShieldCheck,
  UserCheck,
  X,
  FileText,
  User,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { teacherTimetableService } from '../../../services/timetable/teacherTimetableService';
import {
  Weekday,
  TeacherAvailabilityRequest,
  TeacherAvailabilityPreference,
} from '../../../types/timetable';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface TeacherTimetableViewProps {
  session: UserSession | null;
}

export const TeacherTimetableView: React.FC<TeacherTimetableViewProps> = ({ session }) => {
  const teacher = teacherPortalService.getTeacherForSession(session);
  const teacherId = teacher?.id || 'tch_001';
  const campusId = session?.campusId || 'campus_main';
  const academicYearId = 'ay_2026_2027';

  const [activeTab, setActiveTab] = useState<'schedule' | 'requests' | 'substitute_duties'>('schedule');
  const [isRequestModalOpen, setIsRequestModalOpen] = useState<boolean>(false);

  // Request form state
  const [reqDay, setReqDay] = useState<Weekday>('monday');
  const [reqPeriodId, setReqPeriodId] = useState<string>('p1');
  const [reqPref, setReqPref] = useState<TeacherAvailabilityPreference>('unavailable');
  const [reqReasonType, setReqReasonType] = useState<
    'medical' | 'caregiving' | 'continuing_education' | 'administrative' | 'transport' | 'other'
  >('medical');
  const [reqDetails, setReqDetails] = useState<string>('');
  const [reqSuccess, setReqSuccess] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Canonical Schedule from TeacherTimetableService
  const scheduleData = teacherTimetableService.getTeacherScheduleMatrix(
    teacherId,
    campusId,
    academicYearId
  );

  // Workload Metrics
  const workload = teacherTimetableService.getTeacherWorkload(teacherId, campusId, academicYearId);

  // Availability Profile
  const profile = teacherTimetableService.getProfileByTeacherId(teacherId, campusId, academicYearId);

  // Teacher's Submitted Requests
  const myRequests = teacherTimetableService
    .getRequests({ campusId })
    .filter((r) => r.teacherId === teacherId);

  // Teacher's Assigned Substitute Duties
  const mySubstitutions = teacherTimetableService
    .getSubstituteCoverageRecords(campusId, academicYearId)
    .filter((r) => r.assignedSubstituteTeacherId === teacherId);

  const weekdaysList: { key: Weekday; label: string }[] = [
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
  ];

  const handlePrint = () => {
    window.print();
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !teacher) return;

    teacherTimetableService.submitAvailabilityRequest(
      {
        teacherId,
        dayOfWeek: reqDay,
        periodId: reqPeriodId,
        periodName: reqPeriodId.toUpperCase(),
        requestedPreference: reqPref,
        reasonType: reqReasonType,
        reasonDetails: reqDetails,
        effectiveFrom: '2026-09-01',
        effectiveUntil: '2027-06-30',
      },
      session
    );

    setReqSuccess(true);
    setTimeout(() => {
      setReqSuccess(false);
      setIsRequestModalOpen(false);
      setReqDetails('');
      setRefreshKey((k) => k + 1);
    }, 1200);
  };

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      {/* Top Header Card */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900">Weekly Faculty Schedule</h2>
            <Badge variant="emerald" size="xs">
              Academic Year 2026-2027
            </Badge>
            {profile?.isPartTime && (
              <Badge variant="amber" size="xs">
                Part-Time Faculty
              </Badge>
            )}
          </div>
          <p className="text-slate-500 text-xs mt-0.5">
            Real-time instructional assignments, prep periods, room allocations, and preference requests.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            leftIcon={<Printer className="w-4 h-4" />}
          >
            Print Timetable
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsRequestModalOpen(true)}
            leftIcon={<Send className="w-4 h-4" />}
          >
            Submit Availability Request
          </Button>
        </div>
      </div>

      {/* Workload Metric Indicators */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-extrabold text-slate-400 block tracking-wider">
            Teaching Load
          </span>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900">
              {workload.weeklyPeriodsAssigned}
            </span>
            <span className="text-xs text-slate-400 font-semibold">
              / {workload.maxWeeklyLimit} prds/wk
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                workload.utilizationPercentage > 100
                  ? 'bg-rose-600'
                  : workload.utilizationPercentage >= 85
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
              }`}
              style={{ width: `${Math.min(100, workload.utilizationPercentage)}%` }}
            />
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-extrabold text-slate-400 block tracking-wider">
            Capacity Utilization
          </span>
          <div className="mt-1 text-2xl font-black text-emerald-700">
            {workload.utilizationPercentage}%
          </div>
          <span className="text-[10px] text-slate-400 block mt-1">
            Status:{' '}
            <span className="font-bold text-slate-700 capitalize">
              {workload.status.replace('_', ' ')}
            </span>
          </span>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-extrabold text-slate-400 block tracking-wider">
            Free Prep Periods
          </span>
          <div className="mt-1 text-2xl font-black text-slate-900">
            {workload.freePeriodsCount}
          </div>
          <span className="text-[10px] text-emerald-600 font-medium block mt-1">
            Available for office hours & planning
          </span>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-extrabold text-slate-400 block tracking-wider">
            Contracted Days
          </span>
          <div className="mt-1 text-lg font-black text-slate-900">
            {profile?.workingDays.length || 5} Days / Wk
          </div>
          <div className="flex gap-1 mt-1.5 flex-wrap">
            {profile?.workingDays.map((d) => (
              <span
                key={d}
                className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[9px] font-extrabold uppercase"
              >
                {d.substring(0, 3)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('schedule')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'schedule'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Weekly Timetable Matrix
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'requests'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          My Availability Requests ({myRequests.length})
        </button>
        <button
          onClick={() => setActiveTab('substitute_duties')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'substitute_duties'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          Substitute Duties ({mySubstitutions.length})
        </button>
      </div>

      {/* TAB 1: WEEKLY TIMETABLE MATRIX */}
      {activeTab === 'schedule' && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {weekdaysList.map(({ key, label }) => {
            const dayItems = scheduleData.matrix[key] || [];
            const isWorkingDay = profile?.workingDays.includes(key);

            return (
              <div
                key={key}
                className={`bg-white rounded-3xl border overflow-hidden flex flex-col shadow-xs ${
                  isWorkingDay ? 'border-slate-200' : 'border-slate-200 bg-slate-50 opacity-70'
                }`}
              >
                <div className="p-3.5 bg-slate-900 text-white font-bold text-xs flex items-center justify-between">
                  <span>{label}</span>
                  <span className="text-[10px] text-emerald-400 font-mono">
                    {dayItems.filter((i) => i.slot).length} classes
                  </span>
                </div>

                <div className="p-3 space-y-2.5 flex-1 min-h-[350px]">
                  {!isWorkingDay && (
                    <div className="text-center py-16 text-slate-400 text-xs">
                      <span className="font-bold block">Off-Campus Day</span>
                      <span className="text-[10px] text-slate-400">Non-teaching contract</span>
                    </div>
                  )}

                  {isWorkingDay &&
                    dayItems.map((item) => {
                      // Recess / Break
                      if (item.isBreak) {
                        return (
                          <div
                            key={item.periodId}
                            className="py-1.5 px-2 bg-amber-50 border border-amber-200 rounded-xl text-[10px] font-bold text-amber-800 flex items-center justify-between"
                          >
                            <span>{item.breakName}</span>
                            <span className="text-[9px] font-mono text-amber-600">
                              {item.startTime}
                            </span>
                          </div>
                        );
                      }

                      // Active Slot
                      if (item.slot) {
                        const slot = item.slot;
                        return (
                          <div
                            key={item.periodId}
                            className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1.5 text-xs shadow-xs hover:border-emerald-300 transition-all"
                          >
                            <div className="flex justify-between items-center text-[10px] text-emerald-800 font-bold">
                              <span>
                                P{slot.periodOrder} • {slot.startTime} - {slot.endTime}
                              </span>
                              {slot.isLabSession && (
                                <span className="px-1.5 py-0.2 bg-purple-100 text-purple-800 rounded text-[9px]">
                                  Lab
                                </span>
                              )}
                            </div>

                            <h4 className="font-bold text-slate-900 leading-snug">
                              {slot.subjectName}
                            </h4>
                            <p className="text-[11px] text-slate-600 font-semibold">
                              {slot.className} - {slot.sectionName}
                            </p>

                            <div className="pt-1 text-[10px] text-emerald-700 font-mono flex items-center gap-1">
                              <Building className="w-3 h-3" /> Room: {slot.roomName}
                            </div>
                          </div>
                        );
                      }

                      // Preparation / Planning Period
                      return (
                        <div
                          key={item.periodId}
                          className="p-2.5 rounded-2xl border border-dashed border-slate-200 text-[11px] text-slate-400 flex items-center justify-between"
                        >
                          <div>
                            <span className="text-[9px] font-mono block">
                              P{item.periodSequence} • {item.startTime}
                            </span>
                            <span className="text-xs font-semibold text-slate-600">
                              Prep & Office Hours
                            </span>
                          </div>
                          <span className="text-[9px] text-emerald-600 font-bold">Free</span>
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: MY AVAILABILITY REQUESTS */}
      {activeTab === 'requests' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">Submitted Availability Requests</h3>
            <Button
              variant="primary"
              size="xs"
              onClick={() => setIsRequestModalOpen(true)}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              New Request
            </Button>
          </div>

          <div className="space-y-3">
            {myRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 uppercase">
                      {req.dayOfWeek} • {req.periodName}
                    </span>
                    <Badge
                      variant={
                        req.requestedPreference === 'unavailable'
                          ? 'rose'
                          : req.requestedPreference === 'preferred'
                          ? 'emerald'
                          : 'amber'
                      }
                      size="xs"
                    >
                      {req.requestedPreference.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-slate-600 italic">"{req.reasonDetails}"</p>
                  {req.reviewNotes && (
                    <div className="text-[11px] text-emerald-800 font-medium">
                      Admin Notes: {req.reviewNotes}
                    </div>
                  )}
                </div>

                <div>
                  {req.status === 'submitted' ? (
                    <Badge variant="amber" size="sm">
                      Pending Admin Review
                    </Badge>
                  ) : req.status === 'approved' ? (
                    <Badge variant="emerald" size="sm">
                      Approved & Applied
                    </Badge>
                  ) : (
                    <Badge variant="rose" size="sm">
                      Declined
                    </Badge>
                  )}
                </div>
              </div>
            ))}

            {myRequests.length === 0 && (
              <div className="p-8 text-center text-slate-400 italic text-xs">
                You have not submitted any availability adjustment requests.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SUBSTITUTE DUTIES */}
      {activeTab === 'substitute_duties' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4">
          <h3 className="font-bold text-sm text-slate-900">
            Assigned Substitute Instruction Duties
          </h3>
          <p className="text-xs text-slate-500">
            Instructional coverage periods assigned to you for absent faculty colleagues.
          </p>

          <div className="space-y-3">
            {mySubstitutions.map((sub) => (
              <div
                key={sub.id}
                className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-emerald-800">
                    {sub.date} • {sub.periodName} ({sub.startTime} - {sub.endTime})
                  </span>
                  <Badge variant="emerald" size="xs">
                    Assigned Coverage
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Class</span>
                    <span className="font-bold text-slate-900">
                      {sub.className} {sub.sectionName}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Subject</span>
                    <span className="font-bold text-slate-900">{sub.subjectName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Covering For</span>
                    <span className="font-bold text-slate-900">{sub.absentTeacherName}</span>
                  </div>
                </div>

                {sub.notes && (
                  <div className="p-2.5 bg-white rounded-xl border border-emerald-200 text-slate-700">
                    <span className="font-bold text-emerald-800 block text-[10px]">
                      Instruction Notes / Lesson Plan:
                    </span>
                    {sub.notes}
                  </div>
                )}
              </div>
            ))}

            {mySubstitutions.length === 0 && (
              <div className="p-8 text-center text-slate-400 italic text-xs">
                You have no pending substitute instruction duties.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Submit Availability Request Modal */}
      {isRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-xs">Submit Availability Adjustment Request</h3>
              </div>
              <button
                onClick={() => setIsRequestModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="p-5 space-y-4 text-xs">
              {reqSuccess ? (
                <div className="p-6 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-slate-900">Request Submitted Successfully!</h4>
                  <p className="text-slate-500 text-xs">
                    Your request has been routed to the academic timetable coordinator.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Day of Week</label>
                      <select
                        value={reqDay}
                        onChange={(e) => setReqDay(e.target.value as Weekday)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
                      >
                        <option value="monday">Monday</option>
                        <option value="tuesday">Tuesday</option>
                        <option value="wednesday">Wednesday</option>
                        <option value="thursday">Thursday</option>
                        <option value="friday">Friday</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Target Period</label>
                      <select
                        value={reqPeriodId}
                        onChange={(e) => setReqPeriodId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
                      >
                        <option value="p1">Period 1 (08:30 - 09:15)</option>
                        <option value="p2">Period 2 (09:15 - 10:00)</option>
                        <option value="p3">Period 3 (10:15 - 11:00)</option>
                        <option value="p4">Period 4 (11:00 - 11:45)</option>
                        <option value="p5">Period 5 (12:30 - 13:15)</option>
                        <option value="p6">Period 6 (13:15 - 14:00)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">
                        Requested Preference
                      </label>
                      <select
                        value={reqPref}
                        onChange={(e) =>
                          setReqPref(e.target.value as TeacherAvailabilityPreference)
                        }
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
                      >
                        <option value="unavailable">Unavailable (Do Not Schedule)</option>
                        <option value="preferred">Preferred Teaching Time</option>
                        <option value="discouraged">Discouraged (Avoid if Possible)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-800 block">Reason Category</label>
                      <select
                        value={reqReasonType}
                        onChange={(e) => setReqReasonType(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
                      >
                        <option value="medical">Medical / Health</option>
                        <option value="caregiving">Family Caregiving</option>
                        <option value="continuing_education">Academic / Research</option>
                        <option value="administrative">Departmental Duties</option>
                        <option value="transport">Transit / Commute</option>
                        <option value="other">Other Personal</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-800 block">
                      Detailed Justification <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      value={reqDetails}
                      onChange={(e) => setReqDetails(e.target.value)}
                      rows={3}
                      placeholder="Please state the justification for this availability constraint..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => setIsRequestModalOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      type="submit"
                      disabled={!reqDetails.trim()}
                    >
                      Submit for Approval
                    </Button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

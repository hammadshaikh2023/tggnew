import React, { useState, useEffect } from 'react';
import {
  Radio,
  Plus,
  Play,
  Calendar,
  Clock,
  Video,
  Users,
  Search,
  Filter,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Sparkles,
  BookOpen,
  Award,
  Layers,
  FileText,
  Settings,
  X,
  Eye,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  LiveClassroomSession,
  LiveSessionMode,
  LiveSessionStatus,
  MeetingProvider,
} from '../../../types/liveTeaching';
import {
  liveSessionService,
  liveAnalyticsService,
  lmsCourseService,
} from '../../../services/lms';
import { LiveTeachingConsole } from './LiveTeachingConsole';
import { LiveLearningRoom } from './LiveLearningRoom';

interface LiveSessionsTabProps {
  currentUser: UserSession;
}

export const LiveSessionsTab: React.FC<LiveSessionsTabProps> = ({ currentUser }) => {
  const [sessions, setSessions] = useState<LiveClassroomSession[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedMode, setSelectedMode] = useState<string>('ALL');

  // Modals & Active Viewers
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [activeConsoleSession, setActiveConsoleSession] = useState<LiveClassroomSession | null>(null);
  const [activeStudentRoomSession, setActiveStudentRoomSession] = useState<LiveClassroomSession | null>(null);

  // Scheduling Form
  const [newTitle, setNewTitle] = useState('');
  const [newCourseId, setNewCourseId] = useState('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newMode, setNewMode] = useState<LiveSessionMode>('HYBRID');
  const [newProvider, setNewProvider] = useState<MeetingProvider>('INTERNAL_SECURE_MEET');
  const [newScheduledStart, setNewScheduledStart] = useState('');
  const [newScheduledEnd, setNewScheduledEnd] = useState('');
  const [newRoomNumber, setNewRoomNumber] = useState('Room 204 (Smart Lab)');

  const isTeacher = currentUser.primaryRole === 'teacher' || currentUser.activeRole === 'teacher' || currentUser.primaryRole === 'admin';
  const isStudent = currentUser.primaryRole === 'student' || currentUser.activeRole === 'student';

  const courses = lmsCourseService.getCourses(currentUser.organizationId, currentUser.campusId);

  useEffect(() => {
    refreshSessions();
  }, [currentUser.organizationId, currentUser.campusId]);

  const refreshSessions = () => {
    const list = liveSessionService.getSessions(currentUser.organizationId, currentUser.campusId);
    setSessions(list);
  };

  const filteredSessions = sessions.filter((s) => {
    if (selectedStatus !== 'ALL' && s.status !== selectedStatus) return false;
    if (selectedMode !== 'ALL' && s.sessionMode !== selectedMode) return false;
    if (
      searchQuery &&
      !s.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !s.courseTitle.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !s.sessionNumber.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const liveCount = sessions.filter((s) => s.status === 'LIVE').length;
  const scheduledCount = sessions.filter((s) => s.status === 'SCHEDULED' || s.status === 'READY').length;
  const teacherLog = liveAnalyticsService.getTeacherTeachingLog(currentUser.userId, currentUser.organizationId);

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCourseId) return;

    const course = courses.find((c) => c.id === newCourseId);
    const courseTitle = course?.title || 'Advanced Course';

    const start = newScheduledStart || new Date(Date.now() + 3600000).toISOString();
    const end = newScheduledEnd || new Date(Date.now() + 2 * 3600000).toISOString();

    const created = liveSessionService.createSession(
      {
        organizationId: currentUser.organizationId,
        campusId: currentUser.campusId,
        courseId: newCourseId,
        courseTitle,
        lessonTitle: newLessonTitle.trim() || 'Interactive Lecture',
        teacherId: currentUser.userId,
        teacherName: currentUser.fullName,
        title: newTitle.trim(),
        scheduledStart: start,
        scheduledEnd: end,
        sessionMode: newMode,
        provider: newProvider,
        meetingReference: `https://meet.thegreatgarden.edu/room/${newCourseId}-${Date.now().toString(36)}`,
        status: 'SCHEDULED',
        timetablePeriodId: 'tt-period-general',
        sessionMaterials: [
          {
            id: `mat-${Date.now()}`,
            title: `${newTitle.trim()} - Main Presentation`,
            type: 'SLIDES',
            url: 'https://cdn.thegreatgarden.edu/slides/default-deck.pdf',
            isActivePresentation: true,
          },
        ],
        technologyChecklist: {
          smartboardWorking: true,
          projectorWorking: true,
          cameraWorking: true,
          microphoneWorking: true,
          audioSystemWorking: true,
          roomNumber: newRoomNumber,
          reportedIssuesCount: 0,
        },
      },
      currentUser
    );

    setShowScheduleModal(false);
    setNewTitle('');
    setNewLessonTitle('');
    refreshSessions();
  };

  // Render Full Screen Teacher Console
  if (activeConsoleSession) {
    return (
      <LiveTeachingConsole
        session={activeConsoleSession}
        currentUser={currentUser}
        onClose={() => {
          setActiveConsoleSession(null);
          refreshSessions();
        }}
        onRefreshSession={refreshSessions}
      />
    );
  }

  // Render Full Screen Student Learning Room
  if (activeStudentRoomSession) {
    return (
      <LiveLearningRoom
        session={activeStudentRoomSession}
        currentUser={currentUser}
        onLeave={() => {
          setActiveStudentRoomSession(null);
          refreshSessions();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">Live Now</p>
            <h3 className="text-2xl font-bold text-rose-400 flex items-center space-x-1 font-mono">
              <span>{liveCount}</span>
              {liveCount > 0 && <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse ml-1" />}
            </h3>
            <p className="text-[11px] text-slate-500">Interactive broadcasts active</p>
          </div>
          <div className="p-3 bg-rose-950/40 border border-rose-800/40 rounded-xl text-rose-400">
            <Radio className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">Scheduled Today</p>
            <h3 className="text-2xl font-bold text-cyan-400 font-mono">{scheduledCount}</h3>
            <p className="text-[11px] text-slate-500">Upcoming timetable lessons</p>
          </div>
          <div className="p-3 bg-cyan-950/40 border border-cyan-800/40 rounded-xl text-cyan-400">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">Teaching Hours</p>
            <h3 className="text-2xl font-bold text-emerald-400 font-mono">
              {teacherLog.totalHoursTaught} hrs
            </h3>
            <p className="text-[11px] text-slate-500">Faculty instructional time</p>
          </div>
          <div className="p-3 bg-emerald-950/40 border border-emerald-800/40 rounded-xl text-emerald-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-medium">Avg Class Attendance</p>
            <h3 className="text-2xl font-bold text-purple-400 font-mono">
              {teacherLog.averageClassAttendanceRate}%
            </h3>
            <p className="text-[11px] text-slate-500">Verified student participation</p>
          </div>
          <div className="p-3 bg-purple-950/40 border border-purple-800/40 rounded-xl text-purple-400">
            <Users className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Control Bar & Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sessions by title, course, or number..."
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-xs rounded-lg px-3 py-2 text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="LIVE">Live Now</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="READY">Ready</option>
            <option value="ENDED">Ended</option>
          </select>

          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-xs rounded-lg px-3 py-2 text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Modes</option>
            <option value="HYBRID">Hybrid</option>
            <option value="VIRTUAL">Virtual</option>
            <option value="IN_PERSON">In-Person</option>
          </select>
        </div>

        {isTeacher && (
          <button
            onClick={() => setShowScheduleModal(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center space-x-2 shadow-lg shadow-emerald-950 transition-colors w-full md:w-auto justify-center"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Live Session</span>
          </button>
        )}
      </div>

      {/* Sessions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSessions.map((s) => {
          const isLive = s.status === 'LIVE';
          return (
            <div
              key={s.id}
              className={`bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between transition-all ${
                isLive
                  ? 'border-rose-500/50 shadow-xl shadow-rose-950/20 bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950/20'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs px-2.5 py-0.5 rounded font-mono font-bold bg-slate-800 text-emerald-400">
                      {s.sessionNumber}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-bold flex items-center space-x-1 ${
                        isLive
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                          : s.status === 'SCHEDULED'
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isLive && <Radio className="w-3 h-3 mr-1" />}
                      <span>{s.status}</span>
                    </span>
                  </div>

                  <span className="text-xs px-2.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-semibold">
                    {s.sessionMode}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white mb-1.5">{s.title}</h3>
                <p className="text-xs text-slate-400 mb-3 line-clamp-2">
                  {s.description || 'Instructional lesson period with live presentation, polls and collaborative materials.'}
                </p>

                <div className="space-y-1.5 text-xs text-slate-300 mb-4 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Course:</span>
                    <span className="font-semibold text-slate-200">{s.courseTitle}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Instructor:</span>
                    <span className="text-slate-200">{s.teacherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Scheduled:</span>
                    <span className="font-mono text-slate-300">
                      {new Date(s.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} &ndash;{' '}
                      {new Date(s.scheduledEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {s.attendanceReference && (
                    <div className="flex justify-between text-[11px] text-emerald-400 pt-1 border-t border-slate-800/60">
                      <span>Attendance:</span>
                      <span className="font-mono">{s.attendanceReference}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-3 border-t border-slate-800">
                {isTeacher && (
                  <button
                    onClick={() => setActiveConsoleSession(s)}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-950"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Open Teacher Console</span>
                  </button>
                )}

                {isStudent && (
                  <button
                    onClick={() => setActiveStudentRoomSession(s)}
                    className={`flex-1 py-2 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md ${
                      isLive
                        ? 'bg-rose-600 hover:bg-rose-500 animate-pulse'
                        : 'bg-cyan-600 hover:bg-cyan-500'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>{isLive ? 'Join Live Now' : 'Enter Classroom'}</span>
                  </button>
                )}

                {s.recordingReference && (
                  <a
                    href={s.recordingReference}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium flex items-center space-x-1 border border-slate-700"
                    title="Watch Recording"
                  >
                    <Video className="w-3.5 h-3.5 text-rose-400" />
                    <span>Recording</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Schedule Session */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-white text-base">Schedule New Live Session</h3>
              <button onClick={() => setShowScheduleModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-medium block mb-1">Session Title:</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Interactive Seminar: Thermochemistry & Calorimetry"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-300 font-medium block mb-1">Select LMS Course:</label>
                <select
                  required
                  value={newCourseId}
                  onChange={(e) => setNewCourseId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                >
                  <option value="">-- Choose Course --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.gradeId})
                    </option>
                  ))}
                  <option value="crs-general">General Grade 10 Science</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-medium block mb-1">Teaching Mode:</label>
                  <select
                    value={newMode}
                    onChange={(e) => setNewMode(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                  >
                    <option value="HYBRID">Hybrid (Room + Remote)</option>
                    <option value="VIRTUAL">Virtual (Online Only)</option>
                    <option value="IN_PERSON">In-Person (Studio Support)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">Meeting Provider:</label>
                  <select
                    value={newProvider}
                    onChange={(e) => setNewProvider(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                  >
                    <option value="INTERNAL_SECURE_MEET">Internal Secure Meet</option>
                    <option value="GOOGLE_MEET_REF">Google Meet</option>
                    <option value="TEAMS_REF">Microsoft Teams</option>
                    <option value="ZOOM_REF">Zoom</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-medium block mb-1">Scheduled Start:</label>
                  <input
                    type="datetime-local"
                    value={newScheduledStart}
                    onChange={(e) => setNewScheduledStart(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">Scheduled End:</label>
                  <input
                    type="datetime-local"
                    value={newScheduledEnd}
                    onChange={(e) => setNewScheduledEnd(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-medium block mb-1">Classroom / Studio Location:</label>
                <input
                  type="text"
                  value={newRoomNumber}
                  onChange={(e) => setNewRoomNumber(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold text-white shadow-lg"
                >
                  Schedule Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

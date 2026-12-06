/**
 * The Great Garden School OS - Live Digital Classroom & Teaching Operations
 * Phase 20C: Live Sessions, Hybrid/Remote Operations, Interactive Teaching,
 * Presentation Mode, Quick Checks, Moderated Chat, Breakout Rooms & Session Analytics.
 *
 * Numbering standard: TGG-LVS-YYYY-NNNNNN
 */

export type LiveSessionMode = 'IN_PERSON' | 'VIRTUAL' | 'HYBRID';

export type LiveSessionStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'READY'
  | 'LIVE'
  | 'PAUSED'
  | 'ENDED'
  | 'CANCELLED'
  | 'ARCHIVED';

export type MeetingProvider =
  | 'INTERNAL_SECURE_MEET'
  | 'GOOGLE_MEET_REF'
  | 'TEAMS_REF'
  | 'ZOOM_REF';

export type RecordingStatus =
  | 'NOT_RECORDED'
  | 'RECORDING'
  | 'PROCESSING'
  | 'READY'
  | 'FAILED';

export interface LiveSessionMaterial {
  id: string;
  title: string;
  type: 'SLIDES' | 'DOCUMENT' | 'VIDEO' | 'INTERACTIVE' | 'URL';
  url: string;
  contentId?: string; // Reference to canonical LMSContentItem
  isActivePresentation: boolean;
  notes?: string;
}

export interface LivePollOption {
  id: string;
  text: string;
  votesCount: number;
}

export interface LivePoll {
  id: string;
  sessionId: string;
  question: string;
  options: LivePollOption[];
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED';
  launchedAt?: string;
  closedAt?: string;
  isAnonymous: boolean;
  totalVotes: number;
  studentVotes: Record<string, string>; // studentId -> optionId
}

export interface LiveFormativeQuestion {
  id: string;
  sessionId: string;
  prompt: string;
  type: 'MULTIPLE_CHOICE' | 'SHORT_ANSWER' | 'CONFIDENCE_RATING';
  options?: string[];
  correctOption?: string;
  learningOutcomeId?: string; // Phase 20B LearningOutcome reference
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED';
  launchedAt?: string;
  responsesCount: number;
}

export interface LiveStudentResponse {
  id: string;
  questionId: string;
  studentId: string;
  studentName: string;
  response: string;
  isCorrect?: boolean;
  teacherFeedback?: string;
  submittedAt: string;
}

export interface RaiseHandRecord {
  id: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  avatar?: string;
  raisedAt: string;
  status: 'RAISED' | 'ACKNOWLEDGED' | 'LOWERED';
  acknowledgedAt?: string;
}

export interface LiveAnnouncement {
  id: string;
  sessionId: string;
  teacherId: string;
  teacherName: string;
  message: string;
  priority: 'NORMAL' | 'URGENT';
  createdAt: string;
}

export interface SessionChatMessage {
  id: string;
  sessionId: string;
  senderId: string;
  senderName: string;
  senderRole: 'teacher' | 'student' | 'coordinator';
  message: string;
  timestamp: string;
  isTeacherDirect?: boolean;
}

export interface BreakoutRoom {
  id: string;
  sessionId: string;
  roomNumber: number;
  name: string;
  topic: string;
  assignedStudentIds: string[];
  meetingToken: string;
  status: 'PENDING' | 'OPEN' | 'CLOSED';
}

export interface ClassroomTechnologyStatus {
  smartboardWorking: boolean;
  projectorWorking: boolean;
  cameraWorking: boolean;
  microphoneWorking: boolean;
  audioSystemWorking: boolean;
  roomNumber?: string;
  notes?: string;
  reportedIssuesCount: number;
}

export interface LiveSessionControls {
  chatEnabled: boolean;
  studentAudioAllowed: boolean;
  studentVideoAllowed: boolean;
  handRaiseAllowed: boolean;
  screenShareAllowed: boolean;
  recordingActive: boolean;
}

export interface SessionAttendeeRecord {
  studentId: string;
  studentName: string;
  joinedAt: string;
  leftAt?: string;
  minutesAttended: number;
  status: 'PRESENT' | 'LATE' | 'ABSENT';
}

export interface PostSessionResource {
  id: string;
  title: string;
  url: string;
  type: string;
  description?: string;
}

export interface LiveClassroomSession {
  id: string;
  sessionNumber: string; // TGG-LVS-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  courseId: string;
  courseTitle: string;
  lessonId?: string;
  lessonTitle?: string;
  teacherId: string;
  teacherName: string;
  title: string;
  description?: string;

  scheduledStart: string; // ISO
  scheduledEnd: string; // ISO
  actualStart?: string;
  actualEnd?: string;

  sessionMode: LiveSessionMode;
  provider: MeetingProvider;
  meetingReference: string; // Meeting link or room token
  recordingReference?: string;
  recordingStatus?: RecordingStatus;
  recordingDurationSeconds?: number;

  status: LiveSessionStatus;
  timetablePeriodId?: string; // Canonical Timetable reference
  attendanceReference?: string; // Canonical Attendance reference

  sessionMaterials: LiveSessionMaterial[];
  activeMaterialId?: string;
  sessionNotes?: string;
  postSessionResources: PostSessionResource[];
  activeActivityId?: string; // Reference to canonical LMS LearningActivity

  technologyChecklist: ClassroomTechnologyStatus;
  controls: LiveSessionControls;
  participantIds: string[];
  attendeeRecords: SessionAttendeeRecord[];

  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface LiveSessionAnalytics {
  sessionId: string;
  sessionNumber: string;
  title: string;
  totalParticipants: number;
  attendanceRate: number; // percentage
  durationMinutes: number;
  pollsLaunched: number;
  pollResponsesCount: number;
  pollResponseRate: number; // percentage
  formativeQuestionsAsked: number;
  questionResponsesCount: number;
  questionAnswerRate: number; // percentage
  handsRaisedCount: number;
  chatMessagesCount: number;
  resourcesOpenedCount: number;
  activitiesSubmittedCount: number;
  recordingAvailable: boolean;
  connectionFailures: number;
  reconnectEvents: number;
}

export interface TeacherTeachingLog {
  teacherId: string;
  teacherName: string;
  totalSessionsHeld: number;
  totalHoursTaught: number;
  averageClassAttendanceRate: number;
  activeSessionsCount: number;
  upcomingScheduledCount: number;
  totalPollsLaunched: number;
  totalQuestionsAsked: number;
  totalStudentResponsesReceived: number;
}

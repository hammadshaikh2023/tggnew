/**
 * The Great Garden School OS - Live Interaction Service
 * Phase 20C: Live Polls, Formative Quick Checks, Raise Hand Queue,
 * Broadcast Announcements, Moderated Chat & Breakout Rooms.
 */

import {
  LivePoll,
  LiveFormativeQuestion,
  LiveStudentResponse,
  RaiseHandRecord,
  LiveAnnouncement,
  SessionChatMessage,
  BreakoutRoom,
} from '../../types/liveTeaching';
import { UserSession } from '../../types/auth';

const STORAGE_KEYS = {
  POLLS: 'tgg_lms_live_polls',
  QUESTIONS: 'tgg_lms_live_questions',
  RESPONSES: 'tgg_lms_live_responses',
  HANDS: 'tgg_lms_live_hands',
  ANNOUNCEMENTS: 'tgg_lms_live_announcements',
  CHAT: 'tgg_lms_live_chat',
  BREAKOUTS: 'tgg_lms_live_breakouts',
};

const INITIAL_POLLS: LivePoll[] = [
  {
    id: 'poll-01',
    sessionId: 'lvs-chem-thermo-01',
    question: 'In an exothermic reaction, what is the sign of ΔH (enthalpy change)?',
    options: [
      { id: 'opt-1', text: 'Positive (ΔH > 0)', votesCount: 1 },
      { id: 'opt-2', text: 'Negative (ΔH < 0)', votesCount: 5 },
      { id: 'opt-3', text: 'Zero (ΔH = 0)', votesCount: 0 },
      { id: 'opt-4', text: 'Undefined without calorimeter constant', votesCount: 0 },
    ],
    status: 'ACTIVE',
    launchedAt: new Date(Date.now() - 5 * 60000).toISOString(),
    isAnonymous: false,
    totalVotes: 6,
    studentVotes: {
      'usr-student-alex': 'opt-2',
      'usr-student-maya': 'opt-2',
      'usr-student-liam': 'opt-2',
    },
  },
];

const INITIAL_QUESTIONS: LiveFormativeQuestion[] = [
  {
    id: 'chk-01',
    sessionId: 'lvs-chem-thermo-01',
    prompt: 'State the law of conservation of energy as applied in calorimetry calculations.',
    type: 'SHORT_ANSWER',
    learningOutcomeId: 'TGG-LO-2026-000101',
    status: 'ACTIVE',
    launchedAt: new Date(Date.now() - 2 * 60000).toISOString(),
    responsesCount: 2,
  },
];

const INITIAL_RESPONSES: LiveStudentResponse[] = [
  {
    id: 'rsp-01',
    questionId: 'chk-01',
    studentId: 'usr-student-alex',
    studentName: 'Alex Morgan',
    response: 'Heat lost by the reaction equals heat gained by calorimeter and solution: q_rxn = -(q_sol + q_cal).',
    isCorrect: true,
    teacherFeedback: 'Excellent application of first law of thermodynamics!',
    submittedAt: new Date(Date.now() - 90000).toISOString(),
  },
  {
    id: 'rsp-02',
    questionId: 'chk-01',
    studentId: 'usr-student-maya',
    studentName: 'Maya Patel',
    response: 'Energy cannot be created or destroyed, only transferred from solution to calorimeter.',
    isCorrect: true,
    teacherFeedback: 'Accurate and concise.',
    submittedAt: new Date(Date.now() - 60000).toISOString(),
  },
];

const INITIAL_HANDS: RaiseHandRecord[] = [
  {
    id: 'hand-01',
    sessionId: 'lvs-chem-thermo-01',
    studentId: 'usr-student-liam',
    studentName: 'Liam Chen',
    raisedAt: new Date(Date.now() - 3 * 60000).toISOString(),
    status: 'RAISED',
  },
];

const INITIAL_ANNOUNCEMENTS: LiveAnnouncement[] = [
  {
    id: 'ann-01',
    sessionId: 'lvs-chem-thermo-01',
    teacherId: 'usr-teacher-sarah',
    teacherName: 'Sarah Jenkins',
    message: 'Please open Slide 4 on Calorimeter heat capacity before we begin the simulation.',
    priority: 'NORMAL',
    createdAt: new Date(Date.now() - 10 * 60000).toISOString(),
  },
];

const INITIAL_CHAT: SessionChatMessage[] = [
  {
    id: 'msg-01',
    sessionId: 'lvs-chem-thermo-01',
    senderId: 'usr-teacher-sarah',
    senderName: 'Sarah Jenkins',
    senderRole: 'teacher',
    message: 'Welcome everyone! Ensure your lab notebook and calculators are ready.',
    timestamp: new Date(Date.now() - 12 * 60000).toISOString(),
  },
  {
    id: 'msg-02',
    sessionId: 'lvs-chem-thermo-01',
    senderId: 'usr-student-alex',
    senderName: 'Alex Morgan',
    senderRole: 'student',
    message: 'Should we use 4.184 J/g°C for the specific heat of the mixture?',
    timestamp: new Date(Date.now() - 7 * 60000).toISOString(),
  },
  {
    id: 'msg-03',
    sessionId: 'lvs-chem-thermo-01',
    senderId: 'usr-teacher-sarah',
    senderName: 'Sarah Jenkins',
    senderRole: 'teacher',
    message: 'Yes, Alex! Assume water heat capacity for dilute aqueous solutions.',
    timestamp: new Date(Date.now() - 6 * 60000).toISOString(),
  },
];

class LiveInteractionService {
  private polls: LivePoll[] = [];
  private questions: LiveFormativeQuestion[] = [];
  private responses: LiveStudentResponse[] = [];
  private hands: RaiseHandRecord[] = [];
  private announcements: LiveAnnouncement[] = [];
  private chatMessages: SessionChatMessage[] = [];
  private breakoutRooms: BreakoutRoom[] = [];

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      this.polls = JSON.parse(localStorage.getItem(STORAGE_KEYS.POLLS) || 'null') || INITIAL_POLLS;
      this.questions = JSON.parse(localStorage.getItem(STORAGE_KEYS.QUESTIONS) || 'null') || INITIAL_QUESTIONS;
      this.responses = JSON.parse(localStorage.getItem(STORAGE_KEYS.RESPONSES) || 'null') || INITIAL_RESPONSES;
      this.hands = JSON.parse(localStorage.getItem(STORAGE_KEYS.HANDS) || 'null') || INITIAL_HANDS;
      this.announcements = JSON.parse(localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS) || 'null') || INITIAL_ANNOUNCEMENTS;
      this.chatMessages = JSON.parse(localStorage.getItem(STORAGE_KEYS.CHAT) || 'null') || INITIAL_CHAT;
      this.breakoutRooms = JSON.parse(localStorage.getItem(STORAGE_KEYS.BREAKOUTS) || 'null') || [];
    } catch {
      this.polls = [...INITIAL_POLLS];
      this.questions = [...INITIAL_QUESTIONS];
      this.responses = [...INITIAL_RESPONSES];
      this.hands = [...INITIAL_HANDS];
      this.announcements = [...INITIAL_ANNOUNCEMENTS];
      this.chatMessages = [...INITIAL_CHAT];
      this.breakoutRooms = [];
    }
  }

  private save(key: keyof typeof STORAGE_KEYS): void {
    try {
      if (key === 'POLLS') localStorage.setItem(STORAGE_KEYS.POLLS, JSON.stringify(this.polls));
      if (key === 'QUESTIONS') localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(this.questions));
      if (key === 'RESPONSES') localStorage.setItem(STORAGE_KEYS.RESPONSES, JSON.stringify(this.responses));
      if (key === 'HANDS') localStorage.setItem(STORAGE_KEYS.HANDS, JSON.stringify(this.hands));
      if (key === 'ANNOUNCEMENTS') localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(this.announcements));
      if (key === 'CHAT') localStorage.setItem(STORAGE_KEYS.CHAT, JSON.stringify(this.chatMessages));
      if (key === 'BREAKOUTS') localStorage.setItem(STORAGE_KEYS.BREAKOUTS, JSON.stringify(this.breakoutRooms));
    } catch {
      // ignore
    }
  }

  // --- LIVE POLLS ---
  public getPolls(sessionId: string): LivePoll[] {
    return this.polls.filter((p) => p.sessionId === sessionId);
  }

  public getActivePoll(sessionId: string): LivePoll | undefined {
    return this.polls.find((p) => p.sessionId === sessionId && p.status === 'ACTIVE');
  }

  public createPoll(
    sessionId: string,
    question: string,
    optionTexts: string[],
    isAnonymous = false
  ): LivePoll {
    const poll: LivePoll = {
      id: `poll-${Date.now()}`,
      sessionId,
      question,
      options: optionTexts.map((text, idx) => ({
        id: `opt-${idx + 1}-${Date.now()}`,
        text,
        votesCount: 0,
      })),
      status: 'DRAFT',
      isAnonymous,
      totalVotes: 0,
      studentVotes: {},
    };
    this.polls.unshift(poll);
    this.save('POLLS');
    return poll;
  }

  public launchPoll(pollId: string): LivePoll | undefined {
    const poll = this.polls.find((p) => p.id === pollId);
    if (!poll) return undefined;

    // Set other polls in session to closed
    this.polls
      .filter((p) => p.sessionId === poll.sessionId && p.id !== pollId)
      .forEach((p) => {
        if (p.status === 'ACTIVE') p.status = 'CLOSED';
      });

    poll.status = 'ACTIVE';
    poll.launchedAt = new Date().toISOString();
    this.save('POLLS');
    return poll;
  }

  public submitPollVote(
    pollId: string,
    studentId: string,
    optionId: string
  ): { success: boolean; poll?: LivePoll; error?: string } {
    const poll = this.polls.find((p) => p.id === pollId);
    if (!poll || poll.status !== 'ACTIVE') {
      return { success: false, error: 'Poll is not currently active' };
    }

    if (poll.studentVotes[studentId]) {
      return { success: false, error: 'Student already voted in this poll' };
    }

    const option = poll.options.find((o) => o.id === optionId);
    if (!option) {
      return { success: false, error: 'Invalid option selected' };
    }

    option.votesCount += 1;
    poll.totalVotes += 1;
    poll.studentVotes[studentId] = optionId;

    this.save('POLLS');
    return { success: true, poll };
  }

  public closePoll(pollId: string): LivePoll | undefined {
    const poll = this.polls.find((p) => p.id === pollId);
    if (!poll) return undefined;

    poll.status = 'CLOSED';
    poll.closedAt = new Date().toISOString();
    this.save('POLLS');
    return poll;
  }

  // --- FORMATIVE QUESTIONS / QUICK CHECKS ---
  public getQuestions(sessionId: string): LiveFormativeQuestion[] {
    return this.questions.filter((q) => q.sessionId === sessionId);
  }

  public getActiveQuestion(sessionId: string): LiveFormativeQuestion | undefined {
    return this.questions.find((q) => q.sessionId === sessionId && q.status === 'ACTIVE');
  }

  public createQuestion(
    sessionId: string,
    prompt: string,
    type: LiveFormativeQuestion['type'],
    options?: string[],
    correctOption?: string,
    learningOutcomeId?: string
  ): LiveFormativeQuestion {
    const q: LiveFormativeQuestion = {
      id: `chk-${Date.now()}`,
      sessionId,
      prompt,
      type,
      options,
      correctOption,
      learningOutcomeId,
      status: 'DRAFT',
      responsesCount: 0,
    };
    this.questions.unshift(q);
    this.save('QUESTIONS');
    return q;
  }

  public launchQuestion(questionId: string): LiveFormativeQuestion | undefined {
    const q = this.questions.find((item) => item.id === questionId);
    if (!q) return undefined;

    this.questions
      .filter((item) => item.sessionId === q.sessionId && item.id !== questionId)
      .forEach((item) => {
        if (item.status === 'ACTIVE') item.status = 'CLOSED';
      });

    q.status = 'ACTIVE';
    q.launchedAt = new Date().toISOString();
    this.save('QUESTIONS');
    return q;
  }

  public closeQuestion(questionId: string): LiveFormativeQuestion | undefined {
    const q = this.questions.find((item) => item.id === questionId);
    if (!q) return undefined;
    q.status = 'CLOSED';
    this.save('QUESTIONS');
    return q;
  }

  public submitQuestionResponse(
    questionId: string,
    studentId: string,
    studentName: string,
    response: string
  ): LiveStudentResponse {
    const question = this.questions.find((q) => q.id === questionId);
    let isCorrect: boolean | undefined = undefined;
    if (question && question.correctOption) {
      isCorrect = response.trim().toLowerCase() === question.correctOption.trim().toLowerCase();
    }

    const newResponse: LiveStudentResponse = {
      id: `rsp-${Date.now()}`,
      questionId,
      studentId,
      studentName,
      response,
      isCorrect,
      submittedAt: new Date().toISOString(),
    };

    this.responses.unshift(newResponse);
    if (question) {
      question.responsesCount += 1;
      this.save('QUESTIONS');
    }
    this.save('RESPONSES');
    return newResponse;
  }

  public getQuestionResponses(questionId: string): LiveStudentResponse[] {
    return this.responses.filter((r) => r.questionId === questionId);
  }

  public provideFeedback(
    responseId: string,
    feedback: string,
    isCorrect?: boolean
  ): LiveStudentResponse | undefined {
    const r = this.responses.find((item) => item.id === responseId);
    if (!r) return undefined;
    r.teacherFeedback = feedback;
    if (isCorrect !== undefined) r.isCorrect = isCorrect;
    this.save('RESPONSES');
    return r;
  }

  // --- RAISE HAND QUEUE ---
  public getRaiseHandQueue(sessionId: string): RaiseHandRecord[] {
    return this.hands
      .filter((h) => h.sessionId === sessionId && h.status !== 'LOWERED')
      .sort((a, b) => new Date(a.raisedAt).getTime() - new Date(b.raisedAt).getTime());
  }

  public raiseHand(sessionId: string, studentId: string, studentName: string): RaiseHandRecord {
    const existing = this.hands.find(
      (h) => h.sessionId === sessionId && h.studentId === studentId && h.status === 'RAISED'
    );
    if (existing) return existing;

    const hand: RaiseHandRecord = {
      id: `hnd-${Date.now()}`,
      sessionId,
      studentId,
      studentName,
      raisedAt: new Date().toISOString(),
      status: 'RAISED',
    };
    this.hands.push(hand);
    this.save('HANDS');
    return hand;
  }

  public acknowledgeHand(handId: string): boolean {
    const hand = this.hands.find((h) => h.id === handId);
    if (!hand) return false;
    hand.status = 'ACKNOWLEDGED';
    hand.acknowledgedAt = new Date().toISOString();
    this.save('HANDS');
    return true;
  }

  public lowerHand(sessionId: string, studentId: string): boolean {
    const hand = this.hands.find(
      (h) => h.sessionId === sessionId && h.studentId === studentId && h.status !== 'LOWERED'
    );
    if (!hand) return false;
    hand.status = 'LOWERED';
    this.save('HANDS');
    return true;
  }

  // --- LIVE ANNOUNCEMENTS ---
  public getAnnouncements(sessionId: string): LiveAnnouncement[] {
    return this.announcements
      .filter((a) => a.sessionId === sessionId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public broadcastAnnouncement(
    sessionId: string,
    message: string,
    priority: 'NORMAL' | 'URGENT',
    user: UserSession
  ): LiveAnnouncement {
    const announcement: LiveAnnouncement = {
      id: `ann-${Date.now()}`,
      sessionId,
      teacherId: user.userId,
      teacherName: user.fullName,
      message,
      priority,
      createdAt: new Date().toISOString(),
    };
    this.announcements.unshift(announcement);
    this.save('ANNOUNCEMENTS');
    return announcement;
  }

  // --- SESSION CHAT ---
  public getChat(sessionId: string): SessionChatMessage[] {
    return this.chatMessages.filter((m) => m.sessionId === sessionId);
  }

  public sendMessage(
    sessionId: string,
    message: string,
    user: UserSession
  ): SessionChatMessage {
    const msg: SessionChatMessage = {
      id: `msg-${Date.now()}`,
      sessionId,
      senderId: user.userId,
      senderName: user.fullName,
      senderRole: (user.primaryRole as any) || 'student',
      message,
      timestamp: new Date().toISOString(),
    };
    this.chatMessages.push(msg);
    this.save('CHAT');
    return msg;
  }

  public clearChat(sessionId: string): void {
    this.chatMessages = this.chatMessages.filter((m) => m.sessionId !== sessionId);
    this.save('CHAT');
  }

  // --- BREAKOUT ROOMS ---
  public getBreakoutRooms(sessionId: string): BreakoutRoom[] {
    return this.breakoutRooms.filter((b) => b.sessionId === sessionId);
  }

  public createBreakoutRooms(
    sessionId: string,
    roomsData: { name: string; topic: string; assignedStudentIds: string[] }[]
  ): BreakoutRoom[] {
    const newRooms: BreakoutRoom[] = roomsData.map((data, idx) => ({
      id: `bk-${sessionId}-${idx + 1}-${Date.now()}`,
      sessionId,
      roomNumber: idx + 1,
      name: data.name,
      topic: data.topic,
      assignedStudentIds: data.assignedStudentIds,
      meetingToken: `token-bk-${Math.random().toString(36).substring(2, 8)}`,
      status: 'PENDING',
    }));

    this.breakoutRooms = [
      ...this.breakoutRooms.filter((b) => b.sessionId !== sessionId),
      ...newRooms,
    ];
    this.save('BREAKOUTS');
    return newRooms;
  }

  public setBreakoutStatus(
    sessionId: string,
    status: 'OPEN' | 'CLOSED'
  ): void {
    this.breakoutRooms
      .filter((b) => b.sessionId === sessionId)
      .forEach((b) => {
        b.status = status;
      });
    this.save('BREAKOUTS');
  }
}

export const liveInteractionService = new LiveInteractionService();

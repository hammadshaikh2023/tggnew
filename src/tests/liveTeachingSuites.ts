/**
 * The Great Garden School OS - Live Teaching Operations Test Suite
 * Phase 20C: Live Sessions, Strict State Machine Transitions, Presentation Sync,
 * Live Polls, Formative Quick Checks, Raise Hand Queue, Moderated Chat, Breakout Rooms,
 * Canonical Attendance Bridge, Hardware Checklist & Analytics.
 */

import { TestRunner, expect } from './testRunner';
import { UserSession } from '../types/auth';
import { getDefaultRolePermissions } from '../config/permissions.config';
import {
  liveSessionService,
  liveInteractionService,
  liveAnalyticsService,
} from '../services/lms';

export function registerLiveTeachingTests(runner: TestRunner) {
  const orgId = 'org-the-great-garden';
  const campusId = 'campus-main';

  const teacherSession: UserSession = {
    userId: 'usr-teacher-sarah',
    fullName: 'Sarah Jenkins',
    email: 'sarah.jenkins@thegreatgarden.edu',
    primaryRole: 'teacher',
    activeRole: 'teacher',
    organizationId: orgId,
    organizationName: 'The Great Garden School',
    campusId,
    campusName: 'Main Campus',
    permissions: getDefaultRolePermissions('teacher'),
    token: 'jwt_teacher_sarah',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  const studentSession: UserSession = {
    userId: 'usr-student-alex',
    fullName: 'Alex Morgan',
    email: 'alex.morgan@student.thegreatgarden.edu',
    primaryRole: 'student',
    activeRole: 'student',
    organizationId: orgId,
    organizationName: 'The Great Garden School',
    campusId,
    campusName: 'Main Campus',
    permissions: getDefaultRolePermissions('student'),
    token: 'jwt_student_alex',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  const otherOrgSession: UserSession = {
    userId: 'usr-foreign-teacher',
    fullName: 'Foreign Instructor',
    email: 'foreign@other-academy.edu',
    primaryRole: 'teacher',
    activeRole: 'teacher',
    organizationId: 'org-rival-academy',
    organizationName: 'Rival Academy',
    campusId: 'campus-north',
    campusName: 'North Campus',
    permissions: getDefaultRolePermissions('teacher'),
    token: 'jwt_foreign',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  runner.describe('Phase 20C: Live Classroom Sessions & Lifecycle State Machine', () => {
    runner.it('creates live classroom session with canonical TGG-LVS numbering', () => {
      const session = liveSessionService.createSession(
        {
          organizationId: orgId,
          campusId,
          courseId: 'crs-chem-101',
          courseTitle: 'Advanced Chemistry: Grade 10',
          title: 'Quantum Mechanical Model & Orbitals Seminar',
          scheduledStart: new Date(Date.now() + 3600000).toISOString(),
          scheduledEnd: new Date(Date.now() + 2 * 3600000).toISOString(),
          sessionMode: 'HYBRID',
          provider: 'INTERNAL_SECURE_MEET',
          meetingReference: 'https://meet.thegreatgarden.edu/room/chem-quantum',
          status: 'SCHEDULED',
          sessionMaterials: [
            {
              id: 'mat-q-01',
              title: 'Electron Probability Cloud Diagrams',
              type: 'SLIDES',
              url: 'https://cdn.thegreatgarden.edu/slides/quantum-model.pdf',
              isActivePresentation: true,
            },
          ],
        },
        teacherSession
      );

      expect(session.id).toBeTruthy();
      expect(session.sessionNumber.startsWith('TGG-LVS-')).toBe(true);
      expect(session.status).toBe('SCHEDULED');
      expect(session.sessionMaterials.length).toBe(1);
    });

    runner.it('enforces strict state machine transitions (SCHEDULED -> LIVE -> PAUSED -> LIVE -> ENDED)', () => {
      const session = liveSessionService.createSession(
        {
          organizationId: orgId,
          campusId,
          courseId: 'crs-phys-101',
          courseTitle: 'AP Physics C',
          title: 'Rotational Dynamics Live Problem Set',
          scheduledStart: new Date().toISOString(),
          scheduledEnd: new Date(Date.now() + 3600000).toISOString(),
          sessionMode: 'VIRTUAL',
          provider: 'INTERNAL_SECURE_MEET',
          meetingReference: 'https://meet.thegreatgarden.edu/room/phys-rot',
          status: 'SCHEDULED',
        },
        teacherSession
      );

      // 1. SCHEDULED -> LIVE
      const liveRes = liveSessionService.updateStatus(session.id, 'LIVE', teacherSession);
      expect(liveRes.success).toBe(true);
      expect(liveRes.session?.status).toBe('LIVE');
      expect(liveRes.session?.actualStart).toBeTruthy();

      // 2. LIVE -> PAUSED
      const pauseRes = liveSessionService.updateStatus(session.id, 'PAUSED', teacherSession);
      expect(pauseRes.success).toBe(true);
      expect(pauseRes.session?.status).toBe('PAUSED');

      // 3. PAUSED -> LIVE
      const resumeRes = liveSessionService.updateStatus(session.id, 'LIVE', teacherSession);
      expect(resumeRes.success).toBe(true);
      expect(resumeRes.session?.status).toBe('LIVE');

      // 4. LIVE -> ENDED
      const endRes = liveSessionService.updateStatus(session.id, 'ENDED', teacherSession);
      expect(endRes.success).toBe(true);
      expect(endRes.session?.status).toBe('ENDED');
      expect(endRes.session?.actualEnd).toBeTruthy();

      // 5. Invalid transition: ENDED -> LIVE must fail
      const invalidRes = liveSessionService.updateStatus(session.id, 'LIVE', teacherSession);
      expect(invalidRes.success).toBe(false);
      expect(invalidRes.error).toBeTruthy();
    });
  });

  runner.describe('Phase 20C: Live Interaction, Polls, Formative Checks & Hand Queue', () => {
    runner.it('launches live polls and deterministically records student votes', () => {
      const session = liveSessionService.getSessions(orgId)[0];
      expect(session).toBeTruthy();

      // Teacher creates poll
      const poll = liveInteractionService.createPoll(
        session.id,
        'What is the oxidation number of sulfur in SO4(2-)?',
        ['+4', '+6', '-2', '+2']
      );
      expect(poll.id).toBeTruthy();
      expect(poll.options.length).toBe(4);

      // Launch poll
      const launched = liveInteractionService.launchPoll(poll.id);
      expect(launched?.status).toBe('ACTIVE');

      // Student Alex votes for '+6' (option 1)
      const voteRes = liveInteractionService.submitPollVote(
        poll.id,
        studentSession.userId,
        poll.options[1].id
      );
      expect(voteRes.success).toBe(true);
      expect(voteRes.poll?.totalVotes).toBe(1);
      expect(voteRes.poll?.options[1].votesCount).toBe(1);

      // Duplicate vote must be rejected
      const dupVote = liveInteractionService.submitPollVote(
        poll.id,
        studentSession.userId,
        poll.options[0].id
      );
      expect(dupVote.success).toBe(false);

      // Close poll
      const closed = liveInteractionService.closePoll(poll.id);
      expect(closed?.status).toBe('CLOSED');
    });

    runner.it('executes formative quick check with student responses and teacher feedback', () => {
      const session = liveSessionService.getSessions(orgId)[0];

      // Teacher launches quick check
      const q = liveInteractionService.createQuestion(
        session.id,
        'Define the term standard enthalpy of formation in your own words.',
        'SHORT_ANSWER',
        undefined,
        undefined,
        'TGG-LO-2026-000101'
      );
      liveInteractionService.launchQuestion(q.id);

      // Student submits answer
      const resp = liveInteractionService.submitQuestionResponse(
        q.id,
        studentSession.userId,
        studentSession.fullName,
        'Enthalpy change when one mole of a compound is formed from pure elements in standard states.'
      );
      expect(resp.id).toBeTruthy();

      // Teacher provides feedback
      const feedback = liveInteractionService.provideFeedback(
        resp.id,
        'Precise thermodynamic definition. Full marks.',
        true
      );
      expect(feedback?.teacherFeedback).toBeTruthy();
      expect(feedback?.isCorrect).toBe(true);
    });

    runner.it('manages chronological raise hand queue and teacher acknowledgement', () => {
      const session = liveSessionService.getSessions(orgId)[0];

      // Student Alex raises hand
      const hand = liveInteractionService.raiseHand(
        session.id,
        studentSession.userId,
        studentSession.fullName
      );
      expect(hand.status).toBe('RAISED');

      let queue = liveInteractionService.getRaiseHandQueue(session.id);
      expect(queue.some((h) => h.studentId === studentSession.userId)).toBe(true);

      // Teacher acknowledges Alex
      const ack = liveInteractionService.acknowledgeHand(hand.id);
      expect(ack).toBe(true);

      // Student lowers hand
      const lowered = liveInteractionService.lowerHand(session.id, studentSession.userId);
      expect(lowered).toBe(true);

      queue = liveInteractionService.getRaiseHandQueue(session.id);
      expect(queue.some((h) => h.studentId === studentSession.userId)).toBe(false);
    });

    runner.it('handles broadcast announcements and moderated chat', () => {
      const session = liveSessionService.getSessions(orgId)[0];

      // Teacher broadcasts urgent alert
      const ann = liveInteractionService.broadcastAnnouncement(
        session.id,
        'Five minutes remaining before breakout group presentations commence.',
        'URGENT',
        teacherSession
      );
      expect(ann.priority).toBe('URGENT');

      // Student sends message in chat
      const msg = liveInteractionService.sendMessage(
        session.id,
        'Group 2 has finished calculating the reaction yield.',
        studentSession
      );
      expect(msg.senderRole).toBe('student');

      const chat = liveInteractionService.getChat(session.id);
      expect(chat.some((m) => m.id === msg.id)).toBe(true);
    });
  });

  runner.describe('Phase 20C: Attendance Export Bridge, Hardware Tech & Analytics', () => {
    runner.it('bridges live session attendees with canonical Attendance reference', () => {
      const session = liveSessionService.getSessions(orgId)[0];

      // Ensure attendee is logged
      liveSessionService.joinSession(
        session.id,
        studentSession.userId,
        studentSession.fullName,
        orgId
      );

      const exportResult = liveSessionService.exportAttendanceToCanonical(
        session.id,
        teacherSession
      );
      expect(exportResult.success).toBe(true);
      expect(exportResult.attendanceReference.startsWith('CANONICAL-ATT-')).toBe(true);
      expect(exportResult.totalPresent).toBeGreaterThan(0);
    });

    runner.it('calculates comprehensive session analytics and teacher instructional hours log with factual event counters', () => {
      const session = liveSessionService.getSessions(orgId)[0];

      const analytics = liveAnalyticsService.getSessionAnalytics(session.id, orgId);
      expect(analytics).toBeTruthy();
      expect(analytics?.pollResponsesCount).toBeDefined();
      expect(analytics?.questionResponsesCount).toBeDefined();
      expect(analytics?.handsRaisedCount).toBeGreaterThanOrEqual(0);
      expect(analytics?.chatMessagesCount).toBeGreaterThanOrEqual(1);
      expect(analytics?.durationMinutes).toBeGreaterThan(0);
      expect(analytics?.totalParticipants).toBeGreaterThanOrEqual(1);

      const teacherLog = liveAnalyticsService.getTeacherTeachingLog(
        teacherSession.userId,
        orgId
      );
      expect(teacherLog.teacherId).toBe(teacherSession.userId);
      expect(teacherLog.totalHoursTaught).toBeGreaterThanOrEqual(0);
      expect(teacherLog.totalPollsLaunched).toBeGreaterThanOrEqual(1);
      expect(teacherLog.totalQuestionsAsked).toBeGreaterThanOrEqual(1);
    });

    runner.it('strictly enforces multi-tenant boundary isolation', () => {
      const foreignSessions = liveSessionService.getSessions(otherOrgSession.organizationId);
      expect(foreignSessions.length).toBe(0);

      // Attempting to access an org-the-great-garden session from another tenant returns undefined
      const session = liveSessionService.getSessions(orgId)[0];
      const blocked = liveSessionService.getSessionById(session.id, otherOrgSession.organizationId);
      expect(blocked).toBe(undefined);
    });
  });
}

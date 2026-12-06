/**
 * The Great Garden School OS - Parent Timetable Service (Phase 10D)
 * Provides authenticated parents access to their verified children's canonical timetable,
 * daily schedule, schedule changes, and substitute visibility with strict IDOR protection.
 */

import {
  ResolvedStudentDaySchedule,
  StudentTimetableWeeklyView,
  TimetableOperationalOverride,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { parentPortalService } from '../parents/parentPortalService';
import { studentTimetableService, MyDayOverview } from './studentTimetableService';

class ParentTimetableService {
  /**
   * Verifies that the authenticated parent is authorized to view this child's records.
   * Throws an error or returns false if unauthorized (IDOR defense).
   */
  private verifyAccess(childId: string, session: UserSession | null): boolean {
    if (!session) return false;
    // Super admin & School admin can inspect any child
    if (session.activeRole === 'super_admin' || session.activeRole === 'school_admin' || session.activeRole === 'principal') {
      return true;
    }
    return parentPortalService.verifyChildAccess(childId, session);
  }

  /**
   * Retrieves a verified child's daily schedule for any date.
   */
  public getChildDailySchedule(
    childId: string,
    dateStr: string,
    session: UserSession | null
  ): ResolvedStudentDaySchedule | null {
    if (!this.verifyAccess(childId, session)) {
      console.warn(`[ParentTimetableService] Unauthorized access attempt for childId: ${childId}`);
      return null;
    }

    return studentTimetableService.resolveDailySchedule(childId, dateStr, session);
  }

  /**
   * Retrieves a verified child's complete weekly timetable.
   */
  public getChildWeeklySchedule(
    childId: string,
    weekStartDateStr?: string,
    session?: UserSession | null
  ): StudentTimetableWeeklyView | null {
    if (!this.verifyAccess(childId, session || null)) {
      console.warn(`[ParentTimetableService] Unauthorized access attempt for childId: ${childId}`);
      return null;
    }

    return studentTimetableService.resolveWeeklySchedule(childId, weekStartDateStr, session);
  }

  /**
   * Retrieves "Today's Schedule" & active notices for a child.
   */
  public getChildTodaySchedule(
    childId: string,
    session: UserSession | null
  ): MyDayOverview | null {
    if (!this.verifyAccess(childId, session)) {
      return null;
    }

    return studentTimetableService.getMyDaySchedule(childId, session);
  }

  /**
   * Retrieves operational schedule changes & upcoming notifications affecting the child's class.
   */
  public getChildScheduleChanges(
    childId: string,
    session: UserSession | null
  ): TimetableOperationalOverride[] {
    if (!this.verifyAccess(childId, session)) {
      return [];
    }

    return studentTimetableService.getScheduleChangesForStudent(childId, session);
  }

  /**
   * Exports child's weekly timetable as CSV.
   */
  public exportChildTimetableCsv(
    childId: string,
    session: UserSession | null
  ): string {
    if (!this.verifyAccess(childId, session)) {
      return '';
    }

    return studentTimetableService.exportWeeklyTimetableCsv(childId, session);
  }
}

export const parentTimetableService = new ParentTimetableService();

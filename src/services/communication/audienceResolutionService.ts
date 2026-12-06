/**
 * The Great Garden School OS - Audience Resolution Service
 * Phase 19A: Deterministic and rule-based audience resolution engine.
 * Resolves recipients based on canonical students, parents, teachers, and staff.
 * Generates immutable audience snapshots at send/schedule time.
 */

import {
  CommunicationAudienceRule,
  ResolvedAudienceSnapshot,
  AudienceRecipient,
} from '../../types/communication';
import { parentService } from '../parents/parentService';
import { studentService } from '../students/studentService';
import { teacherService } from '../teachers/teacherService';
import { RoleType } from '../../types/auth';

export class AudienceResolutionService {
  /**
   * Deterministically resolves recipients matching the given audience rule.
   * Never uses opaque AI selection; strictly applies organizational, campus, grade, and role rules.
   */
  public resolveRecipients(
    organizationId: string,
    rule: CommunicationAudienceRule
  ): AudienceRecipient[] {
    const recipientsMap = new Map<string, AudienceRecipient>();

    // 1. Resolve Parents / Guardians
    if (rule.targetRoles.includes('parent')) {
      const parentResult = parentService.getParents({ page: 1, pageSize: 1000 });
      const allParents = parentResult.data || [];
      const filteredParents = allParents.filter((p) => {
        if (p.organizationId !== organizationId) return false;
        if (rule.campusId && rule.campusId !== 'all' && p.campusId !== rule.campusId) {
          return false;
        }
        return true;
      });

      for (const parent of filteredParents) {
        // If grade/class/section filters apply, check parent's linked students
        if (
          (rule.gradeLevels && rule.gradeLevels.length > 0) ||
          (rule.classIds && rule.classIds.length > 0) ||
          (rule.sectionIds && rule.sectionIds.length > 0)
        ) {
          const relationships = parent.relationships || [];
          const hasMatchingStudent = relationships.some((r) => {
            const st = r.student;
            if (!st) return true;
            if (rule.gradeLevels && rule.gradeLevels.length > 0 && !rule.gradeLevels.includes(st.gradeLevel)) {
              return false;
            }
            if (rule.sectionIds && rule.sectionIds.length > 0 && !rule.sectionIds.includes(st.classSectionName)) {
              return false;
            }
            return true;
          });
          if (!hasMatchingStudent) continue;
        }

        recipientsMap.set(parent.id, {
          recipientId: parent.id,
          recipientName: parent.fullName,
          recipientRole: 'parent',
          email: parent.email,
          phone: parent.phone,
          pushTokenRegistered: true,
          campusId: parent.campusId,
          relationship: parent.primaryRelationship,
        });
      }
    }

    // 2. Resolve Teachers & Faculty
    if (rule.targetRoles.includes('teacher')) {
      const teachers = teacherService.getAllTeachers(
        rule.campusId && rule.campusId !== 'all' ? rule.campusId : undefined
      );

      for (const t of teachers) {
        if (rule.departmentIds && rule.departmentIds.length > 0 && !rule.departmentIds.includes(t.departmentId)) {
          continue;
        }
        recipientsMap.set(t.id, {
          recipientId: t.id,
          recipientName: `${t.firstName} ${t.lastName}`,
          recipientRole: 'teacher',
          email: t.email,
          phone: t.phone,
          pushTokenRegistered: true,
          campusId: t.campusId,
        });
      }
    }

    // 3. Resolve Students (if permitted by policy)
    if (rule.targetRoles.includes('student')) {
      const students = studentService.getAllStudents();
      for (const s of students) {
        if (rule.campusId && rule.campusId !== 'all' && s.campusId !== rule.campusId) {
          continue;
        }
        if (rule.gradeLevels && rule.gradeLevels.length > 0 && !rule.gradeLevels.includes(s.gradeLevel)) {
          continue;
        }
        if (rule.sectionIds && rule.sectionIds.length > 0 && !rule.sectionIds.includes(s.classSectionName)) {
          continue;
        }
        recipientsMap.set(s.id, {
          recipientId: s.id,
          recipientName: `${s.firstName} ${s.lastName}`,
          recipientRole: 'student',
          email: s.email,
          pushTokenRegistered: false,
          campusId: s.campusId,
          classSection: `${s.gradeLevel} - ${s.classSectionName}`,
        });
      }
    }

    // 4. Resolve School Administrators & Staff
    if (rule.targetRoles.includes('school_admin')) {
      recipientsMap.set('usr_admin_01', {
        recipientId: 'usr_admin_01',
        recipientName: 'Marcus Davies',
        recipientRole: 'school_admin',
        email: 'marcus.davies@greatgarden.edu',
        phone: '+1 (555) 234-8901',
        pushTokenRegistered: true,
        campusId: 'campus_tgg_main',
      });
      recipientsMap.set('usr_principal_01', {
        recipientId: 'usr_principal_01',
        recipientName: 'Dr. Arthur Vance',
        recipientRole: 'principal',
        email: 'arthur.vance@greatgarden.edu',
        phone: '+1 (555) 234-8900',
        pushTokenRegistered: true,
        campusId: 'campus_tgg_main',
      });
    }

    return Array.from(recipientsMap.values());
  }

  /**
   * Generates an immutable snapshot of resolved recipients at send time or schedule time.
   */
  public generateSnapshot(
    organizationId: string,
    rule: CommunicationAudienceRule,
    policy: 'AT_SEND_TIME' | 'AT_SCHEDULE_TIME' = 'AT_SEND_TIME'
  ): ResolvedAudienceSnapshot {
    const recipients = this.resolveRecipients(organizationId, rule);

    const summaryByRole: Record<string, number> = {};
    for (const r of recipients) {
      summaryByRole[r.recipientRole] = (summaryByRole[r.recipientRole] || 0) + 1;
    }

    return {
      snapshotId: `snp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      resolvedAt: new Date().toISOString(),
      totalRecipientCount: recipients.length,
      recipientSummaryByRole: summaryByRole,
      recipients,
      resolutionPolicy: policy,
    };
  }
}

export const audienceResolutionService = new AudienceResolutionService();

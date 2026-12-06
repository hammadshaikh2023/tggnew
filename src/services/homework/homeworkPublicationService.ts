/**
 * The Great Garden School OS - Homework Publication & Scheduling Engine
 * Executes idempotent scheduled publication checks, deadline notifications,
 * and dispatch triggers.
 */

import { HomeworkModel } from '../../types/homework';
import { notificationService } from '../notification/notificationService';
import { auditLogger } from '../audit/auditService';
import { UserSession } from '../../types/auth';

export class HomeworkPublicationService {
  /**
   * Evaluates scheduled homework items and auto-publishes those whose scheduledPublishAt timestamp has elapsed.
   * Returns list of modified homework items.
   */
  public static checkAndPublishScheduled(
    homeworkList: HomeworkModel[],
    systemSession?: UserSession
  ): {
    updatedList: HomeworkModel[];
    publishedCount: number;
    newlyPublished: HomeworkModel[];
  } {
    const now = new Date();
    const nowIso = now.toISOString();
    let publishedCount = 0;
    const newlyPublished: HomeworkModel[] = [];

    const updatedList = homeworkList.map((hw) => {
      if (hw.status === 'scheduled' && hw.scheduledPublishAt) {
        const scheduledDate = new Date(hw.scheduledPublishAt);
        if (scheduledDate <= now) {
          publishedCount++;
          const publishedItem: HomeworkModel = {
            ...hw,
            status: 'published',
            publishedAt: nowIso,
            updatedAt: nowIso,
            versions: [
              ...hw.versions,
              {
                versionNumber: hw.currentVersion + 1,
                changedAt: nowIso,
                changedById: systemSession?.userId || 'system_scheduler',
                changedByName: systemSession?.fullName || 'Automated Assignment Scheduler',
                changedByRole: 'system',
                changeReason: 'Scheduled release window triggered automated publication.',
                changedFields: ['status', 'publishedAt'],
                snapshotSummary: `Auto-published on ${now.toLocaleDateString()}`,
              },
            ],
            currentVersion: hw.currentVersion + 1,
          };

          newlyPublished.push(publishedItem);

          // Dispatch multi-channel notification to class
          notificationService.send({
            title: `New Homework Assigned: ${publishedItem.title}`,
            message: `${publishedItem.teacherName} assigned "${publishedItem.title}" for ${publishedItem.subjectName} (${publishedItem.className} - ${publishedItem.sectionName || 'All Sections'}). Due: ${publishedItem.dueDate}`,
            channels: ['in_app', 'email'],
            priority: publishedItem.priority === 'urgent' ? 'urgent' : 'normal',
            category: 'academic',
            campusId: publishedItem.campusId,
          });

          // Audit log
          if (systemSession) {
            auditLogger.log(
              systemSession,
              'HOMEWORK_PUBLISHED',
              'Homework',
              publishedItem.id,
              publishedItem.title,
              {
                autoPublished: true,
                scheduledFor: hw.scheduledPublishAt,
                subjectCode: publishedItem.subjectCode,
                className: publishedItem.className,
              }
            );
          }

          return publishedItem;
        }
      }
      return hw;
    });

    return {
      updatedList,
      publishedCount,
      newlyPublished,
    };
  }
}

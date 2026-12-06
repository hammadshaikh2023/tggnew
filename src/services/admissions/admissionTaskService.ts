/**
 * The Great Garden School OS - Admissions Task Management Service
 * Tracks staff verification tasks, follow-up deadlines, and completion statuses.
 */

import { AdmissionsTask, AdmissionTaskStatus } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_ADMISSIONS_TASKS } from './admissionsSeedData';

const STORAGE_KEY_TASKS = 'tgg_admission_tasks';

class AdmissionTaskService {
  private tasks: AdmissionsTask[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_TASKS);
      this.tasks = stored ? JSON.parse(stored) : [...SEED_ADMISSIONS_TASKS];
    } catch {
      this.tasks = [...SEED_ADMISSIONS_TASKS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(this.tasks));
    } catch (e) {
      console.warn('Failed to persist admissions tasks', e);
    }
  }

  public getTasks(params?: {
    organizationId?: string;
    campusId?: string;
    applicationId?: string;
    assignedUserId?: string;
    status?: AdmissionTaskStatus;
  }): AdmissionsTask[] {
    let result = [...this.tasks];

    if (params?.organizationId) {
      result = result.filter((t) => t.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      result = result.filter((t) => t.campusId === params.campusId);
    }
    if (params?.applicationId) {
      result = result.filter((t) => t.applicationId === params.applicationId);
    }
    if (params?.assignedUserId) {
      result = result.filter((t) => t.assignedUserId === params.assignedUserId);
    }
    if (params?.status) {
      result = result.filter((t) => t.status === params.status);
    }

    return result;
  }

  public createTask(
    payload: Omit<AdmissionsTask, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): AdmissionsTask {
    const newTask: AdmissionsTask = {
      ...payload,
      id: `task_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.tasks.unshift(newTask);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Desk'),
      'ADMISSION_TASK_CREATED' as any,
      'AdmissionsTask' as any,
      newTask.id,
      newTask.title,
      newTask,
      null,
      `Created admissions task: ${newTask.title} (assigned to ${newTask.assignedUserName})`
    );

    return newTask;
  }

  public updateTaskStatus(
    id: string,
    status: AdmissionTaskStatus,
    session?: UserSession | null
  ): AdmissionsTask {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) throw new Error(`Task ${id} not found.`);

    task.status = status;
    if (status === 'COMPLETED') {
      task.completedAt = new Date().toISOString();
      task.completedByUserId = session?.userId || 'system';
      task.completedByUserName = session?.fullName || 'Admissions Officer';
    }

    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Officer'),
      'ADMISSION_TASK_UPDATED' as any,
      'AdmissionsTask' as any,
      task.id,
      task.title,
      { status },
      null,
      `Updated task ${task.title} to ${status}`
    );

    return task;
  }
}

export const admissionTaskService = new AdmissionTaskService();

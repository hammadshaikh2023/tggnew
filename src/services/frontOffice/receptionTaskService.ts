/**
 * The Great Garden School OS - Reception Task Service
 * Phase 19B: Front desk operational task assignments, visitor preparation reminders,
 * document collection, and VIP escort delegations.
 */

import {
  ReceptionTask,
  ReceptionTaskCategory,
  TaskPriority,
  TaskStatus,
} from '../../types/frontOffice';
import { SEED_RECEPTION_TASKS } from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_front_office_tasks_v1';

export class ReceptionTaskService {
  private tasks: ReceptionTask[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.tasks = JSON.parse(stored);
      } else {
        this.tasks = [...SEED_RECEPTION_TASKS];
        this.saveToStorage();
      }
    } catch {
      this.tasks = [...SEED_RECEPTION_TASKS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tasks));
    } catch {
      // ignore
    }
  }

  public generateTaskNumber(organizationId: string): string {
    const year = new Date().getFullYear();
    const count = this.tasks.filter((t) => t.organizationId === organizationId).length + 1;
    return `TGG-TSK-${year}-${String(count).padStart(6, '0')}`;
  }

  public getTasks(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: TaskStatus;
      category?: ReceptionTaskCategory;
      priority?: TaskPriority;
      assignedToUserId?: string;
      searchQuery?: string;
    }
  ): ReceptionTask[] {
    let result = this.tasks.filter((t) => t.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'ALL') {
        result = result.filter((t) => t.campusId === filters.campusId);
      }
      if (filters.status) {
        result = result.filter((t) => t.status === filters.status);
      }
      if (filters.category) {
        result = result.filter((t) => t.category === filters.category);
      }
      if (filters.priority) {
        result = result.filter((t) => t.priority === filters.priority);
      }
      if (filters.assignedToUserId) {
        result = result.filter((t) => t.assignedToUserId === filters.assignedToUserId);
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (t) =>
            t.taskNumber.toLowerCase().includes(query) ||
            t.title.toLowerCase().includes(query) ||
            t.description.toLowerCase().includes(query) ||
            (t.assignedToUserName && t.assignedToUserName.toLowerCase().includes(query))
        );
      }
    }

    return result.sort((a, b) => {
      // Urgent / Open tasks first
      if (a.status === 'OPEN' && b.status !== 'OPEN') return -1;
      if (b.status === 'OPEN' && a.status !== 'OPEN') return 1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }

  public getTaskById(organizationId: string, id: string): ReceptionTask | undefined {
    return this.tasks.find((t) => t.id === id && t.organizationId === organizationId);
  }

  public createTask(
    data: {
      organizationId: string;
      campusId: string;
      title: string;
      description: string;
      category: ReceptionTaskCategory;
      priority: TaskPriority;
      assignedToUserId?: string;
      assignedToUserName?: string;
      dueDate: string;
      relatedEntityRef?: string;
    },
    session: UserSession
  ): ReceptionTask {
    const now = new Date().toISOString();
    const taskNumber = this.generateTaskNumber(data.organizationId);

    const newTask: ReceptionTask = {
      id: `tsk_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      taskNumber,
      organizationId: data.organizationId,
      campusId: data.campusId,
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      assignedToUserId: data.assignedToUserId,
      assignedToUserName: data.assignedToUserName,
      dueDate: data.dueDate,
      status: 'OPEN',
      relatedEntityRef: data.relatedEntityRef,
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.unshift(newTask);
    this.saveToStorage();

    auditService.logAction(
      session,
      'create',
      'reception_tasks',
      newTask.id,
      `Created reception task ${newTask.taskNumber}: ${newTask.title}`,
      { organizationId: data.organizationId, campusId: data.campusId }
    );

    return newTask;
  }

  public updateTaskStatus(id: string, status: TaskStatus, session: UserSession): ReceptionTask | null {
    const index = this.tasks.findIndex((t) => t.id === id && t.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.tasks[index];
    const now = new Date().toISOString();
    const isCompleted = status === 'COMPLETED';

    const updated: ReceptionTask = {
      ...existing,
      status,
      completedAt: isCompleted ? now : existing.completedAt,
      completedBy: isCompleted ? session.fullName || session.userId : existing.completedBy,
      updatedAt: now,
    };

    this.tasks[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'manage',
      'reception_tasks',
      id,
      `Updated reception task ${updated.taskNumber} status to ${status}`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public completeTask(id: string, session: UserSession): ReceptionTask | null {
    return this.updateTaskStatus(id, 'COMPLETED', session);
  }
}

export const receptionTaskService = new ReceptionTaskService();

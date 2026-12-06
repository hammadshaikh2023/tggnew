/**
 * The Great Garden School OS - Message Thread Service
 * Phase 19A: Direct 1-to-1 messaging, class/section group messaging,
 * attachments, read receipts, and moderation controls.
 */

import {
  MessageThread,
  DirectMessage,
  GroupMessageGroup,
  CommunicationAttachment,
} from '../../types/communication';
import {
  SEED_MESSAGE_THREADS,
  SEED_DIRECT_MESSAGES,
  SEED_GROUP_MESSAGE_GROUPS,
} from '../../db/communicationSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const THREADS_KEY = 'tgg_message_threads_v1';
const MESSAGES_KEY = 'tgg_direct_messages_v1';
const GROUPS_KEY = 'tgg_group_message_groups_v1';

export class MessageThreadService {
  private threads: MessageThread[] = [];
  private messages: DirectMessage[] = [];
  private groups: GroupMessageGroup[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedThreads = localStorage.getItem(THREADS_KEY);
      this.threads = storedThreads ? JSON.parse(storedThreads) : [...SEED_MESSAGE_THREADS];

      const storedMessages = localStorage.getItem(MESSAGES_KEY);
      this.messages = storedMessages ? JSON.parse(storedMessages) : [...SEED_DIRECT_MESSAGES];

      const storedGroups = localStorage.getItem(GROUPS_KEY);
      this.groups = storedGroups ? JSON.parse(storedGroups) : [...SEED_GROUP_MESSAGE_GROUPS];
    } catch {
      this.threads = [...SEED_MESSAGE_THREADS];
      this.messages = [...SEED_DIRECT_MESSAGES];
      this.groups = [...SEED_GROUP_MESSAGE_GROUPS];
    }
  }

  private saveThreads(): void {
    try {
      localStorage.setItem(THREADS_KEY, JSON.stringify(this.threads));
    } catch {}
  }

  private saveMessages(): void {
    try {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(this.messages));
    } catch {}
  }

  private saveGroups(): void {
    try {
      localStorage.setItem(GROUPS_KEY, JSON.stringify(this.groups));
    } catch {}
  }

  public getThreadsForUser(
    organizationId: string,
    userId: string,
    filters?: {
      threadType?: 'DIRECT' | 'GROUP';
      isArchived?: boolean;
      searchQuery?: string;
    }
  ): MessageThread[] {
    let result = this.threads.filter(
      (t) => t.organizationId === organizationId && t.participantIds.includes(userId)
    );

    if (filters) {
      if (filters.threadType) {
        result = result.filter((t) => t.threadType === filters.threadType);
      }
      if (filters.isArchived !== undefined) {
        result = result.filter((t) => (t.isArchivedByUser[userId] || false) === filters.isArchived);
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        result = result.filter(
          (t) =>
            (t.title && t.title.toLowerCase().includes(query)) ||
            t.lastMessageSnippet.toLowerCase().includes(query) ||
            t.participants.some((p) => p.name.toLowerCase().includes(query)) ||
            (t.studentContext && t.studentContext.studentName.toLowerCase().includes(query))
        );
      }
    }

    return result.sort(
      (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );
  }

  public getThreadById(organizationId: string, threadId: string): MessageThread | undefined {
    return this.threads.find((t) => t.organizationId === organizationId && t.id === threadId);
  }

  public getMessagesForThread(threadId: string): DirectMessage[] {
    return this.messages
      .filter((m) => m.threadId === threadId && !m.isSoftDeleted)
      .sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
  }

  public sendMessage(
    threadId: string,
    currentUser: UserSession,
    body: string,
    attachments: CommunicationAttachment[] = []
  ): DirectMessage {
    const thread = this.threads.find((t) => t.id === threadId);
    if (!thread) throw new Error('Message thread not found');
    if (thread.status === 'LOCKED') throw new Error('This message thread is locked by an administrator');

    const cUserId = currentUser.userId || currentUser.id || 'usr_anonymous';
    const cUserName = currentUser.fullName || currentUser.name || 'Anonymous';
    const cUserRole = currentUser.activeRole || currentUser.role || 'school_admin';

    // Check if group is locked for replies
    if (thread.groupId) {
      const group = this.groups.find((g) => g.id === thread.groupId);
      if (group && group.isLockedForReplies && !group.moderatorIds.includes(cUserId)) {
        throw new Error('This group is set to broadcast-only; only moderators can post.');
      }
    }

    const now = new Date().toISOString();
    const newMessage: DirectMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      threadId,
      organizationId: thread.organizationId,
      senderId: cUserId,
      senderName: cUserName,
      senderRole: cUserRole,
      body,
      attachments,
      sentAt: now,
      deliveredAt: now,
      status: 'SENT',
    };

    this.messages.push(newMessage);
    this.saveMessages();

    // Update thread metadata
    thread.lastMessageSnippet = body.slice(0, 80);
    thread.lastMessageAt = now;
    thread.lastMessageSenderId = cUserId;
    thread.updatedAt = now;

    // Increment unread count for other participants
    for (const pId of thread.participantIds) {
      if (pId !== cUserId) {
        thread.unreadCountByUser[pId] = (thread.unreadCountByUser[pId] || 0) + 1;
      }
    }
    this.saveThreads();

    return newMessage;
  }

  public markThreadAsRead(threadId: string, userId: string): void {
    const thread = this.threads.find((t) => t.id === threadId);
    if (thread) {
      thread.unreadCountByUser[userId] = 0;
      this.saveThreads();
    }

    const now = new Date().toISOString();
    let modified = false;
    for (const msg of this.messages) {
      if (msg.threadId === threadId && msg.senderId !== userId && msg.status !== 'READ') {
        msg.status = 'READ';
        msg.readAt = now;
        modified = true;
      }
    }
    if (modified) {
      this.saveMessages();
    }
  }

  public createDirectThread(
    organizationId: string,
    campusId: string,
    currentUser: UserSession,
    otherUser: { id: string; name: string; role: any; avatarUrl?: string },
    studentContext?: { studentId: string; studentName: string; gradeClass: string },
    initialMessage?: string
  ): MessageThread {
    const cUserId = currentUser.userId || currentUser.id || 'usr_anonymous';
    const cUserName = currentUser.fullName || currentUser.name || 'Anonymous';
    const cUserRole = currentUser.activeRole || currentUser.role || 'school_admin';

    // Check if an existing 1-to-1 thread exists between these two users
    const existing = this.threads.find(
      (t) =>
        t.organizationId === organizationId &&
        t.threadType === 'DIRECT' &&
        t.participantIds.includes(cUserId) &&
        t.participantIds.includes(otherUser.id) &&
        (!studentContext || t.studentContext?.studentId === studentContext.studentId)
    );

    if (existing) {
      if (initialMessage) {
        this.sendMessage(existing.id, currentUser, initialMessage);
      }
      return existing;
    }

    const now = new Date().toISOString();
    const newThreadId = `th_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newThread: MessageThread = {
      id: newThreadId,
      organizationId,
      campusId,
      threadType: 'DIRECT',
      title: `${otherUser.name} & ${cUserName}`,
      participantIds: [cUserId, otherUser.id],
      participants: [
        {
          id: cUserId,
          name: cUserName,
          role: cUserRole,
        },
        {
          id: otherUser.id,
          name: otherUser.name,
          role: otherUser.role,
          avatarUrl: otherUser.avatarUrl,
        },
      ],
      studentContext,
      lastMessageSnippet: initialMessage || 'Conversation started',
      lastMessageAt: now,
      lastMessageSenderId: cUserId,
      unreadCountByUser: {
        [cUserId]: 0,
        [otherUser.id]: initialMessage ? 1 : 0,
      },
      isMutedByUser: {},
      isArchivedByUser: {},
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    this.threads.unshift(newThread);
    this.saveThreads();

    if (initialMessage) {
      this.sendMessage(newThreadId, currentUser, initialMessage);
    }

    return newThread;
  }

  public getGroups(organizationId: string, campusId?: string): GroupMessageGroup[] {
    return this.groups.filter(
      (g) =>
        g.organizationId === organizationId &&
        (!campusId || campusId === 'all' || g.campusId === campusId) &&
        g.status === 'ACTIVE'
    );
  }

  public createGroup(
    groupData: Omit<GroupMessageGroup, 'id' | 'createdAt' | 'status'>,
    currentUser: UserSession
  ): GroupMessageGroup {
    const now = new Date().toISOString();
    const newGroup: GroupMessageGroup = {
      ...groupData,
      id: `grp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      status: 'ACTIVE',
      createdAt: now,
    };

    this.groups.push(newGroup);
    this.saveGroups();

    const cUserId = currentUser.userId || currentUser.id || 'usr_anonymous';
    const cUserName = currentUser.fullName || currentUser.name || 'Anonymous';
    const cUserRole = currentUser.activeRole || currentUser.role || 'school_admin';

    // Create associated thread for group
    const threadId = `th_grp_${newGroup.id}`;
    const newThread: MessageThread = {
      id: threadId,
      organizationId: newGroup.organizationId,
      campusId: newGroup.campusId,
      threadType: 'GROUP',
      groupId: newGroup.id,
      title: newGroup.name,
      participantIds: newGroup.participantIds,
      participants: newGroup.participantIds.map((pId) => ({
        id: pId,
        name: pId === cUserId ? cUserName : `Member (${pId})`,
        role: cUserRole,
      })),
      lastMessageSnippet: 'Group created',
      lastMessageAt: now,
      lastMessageSenderId: cUserId,
      unreadCountByUser: {},
      isMutedByUser: {},
      isArchivedByUser: {},
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    this.threads.unshift(newThread);
    this.saveThreads();

    return newGroup;
  }

  public toggleMute(threadId: string, userId: string): boolean {
    const thread = this.threads.find((t) => t.id === threadId);
    if (!thread) return false;

    thread.isMutedByUser[userId] = !thread.isMutedByUser[userId];
    this.saveThreads();
    return thread.isMutedByUser[userId];
  }

  public toggleArchive(threadId: string, userId: string): boolean {
    const thread = this.threads.find((t) => t.id === threadId);
    if (!thread) return false;

    thread.isArchivedByUser[userId] = !thread.isArchivedByUser[userId];
    this.saveThreads();
    return thread.isArchivedByUser[userId];
  }
}

export const messageThreadService = new MessageThreadService();

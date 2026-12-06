/**
 * The Great Garden School OS - LMS Discussion Service
 * Phase 20A: Course Discussions, Posts, Teacher Moderation & Privacy Isolation.
 */

import { LearningDiscussion, DiscussionPost, DiscussionStatus } from '../../types/lms';
import { UserSession } from '../../types/auth';
import { lmsAuditService } from './lmsAuditService';

class LMSDiscussionService {
  private discussions: LearningDiscussion[] = [];
  private posts: DiscussionPost[] = [];

  constructor() {
    this.loadFromStorage();
    if (this.discussions.length === 0) {
      this.seedInitialDiscussions();
    }
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const d = localStorage.getItem('tgg_lms_discussions');
        if (d) this.discussions = JSON.parse(d);
        const p = localStorage.getItem('tgg_lms_discussion_posts');
        if (p) this.posts = JSON.parse(p);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_discussions', JSON.stringify(this.discussions));
        localStorage.setItem('tgg_lms_discussion_posts', JSON.stringify(this.posts));
      }
    } catch {
      // Memory fallback
    }
  }

  public getDiscussionsByCourse(courseId: string): LearningDiscussion[] {
    return this.discussions.filter((d) => d.courseId === courseId);
  }

  public getDiscussionById(discussionId: string): LearningDiscussion | undefined {
    return this.discussions.find((d) => d.id === discussionId);
  }

  public createDiscussion(
    payload: Omit<LearningDiscussion, 'id' | 'postCount' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LearningDiscussion {
    const newDisc: LearningDiscussion = {
      ...payload,
      id: `disc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      postCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.discussions.unshift(newDisc);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newDisc.organizationId,
        campusId: newDisc.campusId,
        action: 'DISCUSSION_CREATED',
        entity: 'DISCUSSION',
        entityId: newDisc.id,
        after: newDisc,
      },
      session
    );

    return newDisc;
  }

  public updateDiscussionStatus(
    discussionId: string,
    status: DiscussionStatus,
    session?: UserSession | null
  ): LearningDiscussion | undefined {
    const idx = this.discussions.findIndex((d) => d.id === discussionId);
    if (idx === -1) return undefined;

    this.discussions[idx].status = status;
    this.discussions[idx].updatedAt = new Date().toISOString();
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: this.discussions[idx].organizationId,
        campusId: this.discussions[idx].campusId,
        action: `DISCUSSION_STATUS_${status}`,
        entity: 'DISCUSSION',
        entityId: discussionId,
      },
      session
    );

    return this.discussions[idx];
  }

  public getPosts(discussionId: string, includeModerated: boolean = false): DiscussionPost[] {
    return this.posts
      .filter((p) => p.discussionId === discussionId && (includeModerated || !p.isModerated))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  public addPost(
    payload: Omit<DiscussionPost, 'id' | 'isModerated' | 'pinned' | 'createdAt'>,
    session?: UserSession | null
  ): DiscussionPost {
    const disc = this.getDiscussionById(payload.discussionId);
    if (!disc) throw new Error('Discussion not found');
    if (disc.status === 'LOCKED') throw new Error('This discussion has been locked by the teacher.');

    const newPost: DiscussionPost = {
      ...payload,
      id: `pst-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      isModerated: false,
      pinned: false,
      createdAt: new Date().toISOString(),
    };

    this.posts.push(newPost);
    disc.postCount += 1;
    disc.updatedAt = new Date().toISOString();
    this.saveToStorage();

    return newPost;
  }

  public moderatePost(
    postId: string,
    isModerated: boolean,
    reason: string,
    session?: UserSession | null
  ): DiscussionPost | undefined {
    const post = this.posts.find((p) => p.id === postId);
    if (!post) return undefined;

    post.isModerated = isModerated;
    post.moderatedReason = reason;
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: session?.organizationId || 'org-main',
        campusId: session?.campusId || 'campus-main',
        action: isModerated ? 'POST_MODERATED_HIDDEN' : 'POST_MODERATION_RESTORED',
        entity: 'DISCUSSION',
        entityId: post.discussionId,
        reason,
      },
      session
    );

    return post;
  }

  public togglePinPost(postId: string): DiscussionPost | undefined {
    const post = this.posts.find((p) => p.id === postId);
    if (!post) return undefined;

    post.pinned = !post.pinned;
    this.saveToStorage();
    return post;
  }

  private seedInitialDiscussions() {
    const orgId = 'org-main';
    const campusId = 'campus-main';

    const disc1: LearningDiscussion = {
      id: 'disc-501',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      lessonId: 'les-201',
      topic: 'Question Forum: Photosystem II vs Photosystem I Wavelengths',
      prompt: 'Share your questions or reflections regarding why P680 and P700 absorb distinct red wavelengths. What evolutionary advantages does this confer?',
      status: 'OPEN',
      pinned: true,
      postCount: 2,
      createdAt: '2026-09-02T12:00:00Z',
      updatedAt: '2026-09-02T14:00:00Z',
    };

    this.discussions = [disc1];

    const post1: DiscussionPost = {
      id: 'pst-601',
      discussionId: 'disc-501',
      authorId: 'stu-001',
      authorName: 'Aiden Montgomery',
      authorRole: 'STUDENT',
      content: 'Does P700 absorb slightly lower energy photons than P680 because wavelength is inversely proportional to photon energy?',
      isModerated: false,
      pinned: false,
      createdAt: '2026-09-02T13:00:00Z',
    };

    const post2: DiscussionPost = {
      id: 'pst-602',
      discussionId: 'disc-501',
      authorId: 'tch-001',
      authorName: 'Dr. Evelyn Reed',
      authorRole: 'TEACHER',
      content: 'Precisely, Aiden! Using E = hc / λ, 700 nm corresponds to lower energy than 680 nm. P700 re-energizes electrons that have already lost some potential across the cytochrome b6f complex.',
      parentId: 'pst-601',
      isModerated: false,
      pinned: true,
      createdAt: '2026-09-02T13:30:00Z',
    };

    this.posts = [post1, post2];
    this.saveToStorage();
  }
}

export const lmsDiscussionService = new LMSDiscussionService();

/**
 * The Great Garden School OS - IT Knowledge Base Service
 * Phase 19D: Self-service IT articles, procedure guides,
 * role-targeted audience visibility, voting, and version control.
 */

import {
  ITKnowledgeArticle,
  ITKnowledgeArticleStatus,
  ITKnowledgeAudience,
} from '../../types/itServiceDesk';
import { SEED_KNOWLEDGE_ARTICLES } from '../../db/itServiceDeskSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_KB = 'tgg_it_knowledge_articles_v1';

export class ITKnowledgeService {
  private articles: ITKnowledgeArticle[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_KB);
      if (stored) {
        this.articles = JSON.parse(stored);
      } else {
        this.articles = [...SEED_KNOWLEDGE_ARTICLES];
        this.saveToStorage();
      }
    } catch {
      this.articles = [...SEED_KNOWLEDGE_ARTICLES];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_KB, JSON.stringify(this.articles));
    } catch {
      // ignore
    }
  }

  public getArticles(filters?: {
    category?: ITKnowledgeArticle['category'];
    status?: ITKnowledgeArticleStatus;
    audience?: ITKnowledgeAudience;
    search?: string;
  }): ITKnowledgeArticle[] {
    return this.articles.filter((a) => {
      if (filters?.category && a.category !== filters.category) return false;
      if (filters?.status && a.status !== filters.status) return false;
      if (filters?.audience && a.audience !== 'ALL' && a.audience !== filters.audience) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          a.articleNumber.toLowerCase().includes(query) ||
          a.title.toLowerCase().includes(query) ||
          a.content.toLowerCase().includes(query) ||
          a.steps.some((s) => s.toLowerCase().includes(query))
        );
      }
      return true;
    });
  }

  public getArticleById(id: string): ITKnowledgeArticle | undefined {
    const article = this.articles.find((a) => a.id === id || a.articleNumber === id);
    if (article) {
      article.viewCount += 1;
      this.saveToStorage();
    }
    return article;
  }

  public publishArticle(
    payload: {
      title: string;
      category: ITKnowledgeArticle['category'];
      content: string;
      steps: string[];
      audience: ITKnowledgeAudience;
    },
    session: UserSession
  ): ITKnowledgeArticle {
    const nextNum = 1000 + this.articles.length + 1;
    const articleNumber = `KB-${nextNum}`;
    const id = `kb-${Date.now()}`;
    const now = new Date().toISOString();

    const newArticle: ITKnowledgeArticle = {
      id,
      articleNumber,
      title: payload.title.trim(),
      category: payload.category,
      content: payload.content.trim(),
      steps: payload.steps.filter((s) => s.trim().length > 0),
      audience: payload.audience,
      authorName: session.fullName || 'IT Technical Author',
      reviewerName: session.fullName,
      version: 1,
      status: 'PUBLISHED',
      viewCount: 0,
      helpfulVotes: 0,
      lastReviewedDate: now.split('T')[0],
      createdAt: now,
      updatedAt: now,
    };

    this.articles.unshift(newArticle);
    this.saveToStorage();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newArticle.id,
      `IT Knowledge article published: ${articleNumber} (${payload.title})`
    );

    return newArticle;
  }

  public voteHelpful(articleId: string): ITKnowledgeArticle {
    const article = this.articles.find((a) => a.id === articleId);
    if (!article) throw new Error(`Article not found: ${articleId}`);

    article.helpfulVotes += 1;
    this.saveToStorage();
    return article;
  }
}

export const itKnowledgeService = new ITKnowledgeService();

/**
 * The Great Garden School OS - Homework Mobile REST API Gateway (Phase 9D)
 * Simulated native-standard mobile API endpoints for React Native / Flutter apps,
 * PWA Background Sync workers, ETag caching, rate limits, and batch payload handling.
 */

import {
  MobileApiResponse,
  MobileHomeworkSyncRequest,
  MobileHomeworkSyncResponse,
  OfflineHomeworkDraft,
  OfflineSubmissionDraft,
} from '../../../types/homeworkOffline';
import { HomeworkModel, HomeworkFilterParams } from '../../../types/homework';
import { homeworkService } from '../homeworkService';
import { homeworkSubmissionService } from '../homeworkSubmissionService';
import { serverHomeworkSyncService } from '../offline/serverHomeworkSyncService';
import { UserSession } from '../../../types/auth';

export interface MobileConfigResponse {
  apiVersion: string;
  maxFileUploadBytes: number;
  allowedFileMimeTypes: string[];
  maxBatchSyncItems: number;
  syncIntervalMs: number;
  offlineDraftRetentionDays: number;
  features: {
    offlineDrafts: boolean;
    rubricGrading: boolean;
    audioSubmissions: boolean;
    videoSubmissions: boolean;
    bulkGrading: boolean;
  };
}

class HomeworkMobileApiService {
  private static instance: HomeworkMobileApiService;

  private constructor() {}

  public static getInstance(): HomeworkMobileApiService {
    if (!HomeworkMobileApiService.instance) {
      HomeworkMobileApiService.instance = new HomeworkMobileApiService();
    }
    return HomeworkMobileApiService.instance;
  }

  /**
   * GET /api/v1/homework/mobile/config
   */
  public async getMobileConfig(): Promise<MobileApiResponse<MobileConfigResponse>> {
    return {
      success: true,
      statusCode: 200,
      message: 'Mobile runtime configuration loaded',
      data: {
        apiVersion: 'v1.4.0',
        maxFileUploadBytes: 26214400, // 25 MB
        allowedFileMimeTypes: [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/webp',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'audio/mpeg',
          'audio/wav',
          'video/mp4',
        ],
        maxBatchSyncItems: 100,
        syncIntervalMs: 30000,
        offlineDraftRetentionDays: 30,
        features: {
          offlineDrafts: true,
          rubricGrading: true,
          audioSubmissions: true,
          videoSubmissions: true,
          bulkGrading: true,
        },
      },
      meta: {
        timestamp: new Date().toISOString(),
        eTag: 'W/"hw_mobile_cfg_v1"',
      },
    };
  }

  /**
   * GET /api/v1/homework/feed
   * Query homework feed with pagination, filtering, and caching
   */
  public async getHomeworkFeed(
    params: HomeworkFilterParams & { page?: number; limit?: number },
    session: UserSession
  ): Promise<MobileApiResponse<HomeworkModel[]>> {
    const all = homeworkService.getAllHomework(params, session);
    const page = params.page || 1;
    const limit = params.limit || 20;
    const startIndex = (page - 1) * limit;
    const paginated = all.slice(startIndex, startIndex + limit);

    return {
      success: true,
      statusCode: 200,
      message: 'Homework feed retrieved successfully',
      data: paginated,
      meta: {
        page,
        limit,
        total: all.length,
        timestamp: new Date().toISOString(),
        eTag: `W/"hw_feed_${all.length}_${all[0]?.updatedAt || '0'}"`,
      },
    };
  }

  /**
   * GET /api/v1/homework/:id
   */
  public async getHomeworkDetail(id: string, session?: UserSession): Promise<MobileApiResponse<HomeworkModel | null>> {
    const hw = homeworkService.getHomeworkById(id);
    if (!hw) {
      return {
        success: false,
        statusCode: 404,
        message: `Homework #${id} not found`,
        data: null,
      };
    }

    return {
      success: true,
      statusCode: 200,
      message: 'Homework loaded',
      data: hw,
      meta: {
        timestamp: new Date().toISOString(),
        eTag: `W/"hw_detail_${hw.id}_${hw.currentVersion}"`,
      },
    };
  }

  /**
   * POST /api/v1/homework/sync/batch
   * Unified Mobile/PWA offline batch synchronization endpoint
   */
  public async syncBatch(
    payload: MobileHomeworkSyncRequest,
    _clientToken?: string
  ): Promise<MobileApiResponse<MobileHomeworkSyncResponse>> {
    const syncRes = await serverHomeworkSyncService.processMobileBatchSync(payload);

    return {
      success: syncRes.status !== 'rejected',
      statusCode: syncRes.status === 'rejected' ? 400 : syncRes.status === 'conflict' ? 409 : 200,
      message:
        syncRes.status === 'full_success'
          ? 'All offline operations synchronized successfully'
          : syncRes.status === 'conflict'
          ? 'Synchronized with conflicts detected'
          : 'Sync rejected due to validation errors',
      data: syncRes,
      meta: {
        timestamp: syncRes.serverTimestamp,
      },
    };
  }
}

export const homeworkMobileApiService = HomeworkMobileApiService.getInstance();

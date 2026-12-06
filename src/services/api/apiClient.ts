/**
 * The Great Garden School OS - Centralized Typed API Client
 * Phase 22G: Unified Frontend-Backend Bridge with Reactive Connectivity State
 *
 * Provides typed HTTP communication with server-authoritative endpoints,
 * automated Bearer token attachment, correlation ID injection, and
 * reactive backend/PostgreSQL health status tracking.
 */

import { authService } from '../auth/authService';

export interface BackendState {
  isServerReachable: boolean;
  databaseConfigured: boolean;
  databaseConnected: boolean;
  databaseLatencyMs: number;
  environment: string;
  uptimeSeconds: number;
  lastCheckedAt: string | null;
  activeRoleAuthorized: boolean;
}

export interface ApiClientOptions {
  headers?: Record<string, string>;
  skipAuth?: boolean;
  timeoutMs?: number;
}

class ApiClient {
  private static instance: ApiClient;
  private baseUrl = '/api/v1';
  private backendState: BackendState = {
    isServerReachable: false,
    databaseConfigured: false,
    databaseConnected: false,
    databaseLatencyMs: 0,
    environment: 'development',
    uptimeSeconds: 0,
    lastCheckedAt: null,
    activeRoleAuthorized: true,
  };
  private stateListeners: Array<(state: BackendState) => void> = [];
  private checkInterval: any = null;

  private constructor() {
    // Only start polling in browser environments
    if (typeof window !== 'undefined') {
      this.checkHealth();
      this.checkInterval = setInterval(() => this.checkHealth(), 30000);
    }
  }

  public static getInstance(): ApiClient {
    if (!ApiClient.instance) {
      ApiClient.instance = new ApiClient();
    }
    return ApiClient.instance;
  }

  public getBackendState(): BackendState {
    return { ...this.backendState };
  }

  public subscribe(listener: (state: BackendState) => void): () => void {
    this.stateListeners.push(listener);
    listener(this.backendState);
    return () => {
      this.stateListeners = this.stateListeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    const state = this.getBackendState();
    this.stateListeners.forEach((fn) => fn(state));
  }

  /**
   * Health probe against /api/v1/health
   */
  public async checkHealth(): Promise<BackendState> {
    try {
      const res = await fetch(`${this.baseUrl}/health`, {
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        const data = await res.json();
        this.backendState = {
          isServerReachable: true,
          databaseConfigured: !!data.database?.configured,
          databaseConnected: !!data.database?.connected,
          databaseLatencyMs: data.database?.latencyMs ?? 0,
          environment: data.environment || 'development',
          uptimeSeconds: data.uptimeSeconds || 0,
          lastCheckedAt: new Date().toISOString(),
          activeRoleAuthorized: true,
        };
      } else {
        this.backendState.isServerReachable = false;
        this.backendState.lastCheckedAt = new Date().toISOString();
      }
    } catch {
      // In standalone client or offline
      this.backendState.isServerReachable = false;
      this.backendState.lastCheckedAt = new Date().toISOString();
    }

    this.notify();
    return this.getBackendState();
  }

  private getAuthHeaders(): Record<string, string> {
    const session = authService.getSession();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Request-Id': `req_fe_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    };

    if (session && session.token) {
      headers['Authorization'] = `Bearer ${session.token}`;
    }

    return headers;
  }

  public async get<T>(path: string, options: ApiClientOptions = {}): Promise<T> {
    const headers = {
      ...this.getAuthHeaders(),
      ...(options.headers || {}),
    };

    const res = await fetch(`${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
      method: 'GET',
      headers,
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error?.message || `Request failed with status ${res.status}`);
    }

    return res.json();
  }

  public async post<T>(path: string, body: any, options: ApiClientOptions = {}): Promise<T> {
    const headers = {
      ...this.getAuthHeaders(),
      ...(options.headers || {}),
    };

    const res = await fetch(`${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error?.message || `Request failed with status ${res.status}`);
    }

    return res.json();
  }

  public async put<T>(path: string, body: any, options: ApiClientOptions = {}): Promise<T> {
    const headers = {
      ...this.getAuthHeaders(),
      ...(options.headers || {}),
    };

    const res = await fetch(`${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error?.message || `Request failed with status ${res.status}`);
    }

    return res.json();
  }

  public async delete<T>(path: string, options: ApiClientOptions = {}): Promise<T> {
    const headers = {
      ...this.getAuthHeaders(),
      ...(options.headers || {}),
    };

    const res = await fetch(`${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
      method: 'DELETE',
      headers,
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error?.message || `Request failed with status ${res.status}`);
    }

    return res.json();
  }
}

export const apiClient = ApiClient.getInstance();

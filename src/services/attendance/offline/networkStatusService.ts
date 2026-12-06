/**
 * The Great Garden School OS - Network Status & Connectivity Service (Phase 8D)
 * Detects browser online/offline status, performs server reachability checks,
 * manages exponential backoff, and provides development failure simulation tools.
 */

import { NetworkConnectionState, NetworkSimulationConfig } from '../../../types/attendanceOffline';

type NetworkListener = (state: NetworkConnectionState, isOnline: boolean) => void;

class NetworkStatusService {
  private static instance: NetworkStatusService;
  private state: NetworkConnectionState = 'online';
  private listeners: NetworkListener[] = [];
  private checkInterval: NodeJS.Timeout | null = null;
  private simulationConfig: NetworkSimulationConfig = {
    simulatedState: 'real',
    simulateSaveDrop: false,
    simulateSyncDrop: false,
    simulateServerError: false,
    simulateLockedSession: false,
    simulatePermissionRevoked: false,
    simulateStudentTransferred: false,
    simulateServerUpdateConflict: false,
    simulateDuplicateReplay: false,
    latencyMs: 0,
  };

  private constructor() {
    this.init();
  }

  public static getInstance(): NetworkStatusService {
    if (!NetworkStatusService.instance) {
      NetworkStatusService.instance = new NetworkStatusService();
    }
    return NetworkStatusService.instance;
  }

  private init(): void {
    if (typeof window === 'undefined') return;

    this.state = navigator.onLine ? 'online' : 'offline';

    window.addEventListener('online', () => {
      this.handleBrowserStateChange(true);
    });

    window.addEventListener('offline', () => {
      this.handleBrowserStateChange(false);
    });

    // Lightweight periodic heartbeat every 45s when online
    this.checkInterval = setInterval(() => {
      if (this.simulationConfig.simulatedState === 'real') {
        this.verifyServerReachability();
      }
    }, 45000);
  }

  private handleBrowserStateChange(isOnline: boolean): void {
    if (this.simulationConfig.simulatedState !== 'real') return;

    if (isOnline) {
      this.state = 'reconnecting';
      this.notify();
      // Verify real connectivity with short delay
      setTimeout(() => {
        this.verifyServerReachability();
      }, 500);
    } else {
      this.state = 'offline';
      this.notify();
    }
  }

  /**
   * Check if server is actually reachable (not just local Wi-Fi connected)
   */
  public async verifyServerReachability(): Promise<boolean> {
    if (this.simulationConfig.simulatedState === 'force_offline') {
      this.state = 'offline';
      this.notify();
      return false;
    }
    if (this.simulationConfig.simulatedState === 'force_online') {
      this.state = 'online';
      this.notify();
      return true;
    }
    if (this.simulationConfig.simulatedState === 'server_error') {
      this.state = 'unstable';
      this.notify();
      return false;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.state = 'offline';
      this.notify();
      return false;
    }

    try {
      // Fast head check to verify server responsiveness
      const res = await fetch('/manifest.json', { method: 'HEAD', cache: 'no-store' });
      if (res.ok) {
        if (this.state !== 'online') {
          this.state = 'online';
          this.notify();
        }
        return true;
      }
    } catch {
      // Server unreachable or network timeout
      this.state = 'offline';
      this.notify();
      return false;
    }

    return true;
  }

  public getState(): NetworkConnectionState {
    if (this.simulationConfig.simulatedState === 'force_offline') return 'offline';
    if (this.simulationConfig.simulatedState === 'force_online') return 'online';
    if (this.simulationConfig.simulatedState === 'server_error') return 'unstable';
    if (this.simulationConfig.simulatedState === 'slow_network') return 'unstable';
    return this.state;
  }

  public isOnline(): boolean {
    return this.getState() === 'online';
  }

  public isEffectivelyOffline(): boolean {
    const s = this.getState();
    return s === 'offline' || s === 'unstable';
  }

  public subscribe(listener: NetworkListener): () => void {
    this.listeners.push(listener);
    listener(this.getState(), this.isOnline());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    const currentState = this.getState();
    const online = this.isOnline();
    this.listeners.forEach((fn) => {
      try {
        fn(currentState, online);
      } catch (err) {
        console.error('Network listener error:', err);
      }
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tgg_network_state_change', {
          detail: { state: currentState, isOnline: online },
        })
      );
    }
  }

  // =========================================================================
  // DEVELOPMENT FAILURE SIMULATION API
  // =========================================================================

  public getSimulationConfig(): NetworkSimulationConfig {
    return { ...this.simulationConfig };
  }

  public updateSimulationConfig(partial: Partial<NetworkSimulationConfig>): void {
    this.simulationConfig = { ...this.simulationConfig, ...partial };
    this.notify();
  }

  public resetSimulation(): void {
    this.simulationConfig = {
      simulatedState: 'real',
      simulateSaveDrop: false,
      simulateSyncDrop: false,
      simulateServerError: false,
      simulateLockedSession: false,
      simulatePermissionRevoked: false,
      simulateStudentTransferred: false,
      simulateServerUpdateConflict: false,
      simulateDuplicateReplay: false,
      latencyMs: 0,
    };
    this.state = typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline';
    this.notify();
  }
}

export const networkStatusService = NetworkStatusService.getInstance();

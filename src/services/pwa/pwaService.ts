/**
 * The Great Garden School OS - PWA Lifecycle & Service Worker Controller
 */

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

class PwaService {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private isInstallable = false;
  private listeners: Array<(installable: boolean) => void> = [];

  constructor() {
    this.init();
  }

  private init() {
    if (typeof window === 'undefined') return;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.isInstallable = true;
      this.notify();
    });

    window.addEventListener('appinstalled', () => {
      this.isInstallable = false;
      this.deferredPrompt = null;
      this.notify();
    });

    this.registerServiceWorker();
  }

  private async registerServiceWorker() {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        const isDev =
          (typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV) ||
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1' ||
          window.location.hostname.startsWith('ais-dev-');

        if (isDev) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((reg) => reg.unregister()));
          return;
        }

        await navigator.serviceWorker.register('/sw.js');
      } catch {
        // Dev environment fallback
      }
    }
  }

  public getIsInstallable(): boolean {
    return this.isInstallable;
  }

  public async promptInstall(): Promise<boolean> {
    if (!this.deferredPrompt) return false;
    await this.deferredPrompt.prompt();
    const choice = await this.deferredPrompt.userChoice;
    this.deferredPrompt = null;
    this.isInstallable = false;
    this.notify();
    return choice.outcome === 'accepted';
  }

  public subscribe(listener: (installable: boolean) => void): () => void {
    this.listeners.push(listener);
    listener(this.isInstallable);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l(this.isInstallable));
  }
}

export const pwaService = new PwaService();

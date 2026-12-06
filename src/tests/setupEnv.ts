/**
 * The Great Garden School OS - Test Environment Polyfills
 * Sets up headless storage polyfills before any service modules are evaluated.
 */

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'test';
}
if (!process.env.DATABASE_MODE) {
  process.env.DATABASE_MODE = 'demo';
}

const memoryStore = new Map<string, string>();

export const mockLocalStorage = {
  getItem: (key: string) => memoryStore.get(key) || null,
  setItem: (key: string, val: string) => { memoryStore.set(key, String(val)); },
  removeItem: (key: string) => { memoryStore.delete(key); },
  clear: () => { memoryStore.clear(); },
  key: (index: number) => Array.from(memoryStore.keys())[index] || null,
  get length() { return memoryStore.size; },
};

(globalThis as any).localStorage = mockLocalStorage;

if (typeof (globalThis as any).window === 'undefined') {
  (globalThis as any).window = globalThis;
}
(globalThis as any).window.localStorage = mockLocalStorage;

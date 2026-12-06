/**
 * The Great Garden School OS - High-Performance Execution Utilities
 * Phase 22D: Scalability, Timing Benchmarks, Bounded LRU Cache, Debouncing & Batch Processing
 */

export interface TimingMeasurement<T> {
  name: string;
  durationMs: number;
  result: T;
}

/**
 * High-resolution synchronous execution timing measurement.
 */
export function measureSync<T>(name: string, fn: () => T): TimingMeasurement<T> {
  const start = performance.now();
  const result = fn();
  const end = performance.now();
  return {
    name,
    durationMs: end - start,
    result,
  };
}

/**
 * High-resolution asynchronous execution timing measurement.
 */
export async function measureAsync<T>(name: string, fn: () => Promise<T>): Promise<TimingMeasurement<T>> {
  const start = performance.now();
  const result = await fn();
  const end = performance.now();
  return {
    name,
    durationMs: end - start,
    result,
  };
}

/**
 * Debounce utility with trailing execution and immediate cancellation.
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  waitMs: number
): ((...args: Parameters<T>) => void) & { cancel: () => void } {
  let timer: any = null;

  const debounced = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, waitMs);
  };

  debounced.cancel = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return debounced;
}

interface CacheNode<V> {
  value: V;
  expiresAt: number;
}

/**
 * Bounded LRU Cache with individual entry TTL expiration.
 * Enforces bounded memory footprint to prevent memory leaks in long-lived browser sessions.
 */
export class BoundedLRUCache<K, V> {
  private map: Map<K, CacheNode<V>> = new Map();
  private readonly maxCapacity: number;
  private readonly defaultTtlMs: number;

  constructor(maxCapacity: number = 200, defaultTtlMs: number = 60_000) {
    this.maxCapacity = Math.max(1, maxCapacity);
    this.defaultTtlMs = Math.max(1, defaultTtlMs);
  }

  public get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;

    // Check TTL expiration
    if (Date.now() > node.expiresAt) {
      this.map.delete(key);
      return undefined;
    }

    // Refresh recency in Map (delete and re-insert)
    this.map.delete(key);
    this.map.set(key, node);
    return node.value;
  }

  public set(key: K, value: V, ttlMs?: number): void {
    const effectiveTtl = ttlMs !== undefined ? Math.max(1, ttlMs) : this.defaultTtlMs;
    const expiresAt = Date.now() + effectiveTtl;

    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxCapacity) {
      // Evict least-recently used (first item in Map iterator)
      const firstKey = this.map.keys().next().value;
      if (firstKey !== undefined) {
        this.map.delete(firstKey);
      }
    }

    this.map.set(key, { value, expiresAt });
  }

  public has(key: K): boolean {
    return this.get(key) !== undefined;
  }

  public delete(key: K): boolean {
    return this.map.delete(key);
  }

  public deleteMatching(predicate: (key: K) => boolean): number {
    let count = 0;
    for (const key of Array.from(this.map.keys())) {
      if (predicate(key)) {
        this.map.delete(key);
        count++;
      }
    }
    return count;
  }

  public clear(): void {
    this.map.clear();
  }

  public size(): number {
    return this.map.size;
  }
}

/**
 * Executes array processing in bounded chunks to prevent main-thread or event-loop starvation.
 */
export async function processInBatches<T, R>(
  items: T[],
  batchSize: number,
  worker: (batch: T[]) => Promise<R[]> | R[]
): Promise<R[]> {
  const safeBatchSize = Math.max(1, batchSize);
  const results: R[] = [];

  for (let i = 0; i < items.length; i += safeBatchSize) {
    const chunk = items.slice(i, i + safeBatchSize);
    const chunkResults = await worker(chunk);
    results.push(...chunkResults);
  }

  return results;
}

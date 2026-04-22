/**
 * Cache Manager with TTL
 * Implements in-memory caching with time-to-live expiration
 */

import crypto from 'crypto';

export interface CacheEntry<T> {
  data: T;
  createdAt: number;
  ttl: number;
}

/**
 * Generate cache key from inputs
 */
export function generateCacheKey(
  caseType: string,
  userQuery: string,
  context: string = ''
): string {
  const combined = `${caseType}:${userQuery}:${context}`;
  return crypto.createHash('sha256').update(combined).digest('hex');
}

/**
 * Simple LRU Cache with TTL support
 */
export class CacheManager<T> {
  private cache: Map<string, CacheEntry<T>> = new Map();
  private readonly maxSize: number;
  private readonly defaultTTL: number; // in milliseconds

  constructor(maxSize: number = 100, defaultTTL: number = 5 * 60 * 1000) {
    this.maxSize = maxSize;
    this.defaultTTL = defaultTTL;

    // Clean up expired entries every minute
    this.startCleanupInterval();
  }

  /**
   * Set a cache entry
   */
  set(key: string, data: T, ttl: number = this.defaultTTL): void {
    // Remove oldest entry if cache is full
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      data,
      createdAt: Date.now(),
      ttl,
    });
  }

  /**
   * Get a cache entry (returns null if expired or not found)
   */
  get(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if expired
    const age = Date.now() - entry.createdAt;
    if (age > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  /**
   * Check if key exists and is not expired
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Clear specific entry
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clear all entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Get cache stats
   */
  getStats(): { size: number; maxSize: number; entries: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      entries: this.cache.size,
    };
  }

  /**
   * Clean up expired entries
   */
  private cleanupExpired(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      const age = now - entry.createdAt;
      if (age > entry.ttl) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => this.cache.delete(key));

    if (keysToDelete.length > 0) {
      console.log(`🧹 Cache cleanup: Removed ${keysToDelete.length} expired entries`);
    }
  }

  /**
   * Start periodic cleanup interval
   */
  private startCleanupInterval(): void {
    // Clean up every minute
    setInterval(() => {
      this.cleanupExpired();
    }, 60 * 1000);
  }
}

/**
 * Global cache instance for responses (default: 5-10 minute TTL)
 */
export const responseCache = new CacheManager<string>(
  100,
  10 * 60 * 1000 // 10 minutes
);

/**
 * Clear all caches (useful for testing)
 */
export function clearAllCaches(): void {
  responseCache.clear();
}

/**
 * Get all cache stats
 */
export function getCacheStats() {
  return {
    responseCache: responseCache.getStats(),
  };
}

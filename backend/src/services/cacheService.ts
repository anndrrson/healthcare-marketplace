/**
 * Cache Service
 * Centralized caching layer using Redis to reduce database load
 *
 * TTL Guidelines:
 * - Doctor search results: 5 minutes (frequent updates from crowdsourcing)
 * - Crowdsource stats: 10 minutes (aggregated data, less volatile)
 * - Procedure mappings: 1 hour (static data, rarely changes)
 * - Geocoding results: 24 hours (rarely changes)
 */

import { getRedisClient } from '../config/redis.js';
import { logger } from '../utils/logger.js';
import type { RedisClientType } from 'redis';

// TTL constants in seconds
export const CACHE_TTL = {
  DOCTOR_SEARCH: 5 * 60,        // 5 minutes
  CROWDSOURCE_STATS: 10 * 60,   // 10 minutes
  PROCEDURE_MAPPINGS: 60 * 60,  // 1 hour
  GEOCODING: 24 * 60 * 60,      // 24 hours
  BATCH_STATS: 10 * 60,         // 10 minutes for batch operations
} as const;

// Cache key prefixes
export const CACHE_PREFIX = {
  DOCTOR_SEARCH: 'search',
  CROWDSOURCE_STATS: 'crowdsource:stats',
  BATCH_STATS: 'crowdsource:batch',
  PROCEDURE_MAPPINGS: 'procedures',
  GEOCODING: 'geo',
} as const;

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
}

class CacheService {
  private redis: RedisClientType | null = null;
  private stats = { hits: 0, misses: 0 };
  private isConnected = false;

  /**
   * Initialize the cache service
   */
  async initialize(): Promise<void> {
    try {
      this.redis = getRedisClient();
      this.isConnected = true;
      logger.info('Cache service initialized');
    } catch (error) {
      logger.warn({ error }, 'Cache service not available, falling back to no-cache mode');
      this.isConnected = false;
    }
  }

  /**
   * Check if caching is available
   */
  isAvailable(): boolean {
    return this.isConnected && this.redis !== null;
  }

  /**
   * Generate a cache key for doctor search
   */
  buildSearchKey(params: {
    country: string;
    specialty?: string;
    postal?: string;
    radius?: number;
    page?: number;
    limit?: number;
  }): string {
    const parts = [
      CACHE_PREFIX.DOCTOR_SEARCH,
      params.country,
      params.specialty || 'any',
      params.postal || 'any',
      String(params.radius || 50),
      String(params.page || 1),
      String(params.limit || 20),
    ];
    return parts.join(':');
  }

  /**
   * Generate a cache key for crowdsource stats
   */
  buildStatsKey(doctorId: string): string {
    return `${CACHE_PREFIX.CROWDSOURCE_STATS}:${doctorId}`;
  }

  /**
   * Generate a cache key for batch stats
   */
  buildBatchStatsKey(doctorIds: string[]): string {
    // Sort to ensure consistent key regardless of input order
    const sortedIds = [...doctorIds].sort();
    const hash = sortedIds.join(',');
    return `${CACHE_PREFIX.BATCH_STATS}:${hash}`;
  }

  /**
   * Get a value from cache
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.isAvailable()) {
      return null;
    }

    try {
      const value = await this.redis!.get(key);
      if (value) {
        this.stats.hits++;
        return JSON.parse(value) as T;
      }
      this.stats.misses++;
      return null;
    } catch (error) {
      logger.warn({ error, key }, 'Cache get error');
      this.stats.misses++;
      return null;
    }
  }

  /**
   * Set a value in cache with TTL
   */
  async set<T>(key: string, value: T, ttlSeconds: number): Promise<boolean> {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      await this.redis!.setEx(key, ttlSeconds, JSON.stringify(value));
      return true;
    } catch (error) {
      logger.warn({ error, key }, 'Cache set error');
      return false;
    }
  }

  /**
   * Delete a key from cache
   */
  async delete(key: string): Promise<boolean> {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      await this.redis!.del(key);
      return true;
    } catch (error) {
      logger.warn({ error, key }, 'Cache delete error');
      return false;
    }
  }

  /**
   * Delete multiple keys matching a pattern
   */
  async deletePattern(pattern: string): Promise<number> {
    if (!this.isAvailable()) {
      return 0;
    }

    try {
      let cursor = 0;
      let deletedCount = 0;

      do {
        const result = await this.redis!.scan(cursor, { MATCH: pattern, COUNT: 100 });
        cursor = result.cursor;

        if (result.keys.length > 0) {
          await this.redis!.del(result.keys);
          deletedCount += result.keys.length;
        }
      } while (cursor !== 0);

      logger.debug({ pattern, deletedCount }, 'Cache pattern delete');
      return deletedCount;
    } catch (error) {
      logger.warn({ error, pattern }, 'Cache pattern delete error');
      return 0;
    }
  }

  /**
   * Get multiple values from cache
   */
  async mget<T>(keys: string[]): Promise<Map<string, T>> {
    const result = new Map<string, T>();

    if (!this.isAvailable() || keys.length === 0) {
      return result;
    }

    try {
      const values = await this.redis!.mGet(keys);
      keys.forEach((key, index) => {
        const value = values[index];
        if (value) {
          this.stats.hits++;
          result.set(key, JSON.parse(value) as T);
        } else {
          this.stats.misses++;
        }
      });
    } catch (error) {
      logger.warn({ error }, 'Cache mget error');
    }

    return result;
  }

  /**
   * Set multiple values in cache
   */
  async mset<T>(entries: Array<{ key: string; value: T; ttl: number }>): Promise<boolean> {
    if (!this.isAvailable() || entries.length === 0) {
      return false;
    }

    try {
      const pipeline = this.redis!.multi();
      for (const { key, value, ttl } of entries) {
        pipeline.setEx(key, ttl, JSON.stringify(value));
      }
      await pipeline.exec();
      return true;
    } catch (error) {
      logger.warn({ error }, 'Cache mset error');
      return false;
    }
  }

  /**
   * Invalidate all search cache for a country
   */
  async invalidateSearchCache(countryCode: string): Promise<number> {
    return this.deletePattern(`${CACHE_PREFIX.DOCTOR_SEARCH}:${countryCode}:*`);
  }

  /**
   * Invalidate crowdsource stats cache for a doctor
   */
  async invalidateStatsCache(doctorId: string): Promise<boolean> {
    const key = this.buildStatsKey(doctorId);
    return this.delete(key);
  }

  /**
   * Get cache with fallback to fetch function
   * This is the recommended pattern for using the cache
   */
  async getOrFetch<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds: number
  ): Promise<T> {
    // Try to get from cache first
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Fetch fresh data
    const data = await fetchFn();

    // Store in cache (don't await, let it happen in background)
    this.set(key, data, ttlSeconds).catch((err) => {
      logger.warn({ err, key }, 'Failed to cache data');
    });

    return data;
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: total > 0 ? this.stats.hits / total : 0,
    };
  }

  /**
   * Reset cache statistics
   */
  resetStats(): void {
    this.stats = { hits: 0, misses: 0 };
  }
}

// Singleton instance
export const cacheService = new CacheService();

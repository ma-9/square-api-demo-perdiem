import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Cache } from 'cache-manager';
import type { AppConfig } from '../config/configuration';

/**
 * Fetch-through cache over the NestJS CacheModule store, reporting hit/miss so a
 * controller can set `X-Cache` without a second lookup. Set keys are tracked so
 * they can be invalidated by prefix (e.g. busting only the catalog on a webhook).
 */
@Injectable()
export class CacheService {
  private readonly keys = new Set<string>();
  private readonly enabled: boolean;

  constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    config: ConfigService<AppConfig, true>,
  ) {
    // A zero TTL disables caching entirely.
    this.enabled = config.get('cacheTtlSeconds', { infer: true }) > 0;
  }

  async getOrSet<T>(key: string, produce: () => Promise<T>): Promise<{ value: T; cached: boolean }> {
    if (!this.enabled) return { value: await produce(), cached: false };

    const hit = await this.cache.get<T>(key);
    if (hit !== undefined && hit !== null) return { value: hit, cached: true };

    const value = await produce();
    await this.cache.set(key, value);
    this.keys.add(key);
    return { value, cached: false };
  }

  async invalidateByPrefix(prefix: string): Promise<void> {
    for (const key of [...this.keys]) {
      if (key.startsWith(prefix)) {
        await this.cache.del(key);
        this.keys.delete(key);
      }
    }
  }

  async invalidateAll(): Promise<void> {
    for (const key of this.keys) await this.cache.del(key);
    this.keys.clear();
  }
}

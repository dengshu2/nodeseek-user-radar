import { fnv1aShard } from './hash';
import type { L1UserInfo, RadarConfig, RssUserRecord } from './types';

declare function GM_getValue<T>(key: string, fallback: T): T;
declare function GM_setValue(key: string, value: unknown): void;
declare function GM_xmlhttpRequest(details: {
  method: 'GET';
  url: string;
  timeout?: number;
  onload?: (res: { status: number; responseText: string }) => void;
  onerror?: () => void;
  ontimeout?: () => void;
}): void;

const L1_CACHE_KEY = 'ns_radar_l1_cache_v1';

interface CacheEntry<T> {
  ts: number;
  data: T;
}

class LocalL1Cache {
  private mem: Record<string, CacheEntry<L1UserInfo>> | null = null;
  private persistTimer: number | null = null;
  constructor(private ttlMs: number) {}

  private load(): Record<string, CacheEntry<L1UserInfo>> {
    if (this.mem) return this.mem;
    try {
      this.mem = JSON.parse(GM_getValue<string>(L1_CACHE_KEY, '{}') || '{}');
    } catch {
      this.mem = {};
    }
    return this.mem!;
  }

  get(uid: string): L1UserInfo | null {
    const store = this.load();
    const entry = store[uid];
    if (!entry) return null;
    if (Date.now() - entry.ts > this.ttlMs) {
      delete store[uid];
      this.persist();
      return null;
    }
    return entry.data;
  }

  set(uid: string, data: L1UserInfo): void {
    const store = this.load();
    store[uid] = { ts: Date.now(), data };
    const keys = Object.keys(store);
    if (keys.length > 600) {
      keys
        .sort((a, b) => store[a].ts - store[b].ts)
        .slice(0, 150)
        .forEach((k) => delete store[k]);
    }
    this.persist();
  }

  clear(): void {
    this.mem = {};
    if (this.persistTimer) {
      window.clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    GM_setValue(L1_CACHE_KEY, '{}');
  }

  private persist(): void {
    if (this.persistTimer) window.clearTimeout(this.persistTimer);
    this.persistTimer = window.setTimeout(() => {
      this.flush();
    }, 300);
  }

  flush(): void {
    if (this.persistTimer) {
      window.clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    if (!this.mem) return;
    try {
      GM_setValue(L1_CACHE_KEY, JSON.stringify(this.mem));
    } catch {
      // ignore storage quota errors
    }
  }
}

export class RadarDataClient {
  private l1Cache: LocalL1Cache;
  private l1Inflight = new Map<string, Promise<L1UserInfo | null>>();
  private l1FailedUntil = new Map<string, number>();
  private l1BackoffUntil = 0;
  private l1Waiters: Array<() => void> = [];
  private l1Active = 0;
  private readonly l1MaxConcurrency = 3;
  private nextSlotAt = 0;

  // L2 静态分片按 shardId ('00'..'ff') 内存 + sessionStorage 30 分钟缓存（刷新 0ms 直出）
  private shardCache = new Map<string, Record<string, RssUserRecord> | null>();
  private shardInflight = new Map<string, Promise<Record<string, RssUserRecord> | null>>();
  private readonly l2SessionTtlMs = 30 * 60 * 1000;

  private readShardSession(shardId: string): Record<string, RssUserRecord> | undefined {
    try {
      const raw = sessionStorage.getItem(`nsr_l2_${shardId}`);
      if (!raw) return undefined;
      const parsed = JSON.parse(raw) as { ts: number; data: Record<string, RssUserRecord> };
      if (Date.now() - parsed.ts > this.l2SessionTtlMs) {
        sessionStorage.removeItem(`nsr_l2_${shardId}`);
        return undefined;
      }
      this.shardCache.set(shardId, parsed.data);
      return parsed.data;
    } catch {
      return undefined;
    }
  }

  private writeShardSession(shardId: string, data: Record<string, RssUserRecord>): void {
    try {
      sessionStorage.setItem(`nsr_l2_${shardId}`, JSON.stringify({ ts: Date.now(), data }));
    } catch {
      // ignore sessionStorage quota errors
    }
  }

  constructor(private config: RadarConfig) {
    this.l1Cache = new LocalL1Cache(config.cacheTtlMs);
    window.addEventListener('pagehide', () => this.l1Cache.flush());
  }

  private async acquireL1Slot(): Promise<void> {
    if (this.l1Active >= this.l1MaxConcurrency) {
      await new Promise<void>((resolve) => this.l1Waiters.push(resolve));
    }
    this.l1Active++;
    const now = Date.now();
    const wait = Math.max(0, this.nextSlotAt - now);
    this.nextSlotAt = Math.max(now, this.nextSlotAt) + this.config.requestIntervalMs;
    if (wait > 0) {
      await new Promise((r) => setTimeout(r, wait));
    }
  }

  private releaseL1Slot(): void {
    this.l1Active--;
    const next = this.l1Waiters.shift();
    if (next) next();
  }

  clearCache(): void {
    this.l1Cache.clear();
    this.shardCache.clear();
  }

  getL1Cached(uid: string): L1UserInfo | null {
    return this.l1Cache.get(uid);
  }

  getL2Cached(username: string): RssUserRecord | null | undefined {
    if (!this.config.enableRssEnrichment || !this.config.dataBaseUrl) return null;
    const clean = username.trim().toLowerCase();
    if (!clean) return null;
    const shardId = fnv1aShard(clean);
    if (!this.shardCache.has(shardId)) {
      const fromSession = this.readShardSession(shardId);
      if (fromSession === undefined) return undefined;
    }
    const shard = this.shardCache.get(shardId);
    return shard ? (shard[clean] ?? null) : null;
  }

  fetchL1(uid: string): Promise<L1UserInfo | null> {
    const cached = this.l1Cache.get(uid);
    if (cached) return Promise.resolve(cached);
    const now = Date.now();
    if (now < this.l1BackoffUntil) return Promise.resolve(null);
    const failedUntil = this.l1FailedUntil.get(uid) || 0;
    if (now < failedUntil) return Promise.resolve(null);
    const existing = this.l1Inflight.get(uid);
    if (existing) return existing;

    const task = (async (): Promise<L1UserInfo | null> => {
      await this.acquireL1Slot();
      if (Date.now() < this.l1BackoffUntil) return null;
      try {
        const resp = await fetch(`/api/account/getInfo/${encodeURIComponent(uid)}`, {
          method: 'GET',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
        if (resp.status === 429 || resp.status === 403) {
          // 触发站内限流/风控时全局退避 30 秒，避免持续打接口
          const retryAfter = Number(resp.headers.get('Retry-After') || 0);
          const pauseMs = retryAfter > 0 ? Math.min(120000, retryAfter * 1000) : 30000;
          this.l1BackoffUntil = Date.now() + pauseMs;
          this.l1FailedUntil.set(uid, Date.now() + 5 * 60 * 1000);
          return null;
        }
        if (!resp.ok) {
          this.l1FailedUntil.set(uid, Date.now() + 5 * 60 * 1000);
          return null;
        }
        const json = await resp.json();
        if (json?.success && json?.detail) {
          const detail: L1UserInfo = {
            created_at: json.detail.created_at,
            coin: Number(json.detail.coin || 0),
            stardust: Number(json.detail.stardust || 0),
            nPost: Number(json.detail.nPost || 0),
            nComment: Number(json.detail.nComment || 0),
            fans: Number(json.detail.fans || 0),
            follows: Number(json.detail.follows || 0),
            rank: typeof json.detail.rank === 'number' ? json.detail.rank : undefined,
            isAdmin: Boolean(json.detail.isAdmin),
          };
          this.l1Cache.set(uid, detail);
          return detail;
        }
        this.l1FailedUntil.set(uid, Date.now() + 5 * 60 * 1000);
        return null;
      } catch {
        this.l1FailedUntil.set(uid, Date.now() + 60 * 1000);
        return null;
      } finally {
        this.releaseL1Slot();
        this.l1Inflight.delete(uid);
      }
    })();

    this.l1Inflight.set(uid, task);
    return task;
  }

  async fetchL2(username: string): Promise<RssUserRecord | null> {
    if (!this.config.enableRssEnrichment || !this.config.dataBaseUrl) {
      return null;
    }
    const clean = username.trim().toLowerCase();
    if (!clean) return null;

    const shardId = fnv1aShard(clean);
    const shard = await this.fetchShard(shardId);
    if (!shard) return null;
    return shard[clean] ?? null;
  }

  private fetchShard(shardId: string): Promise<Record<string, RssUserRecord> | null> {
    if (this.shardCache.has(shardId)) {
      return Promise.resolve(this.shardCache.get(shardId) ?? null);
    }
    const fromSession = this.readShardSession(shardId);
    if (fromSession !== undefined) {
      return Promise.resolve(fromSession);
    }
    const existing = this.shardInflight.get(shardId);
    if (existing) return existing;

    const base = this.config.dataBaseUrl.replace(/\/+$/, '');
    const url = `${base}/shards/${shardId}.json`;

    const promise = new Promise<Record<string, RssUserRecord> | null>((resolve) => {
      try {
        GM_xmlhttpRequest({
          method: 'GET',
          url,
          timeout: 5000,
          onload: (res) => {
            if (res.status >= 200 && res.status < 300) {
              try {
                const parsed = JSON.parse(res.responseText) as Record<string, RssUserRecord>;
                this.shardCache.set(shardId, parsed);
                this.writeShardSession(shardId, parsed);
                resolve(parsed);
                return;
              } catch {
                // fall through
              }
            }
            if (res.status === 404) {
              this.shardCache.set(shardId, null);
            }
            resolve(null);
          },
          onerror: () => {
            resolve(null);
          },
          ontimeout: () => {
            resolve(null);
          },
        });
      } catch {
        resolve(null);
      }
    }).finally(() => {
      this.shardInflight.delete(shardId);
    });

    this.shardInflight.set(shardId, promise);
    return promise;
  }
}

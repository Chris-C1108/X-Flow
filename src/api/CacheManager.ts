import { log } from '../utils/Logger';
import type { UnifiedVideoItem } from './adapters/SiteAdapter';

export interface QueryState {
    isAnimeOnly: boolean;
    range: string;
    sort: string;
    category?: string;
    perPage?: number;
    [key: string]: any;
}

export interface CacheEntry {
    items: UnifiedVideoItem[];
    nextCursor: string;
    hasMore: boolean;
    updatedAt: number;
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const DEFAULT_TTL = 5 * 60_000; // 5 minutes
export const STORAGE_CACHE_PREFIX = 'xflow_cache_v3_';
export const CACHE_INDEX_KEY = 'xflow_cache_v3_lru_index';
export const MAX_CACHE_ENTRIES = 20;

function resolveDefaultStorage(): StorageLike | null {
    try {
        return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
    } catch {
        return null;
    }
}

export class CacheManager {
    private store = new Map<string, CacheEntry>();
    private readonly storage: StorageLike | null;
    private readonly maxEntries: number;

    constructor(storage?: StorageLike | null, maxEntries: number = MAX_CACHE_ENTRIES) {
        this.storage = storage === undefined ? resolveDefaultStorage() : storage;
        this.maxEntries = Math.max(1, maxEntries);
    }

    public makeKey(q: QueryState): string {
        const parts = [
            q.isAnimeOnly ? '1' : '0',
            q.range || 'daily',
            q.sort || 'favorite',
            q.category || '',
            q.perPage ?? 50,
        ];

        // Safely append any extra filter parameters in alphabetical order
        const extraKeys = Object.keys(q).filter(k =>
            k !== 'isAnimeOnly' && k !== 'range' && k !== 'sort' &&
            k !== 'category' && k !== 'perPage'
        ).sort();

        extraKeys.forEach(k => {
            if (q[k] !== undefined && q[k] !== null) {
                parts.push(`${k}:${q[k]}`);
            }
        });

        return parts.join('|');
    }

    public get(q: QueryState, ttlMs: number = DEFAULT_TTL): CacheEntry | null {
        const key = this.makeKey(q);

        // 1. Try memory cache first
        let entry = this.store.get(key);

        // 2. Try sessionStorage cache fallback
        if (!entry && this.storage) {
            try {
                const raw = this.storage.getItem(STORAGE_CACHE_PREFIX + key);
                if (raw) {
                    const parsed = JSON.parse(raw) as Partial<CacheEntry> | null;
                    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.items) && typeof parsed.updatedAt === 'number') {
                        entry = parsed as CacheEntry;
                        log(`CacheManager: SessionStorage HIT for ${key}`);
                    }
                }
            } catch (err) {
                log(`CacheManager: Failed to read session cache: ${err}`);
            }
        }

        if (!entry) return null;

        // Expiration check
        if (Date.now() - entry.updatedAt > ttlMs) {
            log(`CacheManager: Cache expired for ${key}`);
            this.delete(q);
            return null;
        }

        // Refresh recency in memory and storage LRU index
        this.touchMemory(key, entry);
        this.touchStorageLru(key);
        return entry;
    }

    public set(q: QueryState, entry: CacheEntry): void {
        const key = this.makeKey(q);
        const newEntry: CacheEntry = { ...entry, updatedAt: Date.now() };

        this.touchMemory(key, newEntry);

        if (!this.storage) return;

        const payload = JSON.stringify(newEntry);
        let written = false;
        try {
            this.storage.setItem(STORAGE_CACHE_PREFIX + key, payload);
            written = true;
        } catch {
            // Quota or transient write failure: evict oldest entry once and retry
            const evicted = this.evictOldestFromStorage();
            if (evicted) {
                try {
                    this.storage.setItem(STORAGE_CACHE_PREFIX + key, payload);
                    written = true;
                } catch (retryErr) {
                    log(`CacheManager: Failed to write session cache after eviction: ${retryErr}`);
                }
            }
        }

        if (written) {
            this.touchStorageLru(key);
            log(`CacheManager: Cached ${key} (${entry.items.length} items) in sessionStorage`);
        }
    }

    public delete(q: QueryState): void {
        const key = this.makeKey(q);
        this.store.delete(key);
        if (!this.storage) return;

        try {
            this.storage.removeItem(STORAGE_CACHE_PREFIX + key);
            const nextIndex = this.readLruIndex().filter(k => k !== key);
            this.writeLruIndex(nextIndex);
        } catch {
            // ignore storage errors in restricted contexts
        }
    }

    public clear(): void {
        const keys = new Set<string>(this.store.keys());
        this.store.clear();
        if (!this.storage) return;

        try {
            for (const k of this.readLruIndex()) {
                keys.add(k);
            }
            for (const k of keys) {
                this.storage.removeItem(STORAGE_CACHE_PREFIX + k);
            }
            this.storage.removeItem(CACHE_INDEX_KEY);
        } catch {
            // ignore storage errors
        }
    }

    public hasFresh(q: QueryState, ttlMs?: number): boolean {
        return !!this.get(q, ttlMs);
    }

    private touchMemory(key: string, entry: CacheEntry): void {
        this.store.delete(key);
        this.store.set(key, entry);
        while (this.store.size > this.maxEntries) {
            const oldestKey = this.store.keys().next().value;
            if (oldestKey === undefined) break;
            this.store.delete(oldestKey);
        }
    }

    private readLruIndex(): string[] {
        if (!this.storage) return [];
        try {
            const raw = this.storage.getItem(CACHE_INDEX_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === 'string') : [];
        } catch {
            return [];
        }
    }

    private writeLruIndex(index: string[]): void {
        if (!this.storage) return;
        try {
            if (index.length === 0) {
                this.storage.removeItem(CACHE_INDEX_KEY);
            } else {
                this.storage.setItem(CACHE_INDEX_KEY, JSON.stringify(index));
            }
        } catch {
            // ignore quota errors on index write
        }
    }

    private touchStorageLru(key: string): void {
        if (!this.storage) return;
        const index = this.readLruIndex().filter(k => k !== key);
        index.push(key);
        while (index.length > this.maxEntries) {
            const evicted = index.shift();
            if (evicted !== undefined) {
                this.store.delete(evicted);
                try {
                    this.storage.removeItem(STORAGE_CACHE_PREFIX + evicted);
                } catch {
                    // ignore
                }
            }
        }
        this.writeLruIndex(index);
    }

    private evictOldestFromStorage(): string | null {
        if (!this.storage) return null;
        const index = this.readLruIndex();
        const oldest = index.shift() ?? null;
        if (oldest) {
            this.store.delete(oldest);
            try {
                this.storage.removeItem(STORAGE_CACHE_PREFIX + oldest);
            } catch {
                // ignore
            }
            this.writeLruIndex(index);
        }
        return oldest;
    }
}

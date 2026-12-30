import type { SearchResultItem } from '../types';

const CACHE_KEY = 'utube.lastSearch';

export interface CachedSearch {
  q: string;
  items: SearchResultItem[];
  nextPageToken?: string;
  updatedAt: number;
}

let memory: CachedSearch | null | undefined;

const normalize = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, ' ');

const isCachedSearch = (value: unknown): value is CachedSearch => {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.q === 'string'
    && Array.isArray(entry.items)
    && typeof entry.updatedAt === 'number'
  );
};

export function getLastSearch(): CachedSearch | null {
  if (memory !== undefined) return memory;
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) {
      memory = null;
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    memory = isCachedSearch(parsed) ? parsed : null;
  } catch {
    memory = null;
  }
  return memory;
}

export function getSearchForQuery(query: string): CachedSearch | null {
  const entry = getLastSearch();
  if (!entry) return null;
  return normalize(entry.q) === normalize(query) ? entry : null;
}

export function saveLastSearch(
  q: string,
  items: SearchResultItem[],
  nextPageToken?: string,
): CachedSearch {
  const entry: CachedSearch = {
    q: q.trim(),
    items,
    ...(nextPageToken ? { nextPageToken } : {}),
    updatedAt: Date.now(),
  };
  memory = entry;
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    /* sessionStorage may be unavailable; keep the in-memory copy */
  }
  return entry;
}

export function clearLastSearch(): void {
  memory = null;
  try {
    window.sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* sessionStorage may be unavailable */
  }
}

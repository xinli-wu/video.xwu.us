import { useEffect, useState } from 'react';
import type { ResumeState } from '../types';
import { MAX_RECENT_SEARCHES } from './constants';
import { clearLastSearch } from './searchCache';

const RECENTS_KEY = 'utube.recents';
const RESUME_KEY = 'utube.resume';
const LAST_QUERY_KEY = 'utube.lastQuery';
const LEGACY_HISTORY_KEY = 'qHistory';

const RECENTS_EVENT = 'utube:recents-changed';
const RESUME_EVENT = 'utube:resume-changed';

const normalizeQuery = (value: string): string => value.trim().replace(/\s+/g, ' ');

let recentsCache: string[] | null = null;
let resumeCache: ResumeState | null | undefined;

const readStored = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStored = (key: string, value: string): void => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* localStorage can be unavailable or full; keep the in-memory value */
  }
};

const removeStored = (key: string): void => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
};

const dispatch = (name: string): void => {
  window.dispatchEvent(new Event(name));
};

function migrateLegacyRecents(): string[] {
  const raw = readStored(LEGACY_HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const entries = parsed
      .filter((entry): entry is { q: string; t?: number } =>
        typeof entry === 'object'
        && entry !== null
        && typeof (entry as { q?: unknown }).q === 'string')
      .map((entry) => ({
        q: normalizeQuery(entry.q),
        t: typeof entry.t === 'number' ? entry.t : 0,
      }))
      .filter((entry) => entry.q.length > 0)
      .sort((a, b) => b.t - a.t);
    const unique: string[] = [];
    for (const entry of entries) {
      if (!unique.some((item) => item.toLowerCase() === entry.q.toLowerCase())) {
        unique.push(entry.q);
      }
      if (unique.length >= MAX_RECENT_SEARCHES) break;
    }
    return unique;
  } catch {
    return [];
  }
}

export function getRecents(): string[] {
  if (recentsCache) return recentsCache;
  const raw = readStored(RECENTS_KEY);
  if (raw == null) {
    recentsCache = migrateLegacyRecents();
    if (recentsCache.length > 0) {
      writeStored(RECENTS_KEY, JSON.stringify(recentsCache));
    }
    return recentsCache;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      recentsCache = [];
      return recentsCache;
    }
    const unique: string[] = [];
    for (const value of parsed) {
      if (typeof value !== 'string') continue;
      const query = normalizeQuery(value);
      if (!query) continue;
      if (!unique.some((item) => item.toLowerCase() === query.toLowerCase())) {
        unique.push(query);
      }
      if (unique.length >= MAX_RECENT_SEARCHES) break;
    }
    recentsCache = unique;
    return recentsCache;
  } catch {
    recentsCache = [];
    return recentsCache;
  }
}

function writeRecents(next: string[]): void {
  recentsCache = next;
  writeStored(RECENTS_KEY, JSON.stringify(next));
  dispatch(RECENTS_EVENT);
}

export function addRecent(value: string): void {
  const query = normalizeQuery(value);
  if (!query) return;
  const next = [
    query,
    ...getRecents().filter((item) => item.toLowerCase() !== query.toLowerCase()),
  ].slice(0, MAX_RECENT_SEARCHES);
  writeRecents(next);
}

export function removeRecent(value: string): void {
  const query = normalizeQuery(value).toLowerCase();
  writeRecents(getRecents().filter((item) => item.toLowerCase() !== query));
}

export function clearRecents(): void {
  writeRecents([]);
}

export function clearSearchHistory(): void {
  clearRecents();
  removeStored(LAST_QUERY_KEY);
  clearLastSearch();
}

export function useRecents(): string[] {
  const [recents, setRecents] = useState<string[]>(getRecents);
  useEffect(() => {
    const update = () => setRecents(getRecents());
    const onStorage = (event: StorageEvent) => {
      if (event.key === RECENTS_KEY) {
        recentsCache = null;
        update();
      }
    };
    window.addEventListener(RECENTS_EVENT, update);
    window.addEventListener('storage', onStorage);
    update();
    return () => {
      window.removeEventListener(RECENTS_EVENT, update);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return recents;
}

function isResumeState(value: unknown): value is ResumeState {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.videoId === 'string'
    && entry.videoId.length > 0
    && typeof entry.title === 'string'
    && typeof entry.channel === 'string'
    && typeof entry.poster === 'string'
    && typeof entry.time === 'number'
    && Number.isFinite(entry.time)
    && entry.time >= 0
    && typeof entry.duration === 'number'
    && Number.isFinite(entry.duration)
    && entry.duration > 0
  );
}

export function getResume(): ResumeState | null {
  if (resumeCache !== undefined) return resumeCache;
  const raw = readStored(RESUME_KEY);
  if (!raw) {
    resumeCache = null;
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    resumeCache = isResumeState(parsed) ? parsed : null;
  } catch {
    resumeCache = null;
  }
  return resumeCache;
}

export function saveResume(state: ResumeState): void {
  if (!isResumeState(state)) return;
  resumeCache = state;
  writeStored(RESUME_KEY, JSON.stringify(state));
  dispatch(RESUME_EVENT);
}

export function clearResume(): void {
  if (resumeCache === null) return;
  resumeCache = null;
  removeStored(RESUME_KEY);
  dispatch(RESUME_EVENT);
}

export function useResume(): ResumeState | null {
  const [resume, setResume] = useState<ResumeState | null>(getResume);
  useEffect(() => {
    const update = () => setResume(getResume());
    const onStorage = (event: StorageEvent) => {
      if (event.key === RESUME_KEY) {
        resumeCache = undefined;
        update();
      }
    };
    window.addEventListener(RESUME_EVENT, update);
    window.addEventListener('storage', onStorage);
    update();
    return () => {
      window.removeEventListener(RESUME_EVENT, update);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return resume;
}

export function getLastQuery(): string {
  return normalizeQuery(readStored(LAST_QUERY_KEY) ?? '');
}

export function setLastQuery(value: string): void {
  const query = normalizeQuery(value);
  if (!query) return;
  writeStored(LAST_QUERY_KEY, query);
}

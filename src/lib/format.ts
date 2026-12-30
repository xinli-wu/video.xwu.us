import { decode } from 'html-entities';
import type { SearchResultItem, VideoFormat } from '../types';

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const cleanText = (value: string | null | undefined): string =>
  decode(value ?? '');

export function formatClock(seconds: number | null | undefined, withHours = false): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const ss = String(secs).padStart(2, '0');
  if (withHours || hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${ss}`;
  }
  return `${minutes}:${ss}`;
}

const compactNumber = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatViews(count: number | null | undefined): string | null {
  if (count == null || !Number.isFinite(count)) return null;
  return `${compactNumber.format(count)} views`;
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return dateFormatter.format(date);
}

export function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return null;
  return formatClock(seconds);
}

export function formatFormatLabel(format: VideoFormat | null | undefined): string {
  if (!format) return '';
  const ext = String(format.ext || 'mp4').toUpperCase();
  if (format.width && format.height) {
    return `${ext} · ${format.width}×${format.height}`;
  }
  return ext;
}

export function isLiveItem(item: Pick<SearchResultItem, 'liveBroadcastContent'> | null | undefined): boolean {
  return item?.liveBroadcastContent === 'live' || item?.liveBroadcastContent === 'upcoming';
}

import axios from 'axios';
import { SERVER_URL } from '../config';
import type { ResolveResponse, SearchResponse } from '../types';

export async function searchVideos(
  q: string,
  pageToken?: string,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const { data } = await axios.get<SearchResponse>(`${SERVER_URL}/search`, {
    signal,
    params: {
      q,
      ...(pageToken ? { pageToken } : {}),
    },
  });
  return data;
}

export async function resolveVideo(v: string, signal?: AbortSignal): Promise<ResolveResponse> {
  const { data } = await axios.get<ResolveResponse>(`${SERVER_URL}/resolve`, {
    signal,
    params: { v },
  });
  return data;
}

export function thumbnailUrl(url: string): string {
  return `${SERVER_URL}/thumbnail?url=${encodeURIComponent(url)}`;
}

export function captionTrackUrl(videoId: string, trackId: string): string {
  const params = new URLSearchParams({ v: videoId, track: trackId });
  return `${SERVER_URL}/captions?${params.toString()}`;
}

export function isAbortError(error: unknown): boolean {
  return (
    axios.isCancel(error)
    || (error instanceof DOMException && error.name === 'AbortError')
  );
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { error?: string } | undefined)?.error;
    if (message) return message;
  }
  return fallback;
}

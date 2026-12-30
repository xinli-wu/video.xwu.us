export type LiveBroadcastContent = 'live' | 'upcoming' | 'none';

export interface SearchResultItem {
  videoId: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  viewCount: number | null;
  duration: number | null;
  liveBroadcastContent: LiveBroadcastContent;
}

export interface SearchResponse {
  items: SearchResultItem[];
  nextPageToken?: string;
}

export interface VideoInfo {
  id: string;
  title: string;
  thumbnail: string;
  duration: number;
  author: string;
  channel: string;
  isLive: boolean;
}

export interface VideoFormat {
  formatId: string;
  ext: string;
  mimeType: string;
  width?: number;
  height?: number;
}

export interface CaptionTrack {
  id: string;
  language: string;
  label: string;
  kind: 'manual' | 'auto';
}

export interface ResolveResponse {
  info: VideoInfo;
  format: VideoFormat | null;
  captions: CaptionTrack[];
  playback?: 'native' | 'embed';
}

export interface ResumeState {
  videoId: string;
  title: string;
  channel: string;
  poster: string;
  time: number;
  duration: number;
}

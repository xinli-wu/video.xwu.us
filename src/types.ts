export interface SearchResultItem {
  videoId: string;
  title: string;
  thumbnail: string;
}

export interface SearchResponse {
  items: SearchResultItem[];
}

export interface VideoInfo {
  id: string;
  title: string;
  thumbnail: string;
  duration: number;
  author: string;
}

export interface VideoFormat {
  formatId: string;
  ext: string;
  mimeType: string;
  width?: number;
  height?: number;
}

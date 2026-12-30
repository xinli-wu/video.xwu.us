export function watchPath(videoId: string, query?: string): string {
  const params = new URLSearchParams({ v: videoId });
  if (query?.trim()) params.set('q', query.trim());
  return `/watch?${params.toString()}`;
}

export function searchPath(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return '/search';
  const params = new URLSearchParams({ q: trimmed });
  return `/search?${params.toString()}`;
}

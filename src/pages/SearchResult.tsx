import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { AlertIcon, GridIcon, ListIcon, SearchIcon } from '../components/Icons';
import VideoCard from '../components/VideoCard';
import { isAbortError, searchVideos } from '../lib/api';
import { SAMPLE_QUERIES } from '../lib/constants';
import { searchPath } from '../lib/links';
import { saveLastSearch } from '../lib/searchCache';
import { addRecent, setLastQuery } from '../lib/storage';
import type { SearchResultItem } from '../types';

type Status = 'idle' | 'loading' | 'loaded' | 'error';
type MoreStatus = 'idle' | 'loading' | 'error';
type ViewMode = 'grid' | 'list';

function SkeletonGrid({ count, layout }: { count: number; layout: ViewMode }) {
  return (
    <div className="results-grid" data-layout={layout} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="sk-card" key={index}>
          <div className="sk-thumb skeleton" />
          <div className="sk-lines">
            <div className="sk-line is-title skeleton w-90" />
            <div className="sk-line skeleton w-64" />
            <div className="sk-line skeleton w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}

function QuickSearchChips() {
  return (
    <div className="chip-row">
      {SAMPLE_QUERIES.map((query) => (
        <Link className="chip" key={query} to={searchPath(query)}>
          <SearchIcon />
          {query}
        </Link>
      ))}
    </div>
  );
}

function SearchResultContent({ q }: { q: string }) {
  const [items, setItems] = useState<SearchResultItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>();
  const [status, setStatus] = useState<Status>(q ? 'loading' : 'idle');
  const [loadMoreStatus, setLoadMoreStatus] = useState<MoreStatus>('idle');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [retryNonce, setRetryNonce] = useState(0);
  const loadMoreControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.title = q ? `Search: ${q} · uTube` : 'Search · uTube';
  }, [q]);

  useEffect(() => {
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = null;
    setLoadMoreStatus('idle');
    setNextPageToken(undefined);
    setItems([]);

    if (!q) {
      setStatus('idle');
      return;
    }

    addRecent(q);
    setStatus('loading');
    const controller = new AbortController();

    searchVideos(q, undefined, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setItems(data.items);
        setNextPageToken(data.nextPageToken);
        setStatus('loaded');
        setLastQuery(q);
        saveLastSearch(q, data.items, data.nextPageToken);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setStatus('error');
      });

    return () => {
      controller.abort();
      loadMoreControllerRef.current?.abort();
    };
  }, [q, retryNonce]);

  const loadMore = () => {
    if (!nextPageToken || loadMoreStatus === 'loading') return;
    const token = nextPageToken;
    const controller = new AbortController();
    loadMoreControllerRef.current = controller;
    setLoadMoreStatus('loading');

    searchVideos(q, token, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        const existingIds = new Set(items.map((item) => item.videoId));
        const merged = [
          ...items,
          ...data.items.filter((item) => !existingIds.has(item.videoId)),
        ];
        setItems(merged);
        setNextPageToken(data.nextPageToken);
        setLoadMoreStatus('idle');
        saveLastSearch(q, merged, data.nextPageToken);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setLoadMoreStatus('error');
      });
  };

  if (!q) {
    return (
      <div className="page search-page">
        <header className="results-head">
          <div>
            <p className="eyebrow">Search</p>
            <h1 className="page-title">What do you want to watch?</h1>
            <p className="results-meta">Type a search above to begin</p>
          </div>
        </header>
        <div className="state-panel">
          <div className="state-art" aria-hidden="true">
            <div className="state-frame">
              <span className="state-icon">
                <SearchIcon />
              </span>
              <span className="state-tag">No signal · 0 videos</span>
            </div>
          </div>
          <div className="state-copy">
            <p className="eyebrow">Start here</p>
            <h2 className="state-title">Search for something to watch</h2>
            <p className="state-text">
              Use the search box above, or start with one of these searches.
            </p>
            <QuickSearchChips />
          </div>
        </div>
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div className="page search-page">
        <header className="results-head">
          <div>
            <p className="eyebrow">Searching</p>
            <h1 className="page-title">Looking for <span className="q">“{q}”</span></h1>
            <p className="results-meta">Fetching matches from YouTube…</p>
          </div>
        </header>
        <SkeletonGrid count={9} layout={viewMode} />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="page search-page">
        <header className="results-head">
          <div>
            <p className="eyebrow">Search results</p>
            <h1 className="page-title">Results for <span className="q">“{q}”</span></h1>
            <p className="results-meta">Search unavailable</p>
          </div>
        </header>
        <div className="state-panel">
          <div className="state-art" aria-hidden="true">
            <div className="state-frame is-error">
              <span className="state-icon">
                <AlertIcon />
              </span>
              <span className="state-tag">No response · search service</span>
            </div>
          </div>
          <div className="state-copy">
            <p className="eyebrow">Connection</p>
            <h2 className="state-title">Search didn’t answer.</h2>
            <p className="state-text">
              We couldn’t reach the search service. Check your connection, then try again.
            </p>
            <div className="state-actions">
              <button
                className="btn btn-accent"
                type="button"
                onClick={() => setRetryNonce((value) => value + 1)}
              >
                Try again
              </button>
              <Link className="btn btn-ghost" to="/">Back to home</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'loaded' && items.length === 0) {
    return (
      <div className="page search-page">
        <header className="results-head">
          <div>
            <p className="eyebrow">Search results</p>
            <h1 className="page-title">Results for <span className="q">“{q}”</span></h1>
            <p className="results-meta">0 videos</p>
          </div>
        </header>
        <div className="state-panel">
          <div className="state-art" aria-hidden="true">
            <div className="state-frame">
              <span className="state-icon">
                <SearchIcon />
              </span>
              <span className="state-tag">No signal · 0 videos</span>
            </div>
          </div>
          <div className="state-copy">
            <p className="eyebrow">No matches</p>
            <h2 className="state-title">Nothing found for “{q}”</h2>
            <p className="state-text">
              Try a shorter phrase, check the spelling, or start with one of these searches.
            </p>
            <QuickSearchChips />
          </div>
        </div>
      </div>
    );
  }

  const hasMore = Boolean(nextPageToken);
  const countLabel = `${items.length}${hasMore ? '+' : ''} ${items.length === 1 && !hasMore ? 'video' : 'videos'}`;

  return (
    <div className="page search-page">
      <header className="results-head">
        <div>
          <p className="eyebrow">Search results</p>
          <h1 className="page-title">Results for <span className="q">“{q}”</span></h1>
          <p className="results-meta" aria-live="polite">
            {countLabel} <span className="meta-sep" aria-hidden="true">·</span> Ranked by YouTube relevance
          </p>
        </div>
        <div className="view-toggle" role="group" aria-label="Result layout">
          <button
            className="view-btn"
            type="button"
            aria-pressed={viewMode === 'grid'}
            aria-label="Grid layout"
            title="Grid layout"
            onClick={() => setViewMode('grid')}
          >
            <GridIcon />
          </button>
          <button
            className="view-btn"
            type="button"
            aria-pressed={viewMode === 'list'}
            aria-label="List layout"
            title="List layout"
            onClick={() => setViewMode('list')}
          >
            <ListIcon />
          </button>
        </div>
      </header>
      <div className="results-grid" data-layout={viewMode}>
        {items.map((item) => (
          <VideoCard key={item.videoId} item={item} query={q} />
        ))}
        {loadMoreStatus === 'loading' && (
          <>
            {Array.from({ length: 9 }, (_, index) => (
              <div className="sk-card" key={`loading-${index}`} aria-hidden="true">
                <div className="sk-thumb skeleton" />
                <div className="sk-lines">
                  <div className="sk-line is-title skeleton w-90" />
                  <div className="sk-line skeleton w-64" />
                  <div className="sk-line skeleton w-40" />
                </div>
              </div>
            ))}
          </>
        )}
      </div>
      {hasMore && (
        <div className="more-results">
          {loadMoreStatus === 'error' ? (
            <p className="more-error" role="alert">
              Couldn’t load more results.{' '}
              <button className="text-btn" type="button" onClick={loadMore}>
                Try again
              </button>
            </p>
          ) : (
            <button
              className="btn btn-outline"
              type="button"
              onClick={loadMore}
              disabled={loadMoreStatus === 'loading'}
            >
              {loadMoreStatus === 'loading' ? 'Loading…' : 'More results'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchResult() {
  const [searchParams] = useSearchParams();
  const q = (searchParams.get('q') ?? '').trim();
  return <SearchResultContent key={q} q={q} />;
}

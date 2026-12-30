import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import {
  AlertIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ExternalIcon,
  LinkIcon,
} from '../components/Icons';
import EmbedPlayer from '../components/EmbedPlayer';
import Player from '../components/Player';
import ThumbImage from '../components/ThumbImage';
import { useToast } from '../components/Toast';
import {
  apiErrorMessage,
  isAbortError,
  resolveVideo,
  searchVideos,
} from '../lib/api';
import {
  cleanText,
  formatClock,
  formatDate,
  formatDuration,
  formatFormatLabel,
  formatViews,
  isLiveItem,
} from '../lib/format';
import { searchPath, watchPath } from '../lib/links';
import { getSearchForQuery, saveLastSearch } from '../lib/searchCache';
import { getLastQuery, getResume } from '../lib/storage';
import type {
  CaptionTrack,
  SearchResultItem,
  VideoFormat,
  VideoInfo,
} from '../types';

type WatchStatus = 'loading' | 'loaded' | 'embed' | 'unavailable' | 'error';

interface PoolState {
  query: string;
  items: SearchResultItem[];
  loading: boolean;
}

function WatchContent({ videoId, qParam }: { videoId: string; qParam: string }) {
  const location = useLocation();
  const routeState = location.state as { item?: SearchResultItem } | null;
  const routeItem = routeState?.item && routeState.item.videoId === videoId
    ? routeState.item
    : undefined;
  const sourceQuery = qParam || getLastQuery();

  const [pool, setPool] = useState<PoolState>(() => {
    if (!sourceQuery) {
      return { query: '', items: routeItem ? [routeItem] : [], loading: false };
    }
    const cached = getSearchForQuery(sourceQuery);
    if (cached) {
      return { query: sourceQuery, items: cached.items, loading: false };
    }
    return {
      query: sourceQuery,
      items: routeItem ? [routeItem] : [],
      loading: true,
    };
  });

  useEffect(() => {
    if (!sourceQuery) return;
    const cached = getSearchForQuery(sourceQuery);
    if (cached) {
      setPool({ query: sourceQuery, items: cached.items, loading: false });
      return;
    }
    const controller = new AbortController();
    setPool((previous) => ({
      query: sourceQuery,
      items: previous.query === sourceQuery ? previous.items : (routeItem ? [routeItem] : []),
      loading: true,
    }));
    searchVideos(sourceQuery, undefined, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setPool({ query: sourceQuery, items: data.items, loading: false });
        saveLastSearch(sourceQuery, data.items, data.nextPageToken);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setPool({
          query: sourceQuery,
          items: routeItem ? [routeItem] : [],
          loading: false,
        });
      });
    return () => controller.abort();
  }, [sourceQuery, routeItem]);

  const [retryNonce, setRetryNonce] = useState(0);
  const [status, setStatus] = useState<WatchStatus>(videoId ? 'loading' : 'error');
  const [resolvedInfo, setResolvedInfo] = useState<VideoInfo | null>(null);
  const [format, setFormat] = useState<VideoFormat | null>(null);
  const [captions, setCaptions] = useState<CaptionTrack[]>([]);
  const [error, setError] = useState(videoId ? '' : 'video does not exist');

  useEffect(() => {
    if (!videoId) {
      setStatus('error');
      setError('video does not exist');
      return;
    }
    const controller = new AbortController();
    setStatus('loading');
    setError('');
    setResolvedInfo(null);
    setFormat(null);
    setCaptions([]);

    resolveVideo(videoId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setResolvedInfo(data.info);
        setCaptions(data.captions ?? []);
        if (data.format) {
          setFormat(data.format);
          setStatus('loaded');
        } else if (data.playback === 'embed') {
          setFormat(null);
          setStatus('embed');
        } else {
          setFormat(null);
          setError('Video found, but not available to watch');
          setStatus('unavailable');
        }
      })
      .catch((reason: unknown) => {
        if (isAbortError(reason) || controller.signal.aborted) return;
        setError(apiErrorMessage(reason, 'Video is not available to play'));
        setStatus('error');
      });

    return () => controller.abort();
  }, [videoId, retryNonce]);

  const poolMatch = pool.items.find((item) => item.videoId === videoId);
  const metadata = poolMatch ?? routeItem;
  const title = cleanText(resolvedInfo?.title || metadata?.title || '');
  const channel = cleanText(
    resolvedInfo?.channel || resolvedInfo?.author || metadata?.channelTitle || '',
  );
  const poster = resolvedInfo?.thumbnail || metadata?.thumbnail || '';
  const resolvedDuration = resolvedInfo?.duration && resolvedInfo.duration > 0
    ? resolvedInfo.duration
    : (metadata?.duration ?? 0);
  const live = Boolean(resolvedInfo?.isLive) || (metadata ? isLiveItem(metadata) : false);
  const viewsText = formatViews(metadata?.viewCount);
  const dateText = formatDate(metadata?.publishedAt);
  const durationLabel = live ? 'LIVE' : resolvedDuration > 0 ? formatClock(resolvedDuration) : null;
  const formatLabel = status === 'embed' ? null : formatFormatLabel(format);
  const youtubeUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  const backTo = sourceQuery ? searchPath(sourceQuery) : '/';
  const backLabel = sourceQuery ? `Back to “${sourceQuery}”` : 'Back to home';

  const initialTime = useMemo(() => {
    const resume = getResume();
    return resume && resume.videoId === videoId ? resume.time : 0;
  }, [videoId, retryNonce]);

  useEffect(() => {
    document.title = title ? `${title} · uTube` : 'Watch · uTube';
  }, [title]);

  const handlePlaybackError = useCallback((message: string) => {
    setError(message);
    setStatus('error');
  }, []);

  const retry = () => setRetryNonce((value) => value + 1);

  const { showToast } = useToast();
  const copyLink = async () => {
    const url = `${window.location.origin}${watchPath(videoId)}`;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const field = document.createElement('textarea');
        field.value = url;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand('copy');
        field.remove();
      } catch {
        copied = false;
      }
    }
    showToast(copied ? 'Link copied' : 'Could not copy the link');
  };

  let playerArea: ReactNode;
  if (status === 'loading') {
    playerArea = (
      <div className="player is-loading" id="playerBox" aria-busy="true" aria-label="Loading video">
        <ThumbImage src={poster} alt="" className="player-poster" loading="eager" />
        <div className="player-veil" />
        <div className="player-state">
          <span className="tune-ring" aria-hidden="true" />
          <p className="player-state-kicker">Tuning the picture</p>
          <p className="player-state-text">
            Getting the video ready. This usually takes a few seconds.
          </p>
        </div>
      </div>
    );
  } else if (status === 'loaded' && format) {
    playerArea = (
      <Player
        key={`${videoId}-${retryNonce}`}
        videoId={videoId}
        title={title || 'Untitled video'}
        channel={channel || 'Unknown channel'}
        poster={poster}
        duration={resolvedDuration}
        initialTime={initialTime}
        format={format}
        captions={captions}
        onError={handlePlaybackError}
      />
    );
  } else if (status === 'embed') {
    playerArea = (
      <EmbedPlayer
        key={`${videoId}-embed-${retryNonce}`}
        videoId={videoId}
        title={title || 'Untitled video'}
        initialTime={initialTime}
      />
    );
  } else {
    const rawMessage = (error || 'Video is not available to play').replace(/\.$/, '');
    const hint = live
      ? 'Live broadcasts aren’t supported in the player yet. Watch it on YouTube instead.'
      : 'It may be private, region-locked, age-restricted, or the stream has expired.';
    playerArea = (
      <div className="player is-error" id="playerBox" role="group" aria-label="Video unavailable">
        <ThumbImage src={poster} alt="" className="player-poster" loading="eager" />
        <div className="player-veil" />
        <div className="player-state error-state">
          <span className="state-icon">
            <AlertIcon />
          </span>
          <p className="player-state-kicker">Can’t play here</p>
          <h2 className="player-state-title">
            {live ? 'This is a live stream' : 'This video won’t play here'}
          </h2>
          <p className="player-state-text">
            <strong>{rawMessage}.</strong> {hint}
          </p>
          <div className="player-actions">
            {!videoId ? (
              <Link className="btn btn-accent" to="/">Back to home</Link>
            ) : live ? (
              <>
                <a
                  className="btn btn-accent"
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open on YouTube
                  <ExternalIcon />
                </a>
                <Link className="btn btn-glass" to={backTo}>
                  {sourceQuery ? 'Back to results' : 'Back to home'}
                </Link>
              </>
            ) : (
              <>
                <button className="btn btn-accent" type="button" onClick={retry}>
                  Try again
                </button>
                <a
                  className="btn btn-glass"
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open on YouTube
                  <ExternalIcon />
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  let infoArea: ReactNode;
  if (status === 'loading') {
    infoArea = (
      <div className="watch-info" aria-hidden="true">
        <div className="watch-title-sk">
          <div className="sk-line skeleton" style={{ width: '88%' }} />
          <div className="sk-line skeleton" style={{ width: '56%' }} />
        </div>
        <div className="watch-meta-sk">
          <span className="sk-avatar skeleton" />
          <span className="sk-pill skeleton" style={{ width: 118 }} />
          <span className="sk-pill skeleton" style={{ width: 76 }} />
          <span className="sk-pill skeleton" style={{ width: 104 }} />
        </div>
      </div>
    );
  } else {
    const displayTitle = title || 'Untitled video';
    const displayChannel = channel || 'Unknown channel';
    const initial = displayChannel.trim().charAt(0).toUpperCase() || '?';
    const metaItems: ReactNode[] = [];
    if (viewsText) {
      metaItems.push(
        <span className="meta-item" key="views">
          <span className="meta-dot" aria-hidden="true" />
          <span>{viewsText}</span>
        </span>,
      );
    }
    if (dateText) {
      metaItems.push(
        <span className="meta-item" key="date">
          <span className="meta-dot" aria-hidden="true" />
          <span>{dateText}</span>
        </span>,
      );
    }
    if (durationLabel) {
      metaItems.push(
        <span className="meta-item" key="duration">
          <span className="meta-dot" aria-hidden="true" />
          <span className="mono">{durationLabel}</span>
        </span>,
      );
    }
    infoArea = (
      <div className="watch-info">
        <h1 className="watch-title">{displayTitle}</h1>
        <div className="watch-meta-row">
          <div className="watch-meta">
            <span className="channel-chip">
              <span className="avatar" aria-hidden="true">{initial}</span>
              <span className="channel-name">{displayChannel}</span>
            </span>
            {metaItems}
          </div>
          <div className="watch-actions">
            <button
              className="btn btn-outline"
              type="button"
              onClick={copyLink}
              disabled={!videoId}
            >
              <LinkIcon />
              Copy link
            </button>
            {videoId && (
              <a
                className="btn btn-outline"
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalIcon />
                Open on YouTube
              </a>
            )}
          </div>
        </div>
        <p className="watch-note">
          <span className="note-dot" aria-hidden="true" />
          <span>
            No feed, comments, or autoplay. Up next comes only from the search you came from.
            {status === 'embed'
              ? ' Played by the embedded YouTube player.'
              : formatLabel ? ` Streamed as ${formatLabel}.` : ''}
          </span>
        </p>
      </div>
    );
  }

  const upNextItems = pool.items
    .filter((item) => item.videoId !== videoId)
    .slice(0, 5);
  const upNextLoading = pool.query === sourceQuery && pool.loading;

  return (
    <div className="watch-layout">
      <div className="watch-main">
        <Link className="back-link" to={backTo}>
          <ArrowLeftIcon />
          {backLabel}
        </Link>
        {playerArea}
        {infoArea}
      </div>
      <aside className="watch-side" aria-label="Up next">
        <div className="side-head">
          <h2 className="side-title">Up next</h2>
          {sourceQuery && <span className="side-source">From “{sourceQuery}”</span>}
        </div>
        {!sourceQuery ? (
          <p className="upnext-empty">
            Open a search and pick a video to see more from it here.
          </p>
        ) : upNextLoading ? (
          <div className="upnext-list" aria-hidden="true">
            {Array.from({ length: 3 }, (_, index) => (
              <div className="upnext-item upnext-sk" key={index}>
                <span className="upnext-thumb skeleton" />
                <span className="upnext-body">
                  <span className="sk-line skeleton" style={{ width: '92%' }} />
                  <span className="sk-line skeleton" style={{ width: '58%' }} />
                </span>
              </div>
            ))}
          </div>
        ) : upNextItems.length > 0 ? (
          <div className="upnext-list">
            {upNextItems.map((entry) => {
              const entryTitle = cleanText(entry.title) || 'Untitled video';
              const entryChannel = cleanText(entry.channelTitle);
              const entryViews = formatViews(entry.viewCount);
              const entryLive = isLiveItem(entry);
              const entryDuration = entryLive ? null : formatDuration(entry.duration);
              return (
                <Link
                  className="upnext-item"
                  key={entry.videoId}
                  to={watchPath(entry.videoId, sourceQuery)}
                  state={{ item: entry }}
                >
                  <span className="upnext-thumb">
                    <ThumbImage src={entry.thumbnail} loading="lazy" />
                    {entryLive ? (
                      <span className="upnext-badge is-live">
                        <i aria-hidden="true" />
                        LIVE
                      </span>
                    ) : entryDuration ? (
                      <span className="upnext-badge">{entryDuration}</span>
                    ) : null}
                  </span>
                  <span className="upnext-body">
                    <span className="upnext-title">{entryTitle}</span>
                    <span className="upnext-meta">
                      {entryChannel}
                      {entryViews ? ` · ${entryViews}` : ''}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="upnext-empty">No more results from this search.</p>
        )}
        {sourceQuery && !upNextLoading && pool.items.length > 0 && (
          <Link className="text-btn side-all" to={searchPath(sourceQuery)}>
            See all {pool.items.length} {pool.items.length === 1 ? 'result' : 'results'}
            <ArrowRightIcon />
          </Link>
        )}
      </aside>
    </div>
  );
}

export default function Watch() {
  const [searchParams] = useSearchParams();
  const videoId = (searchParams.get('v') ?? '').trim();
  const qParam = (searchParams.get('q') ?? '').trim();
  return <WatchContent key={videoId || 'missing'} videoId={videoId} qParam={qParam} />;
}

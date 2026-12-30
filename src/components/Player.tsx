import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { SERVER_URL } from '../config';
import { captionTrackUrl } from '../lib/api';
import { clamp, formatClock, formatFormatLabel } from '../lib/format';
import { clearResume, saveResume } from '../lib/storage';
import type { CaptionTrack, VideoFormat } from '../types';
import {
  ExpandIcon,
  MuteIcon,
  PauseIcon,
  PlayIcon,
  VolumeIcon,
} from './Icons';
import ThumbImage from './ThumbImage';

interface PlayerProps {
  videoId: string;
  title: string;
  channel: string;
  poster: string;
  duration: number;
  initialTime: number;
  format: VideoFormat;
  captions: CaptionTrack[];
  onError: (message: string) => void;
}

const getActiveCueLines = (track: TextTrack): string[] => {
  const cues = track.activeCues;
  if (!cues || cues.length === 0) return [];
  const lines: string[] = [];
  for (let index = 0; index < cues.length; index += 1) {
    const cue = cues[index] as VTTCue;
    let text = cue.text ?? '';
    if (typeof cue.getCueAsHTML === 'function') {
      text = cue.getCueAsHTML().textContent ?? text;
    }
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (cleaned) lines.push(cleaned);
  }
  return lines;
};

export default function Player({
  videoId,
  title,
  channel,
  poster,
  duration: durationProp,
  initialTime,
  format,
  captions,
  onError,
}: PlayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const captionAreaRef = useRef<HTMLDivElement>(null);
  const captionButtonRef = useRef<HTMLButtonElement>(null);
  const captionMenuId = useId();
  const draggingRef = useRef(false);
  const lastSaveRef = useRef(0);
  const errorReportedRef = useRef(false);
  const seekedInitialRef = useRef(false);

  const durationRef = useRef(durationProp);
  durationRef.current = durationProp;
  const initialTimeRef = useRef(initialTime);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const metadataRef = useRef({ videoId, title, channel, poster });
  metadataRef.current = { videoId, title, channel, poster };

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const [currentTime, setCurrentTime] = useState(() =>
    clamp(initialTime, 0, Math.max(0, durationProp - 0.1)));
  const [duration, setDuration] = useState(durationProp > 0 ? durationProp : 0);
  const [bufferedRatio, setBufferedRatio] = useState(0);
  const [activeCaptionId, setActiveCaptionId] = useState<string | null>(null);
  const [captionLines, setCaptionLines] = useState<string[]>([]);
  const [captionsOpen, setCaptionsOpen] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);

  const activeCaption = captions.find((track) => track.id === activeCaptionId) ?? null;
  const sourceUrl = `${SERVER_URL}/watch?v=${encodeURIComponent(videoId)}`;

  const getDuration = (video?: HTMLVideoElement | null): number => {
    const activeVideo = video ?? videoRef.current;
    const value = activeVideo?.duration;
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return value;
    }
    return durationRef.current > 0 ? durationRef.current : 0;
  };

  const persistProgress = (time: number, total: number) => {
    if (total <= 0 || time < 1 || time >= total - 2) return;
    saveResume({
      videoId,
      title,
      channel,
      poster,
      time,
      duration: total,
    });
  };

  const persistLocalProgress = (time: number, total: number) => {
    if (total <= 0 || time < 1 || time >= total - 2) return;
    const metadata = metadataRef.current;
    saveResume({
      videoId: metadata.videoId,
      title: metadata.title,
      channel: metadata.channel,
      poster: metadata.poster,
      time,
      duration: total,
    });
  };

  const seekTo = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const total = getDuration(video);
    if (total <= 0) return;
    const next = clamp(seconds, 0, Math.max(0, total - 0.1));
    try {
      video.currentTime = next;
    } catch {
      return;
    }
    setCurrentTime(next);
    persistProgress(next, total);
  };

  const applyInitialSeek = () => {
    if (seekedInitialRef.current) return;
    const video = videoRef.current;
    if (!video) return;
    seekedInitialRef.current = true;
    const total = getDuration(video);
    const requested = initialTimeRef.current;
    if (requested <= 0) return;
    const start = total > 0 ? clamp(requested, 0, Math.max(0, total - 0.1)) : requested;
    try {
      video.currentTime = start;
    } catch {
      /* seek is best-effort until metadata arrives */
    }
    setCurrentTime(start);
  };

  const getBufferedRatio = (video: HTMLVideoElement, total: number): number => {
    if (total <= 0 || video.buffered.length === 0) return 0;
    let bufferedEnd = 0;
    for (let index = 0; index < video.buffered.length; index += 1) {
      bufferedEnd = Math.max(bufferedEnd, video.buffered.end(index));
    }
    return clamp(bufferedEnd / total, 0, 1);
  };

  const updateProgress = () => {
    const video = videoRef.current;
    if (!video) return;
    const time = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    const total = getDuration(video);
    setCurrentTime(time);
    if (total > 0) setDuration(total);
    setBufferedRatio(getBufferedRatio(video, total));

    const now = Date.now();
    if (now - lastSaveRef.current >= 2000) {
      lastSaveRef.current = now;
      persistLocalProgress(time, total);
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let activeTrack: TextTrack | null = null;
    for (let index = 0; index < video.textTracks.length; index += 1) {
      const meta = captions[index];
      const selected = Boolean(meta && meta.id === activeCaptionId);
      video.textTracks[index].mode = selected ? 'hidden' : 'disabled';
      if (selected) activeTrack = video.textTracks[index];
    }

    if (!activeTrack) {
      setCaptionLines([]);
      return;
    }

    const track = activeTrack;
    const updateCues = () => setCaptionLines(getActiveCueLines(track));
    updateCues();
    track.addEventListener('cuechange', updateCues);
    return () => track.removeEventListener('cuechange', updateCues);
  }, [activeCaptionId, captions, mediaReady]);

  useEffect(() => {
    if (!captionsOpen) return;
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!captionAreaRef.current?.contains(event.target as Node)) {
        setCaptionsOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [captionsOpen]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    return () => {
      const total = Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : durationRef.current;
      const time = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      if (total <= 0 || time < 1 || time >= total - 2) return;
      const metadata = metadataRef.current;
      saveResume({
        videoId: metadata.videoId,
        title: metadata.title,
        channel: metadata.channel,
        poster: metadata.poster,
        time,
        duration: total,
      });
    };
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      const total = getDuration(video);
      if (total > 0 && video.currentTime >= total - 0.5) {
        try {
          video.currentTime = 0;
        } catch {
          /* ignore */
        }
      }
      const promise = video.play();
      if (promise) void promise.catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  const toggleFullscreen = () => {
    const element = rootRef.current;
    if (!element) return;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => {});
      } else {
        void element.requestFullscreen?.().catch(() => {});
      }
    } catch {
      /* fullscreen is optional */
    }
  };

  const seekFromPointer = (clientX: number) => {
    const video = videoRef.current;
    const progress = progressRef.current;
    if (!video || !progress) return;
    const total = getDuration(video);
    if (total <= 0) return;
    const rect = progress.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
    let next = ratio * total;
    if (next >= total - 1) next = Math.max(0, total - 1);
    seekTo(next);
  };

  const handleProgressPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    draggingRef.current = true;
    seekFromPointer(event.clientX);
  };

  const handleProgressPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    seekFromPointer(event.clientX);
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleProgressKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const total = getDuration(video);
    const current = video.currentTime ?? 0;
    const step = event.shiftKey ? 60 : 10;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      seekTo(current + step);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      seekTo(current - step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      seekTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      seekTo(Math.max(0, total - 1));
    }
  };

  const handlePlayerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && captionsOpen) {
      event.preventDefault();
      setCaptionsOpen(false);
      captionButtonRef.current?.focus();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, [role="slider"]')) return;
    if (event.key === ' ' || event.key === 'k' || event.key === 'K') {
      event.preventDefault();
      togglePlay();
    }
  };

  const handlePlayerClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element | null;
    if (target?.closest('button, .player-controls')) return;
    if (!playing) togglePlay();
  };

  const handleLoadedMetadata = () => {
    const total = getDuration();
    if (total > 0) setDuration(total);
    applyInitialSeek();
    setMediaReady(true);
  };

  const handleDurationChange = () => {
    const total = getDuration();
    if (total > 0) setDuration(total);
  };

  const handleLoadedData = () => {
    setHasFrame(true);
    applyInitialSeek();
    updateProgress();
  };

  const handlePlay = () => {
    setPlaying(true);
    setBuffering(false);
  };

  const handlePlaying = () => {
    setPlaying(true);
    setBuffering(false);
    setHasFrame(true);
  };

  const handlePause = () => {
    setPlaying(false);
    const video = videoRef.current;
    if (video) persistLocalProgress(video.currentTime, getDuration(video));
  };

  const handleEnded = () => {
    setPlaying(false);
    setBuffering(false);
    seekedInitialRef.current = true;
    clearResume();
  };

  const handleSeeked = () => {
    setHasFrame(true);
    updateProgress();
  };

  const handleVideoError = () => {
    if (errorReportedRef.current) return;
    errorReportedRef.current = true;
    const mediaError = videoRef.current?.error;
    const message = typeof mediaError?.message === 'string' && mediaError.message
      ? mediaError.message
      : 'The video stream could not be loaded.';
    onErrorRef.current(message);
  };

  const handleVolumeChange = () => {
    setMuted(Boolean(videoRef.current?.muted));
  };

  const selectCaption = (trackId: string | null) => {
    setActiveCaptionId(trackId);
    setCaptionsOpen(false);
    captionButtonRef.current?.focus();
  };

  const total = duration > 0 ? duration : durationProp;
  const playedPct = total > 0 ? clamp((currentTime / total) * 100, 0, 100) : 0;
  const bufferPct = clamp(Math.max(playedPct, bufferedRatio * 100), 0, 100);
  const currentLabel = formatClock(currentTime);
  const totalLabel = formatClock(total);
  const quality = formatFormatLabel(format);

  return (
    <div
      ref={rootRef}
      className={`player is-loaded ${playing ? 'is-playing' : 'is-paused'}${hasFrame ? ' has-frame' : ''}`}
      id="playerBox"
      role="group"
      tabIndex={0}
      aria-label={`Video player for ${title}`}
      onClick={handlePlayerClick}
      onKeyDown={handlePlayerKeyDown}
    >
      <div className="video-host">
        <video
          ref={videoRef}
          className="player-video"
          src={sourceUrl}
          preload="metadata"
          playsInline
          crossOrigin="anonymous"
          onLoadedMetadata={handleLoadedMetadata}
          onDurationChange={handleDurationChange}
          onLoadedData={handleLoadedData}
          onPlay={handlePlay}
          onPlaying={handlePlaying}
          onPause={handlePause}
          onEnded={handleEnded}
          onTimeUpdate={updateProgress}
          onProgress={updateProgress}
          onSeeked={handleSeeked}
          onWaiting={() => setBuffering(true)}
          onCanPlay={() => setBuffering(false)}
          onCanPlayThrough={() => setBuffering(false)}
          onVolumeChange={handleVolumeChange}
          onError={handleVideoError}
        >
          {captions.map((track) => (
            <track
              key={track.id}
              kind="captions"
              src={captionTrackUrl(videoId, track.id)}
              srcLang={track.language}
              label={track.label}
            />
          ))}
        </video>
      </div>
      <ThumbImage src={poster} alt="" className="player-poster" loading="eager" />
      <div className="player-veil" />
      <div className="player-topline" aria-hidden="true">
        <span>Now showing</span>
        <span>{quality || 'Stream'}</span>
      </div>
      {buffering && playing && (
        <div className="player-buffering" aria-hidden="true">
          <span className="tune-ring" />
        </div>
      )}
      {captionLines.length > 0 && (
        <div className="player-captions" aria-live="off">
          {captionLines.map((line, index) => (
            <p key={`${index}-${line}`}>{line}</p>
          ))}
        </div>
      )}
      {!playing && (
        <button
          className="big-play"
          type="button"
          onClick={() => {
            togglePlay();
            rootRef.current?.focus({ preventScroll: true });
          }}
          aria-label="Play"
        >
          <PlayIcon />
        </button>
      )}
      <div className="player-controls">
        <div
          ref={progressRef}
          className="pc-progress"
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.floor(total)}
          aria-valuenow={Math.floor(currentTime)}
          aria-valuetext={`${currentLabel} of ${totalLabel}`}
          onPointerDown={handleProgressPointerDown}
          onPointerMove={handleProgressPointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
          onKeyDown={handleProgressKeyDown}
        >
          <div className="pc-track">
            <div className="pc-buffer" style={{ width: `${bufferPct.toFixed(2)}%` }} />
            <div className="pc-played" style={{ width: `${playedPct.toFixed(2)}%` }} />
            <span className="pc-knob" style={{ left: `${playedPct.toFixed(2)}%` }} />
          </div>
        </div>
        <div className="pc-row">
          <button
            className="pc-btn pc-play"
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button
            className="pc-btn pc-mute"
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            aria-pressed={muted}
          >
            {muted ? <MuteIcon /> : <VolumeIcon />}
          </button>
          <span className="pc-time mono">
            <strong>{currentLabel}</strong>
            <span> / {totalLabel}</span>
          </span>
          <span className="pc-spacer" />
          {quality && <span className="pc-quality">{quality}</span>}
          {captions.length > 0 && (
            <div
              className="pc-captions"
              ref={captionAreaRef}
              onBlur={(event) => {
                const next = event.relatedTarget as Node | null;
                if (!next || !event.currentTarget.contains(next)) {
                  setCaptionsOpen(false);
                }
              }}
            >
              <button
                ref={captionButtonRef}
                className={`pc-btn pc-cc${activeCaption ? ' is-active' : ''}`}
                type="button"
                onClick={() => setCaptionsOpen((open) => !open)}
                aria-label={activeCaption ? `Captions: ${activeCaption.label}` : 'Captions off'}
                aria-expanded={captionsOpen}
                aria-controls={captionsOpen ? captionMenuId : undefined}
                title="Captions"
              >
                CC
              </button>
              {captionsOpen && (
                <div
                  className="pc-caption-menu"
                  id={captionMenuId}
                  role="group"
                  aria-label="Caption tracks"
                >
                  <button
                    className="pc-caption-item"
                    type="button"
                    aria-pressed={activeCaptionId === null}
                    onClick={() => selectCaption(null)}
                  >
                    <span>Off</span>
                    {activeCaptionId === null && <span aria-hidden="true">✓</span>}
                  </button>
                  {captions.map((track) => (
                    <button
                      className="pc-caption-item"
                      type="button"
                      aria-pressed={activeCaptionId === track.id}
                      key={track.id}
                      onClick={() => selectCaption(track.id)}
                    >
                      <span>{track.label}</span>
                      {activeCaptionId === track.id && <span aria-hidden="true">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <button
            className="pc-btn"
            type="button"
            onClick={toggleFullscreen}
            aria-label="Fullscreen"
            title="Fullscreen"
          >
            <ExpandIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

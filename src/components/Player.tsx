import 'video.js/dist/video-js.css';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import videojs from 'video.js';
import { SERVER_URL } from '../config';
import { clamp, formatClock, formatFormatLabel } from '../lib/format';
import { clearResume, saveResume } from '../lib/storage';
import type { VideoFormat } from '../types';
import {
  ExpandIcon,
  MuteIcon,
  PauseIcon,
  PlayIcon,
  VolumeIcon,
} from './Icons';
import ThumbImage from './ThumbImage';

type VideoJsPlayer = ReturnType<typeof videojs>;

interface PlayerProps {
  videoId: string;
  title: string;
  channel: string;
  poster: string;
  duration: number;
  initialTime: number;
  format: VideoFormat;
  onError: (message: string) => void;
}

export default function Player({
  videoId,
  title,
  channel,
  poster,
  duration: durationProp,
  initialTime,
  format,
  onError,
}: PlayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<VideoJsPlayer | null>(null);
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

  const getDuration = (player?: VideoJsPlayer | null): number => {
    const activePlayer = player ?? playerRef.current;
    try {
      const value = activePlayer?.duration();
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        return value;
      }
    } catch {
      /* player is not ready */
    }
    return durationRef.current > 0 ? durationRef.current : 0;
  };

  const persistProgress = useCallback((time: number, total: number) => {
    if (total <= 0 || time < 1 || time >= total - 2) return;
    saveResume({
      videoId,
      title,
      channel,
      poster,
      time,
      duration: total,
    });
  }, [videoId, title, channel, poster]);

  const seekTo = useCallback((seconds: number) => {
    const player = playerRef.current;
    if (!player) return;
    const total = getDuration(player);
    if (total <= 0) return;
    const next = clamp(seconds, 0, Math.max(0, total - 0.1));
    try {
      player.currentTime(next);
    } catch {
      return;
    }
    setCurrentTime(next);
    persistProgress(next, total);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistProgress]);

  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const player = videojs(videoElement, {
      autoplay: false,
      controls: false,
      responsive: false,
      fluid: false,
      preload: 'metadata',
      playsinline: true,
      bigPlayButton: false,
      controlBar: false,
      sources: [{
        src: `${SERVER_URL}/watch?v=${encodeURIComponent(videoId)}`,
        type: format.mimeType,
      }],
      userActions: { hotkeys: false, click: false, doubleClick: false },
    });
    playerRef.current = player;

    const localDuration = (): number => {
      try {
        const value = player.duration();
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
      } catch {
        /* not ready */
      }
      return durationRef.current > 0 ? durationRef.current : 0;
    };

    const saveLocalProgress = (time: number, total: number) => {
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

    const applyInitialSeek = () => {
      if (seekedInitialRef.current) return;
      seekedInitialRef.current = true;
      const total = localDuration();
      const requested = initialTimeRef.current;
      if (requested <= 0) return;
      const start = total > 0 ? clamp(requested, 0, Math.max(0, total - 0.1)) : requested;
      try {
        player.currentTime(start);
      } catch {
        /* seek is best-effort until metadata arrives */
      }
      setCurrentTime(start);
    };

    const updateProgress = () => {
      let time = 0;
      try {
        time = player.currentTime() ?? 0;
      } catch {
        time = 0;
      }
      const total = localDuration();
      setCurrentTime(time);
      if (total > 0) setDuration(total);

      let ratio = 0;
      try {
        ratio = player.bufferedPercent() ?? 0;
      } catch {
        ratio = 0;
      }
      setBufferedRatio(clamp(ratio > 1 ? ratio / 100 : ratio, 0, 1));

      const now = Date.now();
      if (now - lastSaveRef.current >= 2000) {
        lastSaveRef.current = now;
        saveLocalProgress(time, total);
      }
    };

    player.on('loadedmetadata', () => {
      const total = localDuration();
      if (total > 0) setDuration(total);
      applyInitialSeek();
    });
    player.on('durationchange', () => {
      const total = localDuration();
      if (total > 0) setDuration(total);
    });
    player.on('loadeddata', () => {
      setHasFrame(true);
      applyInitialSeek();
      updateProgress();
    });
    player.on('play', () => {
      setPlaying(true);
      setBuffering(false);
    });
    player.on('playing', () => {
      setPlaying(true);
      setBuffering(false);
      setHasFrame(true);
    });
    player.on('pause', () => {
      setPlaying(false);
      let time = 0;
      try {
        time = player.currentTime() ?? 0;
      } catch {
        time = 0;
      }
      saveLocalProgress(time, localDuration());
    });
    player.on('ended', () => {
      setPlaying(false);
      setBuffering(false);
      seekedInitialRef.current = true;
      clearResume();
    });
    player.on('timeupdate', updateProgress);
    player.on('progress', updateProgress);
    player.on('seeked', () => {
      setHasFrame(true);
      updateProgress();
    });
    player.on('waiting', () => setBuffering(true));
    player.on('canplay', () => setBuffering(false));
    player.on('canplaythrough', () => setBuffering(false));
    player.on('volumechange', () => {
      setMuted(Boolean(player.muted()));
    });
    player.on('error', () => {
      if (errorReportedRef.current) return;
      errorReportedRef.current = true;
      const mediaError = player.error();
      const message = typeof mediaError?.message === 'string' && mediaError.message
        ? mediaError.message
        : 'The video stream could not be loaded.';
      onErrorRef.current(message);
    });

    if (player.readyState() >= 1) {
      applyInitialSeek();
      updateProgress();
    }

    return () => {
      try {
        const time = player.currentTime() ?? 0;
        saveLocalProgress(time, localDuration());
      } catch {
        /* ignore */
      }
      if (!player.isDisposed()) {
        player.dispose();
      }
      playerRef.current = null;
    };
  }, [format.mimeType, videoId]);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.paused()) {
      const total = getDuration(player);
      if (total > 0 && (player.currentTime() ?? 0) >= total - 0.5) {
        try {
          player.currentTime(0);
        } catch {
          /* ignore */
        }
      }
      const promise = player.play();
      if (promise) void promise.catch(() => {});
    } else {
      player.pause();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMute = () => {
    const player = playerRef.current;
    if (!player) return;
    player.muted(!player.muted());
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
    const player = playerRef.current;
    const progress = progressRef.current;
    if (!player || !progress) return;
    const total = getDuration(player);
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
    const player = playerRef.current;
    if (!player) return;
    const total = getDuration(player);
    const current = player.currentTime() ?? 0;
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
      <div className="video-js-host">
        <video ref={videoRef} className="video-js" playsInline />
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
      <button
        className="big-play"
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause' : 'Play'}
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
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

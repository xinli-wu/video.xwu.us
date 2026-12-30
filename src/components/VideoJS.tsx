import '@videojs/themes/dist/forest/index.css';
import { useEffect, useRef } from 'react';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';

export interface VideoJsOptions {
  autoplay?: boolean;
  controls?: boolean;
  responsive?: boolean;
  fluid?: boolean;
  sources?: Array<{ src: string; type: string }>;
  poster?: string;
  preload?: 'auto' | 'metadata' | 'none';
}

export type VideoJsPlayer = ReturnType<typeof videojs>;

interface VideoJSProps {
  options: VideoJsOptions;
  onReady?: (player: VideoJsPlayer) => void;
}

export const VideoJS = ({ options, onReady }: VideoJSProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<VideoJsPlayer | null>(null);

  useEffect(() => {
    if (!playerRef.current) {
      const videoElement = videoRef.current;
      if (!videoElement) return;

      const player = videojs(videoElement, options, () => {
        onReady?.(player);
      });
      playerRef.current = player;
    }
  }, [options, onReady]);

  useEffect(() => {
    const player = playerRef.current;
    return () => {
      if (player && !player.isDisposed()) {
        player.dispose();
        playerRef.current = null;
      }
    };
  }, []);

  return (
    <div data-vjs-player>
      <video ref={videoRef} className="video-js vjs-theme-forest" />
    </div>
  );
};

export default VideoJS;

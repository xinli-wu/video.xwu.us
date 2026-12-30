import { Box, Paper, Stack, Typography } from '@mui/material';
import axios from 'axios';
import { type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createSearchParams, useLocation, useNavigate } from 'react-router';
import { SERVER_URL } from '../config';
import useWindowSize from '../hooks/useWindowSize';
import type { VideoFormat } from '../types';
import LoadingProgress from './LoadingProgress';
import './Video.css';
import VideoJS, { type VideoJsOptions, type VideoJsPlayer } from './VideoJS';

interface VideoProps {
  v: string;
  title?: string;
  poster?: string;
}

export default function Video({ v, title, poster }: VideoProps) {
  const playerWrapperRef = useRef<HTMLDivElement>(null);
  const [width] = useWindowSize();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [format, setFormat] = useState<{ data?: VideoFormat; loading: boolean }>({ loading: false });
  const [playerWrapperH, setPlayerWrapperH] = useState(0);

  useEffect(() => {
    setPlayerWrapperH(playerWrapperRef.current ? playerWrapperRef.current.offsetWidth / 1.77777777778 : 0);
  }, [width]);

  useEffect(() => {
    const controller = new AbortController();
    setFormat({ loading: true });

    axios
      .get<VideoFormat>(`${SERVER_URL}/format`, { signal: controller.signal, params: { v } })
      .then(({ data }) => setFormat({ data, loading: false }))
      .catch((error) => {
        if (axios.isCancel(error)) return;
        setFormat({ loading: false });
      });

    return () => controller.abort();
  }, [v]);

  const videoJsOptions = useMemo<VideoJsOptions | undefined>(() => {
    if (!format.data) return undefined;
    return {
      autoplay: false,
      controls: true,
      responsive: true,
      fluid: true,
      preload: 'none',
      sources: [
        {
          src: `${SERVER_URL}/watch?v=${v}`,
          type: format.data.mimeType,
        },
      ],
      poster,
    };
  }, [format.data, v, poster]);

  const onTitleClick = (e: MouseEvent) => {
    e.preventDefault();
    if (pathname !== '/watch') {
      navigate({ pathname: '/watch', search: `?${createSearchParams({ v })}` });
    }
  };

  const handlePlayerReady = useCallback(
    (player: VideoJsPlayer) => {
      player.on('waiting', () => {
        player.log('player is waiting');
      });
      player.on('play', () => {
        if (title) document.title = title;
      });
    },
    [title],
  );

  return (
    <Box sx={{ m: 2 }}>
      <Paper
        sx={{
          alignItems: 'center',
          minHeight: playerWrapperH ? playerWrapperH + 80 : 260,
          width: '100%',
          borderRadius: '4px 4px 4px 4px',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <Stack>
          <Box
            ref={playerWrapperRef}
            className="player-wrapper"
            sx={{
              position: 'absolute',
              width: '100%',
            }}
          >
            {videoJsOptions && <VideoJS options={videoJsOptions} onReady={handlePlayerReady} />}
          </Box>
          <Box
            onClick={onTitleClick}
            sx={{
              cursor: 'pointer',
              p: 1,
              position: 'absolute',
              height: 80,
              bottom: 0,
              left: 0,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {title && (
              <Typography variant="subtitle2" sx={{ textAlign: 'left' }}>
                {title}
              </Typography>
            )}
          </Box>
        </Stack>
        <LoadingProgress show={format.loading} />
      </Paper>
    </Box>
  );
}

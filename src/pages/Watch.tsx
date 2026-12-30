import { Box, Stack } from '@mui/material';
import axios from 'axios';
import { decode } from 'html-entities';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import LoadingProgress from '../components/LoadingProgress';
import SearchBox from '../components/SearchBox';
import Video from '../components/Video';
import { SERVER_URL } from '../config';
import type { VideoInfo } from '../types';

interface WatchState {
  data?: VideoInfo;
  loading: boolean;
  error?: string;
}

export default function Watch() {
  const [searchParams] = useSearchParams();
  const v = searchParams.get('v');
  const [info, setInfo] = useState<WatchState>({ loading: false });

  useEffect(() => {
    if (!v) {
      setInfo({ loading: false, error: 'Video is not available to play' });
      return;
    }

    const controller = new AbortController();
    setInfo({ loading: true });

    axios
      .get<VideoInfo>(`${SERVER_URL}/info`, { signal: controller.signal, params: { v } })
      .then(({ data }) => {
        setInfo({ data, loading: false });
        if (data.title) document.title = data.title;
      })
      .catch((error) => {
        if (axios.isCancel(error)) return;
        let message = 'Video is not available to play';
        if (axios.isAxiosError(error)) {
          const responseMessage = (error.response?.data as { error?: string } | undefined)?.error;
          if (responseMessage) message = responseMessage;
        }
        setInfo({ loading: false, error: message });
      });

    return () => controller.abort();
  }, [v]);

  return (
    <Stack direction="column">
      <LoadingProgress show={info.loading} />
      <Box sx={{ width: '100%', height: '100%', position: 'relative' }}>
        <Box sx={{ width: '100%', position: 'absolute', top: 0, zIndex: 10 }}>
          <SearchBox />
        </Box>
        <Box sx={{ width: '100%', position: 'absolute', top: 80 }}>
          {info.error && <p>{info.error}</p>}
          {info.data && v && (
            <Video v={v} title={decode(info.data.title)} poster={info.data.thumbnail} />
          )}
        </Box>
      </Box>
    </Stack>
  );
}

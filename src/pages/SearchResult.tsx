import { Box, Stack } from '@mui/material';
import axios from 'axios';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import LoadingProgress from '../components/LoadingProgress';
import SearchBox from '../components/SearchBox';
import { VideoList } from '../components/VideoList';
import { SERVER_URL } from '../config';
import type { SearchResponse, SearchResultItem } from '../types';

interface QHistoryEntry {
  q: string;
  t: number;
}

export default function SearchResult() {
  const [videos, setVideos] = useState<{ data: SearchResultItem[]; loading: boolean }>({ data: [], loading: false });
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const state = location.state as { q?: string } | null;
  const q = state?.q || searchParams.get('q') || '';

  useEffect(() => {
    if (!q) return;
    let qHistory: QHistoryEntry[] = [];
    try {
      qHistory = JSON.parse(localStorage.qHistory || '[]') as QHistoryEntry[];
    } catch {
      qHistory = [];
    }
    localStorage.qHistory = JSON.stringify([
      ...qHistory.filter((x) => x.q !== q),
      { q, t: dayjs().unix() },
    ]);
  }, [q]);

  useEffect(() => {
    const controller = new AbortController();
    document.title = `search: ${q}`;

    if (!q) {
      setVideos({ data: [], loading: false });
      return () => controller.abort();
    }

    setVideos({ data: [], loading: true });
    axios
      .get<SearchResponse>(`${SERVER_URL}/search`, { signal: controller.signal, params: { q } })
      .then(({ data }) => setVideos({ data: data.items, loading: false }))
      .catch((error) => {
        if (axios.isCancel(error)) return;
        setVideos({ data: [], loading: false });
      });

    return () => controller.abort();
  }, [q]);

  return (
    <Stack direction="column">
      <LoadingProgress show={videos.loading} />
      <Box sx={{ width: '100%', height: '100%', position: 'relative' }}>
        <Box sx={{ width: '100%', position: 'absolute', top: 0, zIndex: 10 }}>
          <SearchBox />
        </Box>
      </Box>
      <Box sx={{ width: '100%', position: 'absolute', top: 120 }}>
        <VideoList videos={videos.data} />
      </Box>
    </Stack>
  );
}

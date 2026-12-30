import { Box, Grid } from '@mui/material';
import { decode } from 'html-entities';
import { SERVER_URL } from '../config';
import type { SearchResultItem } from '../types';
import Video from './Video';

export const VideoList = ({ videos }: { videos: SearchResultItem[] }) => {
  return (
    <Box sx={{ flexGrow: 1 }}>
      <Grid container spacing={{ xs: 1, md: 1 }} columns={{ xs: 1, sm: 8, md: 12 }}>
        {videos.map((video) => {
          const thumbnailUrl = `${SERVER_URL}/thumbnail?url=${encodeURIComponent(video.thumbnail)}`;
          return (
            <Grid key={video.videoId} size={{ xs: 1, sm: 4, md: 4 }}>
              <Video v={video.videoId} title={decode(video.title)} poster={thumbnailUrl} />
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

import { Box, LinearProgress } from '@mui/material';

export default function LoadingProgress({ show }: { show: boolean }) {
  return (
    <Box sx={{ height: 4 }}>
      {show && <LinearProgress />}
    </Box>
  );
}

import { Box, Stack } from '@mui/material';
import { useEffect } from 'react';
import LoadingProgress from '../components/LoadingProgress';
import Logo from '../components/Logo';
import SearchBox from '../components/SearchBox';

export default function Home() {
  useEffect(() => {
    document.title = 'uTube';
  }, []);

  return (
    <>
      <LoadingProgress show={false} />
      <Stack sx={{ mt: 10, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box sx={{ height: 90 }}>
          <Logo />
        </Box>
        <Box sx={{ mt: 4, width: '90%', maxWidth: 768 }}>
          <SearchBox />
        </Box>
      </Stack>
    </>
  );
}

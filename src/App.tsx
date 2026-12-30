import { useMediaQuery } from '@mui/material';
import CssBaseline from '@mui/material/CssBaseline';
import { createTheme, ThemeProvider, type PaletteMode } from '@mui/material/styles';
import { useEffect, useMemo, useState } from 'react';
import { Route, Routes } from 'react-router';
import './App.css';
import TopBar from './components/TopBar';
import { ColorModeContext } from './contexts/utilContext';
import Home from './pages/Home';
import SearchResult from './pages/SearchResult';
import Watch from './pages/Watch';

function App() {
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const preferredMode: PaletteMode = prefersDark ? 'dark' : 'light';
  const [mode, setMode] = useState<PaletteMode>(preferredMode);

  useEffect(() => {
    setMode(preferredMode);
  }, [preferredMode]);

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
      },
    }),
    [],
  );

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
        },
      }),
    [mode],
  );

  return (
    <div className="App">
      <ThemeProvider theme={theme}>
        <ColorModeContext.Provider value={colorMode}>
          <CssBaseline />
          <TopBar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<SearchResult />} />
            <Route path="/watch" element={<Watch />} />
          </Routes>
        </ColorModeContext.Provider>
      </ThemeProvider>
    </div>
  );
}

export default App;

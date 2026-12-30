import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import './App.css';
import AppFooter from './components/AppFooter';
import AppHeader from './components/AppHeader';
import { ToastProvider } from './components/Toast';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import { ThemeProvider } from './theme';

const SearchResult = lazy(() => import('./pages/SearchResult'));
const Watch = lazy(() => import('./pages/Watch'));

function RouteFallback() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading page">
      <div className="results-grid" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div className="sk-card" key={index}>
            <div className="sk-thumb skeleton" />
            <div className="sk-lines">
              <div className="sk-line is-title skeleton w-90" />
              <div className="sk-line skeleton w-64" />
              <div className="sk-line skeleton w-40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const lastRouteRef = useRef<string | null>(null);
  const screen = location.pathname === '/'
    ? 'home'
    : location.pathname === '/search'
      ? 'search'
      : location.pathname === '/watch'
        ? 'watch'
        : 'notfound';

  useLayoutEffect(() => {
    const routeKey = `${location.pathname}${location.search}`;
    if (lastRouteRef.current === null) {
      lastRouteRef.current = routeKey;
      return;
    }
    if (lastRouteRef.current === routeKey) return;
    lastRouteRef.current = routeKey;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname, location.search]);

  return (
    <div className="app" data-screen={screen}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <AppHeader />
      <main ref={mainRef} className="app-main" id="main-content" tabIndex={-1}>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<SearchResult />} />
            <Route path="/watch" element={<Watch />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <AppFooter />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </ThemeProvider>
  );
}

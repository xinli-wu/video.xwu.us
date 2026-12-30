import { useLocation, useSearchParams } from 'react-router';
import { getLastQuery } from '../lib/storage';
import Brand from './Brand';
import SearchField from './SearchField';
import ThemeToggle from './ThemeToggle';

export default function AppHeader() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isHome = location.pathname === '/';

  const searchValue = location.pathname === '/search'
    ? (searchParams.get('q') ?? '')
    : location.pathname === '/watch'
      ? (searchParams.get('q') ?? getLastQuery())
      : (searchParams.get('q') ?? '');

  return (
    <header className="app-header">
      <Brand />
      {!isHome && (
        <div className="header-search-slot">
          <SearchField
            key={`${location.pathname}${location.search}`}
            variant="compact"
            syncValue={searchValue}
          />
        </div>
      )}
      <div className="header-actions">
        {isHome && (
          <span className="header-note">
            <i aria-hidden="true" />
            No feed · No autoplay
          </span>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}

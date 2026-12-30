import { useThemeMode } from '../theme';
import { MoonIcon, SunIcon } from './Icons';

export default function ThemeToggle() {
  const { mode, toggleMode } = useThemeMode();

  return (
    <button
      className="icon-btn theme-btn"
      type="button"
      onClick={toggleMode}
      aria-label="Switch color theme"
      title="Switch color theme"
    >
      {mode === 'dark' ? <SunIcon className="ic--sm" /> : <MoonIcon className="ic--sm" />}
    </button>
  );
}

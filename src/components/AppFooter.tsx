import { LockIcon } from './Icons';

export default function AppFooter() {
  return (
    <footer className="app-footer">
      <span className="brand-mini" aria-hidden="true">u<span>Tube</span></span>
      <span>A quieter way to watch YouTube.</span>
      <span className="app-footer-note">
        <LockIcon className="ic--xs" />
        History is stored on this device
      </span>
    </footer>
  );
}

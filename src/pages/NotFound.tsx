import { useEffect } from 'react';
import { Link } from 'react-router';
import { AlertIcon } from '../components/Icons';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Page not found · uTube';
  }, []);

  return (
    <div className="page not-found-page">
      <div className="state-panel">
        <div className="state-art" aria-hidden="true">
          <div className="state-frame is-error">
            <span className="state-icon">
              <AlertIcon />
            </span>
            <span className="state-tag">404 · No signal</span>
          </div>
        </div>
        <div className="state-copy">
          <p className="eyebrow">404</p>
          <h1 className="state-title">This page doesn’t exist.</h1>
          <p className="state-text">
            The link may have changed, or there was a typo in the address.
          </p>
          <div className="state-actions">
            <Link className="btn btn-accent" to="/">Back to home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

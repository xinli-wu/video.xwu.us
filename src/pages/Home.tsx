import { useEffect } from 'react';
import { Link } from 'react-router';
import { PlayIcon, ArrowRightIcon, ArrowUpRightIcon, ClockIcon, LockIcon, SearchIcon } from '../components/Icons';
import SearchField from '../components/SearchField';
import ThumbImage from '../components/ThumbImage';
import { SAMPLE_QUERIES } from '../lib/constants';
import { clamp, cleanText, formatClock } from '../lib/format';
import { searchPath, watchPath } from '../lib/links';
import { getLastQuery, clearSearchHistory, useRecents, useResume } from '../lib/storage';

export default function Home() {
  const recents = useRecents();
  const resume = useResume();
  const firstVisit = !resume && recents.length === 0;

  useEffect(() => {
    document.title = 'uTube';
  }, []);

  const progressPct = resume && resume.duration > 0
    ? clamp((resume.time / resume.duration) * 100, 0, 100)
    : 0;

  return (
    <>
      <section className="home-hero" aria-label="Search">
        <div className="hero-copy">
          <p className="eyebrow">YouTube, without the noise</p>
          <h1 className="hero-title">
            Find something<br />worth watching<span className="accent-dot">.</span>
          </h1>
          <p className="hero-sub">
            Search YouTube and press play. No feed, no autoplay, no comments.
          </p>
          <SearchField variant="hero" />
          <div className="hero-tries">
            <span className="tries-label">Try</span>
            {SAMPLE_QUERIES.map((query) => (
              <Link className="chip" key={query} to={searchPath(query)}>
                <SearchIcon />
                {query}
              </Link>
            ))}
          </div>
        </div>

        <div className="hero-aside">
          {resume ? (
            <div className="resume-wrap">
              <Link
                className="resume-card"
                to={watchPath(resume.videoId, getLastQuery())}
                aria-label={`Resume ${cleanText(resume.title)}`}
              >
                <span className="resume-media">
                  <ThumbImage
                    className="resume-poster"
                    src={resume.poster}
                    loading="eager"
                  />
                  <span className="resume-shade" />
                  <span className="resume-chip">
                    <i aria-hidden="true" />
                    Continue watching
                  </span>
                </span>
                <span className="resume-body">
                  <span className="resume-kicker">{cleanText(resume.channel)}</span>
                  <span className="resume-title">{cleanText(resume.title)}</span>
                  <span className="resume-progress">
                    <span
                      className="resume-progress-fill"
                      style={{ width: `${progressPct.toFixed(1)}%` }}
                    />
                  </span>
                  <span className="resume-foot">
                    <span className="resume-time">
                      {formatClock(resume.time)} / {formatClock(resume.duration)}
                    </span>
                    <span className="resume-cta">
                      Resume
                      <ArrowRightIcon />
                    </span>
                  </span>
                </span>
              </Link>
            </div>
          ) : (
            <div className="slate-card">
              <div className="slate-top">
                <span>Your screening room</span>
                <span>16:9</span>
              </div>
              <div className="slate-screen">
                <span className="slate-play">
                  <PlayIcon />
                </span>
              </div>
              <div className="slate-foot">
                <strong>Nothing to resume yet.</strong>
                <span>Watch something and it will wait for you here, on this device only.</span>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="home-lower">
        {firstVisit ? (
          <section className="home-section">
            <div className="section-head">
              <h2 className="section-title">How it works</h2>
            </div>
            <div className="how-grid">
              <div className="how-item">
                <div className="how-kicker">Search, don’t scroll</div>
                <h3 className="how-title">Ask for one thing.</h3>
                <p className="how-text">
                  Type a phrase. You get results, not a feed built to keep you scrolling.
                </p>
              </div>
              <div className="how-item">
                <div className="how-kicker">One clean player</div>
                <h3 className="how-title">Press play, then leave.</h3>
                <p className="how-text">
                  No comments, no recommendation wall, no autoplay. The watch page holds one video and the search it came from.
                </p>
              </div>
              <div className="how-item">
                <div className="how-kicker">Stays on your device</div>
                <h3 className="how-title">Your history is yours.</h3>
                <p className="how-text">
                  Recent searches and unfinished videos live in this browser only. Clear them any time from Home.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section className="home-section">
            <div className="section-head">
              <h2 className="section-title">Recent searches</h2>
              {recents.length > 0 && (
                <button className="text-btn" type="button" onClick={clearSearchHistory}>
                  Clear
                </button>
              )}
            </div>
            {recents.length > 0 ? (
              <div className="recent-grid">
                {recents.slice(0, 6).map((query) => (
                  <Link className="recent-card" key={query} to={searchPath(query)}>
                    <span className="recent-icon">
                      <ClockIcon />
                    </span>
                    <span className="recent-text">{query}</span>
                    <span className="recent-arrow">
                      <ArrowUpRightIcon />
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="recent-empty">
                No recent searches yet. Pick one of the ideas above to start.
              </p>
            )}
            <p className="privacy-line">
              <LockIcon />
              Stored in this browser. Search terms are sent to YouTube to fetch results.
            </p>
          </section>
        )}
      </div>
    </>
  );
}

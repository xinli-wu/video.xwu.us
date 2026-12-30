import { Link } from 'react-router';
import {
  cleanText,
  formatDuration,
  formatViews,
  isLiveItem,
} from '../lib/format';
import { watchPath } from '../lib/links';
import type { SearchResultItem } from '../types';
import { PlayIcon } from './Icons';
import ThumbImage from './ThumbImage';

interface VideoCardProps {
  item: SearchResultItem;
  query: string;
}

export default function VideoCard({ item, query }: VideoCardProps) {
  const title = cleanText(item.title) || 'Untitled video';
  const channel = cleanText(item.channelTitle);
  const views = formatViews(item.viewCount);
  const live = isLiveItem(item);
  const duration = live ? null : formatDuration(item.duration);
  const to = watchPath(item.videoId, query);

  return (
    <article className="v-card">
      <Link
        className="v-thumb"
        to={to}
        state={{ item }}
        aria-label={`Watch ${title}`}
      >
        <ThumbImage src={item.thumbnail} loading="lazy" />
        <span className="v-play" aria-hidden="true">
          <PlayIcon />
        </span>
        {live ? (
          <span className="v-badge is-live">
            <i aria-hidden="true" />
            LIVE
          </span>
        ) : duration ? (
          <span className="v-badge">{duration}</span>
        ) : null}
      </Link>
      <div className="v-body">
        <h2 className="v-title">
          <Link className="v-title-btn" to={to} state={{ item }}>
            {title}
          </Link>
        </h2>
        <p className="v-meta">
          {channel && <span className="v-channel">{channel}</span>}
          {channel && views && <span className="meta-dot" aria-hidden="true" />}
          {views && <span>{views}</span>}
        </p>
      </div>
    </article>
  );
}

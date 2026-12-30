import { useState } from 'react';
import { thumbnailUrl } from '../lib/api';
import { PlayIcon } from './Icons';

interface ThumbImageProps {
  src: string;
  alt?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export default function ThumbImage({
  src,
  alt = '',
  className,
  loading = 'lazy',
}: ThumbImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const classes = ['img-fallback', className].filter(Boolean).join(' ');

  if (!src || failedSrc === src) {
    return (
      <span className={classes} aria-hidden="true">
        <PlayIcon />
      </span>
    );
  }

  return (
    <img
      className={className}
      src={thumbnailUrl(src)}
      alt={alt}
      loading={loading}
      draggable={false}
      onError={() => setFailedSrc(src)}
    />
  );
}

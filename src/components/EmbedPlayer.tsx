interface EmbedPlayerProps {
  videoId: string;
  title: string;
  initialTime?: number;
}

export default function EmbedPlayer({ videoId, title, initialTime = 0 }: EmbedPlayerProps) {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    iv_load_policy: '3',
  });
  if (initialTime >= 1) {
    params.set('start', String(Math.floor(initialTime)));
  }
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;

  return (
    <div
      className="player is-loaded is-embed has-frame"
      id="playerBox"
      role="group"
      aria-label={`Video player for ${title}`}
    >
      <div className="video-host">
        <iframe
          className="player-embed-frame"
          src={src}
          title={title}
          loading="eager"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    </div>
  );
}

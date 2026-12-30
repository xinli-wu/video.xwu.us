import type { ReactNode } from 'react';

interface IconProps {
  className?: string;
}

function strokeSvg(children: ReactNode, strokeWidth = 1.8) {
  return function Icon({ className }: IconProps) {
    return (
      <svg
        className={className ? `ic ${className}` : 'ic'}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {children}
      </svg>
    );
  };
}

export const SearchIcon = strokeSvg(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m16.5 16.5 4.5 4.5" />
  </>,
  1.9,
);

export const ClockIcon = strokeSvg(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>,
);

export const XIcon = strokeSvg(<path d="M6 6l12 12M18 6 6 18" />, 2);

export const ArrowRightIcon = strokeSvg(<path d="M5 12h14M13 6l6 6-6 6" />, 1.8);

export const ArrowUpRightIcon = strokeSvg(<path d="M7 17 17 7M8 7h9v9" />, 1.8);

export const ArrowLeftIcon = strokeSvg(<path d="M19 12H5M11 6l-6 6 6 6" />, 1.8);

export const LinkIcon = strokeSvg(
  <>
    <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
  </>,
);

export const ExternalIcon = strokeSvg(
  <>
    <path d="M14 4h6v6M20 4l-9 9" />
    <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
  </>,
);

export const LockIcon = strokeSvg(
  <>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
 2,
);

export const AlertIcon = strokeSvg(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.2M12 16.3v.01" />
  </>,
);

export const GridIcon = strokeSvg(
  <>
    <rect x="4" y="4" width="7" height="7" rx="1.6" />
    <rect x="13" y="4" width="7" height="7" rx="1.6" />
    <rect x="4" y="13" width="7" height="7" rx="1.6" />
    <rect x="13" y="13" width="7" height="7" rx="1.6" />
  </>,
);

export const ListIcon = strokeSvg(
  <>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </>,
);

export const VolumeIcon = strokeSvg(
  <>
    <path d="M4 9v6h4l5 4V5L8 9H4Z" />
    <path d="M16 9.5a3.5 3.5 0 0 1 0 5" />
    <path d="M18.5 7a7 7 0 0 1 0 10" />
  </>,
);

export const MuteIcon = strokeSvg(
  <>
    <path d="M4 9v6h4l5 4V5L8 9H4Z" />
    <path d="m16.5 9.5 5 5M21.5 9.5l-5 5" />
  </>,
);

export const ExpandIcon = strokeSvg(
  <path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5" />,
);

export const MoonIcon = strokeSvg(
  <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z" />,
);

export const SunIcon = strokeSvg(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
  </>,
);

export const CheckIcon = strokeSvg(<path d="M5 12.5l4.5 4.5L19 6.5" />, 2.2);

export function PlayIcon({ className }: IconProps) {
  return (
    <svg
      className={className ? `ic ${className}` : 'ic'}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M7.5 5.2v13.6a1 1 0 0 0 1.52.85l11.1-6.8a1 1 0 0 0 0-1.7L9.02 4.35A1 1 0 0 0 7.5 5.2Z" />
    </svg>
  );
}

export function PauseIcon({ className }: IconProps) {
  return (
    <svg
      className={className ? `ic ${className}` : 'ic'}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="6" y="5" width="4.2" height="14" rx="1.1" />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.1" />
    </svg>
  );
}

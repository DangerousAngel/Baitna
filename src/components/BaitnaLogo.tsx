interface BaitnaLogoProps {
  className?: string;
}

export function BaitnaLogo({ className = 'h-6 w-6' }: BaitnaLogoProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#9c2d30" />
      <rect x="3" y="3" width="58" height="58" rx="13.5" stroke="#d8a348" strokeWidth="3" />
      <path d="M15 27L32 14L49 27V50H15V27Z" fill="#fbf8f1" />
      <path
        d="M12.5 27.5L32 12.5L51.5 27.5"
        stroke="#d8a348"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M25 27C25 23.134 28.134 20 32 20C35.866 20 39 23.134 39 27H25Z" fill="#e09b2d" />
      <path d="M32 20V27M27.5 22.5L32 27L36.5 22.5" stroke="#fbf8f1" strokeWidth="1.4" />
      <path d="M27 50V37C27 34.2386 29.2386 32 32 32C34.7614 32 37 34.2386 37 37V50H27Z" fill="#54331f" />
      <circle cx="34.2" cy="41.5" r="1.2" fill="#d8a348" />
    </svg>
  );
}

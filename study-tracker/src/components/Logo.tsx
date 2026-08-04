interface LogoProps {
  size?: number;
  className?: string;
}

export function Logo({ size = 20, className }: LogoProps) {
  return (
    <svg viewBox="0 0 100 100" fill="none" width={size} height={size} className={className} aria-hidden="true">
      <path d="M50 58 L12 68 L12 86 L50 75 Z" fill="#F5A623" />
      <path d="M50 58 L88 68 L88 86 L50 75 Z" fill="#FAC86E" />
      <line x1="50" y1="58" x2="50" y2="75" stroke="#0B0E14" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M45 61 L60 16" stroke="#6366F1" strokeWidth="8.5" strokeLinecap="round" />
      <path
        d="M47 28 L60 13 L73 29"
        fill="none"
        stroke="#6366F1"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

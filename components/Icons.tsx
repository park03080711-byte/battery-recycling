export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="84 30" strokeLinecap="round" transform="rotate(-30 20 20)" />
      <path d="M33.5 6.5l1.6 6.2-6.2-1.2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="14" y="12" width="12" height="17" rx="2" fill="currentColor" />
      <rect x="17.5" y="9.5" width="5" height="3" rx="1" fill="currentColor" />
      <path d="M21 15l-3 5h4l-3 5" fill="none" stroke="#F5C400" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Chevron() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M3 5l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HomeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
      <path d="M9 1.5L1 8h2.2v8.5h4.3v-5h3v5h4.3V8H17z" />
    </svg>
  );
}

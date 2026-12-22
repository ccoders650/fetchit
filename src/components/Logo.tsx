import { useId } from 'react';

export function Logo({ size = 28 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1E9D4E" />
          <stop offset="1" stopColor="#0E6A38" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <rect x="7.4" y="6.7" width="4.5" height="18.6" rx="1.5" fill="#fff" />
      <rect x="7.4" y="6.7" width="14.6" height="4.5" rx="1.5" fill="#fff" />
      <rect x="7.4" y="13.8" width="8.2" height="4.3" rx="1.3" fill="#fff" />
      <path d="M15.2 11.35 23.55 15.95 15.2 20.55Z" fill="#fff" />
    </svg>
  );
}

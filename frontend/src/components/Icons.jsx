export function SunIcon({ size = 22, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export function UsersIcon({ size = 22, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function ShieldCheckIcon({ size = 22, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function ChartBarIcon({ size = 22, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 3v18h18" />
      <rect x="7" y="10" width="3" height="7" rx="1" />
      <rect x="12" y="6" width="3" height="11" rx="1" />
      <rect x="17" y="13" width="3" height="4" rx="1" />
    </svg>
  );
}

export function LeafIcon({ size = 22, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  );
}

export function ClockIcon({ size = 22, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export function EyeIcon({ off = false, size = 18 }) {
  if (off) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function SolarHeroIllustration() {
  return (
    <svg viewBox="0 0 480 340" className="w-100 h-auto" role="img" aria-label="Community solar rooftops and verified energy sharing illustration">
      <defs>
        <linearGradient id="sunGlow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="panelBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="panelCard" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.06)" />
        </linearGradient>
      </defs>

      <rect x="16" y="16" width="448" height="308" rx="24" fill="url(#panelCard)" stroke="rgba(255,255,255,0.22)" />

      {/* Sun */}
      <circle cx="385" cy="78" r="34" fill="url(#sunGlow)" />
      <circle cx="385" cy="78" r="48" fill="rgba(250,204,21,0.16)" />

      {/* Community Homes with Rooftop Solar */}
      <g transform="translate(55, 130)">
        <polygon points="0,48 72,8 144,48" fill="#10b981" />
        <rect x="16" y="48" width="112" height="82" rx="6" fill="#ecfdf5" />
        {/* Solar Panel on Roof */}
        <polygon points="24,42 72,15 112,38 64,65" fill="url(#panelBlue)" stroke="#93c5fd" strokeWidth="1.5" />
        <line x1="48" y1="28" x2="88" y2="51" stroke="#60a5fa" strokeWidth="1" />
        <line x1="44" y1="53" x2="92" y2="27" stroke="#60a5fa" strokeWidth="1" />
        <rect x="58" y="84" width="28" height="46" rx="3" fill="#065f46" />
        <rect x="28" y="68" width="20" height="20" rx="2" fill="#6ee7b7" />
        <rect x="96" y="68" width="20" height="20" rx="2" fill="#6ee7b7" />
      </g>

      <g transform="translate(245, 145)">
        <polygon points="0,42 64,6 128,42" fill="#34d399" />
        <rect x="14" y="42" width="100" height="73" rx="6" fill="#f0fdf4" />
        <polygon points="22,36 64,12 100,33 58,57" fill="url(#panelBlue)" stroke="#93c5fd" strokeWidth="1.5" />
        <rect x="52" y="74" width="24" height="41" rx="3" fill="#065f46" />
        <rect x="24" y="58" width="18" height="18" rx="2" fill="#6ee7b7" />
        <rect x="86" y="58" width="18" height="18" rx="2" fill="#6ee7b7" />
      </g>

      {/* Community Link Line */}
      <path d="M 190 220 Q 225 190 260 220" fill="none" stroke="#fbbf24" strokeWidth="3" strokeDasharray="6 4" />

      {/* Bottom Data Pill */}
      <rect x="44" y="274" width="392" height="32" rx="16" fill="rgba(7, 44, 33, 0.75)" stroke="rgba(255,255,255,0.2)" />
      <circle cx="66" cy="290" r="6" fill="#34d399" />
      <text x="82" y="294" fill="#ecfdf5" fontSize="12" fontWeight="600">
        Verified Community Tracking • 10 AM – 2 PM Solar Window
      </text>
    </svg>
  );
}

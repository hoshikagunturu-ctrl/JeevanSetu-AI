export function IndianMandalaBackdrop({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 600"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <linearGradient id="mandala-ring-1" x1="50" y1="50" x2="550" y2="550" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4038AD" stopOpacity="0.28" />
          <stop offset="50%" stopColor="#B29AE8" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#F08049" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="mandala-ring-2" x1="120" y1="480" x2="480" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F08049" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#7954C8" stopOpacity="0.24" />
        </linearGradient>
      </defs>

      {/* Concentric protective geometry */}
      <circle cx="300" cy="300" r="260" stroke="url(#mandala-ring-1)" strokeWidth="1" strokeDasharray="6 8" />
      <circle cx="300" cy="300" r="210" stroke="url(#mandala-ring-2)" strokeWidth="1.2" />
      <circle cx="300" cy="300" r="158" stroke="url(#mandala-ring-1)" strokeWidth="1" strokeDasharray="3 6" />
      <circle cx="300" cy="300" r="106" stroke="url(#mandala-ring-2)" strokeWidth="1" />

      {/* 8-petal lotus / jaali geometric symmetry */}
      {Array.from({ length: 8 }).map((_, i) => {
        const angle = i * 45;
        return (
          <g key={angle} transform={`rotate(${angle} 300 300)`}>
            <path
              d="M300 58 C326 116, 326 176, 300 220 C274 176, 274 116, 300 58 Z"
              stroke="url(#mandala-ring-1)"
              strokeWidth="1"
            />
            <circle cx="300" cy="40" r="3.5" fill="#F08049" fillOpacity="0.35" />
          </g>
        );
      })}
    </svg>
  );
}

export function JaaliDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden py-4 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1200 36" fill="none" className="w-full h-7 opacity-65">
        <defs>
          <linearGradient id="jaali-line" x1="0" y1="18" x2="1200" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FAF8F3" stopOpacity="0" />
            <stop offset="22%" stopColor="#4038AD" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#B29AE8" stopOpacity="0.65" />
            <stop offset="78%" stopColor="#F08049" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FAF8F3" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 18 H530 M670 18 H1200" stroke="url(#jaali-line)" strokeWidth="1.2" />
        {/* Traditional stepped arch diamond cluster */}
        <g transform="translate(600, 18)">
          <path d="M-44 0 L-28 -10 L-12 0 L-28 10 Z" stroke="#7954C8" strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M0 -13 L14 0 L0 13 L-14 0 Z" stroke="#4038AD" strokeOpacity="0.65" strokeWidth="1.4" fill="#B29AE8" fillOpacity="0.16" />
          <path d="M12 0 L28 -10 L44 0 L28 10 Z" stroke="#F08049" strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="3" fill="#F08049" />
        </g>
      </svg>
    </div>
  );
}

export function BridgeArchIllustration({ step }: { step: 1 | 2 | 3 }) {
  if (step === 1) {
    return (
      <svg viewBox="0 0 160 110" className="w-full h-24" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="step1-g" x1="15" y1="15" x2="145" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4038AD" />
            <stop offset="100%" stopColor="#B29AE8" />
          </linearGradient>
        </defs>
        <circle cx="80" cy="55" r="38" fill="url(#step1-g)" fillOpacity="0.12" />
        <circle cx="80" cy="55" r="24" stroke="url(#step1-g)" strokeWidth="2" strokeDasharray="4 4" />
        <rect x="72" y="37" width="16" height="26" rx="8" fill="url(#step1-g)" />
        <path d="M62 56C62 66 70 73 80 73C90 73 98 66 98 56" stroke="#4038AD" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M80 73V83M72 83H88" stroke="#4038AD" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M34 45C30 52 30 59 34 66M126 45C130 52 130 59 126 66" stroke="#F08049" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (step === 2) {
    return (
      <svg viewBox="0 0 160 110" className="w-full h-24" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="step2-g" x1="20" y1="10" x2="140" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7954C8" />
            <stop offset="55%" stopColor="#EAB0AC" />
            <stop offset="100%" stopColor="#F08049" />
          </linearGradient>
        </defs>
        <path d="M25 80 C45 30, 115 30, 135 80" stroke="url(#step2-g)" strokeWidth="4" strokeLinecap="round" />
        <path d="M44 80 C58 46, 102 46, 116 80" stroke="#7954C8" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
        <circle cx="80" cy="40" r="10" fill="url(#step2-g)" />
        <circle cx="38" cy="78" r="5" fill="#4038AD" />
        <circle cx="122" cy="78" r="5" fill="#F08049" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 110" className="w-full h-24" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="step3-g" x1="20" y1="20" x2="140" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F08049" />
          <stop offset="100%" stopColor="#FFD2AC" />
        </linearGradient>
      </defs>
      <rect x="34" y="20" width="92" height="70" rx="14" fill="#FFFFFF" stroke="#EAB0AC" strokeWidth="1.8" />
      <path d="M50 42 H98 M50 56 H86 M50 70 H74" stroke="#4038AD" strokeOpacity="0.4" strokeWidth="3" strokeLinecap="round" />
      <circle cx="112" cy="68" r="14" fill="url(#step3-g)" />
      <path d="M106 68 L110 72 L119 63" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

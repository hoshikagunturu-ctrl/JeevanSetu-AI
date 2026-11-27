import { motion } from 'framer-motion';

interface JeevanSetuLogoProps {
  variant?: 'dark' | 'light';
  showTagline?: boolean;
}

export function JeevanSetuLogo({ variant = 'dark', showTagline = false }: JeevanSetuLogoProps) {
  const textColor = variant === 'light' ? 'text-white' : 'text-charcoal';
  const subColor = variant === 'light' ? 'text-white/75' : 'text-charcoal/60';

  return (
    <div className="inline-flex items-center gap-3 select-none group">
      <motion.div
        whileHover={{ scale: 1.05 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl shadow-glow-indigo/40 overflow-hidden"
      >
        <svg
          viewBox="0 0 64 64"
          className="h-10 w-10"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="logo-grad-main" x1="4" y1="6" x2="60" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4038AD" />
              <stop offset="52%" stopColor="#B29AE8" />
              <stop offset="100%" stopColor="#F08049" />
            </linearGradient>
            <linearGradient id="logo-grad-arch" x1="14" y1="42" x2="50" y2="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FAF8F3" />
              <stop offset="100%" stopColor="#FFD2AC" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="18" fill="url(#logo-grad-main)" />
          {/* Protective Bridge Arch ("Setu") */}
          <path
            d="M13 41C13 28.3 21.5 18 32 18C42.5 18 51 28.3 51 41"
            stroke="url(#logo-grad-arch)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Inner Voice Wave */}
          <path
            d="M21 41C21 32.2 25.9 25 32 25C38.1 25 43 32.2 43 41"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Human Connection Nodes */}
          <circle cx="32" cy="39.5" r="4.2" fill="#FFFFFF" />
          <circle cx="13" cy="44" r="2.4" fill="#FFD2AC" />
          <circle cx="51" cy="44" r="2.4" fill="#FFD2AC" />
        </svg>
      </motion.div>

      <div className="flex flex-col">
        <div className="flex items-baseline gap-1.5">
          <span className={`font-serif text-xl sm:text-2xl tracking-tight leading-none ${textColor}`}>
            Jeevan<span className="italic text-gradient-sunset">Setu</span>
          </span>
          <span className="rounded-full bg-gradient-to-r from-indigoDeep/12 via-lavender/25 to-sunsetOrange/18 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigoDeep border border-indigoDeep/15">
            AI
          </span>
        </div>
        {showTagline && (
          <span className={`text-[11px] font-medium tracking-wide mt-0.5 ${subColor}`}>
            Protecting families beyond treatment.
          </span>
        )}
      </div>
    </div>
  );
}

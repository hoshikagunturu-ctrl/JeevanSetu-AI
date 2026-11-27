import { motion, useReducedMotion } from 'framer-motion';
import { Mic, Volume2, Loader2, CheckCircle2, Sparkles } from 'lucide-react';
import type { VoiceState } from '../../types';

interface VoiceOrbProps {
  state: VoiceState;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  ariaLabel?: string;
}

export function VoiceOrb({
  state,
  size = 'lg',
  onClick,
  ariaLabel = 'Toggle voice simulation',
}: VoiceOrbProps) {
  const reduceMotion = useReducedMotion();

  const dimensions =
    size === 'sm'
      ? 'h-20 w-20'
      : size === 'md'
        ? 'h-28 w-28'
        : 'h-36 w-36 sm:h-40 sm:w-40';

  const isActive = state === 'listening' || state === 'speaking' || state === 'processing' || state === 'understanding';

  const ringGradient =
    state === 'speaking'
      ? 'from-sunsetOrange/45 via-softCoral/35 to-lavender/45'
      : state === 'listening'
        ? 'from-indigoDeep/45 via-royalPurple/40 to-sunsetOrange/40'
        : state === 'completed'
          ? 'from-emerald-400/35 via-lavender/35 to-peach/40'
          : 'from-lavender/35 via-royalPurple/30 to-peach/35';

  const renderIcon = () => {
    if (state === 'processing') {
      return <Loader2 className="h-9 w-9 text-white animate-spin" aria-hidden="true" />;
    }
    if (state === 'understanding') {
      return <Sparkles className="h-9 w-9 text-white" aria-hidden="true" />;
    }
    if (state === 'speaking') {
      return <Volume2 className="h-9 w-9 text-white" aria-hidden="true" />;
    }
    if (state === 'completed') {
      return <CheckCircle2 className="h-9 w-9 text-white" aria-hidden="true" />;
    }
    return <Mic className="h-9 w-9 text-white" aria-hidden="true" />;
  };

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Concentric pulsating rings */}
      {!reduceMotion && (
        <>
          <motion.span
            aria-hidden="true"
            animate={{
              scale: isActive ? [1, 1.48, 1.6] : [1, 1.18, 1],
              opacity: isActive ? [0.55, 0.2, 0] : [0.25, 0.08, 0.25],
            }}
            transition={{
              duration: isActive ? 2.1 : 3.6,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            className={`absolute inset-0 rounded-full bg-gradient-to-tr ${ringGradient}`}
          />
          <motion.span
            aria-hidden="true"
            animate={{
              scale: isActive ? [1, 1.26, 1.38] : [1, 1.1, 1],
              opacity: isActive ? [0.65, 0.28, 0] : [0.32, 0.12, 0.32],
            }}
            transition={{
              duration: isActive ? 2.1 : 3.6,
              delay: 0.45,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            className={`absolute inset-0 rounded-full bg-gradient-to-bl ${ringGradient}`}
          />
        </>
      )}

      {/* Main Gradient Orb Button */}
      <motion.button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        animate={
          !reduceMotion && isActive
            ? {
                scale: [1, 1.04, 1],
              }
            : { scale: 1 }
        }
        transition={{
          duration: 1.6,
          repeat: isActive ? Infinity : 0,
          ease: 'easeInOut',
        }}
        className={`relative z-10 flex items-center justify-center rounded-full ${dimensions} bg-gradient-to-br from-indigoDeep via-royalPurple to-sunsetOrange shadow-[0_18px_50px_-10px_rgba(64,56,173,0.48)] ring-4 ring-white/80 cursor-pointer focus-visible:ring-indigoDeep`}
      >
        {/* Inner glass sheen */}
        <span
          aria-hidden="true"
          className="absolute inset-1.5 rounded-full bg-gradient-to-b from-white/25 via-transparent to-black/10 pointer-events-none"
        />
        <span className="relative z-10 flex flex-col items-center gap-1">
          {renderIcon()}
        </span>
      </motion.button>
    </div>
  );
}

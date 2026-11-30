import { motion, useReducedMotion } from 'framer-motion';
import {
  Mic,
  Square,
  Volume2,
  Loader2,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  ShieldQuestion,
} from 'lucide-react';
import type { VoiceState } from '../../types';

interface VoiceOrbProps {
  state: VoiceState;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  ariaLabel?: string;
  disabled?: boolean;
}

export function VoiceOrb({
  state,
  size = 'lg',
  onClick,
  ariaLabel = 'Toggle voice interaction',
  disabled = false,
}: VoiceOrbProps) {
  const reduceMotion = useReducedMotion();

  const dimensions =
    size === 'sm'
      ? 'h-20 w-20'
      : size === 'md'
        ? 'h-28 w-28'
        : 'h-36 w-36 sm:h-40 sm:w-40';

  const isListening = state === 'listening';
  const isSpeaking = state === 'speaking';
  const isBusy =
    state === 'requesting-permission' ||
    state === 'processing-audio' ||
    state === 'understanding' ||
    state === 'processing' ||
    state === 'preparing';
  const isActive = isListening || isSpeaking || isBusy;

  const ringGradient =
    isSpeaking
      ? 'from-sunsetOrange/45 via-softCoral/35 to-lavender/45'
      : isListening
        ? 'from-sunsetOrange/55 via-softCoral/45 to-indigoDeep/45'
        : state === 'error'
          ? 'from-softCoral/40 via-sunsetOrange/30 to-peach/35'
          : state === 'completed'
            ? 'from-emerald-400/35 via-lavender/35 to-peach/40'
            : 'from-lavender/35 via-royalPurple/30 to-peach/35';

  const orbSurface =
    isListening
      ? 'from-sunsetOrange via-royalPurple to-indigoDeep'
      : state === 'error'
        ? 'from-softCoral via-sunsetOrange to-royalPurple'
        : 'from-indigoDeep via-royalPurple to-sunsetOrange';

  const renderIcon = () => {
    if (state === 'requesting-permission') {
      return <ShieldQuestion className="h-9 w-9 text-white" aria-hidden="true" />;
    }
    if (state === 'processing-audio' || state === 'processing' || state === 'preparing') {
      return <Loader2 className="h-9 w-9 text-white animate-spin" aria-hidden="true" />;
    }
    if (state === 'understanding') {
      return <Sparkles className="h-9 w-9 text-white" aria-hidden="true" />;
    }
    if (isListening) {
      return <Square className="h-8 w-8 text-white fill-white/90" aria-hidden="true" />;
    }
    if (isSpeaking) {
      return <Volume2 className="h-9 w-9 text-white" aria-hidden="true" />;
    }
    if (state === 'error') {
      return <AlertCircle className="h-9 w-9 text-white" aria-hidden="true" />;
    }
    if (state === 'completed') {
      return <CheckCircle2 className="h-9 w-9 text-white" aria-hidden="true" />;
    }
    return <Mic className="h-9 w-9 text-white" aria-hidden="true" />;
  };

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Concentric pulsating rings only when actively listening, busy, or speaking */}
      {!reduceMotion && (
        <>
          <motion.span
            aria-hidden="true"
            animate={{
              scale: isActive ? [1, 1.48, 1.6] : [1, 1.08, 1],
              opacity: isActive ? [0.55, 0.2, 0] : [0.22, 0.08, 0.22],
            }}
            transition={{
              duration: isActive ? 1.9 : 4.2,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            className={`absolute inset-0 rounded-full bg-gradient-to-tr ${ringGradient}`}
          />
          <motion.span
            aria-hidden="true"
            animate={{
              scale: isActive ? [1, 1.26, 1.38] : [1, 1.04, 1],
              opacity: isActive ? [0.65, 0.28, 0] : [0.28, 0.12, 0.28],
            }}
            transition={{
              duration: isActive ? 1.9 : 4.2,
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
        disabled={disabled}
        aria-label={ariaLabel}
        whileHover={disabled ? undefined : { scale: 1.05 }}
        whileTap={disabled ? undefined : { scale: 0.96 }}
        animate={
          !reduceMotion && isActive
            ? { scale: [1, 1.04, 1] }
            : { scale: 1 }
        }
        transition={{
          duration: 1.5,
          repeat: isActive ? Infinity : 0,
          ease: 'easeInOut',
        }}
        className={`relative z-10 flex items-center justify-center rounded-full ${dimensions} bg-gradient-to-br ${orbSurface} shadow-[0_18px_50px_-10px_rgba(64,56,173,0.48)] ring-4 ring-white/80 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed focus-visible:ring-indigoDeep`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-1.5 rounded-full bg-gradient-to-b from-white/25 via-transparent to-black/10 pointer-events-none"
        />
        {isListening && (
          <span
            aria-hidden="true"
            className="absolute top-3 right-3 h-3 w-3 rounded-full bg-red-500 ring-2 ring-white animate-pulse"
          />
        )}
        <span className="relative z-10 flex flex-col items-center gap-1">
          {renderIcon()}
        </span>
      </motion.button>
    </div>
  );
}

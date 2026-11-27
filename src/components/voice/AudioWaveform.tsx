import { motion, useReducedMotion } from 'framer-motion';
import type { VoiceState } from '../../types';

interface AudioWaveformProps {
  state: VoiceState;
  bars?: number;
  heightClass?: string;
}

const BAR_COLORS = [
  'bg-indigoDeep',
  'bg-royalPurple',
  'bg-lavender',
  'bg-softCoral',
  'bg-sunsetOrange',
  'bg-peach',
];

export function AudioWaveform({
  state,
  bars = 24,
  heightClass = 'h-14',
}: AudioWaveformProps) {
  const reduceMotion = useReducedMotion();
  const isAnimated = state === 'listening' || state === 'speaking' || state === 'processing' || state === 'understanding';

  return (
    <div
      className={`flex items-center justify-center gap-1 sm:gap-1.5 ${heightClass}`}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, index) => {
        const color = BAR_COLORS[index % BAR_COLORS.length];
        const centerDist = Math.abs(index - (bars - 1) / 2) / ((bars - 1) / 2);
        const baseScale = 1 - centerDist * 0.55;
        const peakHeight =
          state === 'speaking'
            ? Math.round(48 * baseScale + ((index * 17) % 18))
            : state === 'listening'
              ? Math.round(40 * baseScale + ((index * 13) % 14))
              : state === 'processing' || state === 'understanding'
                ? Math.round(24 * baseScale + 8)
                : Math.round(14 * baseScale + 6);

        return (
          <motion.span
            key={index}
            className={`w-1 sm:w-1.5 rounded-full ${color}`}
            animate={
              reduceMotion || !isAnimated
                ? { height: `${Math.max(8, Math.round(16 * baseScale))}px`, opacity: isAnimated ? 0.9 : 0.45 }
                : {
                    height: [
                      `${Math.max(8, Math.round(peakHeight * 0.32))}px`,
                      `${peakHeight}px`,
                      `${Math.max(8, Math.round(peakHeight * 0.48))}px`,
                    ],
                    opacity: [0.65, 1, 0.72],
                  }
            }
            transition={{
              duration: state === 'speaking' ? 0.65 : 0.95,
              repeat: isAnimated && !reduceMotion ? Infinity : 0,
              repeatType: 'mirror',
              delay: (index % 7) * 0.08,
              ease: 'easeInOut',
            }}
          />
        );
      })}
    </div>
  );
}

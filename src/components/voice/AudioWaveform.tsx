import { motion, useReducedMotion } from 'framer-motion';
import type { VoiceState } from '../../types';

interface AudioWaveformProps {
  state: VoiceState;
  bars?: number;
  heightClass?: string;
  /** Real-time normalized microphone levels (0..1) when recording */
  levels?: number[];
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
  levels,
}: AudioWaveformProps) {
  const reduceMotion = useReducedMotion();
  const hasLiveLevels = state === 'listening' && Array.isArray(levels) && levels.length > 0;
  const isSpeakingOrBusy =
    state === 'speaking' ||
    state === 'processing-audio' ||
    state === 'understanding' ||
    state === 'processing' ||
    state === 'preparing' ||
    (state === 'listening' && !hasLiveLevels);

  return (
    <div
      className={`flex items-center justify-center gap-1 sm:gap-1.5 ${heightClass}`}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, index) => {
        const color = BAR_COLORS[index % BAR_COLORS.length];
        const centerDist = Math.abs(index - (bars - 1) / 2) / ((bars - 1) / 2);
        const baseScale = 1 - centerDist * 0.55;

        if (hasLiveLevels) {
          const level = levels[index % levels.length] ?? 0.12;
          const livePx = Math.max(8, Math.round(10 + level * 46 * (0.65 + baseScale * 0.35)));
          return (
            <span
              key={index}
              className={`w-1 sm:w-1.5 rounded-full ${color} transition-[height] duration-75 ease-out`}
              style={{ height: `${livePx}px`, opacity: 0.75 + level * 0.25 }}
            />
          );
        }

        const peakHeight =
          state === 'speaking'
            ? Math.round(48 * baseScale + ((index * 17) % 18))
            : state === 'listening'
              ? Math.round(40 * baseScale + ((index * 13) % 14))
              : state === 'understanding' || state === 'processing' || state === 'preparing' || state === 'processing-audio'
                ? Math.round(24 * baseScale + 8)
                : Math.round(14 * baseScale + 6);

        return (
          <motion.span
            key={index}
            className={`w-1 sm:w-1.5 rounded-full ${color}`}
            animate={
              reduceMotion || !isSpeakingOrBusy
                ? {
                    height: `${Math.max(8, Math.round(14 * baseScale))}px`,
                    opacity: state === 'error' ? 0.25 : 0.42,
                  }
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
              repeat: isSpeakingOrBusy && !reduceMotion ? Infinity : 0,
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

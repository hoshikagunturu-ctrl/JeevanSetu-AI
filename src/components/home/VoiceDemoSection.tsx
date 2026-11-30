import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, RotateCcw, Volume2, Info, ArrowRight } from 'lucide-react';
import { VoiceOrb } from '../voice/VoiceOrb';
import { AudioWaveform } from '../voice/AudioWaveform';
import { DemoBadge } from '../ui/DemoBadge';
import { GradientButton } from '../ui/GradientButton';
import {
  DEMO_CONVERSATIONS,
  VOICE_STATE_META,
} from '../../data/voiceSimulation';
import type { SupportedLanguage, VoiceState } from '../../types';

const VOICE_STATES: VoiceState[] = [
  'ready',
  'listening',
  'understanding',
  'processing',
  'speaking',
  'completed',
];

const LANGUAGES: { code: SupportedLanguage; label: string; tag: string }[] = [
  { code: 'te', label: 'తెలుగు (Telugu)', tag: 'Primary Demo' },
  { code: 'en', label: 'English', tag: 'Sample' },
  { code: 'hi', label: 'हिन्दी (Hindi)', tag: 'Sample' },
];

export function VoiceDemoSection() {
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>('te');
  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [isPlayingSeq, setIsPlayingSeq] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const progressRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (progressRef.current) {
      window.clearInterval(progressRef.current);
      progressRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  function startFullSimulation() {
    clearTimers();
    setIsPlayingSeq(true);
    setPlaybackProgress(5);

    const sequence: { state: VoiceState; delay: number; progress: number }[] = [
      { state: 'listening', delay: 0, progress: 18 },
      { state: 'understanding', delay: 1700, progress: 42 },
      { state: 'processing', delay: 3300, progress: 64 },
      { state: 'speaking', delay: 4900, progress: 84 },
      { state: 'completed', delay: 7500, progress: 100 },
    ];

    sequence.forEach((step) => {
      const id = window.setTimeout(() => {
        setVoiceState(step.state);
        setPlaybackProgress(step.progress);
        if (step.state === 'completed') {
          setIsPlayingSeq(false);
        }
      }, step.delay);
      timerRef.current = id;
    });

    // Smooth visual progress bar tick while playing
    progressRef.current = window.setInterval(() => {
      setPlaybackProgress((prev) => (prev < 98 ? prev + 1.5 : prev));
    }, 120);
  }

  function handleReset() {
    clearTimers();
    setIsPlayingSeq(false);
    setVoiceState('ready');
    setPlaybackProgress(0);
  }

  function handleManualStateSelect(state: VoiceState) {
    clearTimers();
    setIsPlayingSeq(false);
    setVoiceState(state);
    const progressMap: Partial<Record<VoiceState, number>> = {
      ready: 0,
      listening: 20,
      understanding: 45,
      processing: 65,
      speaking: 85,
      completed: 100,
    };
    setPlaybackProgress(progressMap[state] ?? 0);
  }

  const messages = DEMO_CONVERSATIONS[selectedLang];
  const stateMeta = VOICE_STATE_META[voiceState];
  const showAssistantReply =
    voiceState === 'speaking' || voiceState === 'completed' || voiceState === 'ready';

  return (
    <section id="voice-demo" className="relative py-20 sm:py-24 bg-warmIvory">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="space-y-4 max-w-2xl">
            <DemoBadge label="Simulated Telugu & Multilingual Voice Demonstration · Phase 1" />
            <h2 className="text-section-editorial text-charcoal">
              Experience calm,{' '}
              <span className="italic text-gradient-sunset">voice-first</span>{' '}
              guidance.
            </h2>
            <p className="text-base sm:text-lg text-charcoal/75 leading-relaxed">
              Preview how a family can speak naturally about a hospital stay and receive structured,
              non-diagnostic administrative guidance. No microphone recording or live AI API is active
              in Phase 1.
            </p>
          </div>

          <GradientButton to="/assistant" variant="secondary" size="md">
            <span>Open Full Voice Playground</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </GradientButton>
        </div>

        {/* Main Interactive Stage */}
        <div className="rounded-[2.25rem] bg-mesh-indigo text-white p-6 sm:p-10 lg:p-12 shadow-editorial relative overflow-hidden">
          <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Orb, Waveform & Voice State Controls */}
            <div className="lg:col-span-5 flex flex-col items-center text-center space-y-6 bg-white/[0.06] backdrop-blur-md border border-white/15 rounded-3xl p-6 sm:p-8">
              {/* Language Switcher */}
              <div className="flex flex-wrap justify-center gap-2 w-full">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setSelectedLang(lang.code);
                      handleReset();
                    }}
                    className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      selectedLang === lang.code
                        ? 'bg-white text-indigoDeep shadow-md'
                        : 'bg-white/10 text-white/80 hover:bg-white/20'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              {/* Orb */}
              <div className="pt-2">
                <VoiceOrb
                  state={voiceState}
                  size="lg"
                  onClick={isPlayingSeq ? handleReset : startFullSimulation}
                  ariaLabel="Start or stop simulated voice interaction"
                />
              </div>

              {/* Waveform */}
              <div className="w-full max-w-[280px]">
                <AudioWaveform state={voiceState} bars={24} heightClass="h-14" />
              </div>

              {/* Current State Pill & Description */}
              <div className="w-full rounded-2xl bg-black/25 border border-white/10 p-4 text-left space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-peach">
                    {stateMeta.badge}
                  </span>
                  <span className="text-[11px] text-white/60">Simulated State</span>
                </div>
                <p className="text-base font-semibold text-white">{stateMeta.label}</p>
                <p className="text-xs text-white/75 leading-relaxed">{stateMeta.description}</p>
              </div>

              {/* Simulated Audio Playback Controls */}
              <div className="w-full space-y-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={isPlayingSeq ? handleReset : startFullSimulation}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sunsetOrange to-peach px-5 py-2.5 text-sm font-bold text-charcoal shadow-md hover:brightness-105 transition cursor-pointer"
                  >
                    {isPlayingSeq ? (
                      <>
                        <Pause className="h-4 w-4" aria-hidden="true" />
                        <span>Stop Simulation</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" aria-hidden="true" />
                        <span>Play Voice Simulation</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset voice demonstration"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-lavender via-softCoral to-sunsetOrange"
                      animate={{ width: `${playbackProgress}%` }}
                      transition={{ duration: 0.25 }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-white/60">
                    <span className="inline-flex items-center gap-1">
                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                      Simulated Audio Playback
                    </span>
                    <span>{Math.round(playbackProgress)}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: 6 Interactive Voice States + Sample Transcript */}
            <div className="lg:col-span-7 space-y-6">
              {/* Interactive Voice State Selector */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-peach">
                  Inspect All 6 Voice States
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {VOICE_STATES.map((st, idx) => {
                    const active = voiceState === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleManualStateSelect(st)}
                        className={`min-h-[44px] rounded-2xl px-3 py-2 text-left text-xs font-medium border transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-indigoDeep border-white shadow-md font-semibold'
                            : 'bg-white/[0.07] text-white/85 border-white/15 hover:bg-white/15'
                        }`}
                      >
                        <span className="block text-[10px] opacity-60">0{idx + 1}</span>
                        <span className="line-clamp-1">{VOICE_STATE_META[st].label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sample Conversation Transcript */}
              <div className="rounded-3xl bg-white text-charcoal p-5 sm:p-7 shadow-lg space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-charcoal/10">
                  <div>
                    <h3 className="font-semibold text-base text-charcoal">
                      Simulated Family Conversation Transcript
                    </h3>
                    <p className="text-xs text-charcoal/60">
                      Illustrative script — Phase 2 connects live Sarvam AI speech models
                    </p>
                  </div>
                  <span className="rounded-full bg-lavender/20 text-indigoDeep px-3 py-1 text-xs font-semibold">
                    {selectedLang === 'te' ? 'తెలుగు Demo' : selectedLang === 'hi' ? 'हिन्दी Demo' : 'English Demo'}
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Family Message */}
                  <div className="rounded-2xl bg-warmIvory border border-charcoal/10 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-indigoDeep">
                      <span>Family Member (Simulated Voice Input)</span>
                      <span className="text-charcoal/50">{messages[0].timestamp}</span>
                    </div>
                    <p
                      className={`text-sm sm:text-base leading-relaxed text-charcoal ${
                        selectedLang === 'te'
                          ? 'font-telugu'
                          : selectedLang === 'hi'
                            ? 'font-hindi'
                            : ''
                      }`}
                    >
                      {messages[0].text}
                    </p>
                    {messages[0].translation && (
                      <p className="text-xs text-charcoal/65 pt-1 border-t border-charcoal/10">
                        <strong className="font-semibold">English meaning:</strong> {messages[0].translation}
                      </p>
                    )}
                  </div>

                  {/* Assistant Response or Processing Placeholder */}
                  <AnimatePresence mode="wait">
                    {showAssistantReply ? (
                      <motion.div
                        key={`reply-${selectedLang}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="rounded-2xl bg-gradient-to-br from-indigoDeep/[0.06] via-lavender/15 to-peach/20 border border-indigoDeep/15 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-royalPurple">
                          <span>JeevanSetu AI Guidance (Simulated Response)</span>
                          <span className="text-charcoal/50">{messages[1].timestamp}</span>
                        </div>
                        <p
                          className={`text-sm sm:text-base leading-relaxed text-charcoal ${
                            selectedLang === 'te'
                              ? 'font-telugu'
                              : selectedLang === 'hi'
                                ? 'font-hindi'
                                : ''
                          }`}
                        >
                          {messages[1].text}
                        </p>
                        {messages[1].translation && (
                          <p className="text-xs text-charcoal/70 pt-1.5 border-t border-indigoDeep/10">
                            <strong className="font-semibold">English meaning:</strong>{' '}
                            {messages[1].translation}
                          </p>
                        )}
                        {messages[1].highlights && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {messages[1].highlights.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-indigoDeep border border-indigoDeep/15"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    ) : (
                      <motion.div
                        key="processing-state"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="rounded-2xl border border-dashed border-royalPurple/35 bg-warmIvory/60 p-5 text-sm text-charcoal/70 flex items-center gap-3"
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-sunsetOrange animate-ping" />
                        <span>{stateMeta.label}: {stateMeta.description}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-warmIvory px-3.5 py-2.5 text-xs text-charcoal/70">
                  <Info className="h-4 w-4 shrink-0 text-indigoDeep mt-0.5" aria-hidden="true" />
                  <span>
                    Simulated demonstration output only. JeevanSetu AI provides financial and
                    administrative guidance and never offers medical diagnosis or guaranteed
                    scheme approvals.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

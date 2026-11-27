import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Mic, ArrowDown, Sparkles, Volume2 } from 'lucide-react';
import { GradientButton } from '../ui/GradientButton';
import { VoiceOrb } from '../voice/VoiceOrb';
import { AudioWaveform } from '../voice/AudioWaveform';
import { IndianMandalaBackdrop } from '../brand/GeometricMotifs';
import { HERO_GREETINGS } from '../../data/voiceSimulation';
import { useLanguage } from '../../context/LanguageContext';

export function HeroSection() {
  const { language, setLanguage } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [heroOrbActive, setHeroOrbActive] = useState(false);
  const [spotlight, setSpotlight] = useState({ x: 65, y: 38 });

  // Sync greeting index when user switches language in navbar
  useEffect(() => {
    const idx = HERO_GREETINGS.findIndex((g) => g.lang === language);
    if (idx !== -1) setGreetingIndex(idx);
  }, [language]);

  // Smoothly cycle greetings when idle
  useEffect(() => {
    const timer = window.setInterval(() => {
      setGreetingIndex((prev) => (prev + 1) % HERO_GREETINGS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, []);

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  }

  const activeGreeting = HERO_GREETINGS[greetingIndex];

  const scrollToDemo = () => {
    const el = document.getElementById('voice-demo');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="hero"
      onMouseMove={handleMouseMove}
      className="relative overflow-hidden bg-mesh-sunset pt-10 pb-20 sm:pt-14 sm:pb-24 lg:pt-20 lg:pb-28"
    >
      {/* Subtle grain & cursor-responsive gradient spotlight */}
      <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(640px circle at ${spotlight.x}% ${spotlight.y}%, rgba(178, 154, 232, 0.22), rgba(240, 128, 73, 0.08) 42%, transparent 72%)`,
        }}
      />

      {/* Indian geometric mandala backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -top-24 w-[520px] sm:w-[680px] opacity-65 animate-mesh-slow"
      >
        <IndianMandalaBackdrop className="w-full h-full" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-12 lg:items-center">
          {/* Editorial Headline & CTAs */}
          <div className="lg:col-span-7 min-w-0 space-y-6 sm:space-y-7">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2.5 rounded-full border border-indigoDeep/15 bg-white/75 backdrop-blur-sm px-4 py-1.5 shadow-sm"
            >
              <span className="h-2 w-2 rounded-full bg-gradient-to-r from-indigoDeep to-sunsetOrange" />
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-indigoDeep">
                BUILT FOR INDIA. BUILT FOR FAMILIES.
              </span>
            </motion.div>

            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.58, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="text-hero-editorial text-charcoal"
            >
              Healthcare is complicated.{' '}
              <span className="block mt-1 italic text-gradient-sunset pr-2">
                Getting help shouldn&apos;t be.
              </span>
            </motion.h1>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-xl text-base sm:text-lg leading-relaxed text-charcoal/80"
            >
              Understand hospital bills, discover financial assistance and navigate healthcare in
              your own language.
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-4 pt-1"
            >
              <GradientButton to="/assistant" variant="primary" size="lg">
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>Start Speaking</span>
              </GradientButton>

              <GradientButton onClick={scrollToDemo} variant="secondary" size="lg">
                <span>Explore JeevanSetu</span>
                <ArrowDown
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </GradientButton>
            </motion.div>

            {/* Floating Language Pills */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.34 }}
              className="flex flex-wrap items-center gap-2 pt-2"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-charcoal/55 mr-1">
                Voice Guidance Preview:
              </span>
              {HERO_GREETINGS.map((item, idx) => (
                <button
                  key={item.lang}
                  type="button"
                  onClick={() => {
                    setGreetingIndex(idx);
                    setLanguage(item.lang);
                  }}
                  className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    greetingIndex === idx
                      ? 'bg-indigoDeep text-white shadow-sm'
                      : 'bg-white/75 text-charcoal/75 border border-charcoal/10 hover:border-indigoDeep/30'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </motion.div>
          </div>

          {/* Right Column: Voice-First Interactive Orb Stage */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 min-w-0"
          >
            <div className="relative rounded-[2rem] gradient-border-card p-6 sm:p-8 shadow-editorial">
              {/* Decorative soft gradient corner glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-gradient-to-br from-lavender/35 to-sunsetOrange/30 blur-2xl"
              />

              <div className="relative flex flex-col items-center text-center">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-warmIvory border border-indigoDeep/12 px-3.5 py-1 text-[11px] font-semibold text-indigoDeep">
                  <Sparkles className="h-3.5 w-3.5 text-sunsetOrange" aria-hidden="true" />
                  <span>Voice-First Interface · Demo Mode</span>
                </div>

                {/* Interactive Microphone Orb */}
                <div className="my-2">
                  <VoiceOrb
                    state={heroOrbActive ? 'speaking' : 'ready'}
                    size="lg"
                    onClick={() => setHeroOrbActive((prev) => !prev)}
                    ariaLabel="Preview voice orb animation"
                  />
                </div>

                {/* Multicoloured Animated Audio Waveform */}
                <div className="mt-5 w-full max-w-[260px]">
                  <AudioWaveform state={heroOrbActive ? 'speaking' : 'listening'} bars={22} heightClass="h-12" />
                </div>

                {/* Smoothly Transitioning Multilingual Greetings (Fixed Height -> Zero Layout Shift) */}
                <div className="mt-4 w-full min-h-[96px] flex flex-col items-center justify-center rounded-2xl bg-warmIvory/90 border border-indigoDeep/10 px-4 py-3">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeGreeting.lang}
                      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-1 text-center"
                    >
                      <p
                        className={`text-lg sm:text-xl font-semibold text-charcoal ${
                          activeGreeting.lang === 'te'
                            ? 'font-telugu'
                            : activeGreeting.lang === 'hi'
                              ? 'font-hindi'
                              : ''
                        }`}
                      >
                        “{activeGreeting.text}”
                      </p>
                      <p className="text-xs text-charcoal/65">{activeGreeting.sublabel}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="mt-4 flex items-center justify-between w-full text-xs text-charcoal/65 px-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 text-royalPurple" aria-hidden="true" />
                    Tap orb to toggle pulse
                  </span>
                  <span className="font-medium text-indigoDeep">EN · తెలుగు · हिन्दी</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

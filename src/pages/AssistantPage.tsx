import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  RotateCcw,
  Square,
  Volume2,
  Play,
  Pause,
  MessageSquarePlus,
  Sparkles,
  Info,
} from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { VoiceOrb } from '../components/voice/VoiceOrb';
import { AudioWaveform } from '../components/voice/AudioWaveform';
import { DemoBadge } from '../components/ui/DemoBadge';
import { PLAYGROUND_PROMPTS, VOICE_STATE_META } from '../data/voiceSimulation';
import type { SupportedLanguage, TranscriptMessage, VoiceState } from '../types';

export function AssistantPage() {
  const [lang, setLang] = useState<'en' | 'te'>('te');
  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [messages, setMessages] = useState<TranscriptMessage[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      language: 'te',
      text: 'నమస్కారం! నేను జీవన్‌సేతు సహాయకుడిని. ఆసుపత్రి బిల్లులు లేదా ప్రభుత్వ ఆరోగ్య పథకాల గురించి మీ భాషలో అడగండి.',
      translation:
        'Namaskaram! I am JeevanSetu Assistant. Ask in Telugu or English about hospital bills or healthcare assistance schemes. (Demonstration Mode)',
      timestamp: 'Demo Ready',
    },
  ]);
  const [textInput, setTextInput] = useState('');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);

  const timersRef = useRef<number[]>([]);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, voiceState]);

  useEffect(() => {
    if (!audioPlaying) return;
    const id = window.setInterval(() => {
      setAudioProgress((prev) => {
        if (prev >= 100) {
          setAudioPlaying(false);
          return 0;
        }
        return prev + 4;
      });
    }, 160);
    return () => window.clearInterval(id);
  }, [audioPlaying]);

  function runSimulatedTurn(
    userText: string,
    queryLang: SupportedLanguage,
    replyText: string,
    replyTranslation?: string,
    highlights?: string[]
  ) {
    clearTimers();
    setAudioPlaying(false);
    setAudioProgress(0);

    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMsg: TranscriptMessage = {
      id: `user-${Date.now()}`,
      sender: 'family',
      language: queryLang,
      text: userText,
      timestamp: nowLabel,
    };

    setMessages((prev) => [...prev, userMsg]);
    setVoiceState('listening');

    const t1 = window.setTimeout(() => setVoiceState('understanding'), 900);
    const t2 = window.setTimeout(() => setVoiceState('processing'), 1900);
    const t3 = window.setTimeout(() => {
      setVoiceState('speaking');
      setAudioPlaying(true);
      setAudioProgress(12);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'assistant',
          language: queryLang,
          text: replyText,
          translation: replyTranslation,
          timestamp: nowLabel,
          highlights,
        },
      ]);
    }, 3000);
    const t4 = window.setTimeout(() => {
      setVoiceState('completed');
      setAudioPlaying(false);
      setAudioProgress(100);
    }, 6200);

    timersRef.current = [t1, t2, t3, t4];
  }

  function handleOrbClick() {
    if (voiceState === 'ready' || voiceState === 'completed') {
      const sample = lang === 'te' ? PLAYGROUND_PROMPTS[3] : PLAYGROUND_PROMPTS[0];
      runSimulatedTurn(
        sample.question,
        sample.language,
        sample.response,
        sample.translation,
        sample.tags
      );
    } else {
      handleStop();
    }
  }

  function handleSuggestedClick(promptId: string) {
    const found = PLAYGROUND_PROMPTS.find((p) => p.id === promptId);
    if (!found) return;
    setLang(found.language === 'te' ? 'te' : 'en');
    runSimulatedTurn(
      found.question,
      found.language,
      found.response,
      found.translation,
      found.tags
    );
  }

  function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setTextInput('');

    const isTeluguInput = /[\u0C00-\u0C7F]/.test(trimmed);
    const activeLang: SupportedLanguage = isTeluguInput ? 'te' : lang;

    const reply =
      activeLang === 'te'
        ? 'ధన్యవాదాలు. ఇది ఫేజ్ 1 ప్రదర్శన మోడ్ కావడంతో, మీ ప్రశ్నకు నమూనా మార్గదర్శకత్వం చూపబడుతోంది: దయచేసి ఆసుపత్రి బిల్లు వివరాలు మరియు రేషన్ కార్డుతో ఆసుపత్రిలోని ఆరోగ్య సహాయ కేంద్రాన్ని సంప్రదించండి.'
        : 'Thank you for sharing. In this Phase 1 demonstration, JeevanSetu organizes your administrative next steps: keep an itemized hospital estimate and household coverage card ready, and verify eligibility directly with the hospital welfare desk.';

    const translation =
      activeLang === 'te'
        ? 'Thank you. Because this is Phase 1 demonstration mode, sample guidance is shown: please carry your itemized hospital details and ration card when checking with the hospital welfare desk.'
        : undefined;

    runSimulatedTurn(trimmed, activeLang, reply, translation, [
      'Demonstration Response',
      'Non-Diagnostic',
    ]);
  }

  function handleStop() {
    clearTimers();
    setAudioPlaying(false);
    setVoiceState('ready');
  }

  function handleNewConversation() {
    clearTimers();
    setAudioPlaying(false);
    setAudioProgress(0);
    setVoiceState('ready');
    setMessages([
      {
        id: `reset-${Date.now()}`,
        sender: 'assistant',
        language: lang,
        text:
          lang === 'te'
            ? 'కొత్త సంభాషణ ప్రారంభమైంది. మీ ఆసుపత్రి బిల్లు లేదా సహాయ పథకం గురించి అడగండి.'
            : 'New demonstration conversation started. Tap the voice orb or pick a suggested question below.',
        timestamp: 'Ready',
      },
    ]);
  }

  const stateInfo = VOICE_STATE_META[voiceState];

  return (
    <PageTransition>
      <section className="relative min-h-[calc(100vh-5rem)] bg-mesh-sunset py-10 sm:py-14">
        <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-3">
              <DemoBadge label="Voice Playground · Simulated Phase 1 Demonstration (No Live Mic Recording)" />
              <h1 className="text-section-editorial text-charcoal">
                Multilingual <span className="italic text-gradient-sunset">Voice Playground</span>
              </h1>
              <p className="max-w-2xl text-sm sm:text-base text-charcoal/75">
                Voice is the primary way families interact with JeevanSetu AI. Tap the gradient orb
                or choose a suggested question in Telugu or English to preview simulated responses.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleNewConversation}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white border border-indigoDeep/15 px-4 py-2 text-sm font-semibold text-indigoDeep hover:bg-indigoDeep hover:text-white transition cursor-pointer shadow-sm"
              >
                <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                <span>New Conversation</span>
              </button>
            </div>
          </div>

          {/* Main Voice-First Playground Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Primary Voice Orb & Controls Panel (Left 5 cols) */}
            <div className="lg:col-span-5 rounded-[2rem] bg-mesh-indigo text-white p-6 sm:p-8 shadow-editorial space-y-6">
              {/* Language Toggle: Telugu & English */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-peach">
                  Voice Language
                </span>
                <div className="inline-flex rounded-full bg-white/10 p-1 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setLang('te')}
                    className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition cursor-pointer ${
                      lang === 'te' ? 'bg-white text-indigoDeep shadow' : 'text-white/80'
                    }`}
                  >
                    తెలుగు
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition cursor-pointer ${
                      lang === 'en' ? 'bg-white text-indigoDeep shadow' : 'text-white/80'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              {/* Large Gradient Orb */}
              <div className="flex flex-col items-center py-3 space-y-5">
                <VoiceOrb
                  state={voiceState}
                  size="lg"
                  onClick={handleOrbClick}
                  ariaLabel="Start or stop simulated voice conversation"
                />

                <div className="w-full max-w-[270px]">
                  <AudioWaveform state={voiceState} bars={24} heightClass="h-14" />
                </div>

                {/* Live State Indicator */}
                <div className="w-full rounded-2xl bg-black/25 border border-white/15 p-4 text-center space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-peach">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{stateInfo.label}</span>
                  </div>
                  <p className="text-xs text-white/75">{stateInfo.description}</p>
                </div>
              </div>

              {/* Playback, Stop & Reset Controls */}
              <div className="space-y-3 pt-2 border-t border-white/15">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAudioPlaying((prev) => !prev)}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-white text-indigoDeep font-semibold text-sm hover:bg-peach transition cursor-pointer"
                  >
                    {audioPlaying ? (
                      <>
                        <Pause className="h-4 w-4" aria-hidden="true" />
                        <span>Pause Audio</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" aria-hidden="true" />
                        <span>Play Reply Audio</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label="Stop current simulation"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/12 border border-white/20 text-white hover:bg-white/25 transition cursor-pointer"
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleNewConversation}
                    aria-label="Reset conversation"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/12 border border-white/20 text-white hover:bg-white/25 transition cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-lavender via-softCoral to-sunsetOrange transition-all duration-200"
                      style={{ width: `${audioProgress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/60">
                    <span className="inline-flex items-center gap-1">
                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                      Simulated Voice Output
                    </span>
                    <span>{audioPlaying ? 'Speaking…' : 'Tap Orb to Speak'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Transcript, Suggested Questions & Text Fallback */}
            <div className="lg:col-span-7 flex flex-col rounded-[2rem] gradient-border-card p-5 sm:p-7 shadow-editorial space-y-6">
              {/* Suggested Questions */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigoDeep">
                  Suggested Family Questions (Tap to Simulate)
                </p>
                <div className="flex flex-wrap gap-2">
                  {PLAYGROUND_PROMPTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSuggestedClick(item.id)}
                      className={`min-h-[42px] rounded-2xl border border-indigoDeep/15 bg-warmIvory hover:bg-gradient-to-r hover:from-indigoDeep/8 hover:to-peach/25 px-3.5 py-2 text-left text-xs sm:text-sm font-medium text-charcoal transition cursor-pointer ${
                        item.language === 'te' ? 'font-telugu' : ''
                      }`}
                    >
                      {item.question}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conversation Transcript */}
              <div className="rounded-3xl bg-warmIvory/85 border border-charcoal/10 p-4 sm:p-5 h-[360px] overflow-y-auto space-y-4">
                <AnimatePresence initial={false}>
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28 }}
                      className={`flex flex-col ${
                        msg.sender === 'family' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl px-4 py-3 space-y-1.5 ${
                          msg.sender === 'family'
                            ? 'bg-gradient-to-r from-indigoDeep to-royalPurple text-white shadow-sm'
                            : 'bg-white border border-indigoDeep/12 text-charcoal shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px] opacity-75 font-semibold">
                          <span>{msg.sender === 'family' ? 'You (Simulated)' : 'JeevanSetu AI'}</span>
                          <span>{msg.timestamp}</span>
                        </div>
                        <p
                          className={`text-sm sm:text-base leading-relaxed ${
                            msg.language === 'te' ? 'font-telugu' : ''
                          }`}
                        >
                          {msg.text}
                        </p>
                        {msg.translation && (
                          <p className="text-xs opacity-75 pt-1 border-t border-current/15">
                            <strong>Translation:</strong> {msg.translation}
                          </p>
                        )}
                        {msg.highlights && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {msg.highlights.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-warmIvory px-2.5 py-0.5 text-[11px] font-semibold text-indigoDeep"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div ref={transcriptEndRef} />
              </div>

              {/* Text Input Fallback */}
              <form onSubmit={handleTextSubmit} className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="assistant-text-input" className="sr-only">
                  Type a question if you prefer text input
                </label>
                <input
                  id="assistant-text-input"
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={
                    lang === 'te'
                      ? 'టైప్ చేయడానికి ఇక్కడ రాయండి (తెలుగు లేదా English)...'
                      : 'Text fallback: type a healthcare billing or scheme question...'
                  }
                  className="min-h-[48px] flex-1 rounded-full border border-indigoDeep/20 bg-white px-5 text-sm text-charcoal placeholder:text-charcoal/45 focus:border-indigoDeep focus:outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigoDeep via-royalPurple to-sunsetOrange px-6 text-sm font-semibold text-white shadow-md hover:brightness-105 transition cursor-pointer"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send</span>
                </button>
              </form>

              <div className="flex items-start gap-2 text-xs text-charcoal/65">
                <Info className="h-4 w-4 shrink-0 text-indigoDeep mt-0.5" aria-hidden="true" />
                <span>
                  Demonstration Mode: Simulated voice & text interactions only. Do not enter
                  Aadhaar numbers, ABHA IDs, or confidential medical details.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  Mic,
  MicOff,
  Check,
  Pencil,
  AlertTriangle,
  ShieldCheck,
  Gauge,
  ExternalLink,
  Landmark,
  Radio,
  Phone,
  MapPin,
  Download,
  Printer,
  Copy,
  Layers,
  Building2,
  ClipboardCheck,
  Stethoscope,
  Scale,
  FileCheck2,
} from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { VoiceOrb } from '../components/voice/VoiceOrb';
import { AudioWaveform } from '../components/voice/AudioWaveform';
import { DemoBadge } from '../components/ui/DemoBadge';
import { useVoiceConversation } from '../hooks/useVoiceConversation';
import { VOICE_STATE_META } from '../data/voiceSimulation';
import type { SttLanguageHint } from '../types';

function formatSeconds(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function outcomeBadgeClass(outcome: string) {
  if (outcome === 'Potentially eligible') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (outcome === 'Official verification required') return 'bg-indigoDeep/10 text-indigoDeep border-indigoDeep/20';
  if (outcome.startsWith('Possibly')) return 'bg-peach/45 text-charcoal border-sunsetOrange/35';
  if (outcome.startsWith('Does not')) return 'bg-charcoal/5 text-charcoal/70 border-charcoal/15';
  return 'bg-lavender/20 text-indigoDeep border-lavender/40';
}

function formatActionPlanText(plan: NonNullable<ReturnType<typeof useVoiceConversation>['actionPlan']>) {
  const sourceUrls = Array.from(
    new Set([
      ...plan.sections.shortlistedSchemes.flatMap((s) => s.officialSourceUrls || []),
      ...plan.sections.officialContacts.map((c) => c.officialUrl).filter(Boolean),
    ])
  );
  return [
    plan.title,
    `Generated: ${plan.generatedAt}`,
    plan.disclaimer,
    '',
    `Summary: ${plan.sections.userSummary}`,
    '',
    'Confirmed Facts:',
    ...plan.sections.confirmedFacts.map((f) => `- ${f}`),
    '',
    'Assumptions & Unresolved Questions to Verify:',
    ...plan.sections.assumptions.map((a) => `- Assumption: ${a}`),
    ...plan.sections.unresolvedQuestions.map((u) => `- Verify: ${u}`),
    '',
    'Financial Stack Order:',
    ...plan.sections.financialStackOrder.map((s) => `- ${s}`),
    '',
    'Document Checklist:',
    ...plan.sections.documentChecklist.map((d) => `- ${d}`),
    '',
    'Immediate Next 24 Hours:',
    ...plan.sections.immediateNext24Hours.map((n) => `- ${n}`),
    '',
    'Supporting Official Sources & Helplines:',
    ...plan.sections.officialContacts.map(
      (c) => `- ${c.name}: ${c.helplineNumbers.join(' / ')} (${c.officialUrl})`
    ),
    ...sourceUrls.map((url) => `- Verified Official Portal: ${url}`),
  ].join('\n');
}

export function AssistantPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    language,
    changeLanguage,
    sttHint,
    setSttHint,
    handsFreeMode,
    setHandsFreeMode,
    voiceState,
    sessionState,
    messages,
    assessmentCards,
    bimaCards,
    overlappingGuidance,
    quickOptions,
    smartSuggestions,
    financialWarnings,
    aidStacker,
    officialContacts,
    hospitalNavigation,
    appealGuidance,
    dischargeChecklist,
    doctorPrep,
    actionPlan,
    pendingTranscript,
    setPendingTranscript,
    errorState,
    setErrorState,
    showTextFallbackHint,
    backendHealth,
    recorder,
    playback,
    startVoiceCapture,
    stopVoiceCapture,
    cancelVoiceCapture,
    submitConfirmedInput,
    requestFieldCorrection,
    buildActionPlanNow,
    attachBillContext,
    replayLastResponse,
    stopAll,
    resetConversation,
  } = useVoiceConversation();

  const [textInput, setTextInput] = useState('');
  const [editingPending, setEditingPending] = useState(false);
  const [editedPendingText, setEditedPendingText] = useState('');
  const [activeNavigatorTab, setActiveNavigatorTab] = useState<
    'schemes' | 'warnings' | 'directory' | 'prep' | 'plan'
  >('schemes');
  const [appealDraftText, setAppealDraftText] = useState('');
  const [copiedActionPlan, setCopiedActionPlan] = useState(false);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const handoffHandledRef = useRef(false);

  useEffect(() => {
    if (handoffHandledRef.current) return;
    const navState = location.state as {
      demoPrompt?: string;
      demoTitle?: string;
      initialBillSummary?: unknown;
    } | null;
    if (!navState) return;
    // Defer by a tick so React StrictMode simulated unmount cleanly cancels before aborting live fetch
    const timer = window.setTimeout(() => {
      if (handoffHandledRef.current) return;
      handoffHandledRef.current = true;
      if (navState.initialBillSummary) {
        attachBillContext(navState.initialBillSummary);
        void submitConfirmedInput(
          'Why are items marked red or amber in this bill, how much is the confirmed calculation difference, and what should I do next?'
        );
        return;
      }
      if (navState.demoPrompt) {
        void submitConfirmedInput(navState.demoPrompt);
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [attachBillContext, location.state, submitConfirmedInput]);

  useEffect(() => {
    if (appealGuidance?.editableAppealDraft) {
      setAppealDraftText(appealGuidance.editableAppealDraft);
    }
  }, [appealGuidance]);

  useEffect(() => {
    if (actionPlan) {
      setActiveNavigatorTab('plan');
    } else if (appealGuidance || dischargeChecklist || doctorPrep) {
      setActiveNavigatorTab('prep');
    } else if (officialContacts || hospitalNavigation) {
      setActiveNavigatorTab('directory');
    } else if (assessmentCards.length > 0 || bimaCards.length > 0 || aidStacker) {
      setActiveNavigatorTab('schemes');
    } else if (financialWarnings.length > 0) {
      setActiveNavigatorTab('warnings');
    }
  }, [
    actionPlan,
    appealGuidance,
    dischargeChecklist,
    doctorPrep,
    officialContacts,
    hospitalNavigation,
    assessmentCards.length,
    bimaCards.length,
    aidStacker,
    financialWarnings.length,
  ]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, voiceState, pendingTranscript]);

  useEffect(() => {
    if (pendingTranscript) {
      setEditedPendingText(pendingTranscript.text);
      setEditingPending(false);
    }
  }, [pendingTranscript]);

  useEffect(() => {
    if (showTextFallbackHint) {
      textInputRef.current?.focus();
    }
  }, [showTextFallbackHint]);

  const isBusy =
    voiceState === 'requesting-permission' ||
    voiceState === 'processing-audio' ||
    voiceState === 'understanding' ||
    voiceState === 'preparing';

  const handleOrbAction = () => {
    if (recorder.isRecording) {
      void stopVoiceCapture();
      return;
    }
    if (isBusy) return;
    void startVoiceCapture();
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setTextInput('');
    void submitConfirmedInput(trimmed);
  };

  const handleConfirmPending = (e?: React.FormEvent) => {
    e?.preventDefault();
    const finalText = (editingPending ? editedPendingText : pendingTranscript?.text || '').trim();
    if (!finalText) return;
    void submitConfirmedInput(finalText, pendingTranscript?.detectedLanguageCode);
  };

  const stateInfo = VOICE_STATE_META[voiceState];
  const sarvamConfigured = backendHealth?.integrations?.sarvamVoice === true;
  const ctx = sessionState.context;

  const sttHintOptions: { value: SttLanguageHint; label: string }[] = [
    { value: 'unknown', label: 'Auto / Mixed' },
    { value: 'te-IN', label: 'తెలుగు (te-IN)' },
    { value: 'en-IN', label: 'English (en-IN)' },
  ];

  const contextChips = [
    {
      field: 'patientRelationship',
      label: 'Patient',
      value: ctx.patientRelationship,
    },
    {
      field: 'patientAge',
      label: 'Age',
      value:
        ctx.patientAgeDetails?.displayLabel ||
        ctx.patientAgeDisplay ||
        (ctx.patientAge !== null ? `${ctx.patientAge} yrs` : null),
    },
    {
      field: 'district',
      label: 'Location',
      value: ctx.district ? `${ctx.district}${ctx.state ? `, ${ctx.state}` : ''}` : ctx.state,
    },
    {
      field: 'employmentType',
      label: 'Profession / Employment',
      value:
        ctx.professionLabel ||
        (ctx.employmentType ? ctx.employmentType.replace(/_/g, ' ') : null),
    },
    {
      field: 'existingCoverage',
      label: 'Coverage',
      value: ctx.existingCoverage.length > 0 ? ctx.existingCoverage.join(', ') : null,
    },
  ].filter((c) => Boolean(c.value));

  return (
    <PageTransition>
      <section className="relative min-h-[calc(100vh-5rem)] bg-mesh-sunset py-10 sm:py-14">
        <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header & Engine Status */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <DemoBadge
                  label={
                    sarvamConfigured
                      ? `Sarvam Live Voice · Verified Knowledge & RAG Engine (${backendHealth?.knowledgeBase?.schemeCount || 13} Schemes)`
                      : 'Verified Knowledge & RAG Engine · Configure SARVAM_API_KEY for Voice'
                  }
                />
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 border border-indigoDeep/15 px-3 py-1 text-xs font-semibold text-indigoDeep">
                  Gemini Inactive (Terms/Age Confirmation Pending)
                </span>
              </div>

              <h1 className="text-section-editorial text-charcoal">
                Multilingual <span className="italic text-gradient-sunset">Voice Assistant</span>
              </h1>
              <p className="max-w-2xl text-sm sm:text-base text-charcoal/75">
                Speak naturally in Telugu, English, Romanized Telugu, or mixed speech about
                hospital bills, AP &amp; Central health schemes, government employee rules, or health
                insurance (Bima).
              </p>
            </div>

            <button
              type="button"
              onClick={() => resetConversation()}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white border border-indigoDeep/15 px-4 py-2 text-sm font-semibold text-indigoDeep hover:bg-indigoDeep hover:text-white transition cursor-pointer shadow-sm self-start lg:self-auto"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>New Conversation</span>
            </button>
          </div>

          {/* Privacy Consent Notice */}
          <div className="rounded-2xl bg-white/85 backdrop-blur-sm border border-indigoDeep/15 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-charcoal/80 shadow-sm">
            <div className="flex items-start sm:items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-indigoDeep mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>
                <strong>Privacy &amp; Safety:</strong> Voice audio is sent to Sarvam AI only while
                you record; session details are temporary and never permanently stored. JeevanSetu
                is not a doctor or approval authority — never share Aadhaar, ABHA, or bank numbers.
              </span>
            </div>
          </div>

          {/* Main Voice-First Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left 5 Cols: Real Microphone Orb, Hands-Free Mode, Live Waveform & Playback */}
            <div className="lg:col-span-5 rounded-[2rem] bg-mesh-indigo text-white p-6 sm:p-8 shadow-editorial space-y-6">
              {/* Language & Speech Controls */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-peach">
                    Response Language
                  </span>
                  <div className="inline-flex rounded-full bg-white/10 p-1 border border-white/15">
                    <button
                      type="button"
                      onClick={() => changeLanguage('te')}
                      className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition cursor-pointer ${
                        language === 'te' ? 'bg-white text-indigoDeep shadow' : 'text-white/80'
                      }`}
                    >
                      తెలుగు
                    </button>
                    <button
                      type="button"
                      onClick={() => changeLanguage('en')}
                      className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition cursor-pointer ${
                        language === 'en' ? 'bg-white text-indigoDeep shadow' : 'text-white/80'
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>

                {/* Speech Input Hint */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-white/70 font-medium">Speech Input:</span>
                  <div className="flex flex-wrap gap-1">
                    {sttHintOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setSttHint(opt.value)}
                        className={`min-h-[30px] rounded-full px-2.5 py-1 font-semibold transition cursor-pointer ${
                          sttHint === opt.value
                            ? 'bg-peach text-charcoal'
                            : 'bg-white/10 text-white/80 hover:bg-white/20'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hands-Free Continuous Mode Toggle */}
                <div className="flex items-center justify-between rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs">
                    <Radio
                      className={`h-4 w-4 ${handsFreeMode ? 'text-peach animate-pulse' : 'text-white/60'}`}
                      aria-hidden="true"
                    />
                    <span>Hands-Free Continuous Mode</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={handsFreeMode}
                    onClick={() => setHandsFreeMode((prev) => !prev)}
                    className={`min-h-[32px] rounded-full px-3 text-xs font-bold transition cursor-pointer ${
                      handsFreeMode ? 'bg-peach text-charcoal' : 'bg-white/15 text-white/80'
                    }`}
                  >
                    {handsFreeMode ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Microphone Orb */}
              <div className="flex flex-col items-center py-2 space-y-4">
                <VoiceOrb
                  state={voiceState}
                  size="lg"
                  disabled={isBusy || (backendHealth !== null && !sarvamConfigured)}
                  onClick={handleOrbAction}
                  ariaLabel={
                    backendHealth !== null && !sarvamConfigured
                      ? 'Live voice disabled without SARVAM_API_KEY; use text input'
                      : recorder.isRecording
                        ? 'Stop recording and transcribe speech'
                        : 'Start real microphone recording'
                  }
                />

                {backendHealth !== null && !sarvamConfigured && (
                  <div className="w-full rounded-2xl bg-white/10 border border-white/20 px-3.5 py-2.5 text-center text-xs text-peach">
                    Zero-Key Mode Active: Live Sarvam STT &amp; TTS are disabled without{' '}
                    <code className="font-mono text-white">SARVAM_API_KEY</code>. Text assistant, RAG,
                    Health Card Intelligence, Bill Shield &amp; Action Plan are fully active.
                  </div>
                )}

                <div className="flex items-center gap-3 text-xs font-semibold">
                  {recorder.isRecording ? (
                    <span className="inline-flex items-center gap-2 rounded-full bg-red-500/20 border border-red-300/40 px-3.5 py-1 text-red-100">
                      <span className="h-2 w-2 rounded-full bg-red-400 animate-ping" />
                      <span>
                        Microphone Active · {formatSeconds(recorder.durationSeconds)} /{' '}
                        {formatSeconds(recorder.maxSeconds)}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-white/75">
                      {playback.isPlaying ? (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-peach" aria-hidden="true" />
                          <span>Assistant Speaking (tap orb to interrupt)</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5 text-peach" aria-hidden="true" />
                          <span>Tap orb to speak (max {recorder.maxSeconds}s)</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                {/* Live Amplitude Waveform */}
                <div className="w-full max-w-[270px]">
                  <AudioWaveform
                    state={voiceState}
                    bars={24}
                    heightClass="h-14"
                    levels={recorder.isRecording ? recorder.audioLevels : undefined}
                  />
                </div>

                {recorder.isRecording && (
                  <div className="flex items-center gap-2.5 w-full">
                    <button
                      type="button"
                      onClick={() => void stopVoiceCapture()}
                      className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sunsetOrange to-peach px-4 text-sm font-bold text-charcoal shadow-md cursor-pointer"
                    >
                      <Square className="h-4 w-4 fill-charcoal" aria-hidden="true" />
                      <span>Stop &amp; Send</span>
                    </button>
                    <button
                      type="button"
                      onClick={cancelVoiceCapture}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-white/12 border border-white/25 px-4 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                    >
                      <MicOff className="h-4 w-4" aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                  </div>
                )}

                <div className="w-full rounded-2xl bg-black/25 border border-white/15 p-4 text-center space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-peach">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{stateInfo.label}</span>
                  </div>
                  <p className="text-xs text-white/75">{stateInfo.description}</p>
                </div>
              </div>

              {/* Playback Controls */}
              <div className="space-y-3 pt-2 border-t border-white/15">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white/80 inline-flex items-center gap-1.5">
                    <Gauge className="h-3.5 w-3.5 text-peach" aria-hidden="true" />
                    Speaking Pace:
                  </span>
                  <div className="inline-flex rounded-full bg-white/10 p-0.5 border border-white/15">
                    <button
                      type="button"
                      onClick={() => playback.updatePace(1.0)}
                      className={`min-h-[30px] rounded-full px-3 text-[11px] font-semibold cursor-pointer ${
                        playback.pace === 1.0 ? 'bg-white text-indigoDeep' : 'text-white/80'
                      }`}
                    >
                      1.0× Normal
                    </button>
                    <button
                      type="button"
                      onClick={() => playback.updatePace(0.85)}
                      className={`min-h-[30px] rounded-full px-3 text-[11px] font-semibold cursor-pointer ${
                        playback.pace === 0.85 ? 'bg-white text-indigoDeep' : 'text-white/80'
                      }`}
                    >
                      0.85× Slower
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={backendHealth !== null && !sarvamConfigured}
                    onClick={() => {
                      if (playback.isPlaying) {
                        playback.pause();
                      } else if (playback.isPaused) {
                        void playback.resume();
                      } else {
                        void replayLastResponse();
                      }
                    }}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-white text-indigoDeep font-semibold text-sm hover:bg-peach transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {playback.isPlaying ? (
                      <>
                        <Pause className="h-4 w-4" aria-hidden="true" />
                        <span>Pause Voice</span>
                      </>
                    ) : playback.isPaused ? (
                      <>
                        <Play className="h-4 w-4" aria-hidden="true" />
                        <span>Resume Voice</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" aria-hidden="true" />
                        <span>Replay Last Response</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={stopAll}
                    aria-label="Stop recording or playback"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/12 border border-white/20 text-white hover:bg-white/25 transition cursor-pointer"
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => resetConversation()}
                    aria-label="Reset conversation"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/12 border border-white/20 text-white hover:bg-white/25 transition cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {playback.autoplayBlocked && (
                  <p className="rounded-xl bg-peach/20 border border-peach/40 px-3 py-2 text-xs text-peach">
                    Tap <strong>Replay Last Response</strong> to listen to spoken audio.
                  </p>
                )}

                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-lavender via-softCoral to-sunsetOrange transition-all duration-150"
                      style={{ width: `${playback.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Dynamic Understood Context, Transcript, Assessments & Text Input */}
            <div className="lg:col-span-7 flex flex-col rounded-[2rem] gradient-border-card p-5 sm:p-7 shadow-editorial space-y-5">
              {/* Dynamically Understood Context Chips (shown only once facts are extracted) */}
              {contextChips.length > 0 && (
                <div className="rounded-2xl bg-warmIvory/90 border border-indigoDeep/12 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-indigoDeep">
                      Understood Situation (Tap to Correct)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {contextChips.map((chip) => (
                      <button
                        key={chip.field}
                        type="button"
                        onClick={() => void requestFieldCorrection(chip.field)}
                        className="min-h-[36px] inline-flex items-center gap-2 rounded-full bg-white border border-indigoDeep/15 px-3 py-1 text-xs font-semibold text-charcoal hover:border-sunsetOrange transition cursor-pointer"
                      >
                        <span className="text-charcoal/55">{chip.label}:</span>
                        <span className="text-indigoDeep capitalize">{chip.value}</span>
                        <Pencil className="h-3 w-3 text-charcoal/45" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Error Recovery Alert */}
              <AnimatePresence>
                {errorState && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    role="alert"
                    className="rounded-2xl bg-softCoral/25 border border-sunsetOrange/50 p-4 space-y-2.5 text-sm text-charcoal"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="h-5 w-5 shrink-0 text-sunsetOrange mt-0.5" aria-hidden="true" />
                      <div className="space-y-1 flex-1">
                        <p className="font-semibold text-charcoal">{errorState.message}</p>
                        {errorState.teluguMessage && (
                          <p className="text-xs font-telugu text-indigoDeep">
                            {errorState.teluguMessage}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pl-7">
                      {errorState.retryable && (
                        <button
                          type="button"
                          onClick={() => {
                            setErrorState(null);
                            void startVoiceCapture();
                          }}
                          className="min-h-[38px] rounded-full bg-indigoDeep px-4 py-1.5 text-xs font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
                        >
                          Try Speaking Again
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setErrorState(null);
                          textInputRef.current?.focus();
                        }}
                        className="min-h-[38px] rounded-full bg-white border border-charcoal/15 px-4 py-1.5 text-xs font-semibold text-charcoal hover:bg-warmIvory transition cursor-pointer"
                      >
                        Use Text Input
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Transcript Confirmation & Edit Box */}
              <AnimatePresence>
                {pendingTranscript && (
                  <motion.form
                    onSubmit={handleConfirmPending}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="rounded-2xl bg-gradient-to-r from-indigoDeep/[0.07] via-lavender/20 to-peach/25 border border-indigoDeep/25 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold uppercase tracking-wider text-indigoDeep">
                        Confirm Recognized Speech ({pendingTranscript.detectedLanguageCode})
                      </span>
                      <span className="text-charcoal/60">{pendingTranscript.model}</span>
                    </div>

                    {editingPending ? (
                      <input
                        type="text"
                        value={editedPendingText}
                        onChange={(e) => setEditedPendingText(e.target.value)}
                        aria-label="Edit recognized transcript before sending"
                        className="min-h-[44px] w-full rounded-xl border border-indigoDeep/30 bg-white px-3.5 text-sm text-charcoal focus:outline-none focus:border-indigoDeep"
                      />
                    ) : (
                      <p className="rounded-xl bg-white/90 px-3.5 py-2.5 text-sm font-medium text-charcoal font-telugu">
                        “{pendingTranscript.text}”
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="submit"
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-indigoDeep px-4 py-1.5 text-xs font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Confirm &amp; Continue</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPending((prev) => !prev)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-white border border-indigoDeep/20 px-4 py-1.5 text-xs font-semibold text-charcoal hover:bg-warmIvory transition cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{editingPending ? 'Done Editing' : 'Edit Transcript'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingTranscript(null);
                          void startVoiceCapture();
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-white border border-charcoal/15 px-4 py-1.5 text-xs font-semibold text-charcoal hover:bg-warmIvory transition cursor-pointer"
                      >
                        <Mic className="h-3.5 w-3.5 text-sunsetOrange" aria-hidden="true" />
                        <span>Re-record</span>
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Conversation Transcript */}
              <div className="rounded-3xl bg-warmIvory/85 border border-charcoal/10 p-4 sm:p-5 h-[320px] overflow-y-auto space-y-4">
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
                        className={`max-w-[92%] rounded-2xl px-4 py-3 space-y-1.5 ${
                          msg.sender === 'family'
                            ? 'bg-gradient-to-r from-indigoDeep to-royalPurple text-white shadow-sm'
                            : 'bg-white border border-indigoDeep/12 text-charcoal shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px] opacity-75 font-semibold">
                          <span>
                            {msg.sender === 'family' ? 'You' : 'JeevanSetu AI'}
                            {msg.detectedLanguageCode ? ` · ${msg.detectedLanguageCode}` : ''}
                          </span>
                          <span>{msg.timestamp}</span>
                        </div>
                        <p
                          className={`text-sm sm:text-base leading-relaxed whitespace-pre-line ${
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
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div ref={transcriptEndRef} />
              </div>

              {/* Quick Selectable Options (Adaptive Voice / Touch Choices) */}
              {quickOptions.length > 0 && (
                <div className="space-y-1.5" aria-label="Quick answer choices">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigoDeep/80">
                    {language === 'te' ? 'వాయిస్ లేదా క్లిక్ చేసి ఎంచుకోండి' : 'Speak or tap a quick answer'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isBusy}
                        onClick={() => void submitConfirmedInput(opt.value)}
                        className="min-h-[38px] rounded-full bg-white border border-indigoDeep/25 px-3.5 py-1.5 text-xs font-semibold text-indigoDeep hover:bg-indigoDeep hover:text-white transition cursor-pointer shadow-xs disabled:opacity-50"
                      >
                        {language === 'te' && opt.teluguLabel ? opt.teluguLabel : opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Contextual Smart Suggestions */}
              {smartSuggestions.length > 0 && (
                <div className="space-y-1.5" aria-label="Suggested next steps">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sunsetOrange">
                    {language === 'te' ? 'సూచించిన తదుపరి సహాయం' : 'Suggested Next Help'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {smartSuggestions.slice(0, 4).map((sug) => (
                      <button
                        key={sug.id}
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          if (sug.workflow === 'bill_shield' || sug.workflow === 'navigate:/bill-shield') {
                            navigate('/bill-shield');
                            return;
                          }
                          if (sug.workflow?.startsWith('navigate:')) {
                            navigate(sug.workflow.slice('navigate:'.length));
                            return;
                          }
                          void submitConfirmedInput(sug.prompt);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-peach/45 to-lavender/35 border border-indigoDeep/15 px-3.5 py-1.5 text-xs font-semibold text-charcoal hover:brightness-95 transition cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-sunsetOrange" aria-hidden="true" />
                        <span>{language === 'te' && sug.teluguLabel ? sug.teluguLabel : sug.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Clean Text Input (supports Telugu, English, Romanized Telugu & Mixed) */}
              <form onSubmit={handleTextSubmit} className="space-y-2">
                {showTextFallbackHint && (
                  <p className="text-xs font-semibold text-indigoDeep">
                    Prefer typing? You can type in English, Telugu, or Romanized Telugu below:
                  </p>
                )}
                <div className="flex flex-col sm:flex-row gap-3">
                  <label htmlFor="assistant-text-input" className="sr-only">
                    Ask a healthcare scheme or insurance question
                  </label>
                  <input
                    ref={textInputRef}
                    id="assistant-text-input"
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder={
                      language === 'te'
                        ? 'తెలుగు, English లేదా Romanized Telugu లో మీ పరిస్థితిని అడగండి...'
                        : 'Ask about schemes, govt employee rules, hospital bills, or Bima...'
                    }
                    className={`min-h-[48px] flex-1 rounded-full border bg-white px-5 text-sm text-charcoal placeholder:text-charcoal/45 focus:outline-none ${
                      showTextFallbackHint
                        ? 'border-sunsetOrange ring-2 ring-peach/50'
                        : 'border-indigoDeep/20 focus:border-indigoDeep'
                    }`}
                  />
                  <button
                    type="submit"
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigoDeep via-royalPurple to-sunsetOrange px-6 text-sm font-semibold text-white shadow-md hover:brightness-105 transition cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send</span>
                  </button>
                </div>
              </form>

              <div className="flex items-start gap-2 text-xs text-charcoal/65">
                <Info className="h-4 w-4 shrink-0 text-indigoDeep mt-0.5" aria-hidden="true" />
                <span>
                  Guidance is grounded in verified government portal records (`nha.gov.in`,
                  `hmfw.ap.gov.in`, `esic.gov.in`, `echs.gov.in`, `irdai.gov.in`) and never
                  replaces official hospital desk verification.
                </span>
              </div>
            </div>
          </div>

          {/* Emergency Priority Banner */}
          {(ctx.urgentMedicalSituation || ctx.emergencyUrgent) && (
            <div
              role="alert"
              className="rounded-3xl bg-gradient-to-r from-rose-600 to-sunsetOrange text-white p-5 shadow-editorial flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-widest text-white/85">
                  Urgent Medical Priority
                </p>
                <p className="text-sm sm:text-base font-semibold">
                  Go to the nearest hospital emergency department immediately or call ambulance 108 / 112 right now. Scheme paperwork can wait until the patient is stabilized.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="tel:108"
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-bold text-rose-700 hover:bg-warmIvory transition"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call 108 Ambulance
                </a>
                <a
                  href="tel:112"
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-black/25 border border-white/30 px-5 py-2 text-sm font-bold text-white hover:bg-black/35 transition"
                >
                  Call 112 Emergency
                </a>
              </div>
            </div>
          )}

          {/* Progressive Disclosure Personalized Navigator Workspace */}
          {(assessmentCards.length > 0 ||
            bimaCards.length > 0 ||
            overlappingGuidance.length > 0 ||
            financialWarnings.length > 0 ||
            aidStacker !== null ||
            officialContacts !== null ||
            hospitalNavigation !== null ||
            appealGuidance !== null ||
            dischargeChecklist !== null ||
            doctorPrep !== null ||
            actionPlan !== null) && (
            <div className="space-y-5 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Guidance modules">
                  {(assessmentCards.length > 0 || bimaCards.length > 0 || aidStacker) && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeNavigatorTab === 'schemes'}
                      onClick={() => setActiveNavigatorTab('schemes')}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        activeNavigatorTab === 'schemes'
                          ? 'bg-indigoDeep text-white shadow-sm'
                          : 'bg-white border border-indigoDeep/15 text-charcoal hover:bg-warmIvory'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Schemes &amp; Aid Stack ({assessmentCards.length})</span>
                    </button>
                  )}
                  {financialWarnings.length > 0 && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeNavigatorTab === 'warnings'}
                      onClick={() => setActiveNavigatorTab('warnings')}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        activeNavigatorTab === 'warnings'
                          ? 'bg-sunsetOrange text-white shadow-sm'
                          : 'bg-white border border-sunsetOrange/30 text-charcoal hover:bg-peach/20'
                      }`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Financial Risks ({financialWarnings.length})</span>
                    </button>
                  )}
                  {(officialContacts || hospitalNavigation) && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeNavigatorTab === 'directory'}
                      onClick={() => setActiveNavigatorTab('directory')}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        activeNavigatorTab === 'directory'
                          ? 'bg-indigoDeep text-white shadow-sm'
                          : 'bg-white border border-indigoDeep/15 text-charcoal hover:bg-warmIvory'
                      }`}
                    >
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hospitals &amp; Help Connect</span>
                    </button>
                  )}
                  {(appealGuidance || dischargeChecklist || doctorPrep) && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeNavigatorTab === 'prep'}
                      onClick={() => setActiveNavigatorTab('prep')}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        activeNavigatorTab === 'prep'
                          ? 'bg-indigoDeep text-white shadow-sm'
                          : 'bg-white border border-indigoDeep/15 text-charcoal hover:bg-warmIvory'
                      }`}
                    >
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Appeals &amp; Checklists</span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeNavigatorTab === 'plan'}
                    onClick={() => {
                      if (!actionPlan) {
                        void buildActionPlanNow();
                      }
                      setActiveNavigatorTab('plan');
                    }}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      activeNavigatorTab === 'plan'
                        ? 'bg-royalPurple text-white shadow-sm'
                        : 'bg-white border border-royalPurple/25 text-royalPurple hover:bg-lavender/20'
                    }`}
                  >
                    <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Action Plan Summary</span>
                  </button>
                </div>
              </div>

              {overlappingGuidance.length > 0 && (
                <div className="rounded-2xl bg-white border border-sunsetOrange/35 p-4 text-xs sm:text-sm text-charcoal space-y-1 shadow-sm">
                  {overlappingGuidance.map((note) => (
                    <p key={note} className="font-medium">
                      • {note}
                    </p>
                  ))}
                </div>
              )}

              {/* Tab 1: Schemes, Aid Stacker & Bima */}
              {activeNavigatorTab === 'schemes' && (
                <div className="space-y-6">
                  {aidStacker && (
                    <div className="rounded-3xl bg-white border border-indigoDeep/15 p-6 shadow-sm space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-serif text-2xl text-charcoal">
                          Financial Aid Stacker (Ordered Priority)
                        </h2>
                        <span className="rounded-full bg-indigoDeep/10 px-3 py-1 text-[11px] font-bold text-indigoDeep">
                          Non-Summing Coordination Rules
                        </span>
                      </div>
                      <p className="text-xs text-charcoal/75">
                        {aidStacker.nonSummingPolicy ||
                          'Verify active cashless hierarchy first — scheme and insurer caps are coordinated, not blindly added together.'}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {aidStacker.layers.map((layer) => (
                          <div
                            key={`${layer.priority}-${layer.title}`}
                            className="rounded-2xl bg-warmIvory/80 border border-indigoDeep/12 p-4 space-y-1.5"
                          >
                            <span className="text-[11px] font-bold uppercase tracking-wider text-sunsetOrange">
                              Priority {layer.priority} · {layer.category}
                            </span>
                            <h3 className="text-sm font-bold text-charcoal">{layer.title}</h3>
                            <p className="text-xs text-charcoal/80 leading-relaxed">
                              {layer.coexistenceNote}
                            </p>
                            <p className="text-[11px] font-semibold text-indigoDeep pt-1">
                              {layer.nextStep}
                            </p>
                          </div>
                        ))}
                      </div>
                      {aidStacker.rulesAndWarnings.length > 0 && (
                        <ul className="list-disc pl-5 space-y-1 text-xs text-charcoal/75">
                          {aidStacker.rulesAndWarnings.map((rw) => (
                            <li key={rw}>{rw}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {assessmentCards.length > 0 && (
                    <div className="space-y-3">
                      <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">
                        Evidence-Backed Preliminary Scheme Assessment
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {assessmentCards.map((card) => (
                          <div
                            key={card.schemeId}
                            className="rounded-3xl bg-white border border-indigoDeep/15 p-5 shadow-sm space-y-3 flex flex-col justify-between"
                          >
                            <div className="space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sunsetOrange">
                                  <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                                  {card.jurisdiction === 'central' ? 'Central' : 'Andhra Pradesh'}
                                </span>
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${outcomeBadgeClass(card.outcome)}`}
                                >
                                  {card.outcome}
                                </span>
                              </div>

                              <h3 className="font-serif text-xl text-charcoal leading-snug">
                                {card.officialName}
                              </h3>
                              <p className="text-xs font-telugu font-semibold text-indigoDeep">
                                {card.teluguName}
                              </p>
                              <p className="text-xs text-charcoal/80 leading-relaxed">
                                {card.whyApplies}
                              </p>

                              <div className="rounded-xl bg-warmIvory px-3 py-2 text-xs font-semibold text-charcoal">
                                Coverage: {card.coverageLimits}
                              </div>

                              {card.satisfiedConditions.length > 0 && (
                                <div className="text-xs space-y-1">
                                  <span className="font-bold text-emerald-800">Satisfied:</span>
                                  <ul className="list-disc pl-4 text-charcoal/75">
                                    {card.satisfiedConditions.map((s) => (
                                      <li key={s}>{s}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {card.missingInformation.length > 0 && (
                                <div className="text-xs space-y-1">
                                  <span className="font-bold text-sunsetOrange">Still Needed:</span>
                                  <ul className="list-disc pl-4 text-charcoal/75">
                                    {card.missingInformation.map((m) => (
                                      <li key={m}>{m}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {card.potentialExclusions.length > 0 && (
                                <div className="text-xs space-y-1">
                                  <span className="font-bold text-charcoal/75">Key Exclusions:</span>
                                  <ul className="list-disc pl-4 text-charcoal/70">
                                    {card.potentialExclusions.map((ex) => (
                                      <li key={ex}>{ex}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>

                            <div className="pt-3 border-t border-charcoal/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-charcoal/65">
                              <span>Verified: {card.lastVerifiedDate}</span>
                              {card.officialSourceUrls[0] && (
                                <a
                                  href={card.officialSourceUrls[0]}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-indigoDeep hover:underline"
                                >
                                  <span>Official Portal</span>
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {bimaCards.length > 0 && (
                    <div className="space-y-3">
                      <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">
                        Insurance &amp; Bima Reference Guide
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {bimaCards.map((bc) => (
                          <div
                            key={bc.id}
                            className="rounded-3xl bg-white border border-lavender/40 p-5 shadow-sm space-y-2.5"
                          >
                            <h3 className="font-serif text-xl text-charcoal">{bc.title}</h3>
                            <p className="text-xs font-telugu font-semibold text-indigoDeep">
                              {bc.teluguTitle}
                            </p>
                            <ul className="list-disc pl-4 space-y-1 text-xs text-charcoal/80 leading-relaxed">
                              {bc.points.map((pt) => (
                                <li key={pt}>{pt}</li>
                              ))}
                            </ul>
                            {bc.officialSource && (
                              <a
                                href={bc.officialSource}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigoDeep hover:underline pt-1"
                              >
                                <span>Official Source</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Financial Risk & Out-of-Pocket Warnings */}
              {activeNavigatorTab === 'warnings' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {financialWarnings.map((w) => (
                    <div
                      key={w.id}
                      className={`rounded-3xl border p-5 shadow-sm space-y-2 bg-white ${
                        w.severity === 'high'
                          ? 'border-sunsetOrange/50'
                          : w.severity === 'caution'
                            ? 'border-amber-400/50'
                            : 'border-indigoDeep/15'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sunsetOrange">
                          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                          {w.severity === 'high' ? 'High Risk Guard' : w.severity === 'caution' ? 'Caution' : 'Advisory'}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl text-charcoal">{w.title}</h3>
                      {w.teluguTitle && (
                        <p className="text-xs font-telugu font-semibold text-indigoDeep">
                          {w.teluguTitle}
                        </p>
                      )}
                      <p className="text-xs text-charcoal/80 leading-relaxed">{w.reason}</p>
                      <div className="rounded-xl bg-warmIvory px-3 py-2 text-xs font-semibold text-indigoDeep">
                        Action: {w.action}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab 3: Verified Hospitals & Official Help Connect */}
              {activeNavigatorTab === 'directory' && (
                <div className="space-y-6">
                  {hospitalNavigation && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-serif text-2xl text-charcoal">
                          Verified Public &amp; Tertiary Hospital Directory
                        </h2>
                        <span className="text-xs text-charcoal/65">
                          {hospitalNavigation.empanelmentVerificationNote}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {(hospitalNavigation.hospitals || []).map((h) => {
                          const phoneNum = h.phone || h.contactPhone;
                          const mapsHref = h.directionsUrl || h.googleMapsUrl;
                          const portalHref = h.website || h.officialWebsite;
                          const noteText = h.schemeSupportNotes || h.empanelmentVerificationNote;
                          return (
                            <div
                              key={h.id}
                              className="rounded-3xl bg-white border border-indigoDeep/15 p-5 shadow-sm space-y-2.5 flex flex-col justify-between"
                            >
                              <div className="space-y-1.5">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-sunsetOrange">
                                  {h.city} · {(h.type || 'hospital').replace(/_/g, ' ')}
                                </span>
                                <h3 className="font-serif text-lg text-charcoal">{h.name}</h3>
                                {noteText && <p className="text-xs text-charcoal/75">{noteText}</p>}
                              </div>
                              <div className="pt-3 border-t border-charcoal/10 flex flex-wrap gap-2 text-xs">
                                {phoneNum && (
                                  <a
                                    href={`tel:${phoneNum}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-indigoDeep/10 px-3 py-1 font-semibold text-indigoDeep hover:bg-indigoDeep hover:text-white transition"
                                  >
                                    <Phone className="h-3 w-3" aria-hidden="true" />
                                    {phoneNum}
                                  </a>
                                )}
                                {mapsHref && (
                                  <a
                                    href={mapsHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-full bg-warmIvory px-3 py-1 font-semibold text-charcoal hover:bg-peach/40 transition"
                                  >
                                    <MapPin className="h-3 w-3 text-sunsetOrange" aria-hidden="true" />
                                    Directions
                                  </a>
                                )}
                                {portalHref && (
                                  <a
                                    href={portalHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-full bg-warmIvory px-3 py-1 font-semibold text-indigoDeep hover:underline"
                                  >
                                    Portal
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {officialContacts && (
                    <div className="space-y-3">
                      <h2 className="font-serif text-2xl text-charcoal">
                        Official Help Connect (Verified Helplines &amp; Portals)
                      </h2>
                      {officialContacts.employerGuidance && (
                        <div className="rounded-2xl bg-indigoDeep/[0.06] border border-indigoDeep/20 p-4 space-y-1.5">
                          <h3 className="text-sm font-bold text-indigoDeep">
                            {officialContacts.employerGuidance.title}
                          </h3>
                          <ul className="list-disc pl-5 text-xs text-charcoal/80 space-y-1">
                            {(officialContacts.employerGuidance.steps || []).map((st) => (
                              <li key={st}>{st}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {(officialContacts.contacts || []).map((c) => {
                          const numbers = Array.isArray(c.helplineNumbers)
                            ? c.helplineNumbers
                            : [c.phone, c.alternatePhone].filter((n): n is string => Boolean(n));
                          const portalHref = c.website || c.officialUrl;
                          return (
                            <div
                              key={c.id}
                              className="rounded-3xl bg-white border border-indigoDeep/15 p-5 shadow-sm space-y-2"
                            >
                              <h3 className="font-serif text-lg text-charcoal">
                                {c.organization || c.name}
                              </h3>
                              {c.teluguName && (
                                <p className="text-xs font-telugu font-semibold text-indigoDeep">
                                  {c.teluguName}
                                </p>
                              )}
                              <p className="text-xs text-charcoal/75">{c.purpose || c.notes}</p>
                              {(c.hours || c.officeHours) && (
                                <p className="text-[11px] text-charcoal/60">
                                  Hours: {c.hours || c.officeHours}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-2 pt-2">
                                {numbers.map((num) => (
                                  <a
                                    key={num}
                                    href={`tel:${num}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-indigoDeep px-3 py-1 text-xs font-semibold text-white hover:bg-royalPurple transition"
                                  >
                                    <Phone className="h-3 w-3" aria-hidden="true" />
                                    {num}
                                  </a>
                                ))}
                                {portalHref && (
                                  <a
                                    href={portalHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-full bg-warmIvory border border-indigoDeep/15 px-3 py-1 text-xs font-semibold text-indigoDeep hover:underline"
                                  >
                                    {c.portalName || 'Official Portal'}
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 4: Claim Appeal, Discharge & Doctor Questions */}
              {activeNavigatorTab === 'prep' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {appealGuidance && (
                    <div className="rounded-3xl bg-white border border-indigoDeep/15 p-6 shadow-sm space-y-4">
                      <h2 className="font-serif text-2xl text-charcoal">
                        Rejection-to-Appeal Assistant
                      </h2>
                      <div className="space-y-2 text-xs text-charcoal/80">
                        <p className="font-bold text-indigoDeep">Escalation Ladder:</p>
                        <ol className="list-decimal pl-5 space-y-1">
                          {appealGuidance.escalationPath.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="editable-appeal-draft"
                          className="text-xs font-bold uppercase tracking-wider text-indigoDeep"
                        >
                          Editable Appeal Letter / Email Draft
                        </label>
                        <textarea
                          id="editable-appeal-draft"
                          rows={10}
                          value={appealDraftText}
                          onChange={(e) => setAppealDraftText(e.target.value)}
                          className="w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory/60 p-3.5 text-xs text-charcoal font-mono focus:outline-none focus:border-indigoDeep"
                        />
                      </div>
                    </div>
                  )}

                  {dischargeChecklist && (
                    <div className="rounded-3xl bg-white border border-indigoDeep/15 p-6 shadow-sm space-y-3">
                      <div className="flex items-center gap-2 text-indigoDeep">
                        <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                        <h2 className="font-serif text-2xl text-charcoal">
                          {dischargeChecklist.title}
                        </h2>
                      </div>
                      {dischargeChecklist.teluguTitle && (
                        <p className="text-xs font-telugu font-semibold text-indigoDeep">
                          {dischargeChecklist.teluguTitle}
                        </p>
                      )}
                      <ul className="space-y-2 text-xs sm:text-sm text-charcoal/85">
                        {dischargeChecklist.items.map((it) => (
                          <li key={it} className="flex items-start gap-2">
                            <Check className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
                            <span>{it}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {doctorPrep && (
                    <div className="rounded-3xl bg-white border border-indigoDeep/15 p-6 shadow-sm space-y-3">
                      <div className="flex items-center gap-2 text-sunsetOrange">
                        <Stethoscope className="h-5 w-5" aria-hidden="true" />
                        <h2 className="font-serif text-2xl text-charcoal">{doctorPrep.title}</h2>
                      </div>
                      {doctorPrep.teluguTitle && (
                        <p className="text-xs font-telugu font-semibold text-indigoDeep">
                          {doctorPrep.teluguTitle}
                        </p>
                      )}
                      <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-charcoal/85">
                        {doctorPrep.questions.map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 5: Printable / Downloadable 13-Section Personalized Action Plan */}
              {activeNavigatorTab === 'plan' && actionPlan && (
                <div className="rounded-[2rem] bg-white border border-indigoDeep/20 p-6 sm:p-8 shadow-editorial space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-charcoal/10 pb-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-sunsetOrange">
                        Personalized Navigator Report · Non-Authoritative Guidance
                      </span>
                      <h2 className="font-serif text-3xl text-charcoal mt-1">{actionPlan.title}</h2>
                      <p className="text-xs text-charcoal/65 mt-1">{actionPlan.disclaimer}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const text = formatActionPlanText(actionPlan);
                          const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'jeevansetu-action-plan.txt';
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-indigoDeep px-4 py-1.5 text-xs font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Download Action Plan
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(formatActionPlanText(actionPlan));
                            setCopiedActionPlan(true);
                            setTimeout(() => setCopiedActionPlan(false), 2000);
                          } catch {
                            setCopiedActionPlan(false);
                          }
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-warmIvory border border-indigoDeep/20 px-4 py-1.5 text-xs font-semibold text-indigoDeep hover:bg-peach/30 transition cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        {copiedActionPlan ? 'Copied Action Plan' : 'Copy Action Plan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-warmIvory border border-indigoDeep/20 px-4 py-1.5 text-xs font-semibold text-indigoDeep hover:bg-peach/30 transition cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        Print
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm">
                    <div className="rounded-2xl bg-warmIvory/75 p-4 space-y-2">
                      <h3 className="font-bold text-indigoDeep">1. Confirmed User Facts</h3>
                      <ul className="list-disc pl-5 space-y-1 text-charcoal/85">
                        {actionPlan.sections.confirmedFacts.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl bg-peach/20 p-4 space-y-2">
                      <h3 className="font-bold text-sunsetOrange">
                        2. Assumptions &amp; Unresolved Questions
                      </h3>
                      <ul className="list-disc pl-5 space-y-1 text-charcoal/85">
                        {actionPlan.sections.assumptions.map((a) => (
                          <li key={a}>Assumption: {a}</li>
                        ))}
                        {actionPlan.sections.unresolvedQuestions.map((u) => (
                          <li key={u}>Verify: {u}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl bg-warmIvory/75 p-4 space-y-2">
                      <h3 className="font-bold text-indigoDeep">3. Document Readiness Checklist</h3>
                      <ul className="list-disc pl-5 space-y-1 text-charcoal/85">
                        {actionPlan.sections.documentChecklist.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl bg-indigoDeep/[0.06] p-4 space-y-2">
                      <h3 className="font-bold text-indigoDeep">4. Immediate Next 24 Hours</h3>
                      <ol className="list-decimal pl-5 space-y-1 text-charcoal/85">
                        {actionPlan.sections.immediateNext24Hours.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-warmIvory/60 border border-indigoDeep/10 p-4 space-y-2 text-xs sm:text-sm">
                    <h3 className="font-bold text-indigoDeep">
                      5. Supporting Official Sources &amp; Helplines
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {actionPlan.sections.officialContacts.map((c) => (
                        <a
                          key={c.name}
                          href={c.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-white border border-indigoDeep/15 px-3 py-1 text-xs font-medium text-indigoDeep hover:bg-peach/20 transition"
                        >
                          <span>{c.name} ({c.helplineNumbers.join(' / ')})</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ))}
                      {Array.from(
                        new Set(actionPlan.sections.shortlistedSchemes.flatMap((s) => s.officialSourceUrls || []))
                      ).map((srcUrl) => (
                        <a
                          key={srcUrl}
                          href={srcUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-white border border-indigoDeep/15 px-3 py-1 text-xs font-medium text-charcoal/80 hover:bg-peach/20 transition"
                        >
                          <span>{srcUrl}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}

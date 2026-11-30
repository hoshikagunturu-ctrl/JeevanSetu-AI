import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchVoiceHealth,
  generateActionPlanApi,
  sendConversationTurn,
  synthesizeSpeech,
  transcribeAudio,
  VoiceApiError,
  type BackendHealthStatus,
} from '../services/voiceApi';
import {
  createClientInitialSession,
  PHASE2_GREETINGS,
  UNCLEAR_SPEECH_FALLBACK,
} from '../services/conversationEngine';
import { useAudioRecorder, type RecordedAudioOutput } from './useAudioRecorder';
import { useAudioPlayback } from './useAudioPlayback';
import type {
  AidStackerPayload,
  AppealGuidance,
  AssistantLanguage,
  BimaConceptCard,
  ConversationResponse,
  ConversationSessionState,
  DischargeChecklistPayload,
  DoctorPrepPayload,
  FinancialWarning,
  HospitalNavigationPayload,
  OfficialContactsPayload,
  PersonalizedActionPlan,
  ProviderStatus,
  QuickOption,
  SchemeAssessmentCard,
  SmartSuggestion,
  SttLanguageHint,
  TranscriptMessage,
  VoiceErrorState,
  VoiceState,
} from '../types';

export interface PendingTranscript {
  text: string;
  detectedLanguageCode: string;
  model: string;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function useVoiceConversation() {
  const [language, setLanguage] = useState<AssistantLanguage>('te');
  const [sttHint, setSttHint] = useState<SttLanguageHint>('unknown');
  const [handsFreeMode, setHandsFreeMode] = useState<boolean>(false);
  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [sessionState, setSessionState] = useState<ConversationSessionState>(() =>
    createClientInitialSession('te')
  );
  const [messages, setMessages] = useState<TranscriptMessage[]>(() => [
    {
      id: 'greet-initial',
      sender: 'assistant',
      language: 'te',
      text: PHASE2_GREETINGS.te.text,
      translation: PHASE2_GREETINGS.te.translation,
      timestamp: 'Ready',
    },
  ]);

  const [assessmentCards, setAssessmentCards] = useState<SchemeAssessmentCard[]>([]);
  const [bimaCards, setBimaCards] = useState<BimaConceptCard[]>([]);
  const [overlappingGuidance, setOverlappingGuidance] = useState<string[]>([]);
  const [quickOptions, setQuickOptions] = useState<QuickOption[]>([]);
  const [smartSuggestions, setSmartSuggestions] = useState<SmartSuggestion[]>([]);
  const [financialWarnings, setFinancialWarnings] = useState<FinancialWarning[]>([]);
  const [aidStacker, setAidStacker] = useState<AidStackerPayload | null>(null);
  const [officialContacts, setOfficialContacts] = useState<OfficialContactsPayload | null>(null);
  const [hospitalNavigation, setHospitalNavigation] = useState<HospitalNavigationPayload | null>(null);
  const [appealGuidance, setAppealGuidance] = useState<AppealGuidance | null>(null);
  const [dischargeChecklist, setDischargeChecklist] = useState<DischargeChecklistPayload | null>(null);
  const [doctorPrep, setDoctorPrep] = useState<DoctorPrepPayload | null>(null);
  const [actionPlan, setActionPlan] = useState<PersonalizedActionPlan | null>(null);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);

  const [pendingTranscript, setPendingTranscript] = useState<PendingTranscript | null>(null);
  const [errorState, setErrorState] = useState<VoiceErrorState | null>(null);
  const [failedRecognitionCount, setFailedRecognitionCount] = useState(0);
  const [showTextFallbackHint, setShowTextFallbackHint] = useState(false);
  const [backendHealth, setBackendHealth] = useState<BackendHealthStatus | null>(null);
  const [lastSpokenText, setLastSpokenText] = useState<string>(PHASE2_GREETINGS.te.text);

  const recorder = useAudioRecorder();
  const playback = useAudioPlayback();
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const handsFreeRef = useRef(handsFreeMode);
  const autoListenTimerRef = useRef<number | null>(null);
  const startVoiceCaptureRef = useRef<(() => Promise<void>) | null>(null);
  const sessionStateRef = useRef<ConversationSessionState>(sessionState);
  const languageExplicitRef = useRef(false);
  const backendHealthRef = useRef<BackendHealthStatus | null>(null);

  useEffect(() => {
    handsFreeRef.current = handsFreeMode;
  }, [handsFreeMode]);

  useEffect(() => {
    sessionStateRef.current = sessionState;
  }, [sessionState]);

  const clearAutoListenTimer = useCallback(() => {
    if (autoListenTimerRef.current !== null) {
      window.clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
  }, []);

  const changeLanguage = useCallback(
    (nextLang: AssistantLanguage) => {
      clearAutoListenTimer();
      playback.stop();
      languageExplicitRef.current = true;
      setLanguage(nextLang);
      setSttHint((prev) => (prev === 'unknown' ? 'unknown' : nextLang === 'te' ? 'te-IN' : 'en-IN'));
      setSessionState((prev) => {
        const updated = {
          ...prev,
          language: nextLang,
          context: { ...prev.context, language: nextLang },
        };
        sessionStateRef.current = updated;
        return updated;
      });
    },
    [clearAutoListenTimer, playback]
  );

  const refreshHealth = useCallback(async () => {
    try {
      const health = await fetchVoiceHealth();
      backendHealthRef.current = health;
      setBackendHealth(health);
    } catch {
      backendHealthRef.current = null;
      setBackendHealth(null);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    return () => {
      clearAutoListenTimer();
      abortRef.current?.abort();
    };
  }, [clearAutoListenTimer, refreshHealth]);

  const speakAssistantText = useCallback(
    async (text: string, targetLang: AssistantLanguage) => {
      setLastSpokenText(text);
      // Gracefully skip live Sarvam TTS when server runs in zero-key mode (never fake audio)
      if (backendHealthRef.current && !backendHealthRef.current.integrations?.sarvamVoice) {
        setVoiceState('ready');
        return;
      }
      try {
        const tts = await synthesizeSpeech(text, targetLang, playback.pace, abortRef.current?.signal);
        setVoiceState('speaking');
        const started = await playback.playBase64Audio(tts.audioBase64, tts.mimeType, {
          pace: playback.pace,
          onEnded: () => {
            setVoiceState((curr) => (curr === 'speaking' ? 'completed' : curr));
            // Continuous hands-free mode: automatically start listening after spoken reply
            if (handsFreeRef.current) {
              clearAutoListenTimer();
              autoListenTimerRef.current = window.setTimeout(() => {
                if (handsFreeRef.current && !inFlightRef.current) {
                  void startVoiceCaptureRef.current?.();
                }
              }, 450);
            }
          },
        });
        if (!started) {
          setVoiceState('completed');
        }
      } catch (err) {
        if (err instanceof VoiceApiError && err.code === 'CANCELLED') return;
        const mapped: VoiceErrorState =
          err instanceof VoiceApiError
            ? {
                code: err.code,
                message: `${err.message} (Guidance is displayed in chat.)`,
                teluguMessage: err.teluguMessage,
                retryable: err.retryable,
              }
            : {
                code: 'TTS_FAILED',
                message: 'Could not synthesize spoken audio. You can read the guidance above.',
                retryable: true,
              };
        setErrorState(mapped);
        setVoiceState('completed');
      }
    },
    [clearAutoListenTimer, playback]
  );

  const applyNavigatorResponse = useCallback((conv: ConversationResponse) => {
    sessionStateRef.current = conv.state;
    setSessionState(conv.state);
    if (conv.language !== language) {
      setLanguage(conv.language);
    }
    if (conv.providerStatus) {
      setProviderStatus(conv.providerStatus);
    }
    if (Array.isArray(conv.assessmentCards)) {
      setAssessmentCards(conv.assessmentCards);
    }
    if (Array.isArray(conv.bimaCards)) {
      setBimaCards(conv.bimaCards);
    }
    if (Array.isArray(conv.overlappingGuidance)) {
      setOverlappingGuidance(conv.overlappingGuidance);
    }
    setQuickOptions(Array.isArray(conv.quickOptions) ? conv.quickOptions : []);
    if (Array.isArray(conv.smartSuggestions)) {
      setSmartSuggestions(conv.smartSuggestions);
    }
    if (Array.isArray(conv.financialWarnings)) {
      setFinancialWarnings(conv.financialWarnings);
    }
    if (conv.aidStacker !== undefined) {
      setAidStacker(conv.aidStacker);
    }
    if (conv.officialContacts !== undefined && conv.officialContacts !== null) {
      setOfficialContacts(conv.officialContacts);
    }
    if (conv.hospitalNavigation !== undefined && conv.hospitalNavigation !== null) {
      setHospitalNavigation(conv.hospitalNavigation);
    }
    if (conv.appealGuidance !== undefined && conv.appealGuidance !== null) {
      setAppealGuidance(conv.appealGuidance);
    }
    if (conv.dischargeChecklist !== undefined && conv.dischargeChecklist !== null) {
      setDischargeChecklist(conv.dischargeChecklist);
    }
    if (conv.doctorPrep !== undefined && conv.doctorPrep !== null) {
      setDoctorPrep(conv.doctorPrep);
    }
    if (conv.actionPlan !== undefined && conv.actionPlan !== null) {
      setActionPlan(conv.actionPlan);
    }
    if (conv.suggestTextFallback) {
      setShowTextFallbackHint(true);
    }
  }, [language]);

  const submitConfirmedInput = useCallback(
    async (inputText: string, detectedLanguageCode?: string) => {
      const trimmed = inputText.trim();
      if (!trimmed || inFlightRef.current) return;

      clearAutoListenTimer();
      playback.stop();
      inFlightRef.current = true;
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setPendingTranscript(null);
      setErrorState(null);

      const userMsg: TranscriptMessage = {
        id: `user-${Date.now()}`,
        sender: 'family',
        language,
        text: trimmed,
        timestamp: nowTimeLabel(),
        detectedLanguageCode,
      };
      setMessages((prev) => [...prev, userMsg]);
      setVoiceState('preparing');

      try {
        const currentSession = sessionStateRef.current;
        const conv = await sendConversationTurn(
          {
            action: 'turn',
            userText: trimmed,
            language: currentSession.language || language,
            languageExplicit: languageExplicitRef.current,
            state: currentSession,
          },
          abortRef.current.signal
        );
        languageExplicitRef.current = false;

        applyNavigatorResponse(conv);

        const assistantMsg: TranscriptMessage = {
          id: `assistant-${Date.now()}`,
          sender: 'assistant',
          language: conv.language,
          text: conv.replyText,
          timestamp: nowTimeLabel(),
          highlights: conv.privacyBlocked
            ? ['Privacy Guard']
            : conv.assessmentCards?.length
              ? conv.assessmentCards.slice(0, 2).map((c) => `${c.officialName}: ${c.outcome}`)
              : undefined,
          hasAudio: Boolean(backendHealthRef.current?.integrations?.sarvamVoice),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        // Release in-flight guard before TTS playback so users can immediately click quick options or interrupt
        inFlightRef.current = false;

        await speakAssistantText(conv.spokenText || conv.replyText, conv.language);
      } catch (err) {
        if (err instanceof VoiceApiError && err.code === 'CANCELLED') {
          setVoiceState('ready');
          return;
        }
        const mapped: VoiceErrorState =
          err instanceof VoiceApiError
            ? {
                code: err.code,
                message: err.message,
                teluguMessage: err.teluguMessage,
                retryable: err.retryable,
              }
            : {
                code: 'CONVERSATION_ERROR',
                message: 'Could not process the conversation step. Your context is preserved.',
                retryable: true,
              };
        setErrorState(mapped);
        setVoiceState('error');
      } finally {
        inFlightRef.current = false;
      }
    },
    [applyNavigatorResponse, clearAutoListenTimer, language, playback, sessionState, speakAssistantText]
  );

  const processRecordedAudio = useCallback(
    async (recorded: RecordedAudioOutput | null, recordErr?: VoiceErrorState) => {
      if (recordErr) {
        const nextFails = failedRecognitionCount + 1;
        setFailedRecognitionCount(nextFails);
        if (nextFails >= 2) setShowTextFallbackHint(true);
        setErrorState(recordErr);
        setVoiceState('error');
        return;
      }

      if (!recorded) {
        setVoiceState('ready');
        return;
      }

      if (inFlightRef.current) return;
      inFlightRef.current = true;
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setErrorState(null);
      setVoiceState('understanding');

      try {
        const stt = await transcribeAudio(recorded.wavBlob, sttHint, abortRef.current.signal);
        if (!stt.transcript.trim()) {
          const nextFails = failedRecognitionCount + 1;
          setFailedRecognitionCount(nextFails);
          if (nextFails >= 2) setShowTextFallbackHint(true);
          setErrorState({
            code: 'UNCLEAR_SPEECH',
            message:
              language === 'te' ? UNCLEAR_SPEECH_FALLBACK.te : UNCLEAR_SPEECH_FALLBACK.en,
            teluguMessage: UNCLEAR_SPEECH_FALLBACK.te,
            retryable: true,
          });
          setVoiceState('error');
          return;
        }

        setFailedRecognitionCount(0);
        inFlightRef.current = false;

        if (handsFreeRef.current) {
          // Hands-free continuous turn sends recognized transcript directly without requiring click
          await submitConfirmedInput(stt.transcript, stt.languageCode);
        } else {
          setPendingTranscript({
            text: stt.transcript,
            detectedLanguageCode: stt.languageCode,
            model: stt.model,
          });
          setVoiceState('ready');
        }
      } catch (err) {
        if (err instanceof VoiceApiError && err.code === 'CANCELLED') {
          setVoiceState('ready');
          return;
        }
        const nextFails = failedRecognitionCount + 1;
        setFailedRecognitionCount(nextFails);
        if (nextFails >= 2) setShowTextFallbackHint(true);

        const mapped: VoiceErrorState =
          err instanceof VoiceApiError
            ? {
                code: err.code,
                message: err.message,
                teluguMessage: err.teluguMessage,
                retryable: err.retryable,
              }
            : {
                code: 'STT_FAILED',
                message: 'Speech recognition failed. Please try speaking again.',
                retryable: true,
              };
        setErrorState(mapped);
        setVoiceState('error');
      } finally {
        inFlightRef.current = false;
      }
    },
    [failedRecognitionCount, language, sttHint, submitConfirmedInput]
  );

  const startVoiceCapture = useCallback(async () => {
    clearAutoListenTimer();
    playback.stop(); // Allow clean interruption of ongoing speech
    setErrorState(null);
    setPendingTranscript(null);

    if (backendHealthRef.current && !backendHealthRef.current.integrations?.sarvamVoice) {
      setShowTextFallbackHint(true);
      setErrorState({
        code: 'SARVAM_NOT_CONFIGURED',
        message:
          'Live Sarvam voice STT & TTS are gracefully disabled without SARVAM_API_KEY. Use the text assistant, Health Card Intelligence, Bill Shield, and Action Plan below.',
        teluguMessage:
          'SARVAM_API_KEY లేనందున లైవ్ వాయిస్ తాత్కాలికంగా నిలిపివేయబడింది. టెక్స్ట్ చాట్ మరియు అన్ని ఆరోగ్య మార్గదర్శక సేవలు పూర్తిగా పనిచేస్తాయి.',
        retryable: false,
      });
      setVoiceState('ready');
      return;
    }

    setVoiceState('requesting-permission');

    try {
      await recorder.startRecording((autoResult, autoErr) => {
        setVoiceState('processing-audio');
        void processRecordedAudio(autoResult, autoErr);
      });
      setVoiceState('listening');
    } catch (err) {
      const micErr = err as VoiceErrorState;
      setErrorState(micErr);
      setVoiceState('error');
    }
  }, [clearAutoListenTimer, playback, processRecordedAudio, recorder]);

  useEffect(() => {
    startVoiceCaptureRef.current = startVoiceCapture;
  }, [startVoiceCapture]);

  const stopVoiceCapture = useCallback(async () => {
    setVoiceState('processing-audio');
    try {
      const result = await recorder.stopRecording();
      await processRecordedAudio(result);
    } catch (err) {
      await processRecordedAudio(null, err as VoiceErrorState);
    }
  }, [processRecordedAudio, recorder]);

  const cancelVoiceCapture = useCallback(() => {
    clearAutoListenTimer();
    recorder.cancelRecording();
    abortRef.current?.abort();
    inFlightRef.current = false;
    setVoiceState('ready');
  }, [clearAutoListenTimer, recorder]);

  const requestFieldCorrection = useCallback(
    async (field: string) => {
      if (inFlightRef.current) return;
      clearAutoListenTimer();
      playback.stop();
      inFlightRef.current = true;
      abortRef.current?.abort();
      abortRef.current = new AbortController();
      setErrorState(null);
      setVoiceState('preparing');

      try {
        const currentSession = sessionStateRef.current;
        const conv = await sendConversationTurn(
          {
            action: 'turn',
            language: currentSession.language || language,
            languageExplicit: languageExplicitRef.current,
            state: currentSession,
            resetField: field,
          },
          abortRef.current.signal
        );
        applyNavigatorResponse(conv);
        setMessages((prev) => [
          ...prev,
          {
            id: `correct-${Date.now()}`,
            sender: 'assistant',
            language: conv.language,
            text: conv.replyText,
            timestamp: nowTimeLabel(),
            highlights: [`Updating ${field}`],
          },
        ]);
        await speakAssistantText(conv.spokenText || conv.replyText, conv.language);
      } catch (err) {
        if (err instanceof VoiceApiError) {
          setErrorState({
            code: err.code,
            message: err.message,
            teluguMessage: err.teluguMessage,
            retryable: err.retryable,
          });
        }
        setVoiceState('error');
      } finally {
        inFlightRef.current = false;
      }
    },
    [clearAutoListenTimer, language, playback, sessionState, speakAssistantText]
  );

  const replayLastResponse = useCallback(async () => {
    clearAutoListenTimer();
    if (playback.hasAudio) {
      await playback.replay();
      setVoiceState('speaking');
      return;
    }
    if (lastSpokenText) {
      setVoiceState('preparing');
      await speakAssistantText(lastSpokenText, language);
    }
  }, [clearAutoListenTimer, language, lastSpokenText, playback, speakAssistantText]);

  const stopAll = useCallback(() => {
    clearAutoListenTimer();
    setHandsFreeMode(false);
    if (recorder.isRecording) {
      recorder.cancelRecording();
    }
    playback.stop();
    abortRef.current?.abort();
    inFlightRef.current = false;
    setVoiceState('ready');
  }, [clearAutoListenTimer, playback, recorder]);

  const buildActionPlanNow = useCallback(
    async (billSummary?: unknown) => {
      try {
        const res = await generateActionPlanApi({
          context: sessionStateRef.current.context,
          billSummary,
        });
        if (res.ok && res.actionPlan) {
          setActionPlan(res.actionPlan);
        }
      } catch {
        // Silent fallback if user can also generate via chat
      }
    },
    []
  );

  const attachBillContext = useCallback((billSummary: unknown) => {
    const base = sessionStateRef.current;
    const updated = {
      ...base,
      context: {
        ...base.context,
        activeBillSummary: billSummary,
      },
    };
    // Update ref synchronously so an immediate submitConfirmedInput call carries the bill summary
    sessionStateRef.current = updated;
    setSessionState(updated);
  }, []);

  const resetConversation = useCallback(
    (nextLang?: AssistantLanguage) => {
      const targetLang = nextLang ?? language;
      stopAll();
      playback.clearAudio();
      languageExplicitRef.current = false;
      const freshSession = createClientInitialSession(targetLang);
      sessionStateRef.current = freshSession;
      setLanguage(targetLang);
      setSessionState(freshSession);
      setAssessmentCards([]);
      setBimaCards([]);
      setOverlappingGuidance([]);
      setQuickOptions([]);
      setSmartSuggestions([]);
      setFinancialWarnings([]);
      setAidStacker(null);
      setOfficialContacts(null);
      setHospitalNavigation(null);
      setAppealGuidance(null);
      setDischargeChecklist(null);
      setDoctorPrep(null);
      setActionPlan(null);
      setPendingTranscript(null);
      setErrorState(null);
      setFailedRecognitionCount(0);
      setShowTextFallbackHint(false);
      setLastSpokenText(PHASE2_GREETINGS[targetLang].text);
      setMessages([
        {
          id: `greet-${Date.now()}`,
          sender: 'assistant',
          language: targetLang,
          text: PHASE2_GREETINGS[targetLang].text,
          translation: PHASE2_GREETINGS[targetLang].translation,
          timestamp: 'Ready',
        },
      ]);
    },
    [language, playback, stopAll]
  );

  return {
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
    providerStatus,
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
  };
}

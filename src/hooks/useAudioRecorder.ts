import { useCallback, useEffect, useRef, useState } from 'react';
import { convertAudioBlobToWav16k } from '../services/wavEncoder';
import type { VoiceErrorState } from '../types';

export const MAX_RECORDING_SECONDS = 28;
const SILENCE_RMS_THRESHOLD = 0.0012;
const BAR_COUNT = 24;

function pickSupportedRecorderMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function mapMicrophoneError(err: unknown): VoiceErrorState {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return {
        code: 'MIC_PERMISSION_DENIED',
        message:
          'Microphone permission was denied. Allow microphone access in your browser site settings, or use the text input option below.',
        teluguMessage:
          'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి లేదా కింద టెక్స్ట్ ద్వారా టైప్ చేయండి.',
        retryable: true,
      };
    }
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      return {
        code: 'MIC_UNAVAILABLE',
        message:
          'No working microphone was detected on this device. Connect a microphone or use text input below.',
        teluguMessage:
          'ఈ పరికరంలో మైక్రోఫోన్ కనుగొనబడలేదు. దయచేసి మైక్రోఫోన్ కనెక్ట్ చేయండి లేదా టెక్స్ట్ ద్వారా అడగండి.',
        retryable: true,
      };
    }
    if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
      return {
        code: 'MIC_BUSY',
        message: 'Microphone is currently in use by another application.',
        retryable: true,
      };
    }
  }

  return {
    code: 'MIC_INIT_FAILED',
    message: 'Could not start microphone recording. Please check browser audio permissions.',
    retryable: true,
  };
}

export interface RecordedAudioOutput {
  wavBlob: Blob;
  durationSeconds: number;
  rmsAmplitude: number;
}

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [inputLevel, setInputLevel] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>(() => Array(BAR_COUNT).fill(0.12));

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const autoStopTimerRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  const stopPromiseResolveRef = useRef<((val: RecordedAudioOutput | null) => void) | null>(null);
  const stopPromiseRejectRef = useRef<((err: VoiceErrorState) => void) | null>(null);

  const cleanupResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (autoStopTimerRef.current !== null) {
      window.clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    recorderRef.current = null;
    setIsRecording(false);
    setIsRequestingPermission(false);
    setInputLevel(0);
    setAudioLevels(Array(BAR_COUNT).fill(0.12));
  }, []);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      cleanupResources();
    };
  }, [cleanupResources]);

  const stopRecording = useCallback((): Promise<RecordedAudioOutput | null> => {
    return new Promise((resolve, reject) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        cleanupResources();
        resolve(null);
        return;
      }
      cancelledRef.current = false;
      stopPromiseResolveRef.current = resolve;
      stopPromiseRejectRef.current = reject;
      recorder.stop();
    });
  }, [cleanupResources]);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupResources();
    }
    setDurationSeconds(0);
  }, [cleanupResources]);

  const startRecording = useCallback(
    async (onAutoStop?: (result: RecordedAudioOutput | null, err?: VoiceErrorState) => void) => {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        throw {
          code: 'UNSUPPORTED_BROWSER',
          message:
            'Your browser does not support microphone audio recording. Please use a modern Chrome, Edge, Firefox, or Safari browser, or use text input.',
          retryable: false,
        } satisfies VoiceErrorState;
      }

      const preferredMime = pickSupportedRecorderMime();
      if (preferredMime === null) {
        throw {
          code: 'UNSUPPORTED_BROWSER',
          message: 'MediaRecorder is unavailable in this browser.',
          retryable: false,
        } satisfies VoiceErrorState;
      }

      cleanupResources();
      cancelledRef.current = false;
      chunksRef.current = [];
      setDurationSeconds(0);
      setIsRequestingPermission(true);

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch (err) {
        cleanupResources();
        throw mapMicrophoneError(err);
      }

      mediaStreamRef.current = stream;
      setIsRequestingPermission(false);

      // Setup WebAudio Analyser for real-time amplitude & waveform
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const updateMeter = () => {
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          const nextBars: number[] = [];
          for (let i = 0; i < BAR_COUNT; i += 1) {
            const binIdx = Math.min(freqData.length - 1, Math.floor((i / BAR_COUNT) * freqData.length));
            const norm = freqData[binIdx] / 255;
            sum += norm;
            nextBars.push(Math.max(0.12, norm));
          }
          setInputLevel(Math.min(1, sum / BAR_COUNT));
          setAudioLevels(nextBars);
          rafRef.current = requestAnimationFrame(updateMeter);
        };
        rafRef.current = requestAnimationFrame(updateMeter);
      }

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onerror = () => {
        const err: VoiceErrorState = {
          code: 'MIC_RECORD_ERROR',
          message: 'Microphone recording stopped unexpectedly. Please try again.',
          retryable: true,
        };
        cleanupResources();
        stopPromiseRejectRef.current?.(err);
        stopPromiseRejectRef.current = null;
        stopPromiseResolveRef.current = null;
        onAutoStop?.(null, err);
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelledRef.current;
        const rawBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || preferredMime || 'audio/webm',
        });
        chunksRef.current = [];
        const resolveFn = stopPromiseResolveRef.current;
        const rejectFn = stopPromiseRejectRef.current;
        stopPromiseResolveRef.current = null;
        stopPromiseRejectRef.current = null;
        cleanupResources();

        if (wasCancelled) {
          resolveFn?.(null);
          return;
        }

        if (rawBlob.size < 512) {
          const emptyErr: VoiceErrorState = {
            code: 'EMPTY_AUDIO',
            message: 'No audio was captured. Please speak clearly after tapping the microphone.',
            teluguMessage: 'క్షమించండి, మీ మాటలు స్పష్టంగా వినిపించలేదు. దయచేసి మరోసారి చెప్పండి.',
            retryable: true,
          };
          rejectFn?.(emptyErr);
          if (!rejectFn) onAutoStop?.(null, emptyErr);
          return;
        }

        try {
          const wav = await convertAudioBlobToWav16k(rawBlob);
          if (wav.durationSeconds < 0.3 || wav.rmsAmplitude < SILENCE_RMS_THRESHOLD) {
            const silentErr: VoiceErrorState = {
              code: 'UNCLEAR_SPEECH',
              message:
                'Speech was too quiet or silent. Please speak closer to the microphone in a quieter spot.',
              teluguMessage: 'క్షమించండి, మీ మాటలు స్పష్టంగా వినిపించలేదు. దయచేసి మరోసారి చెప్పండి.',
              retryable: true,
            };
            rejectFn?.(silentErr);
            if (!rejectFn) onAutoStop?.(null, silentErr);
            return;
          }

          const output: RecordedAudioOutput = {
            wavBlob: wav.wavBlob,
            durationSeconds: wav.durationSeconds,
            rmsAmplitude: wav.rmsAmplitude,
          };
          resolveFn?.(output);
          if (!resolveFn) onAutoStop?.(output);
        } catch {
          const fmtErr: VoiceErrorState = {
            code: 'UNSUPPORTED_FORMAT',
            message: 'Could not convert recorded audio into WAV format. Please try again.',
            retryable: true,
          };
          rejectFn?.(fmtErr);
          if (!rejectFn) onAutoStop?.(null, fmtErr);
        }
      };

      recorder.start(250);
      setIsRecording(true);

      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setDurationSeconds(Math.min(MAX_RECORDING_SECONDS, elapsed));
      }, 250);

      autoStopTimerRef.current = window.setTimeout(() => {
        if (recorderRef.current && recorderRef.current.state === 'recording') {
          recorderRef.current.stop();
        }
      }, MAX_RECORDING_SECONDS * 1000);
    },
    [cleanupResources]
  );

  return {
    isRecording,
    isRequestingPermission,
    durationSeconds,
    maxSeconds: MAX_RECORDING_SECONDS,
    inputLevel,
    audioLevels,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}

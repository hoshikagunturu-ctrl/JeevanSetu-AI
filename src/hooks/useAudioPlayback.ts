import { useCallback, useEffect, useRef, useState } from 'react';

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binaryStr = atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function useAudioPlayback() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pace, setPace] = useState<1.0 | 0.85>(1.0);
  const [hasAudio, setHasAudio] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const onEndedCallbackRef = useRef<(() => void) | null>(null);

  const revokeCurrentUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      revokeCurrentUrl();
    };
  }, [revokeCurrentUrl]);

  const playBase64Audio = useCallback(
    async (
      audioBase64: string,
      mimeType = 'audio/wav',
      options?: { pace?: 1.0 | 0.85; onEnded?: () => void }
    ): Promise<boolean> => {
      // Stop any previous audio to prevent overlap
      if (audioRef.current) {
        audioRef.current.pause();
      }
      revokeCurrentUrl();
      setPlaybackError(null);
      setAutoplayBlocked(false);

      const blob = base64ToBlob(audioBase64, mimeType);
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;

      const audio = new Audio(url);
      const activePace = options?.pace ?? pace;
      audio.playbackRate = activePace;
      audioRef.current = audio;
      onEndedCallbackRef.current = options?.onEnded || null;
      setHasAudio(true);

      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
        }
      };

      audio.onended = () => {
        setIsPlaying(false);
        setIsPaused(false);
        setProgress(100);
        onEndedCallbackRef.current?.();
      };

      audio.onerror = () => {
        setIsPlaying(false);
        setIsPaused(false);
        setPlaybackError('Audio playback failed on this device. You can still read the response above.');
        onEndedCallbackRef.current?.();
      };

      try {
        await audio.play();
        setIsPlaying(true);
        setIsPaused(false);
        return true;
      } catch (err) {
        setIsPlaying(false);
        setIsPaused(false);
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          setAutoplayBlocked(true);
          return false;
        }
        setPlaybackError('Could not play spoken audio automatically. Tap Replay to listen.');
        return false;
      }
    },
    [pace, revokeCurrentUrl]
  );

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audio.paused) return;
    audio.pause();
    setIsPlaying(false);
    setIsPaused(true);
  }, []);

  const resume = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.playbackRate = pace;
      await audio.play();
      setAutoplayBlocked(false);
      setIsPlaying(true);
      setIsPaused(false);
    } catch {
      setPlaybackError('Could not resume audio playback.');
    }
  }, [pace]);

  const replay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.playbackRate = pace;
      await audio.play();
      setAutoplayBlocked(false);
      setPlaybackError(null);
      setIsPlaying(true);
      setIsPaused(false);
    } catch {
      setPlaybackError('Could not replay audio. Please check browser sound settings.');
    }
  }, [pace]);

  const updatePace = useCallback((nextPace: 1.0 | 0.85) => {
    setPace(nextPace);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextPace;
    }
  }, []);

  const clearAudio = useCallback(() => {
    stop();
    audioRef.current = null;
    revokeCurrentUrl();
    setHasAudio(false);
    setAutoplayBlocked(false);
    setPlaybackError(null);
  }, [revokeCurrentUrl, stop]);

  return {
    isPlaying,
    isPaused,
    progress,
    pace,
    hasAudio,
    autoplayBlocked,
    playbackError,
    playBase64Audio,
    pause,
    resume,
    stop,
    replay,
    updatePace,
    clearAudio,
  };
}

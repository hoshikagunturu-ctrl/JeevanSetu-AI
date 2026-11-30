/**
 * Decodes browser MediaRecorder output (e.g., WebM/Opus or MP4) and resamples
 * to 16kHz 16-bit mono PCM WAV for universal Sarvam STT compatibility.
 * Never fakes file extensions — produces genuine RIFF/WAVE binary PCM data.
 */

export interface EncodedWavResult {
  wavBlob: Blob;
  durationSeconds: number;
  rmsAmplitude: number;
  peakAmplitude: number;
}

function writeAsciiString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i += 1) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function encodeMonoPcmWav(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataByteLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  writeAsciiString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAsciiString(view, 8, 'WAVE');
  writeAsciiString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAsciiString(view, 36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export async function convertAudioBlobToWav16k(inputBlob: Blob): Promise<EncodedWavResult> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    throw new Error('Web Audio API is not supported in this browser.');
  }

  const arrayBuffer = await inputBlob.arrayBuffer();
  const decodeCtx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    decoded = await decodeCtx.decodeAudioData(arrayBuffer);
  } finally {
    await decodeCtx.close().catch(() => undefined);
  }

  const targetSampleRate = 16000;
  const durationSeconds = decoded.duration;
  const targetLength = Math.max(1, Math.ceil(durationSeconds * targetSampleRate));

  const offlineCtx = new OfflineAudioContext(1, targetLength, targetSampleRate);
  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0);

  const rendered = await offlineCtx.startRendering();
  const monoData = rendered.getChannelData(0);

  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < monoData.length; i += 1) {
    const abs = Math.abs(monoData[i]);
    if (abs > peak) peak = abs;
    sumSq += monoData[i] * monoData[i];
  }
  const rmsAmplitude = Math.sqrt(sumSq / monoData.length);
  const wavBlob = encodeMonoPcmWav(monoData, targetSampleRate);

  return {
    wavBlob,
    durationSeconds,
    rmsAmplitude,
    peakAmplitude: peak,
  };
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      } else {
        reject(new Error('Failed to encode audio blob.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read audio blob.'));
    reader.readAsDataURL(blob);
  });
}

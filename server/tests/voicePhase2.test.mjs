import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { validateAudioBuffer } from '../services/audioValidation.mjs';
import {
  GREETINGS,
  createInitialSessionState,
  processConversationTurn,
} from '../services/conversationEngine.mjs';

function makeValidWavBuffer(durationSec = 1.0, sampleRate = 16000) {
  const numSamples = Math.floor(durationSec * sampleRate);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);
  return buf;
}

test('validateAudioBuffer accepts valid 16kHz PCM WAV', () => {
  const wav = makeValidWavBuffer(1.5);
  const res = validateAudioBuffer(wav, 'audio/wav');
  assert.equal(res.extension, 'wav');
  assert.ok(res.estimatedDurationSeconds > 1.4 && res.estimatedDurationSeconds < 1.6);
});

test('validateAudioBuffer rejects spoofed WAV headers and empty audio', () => {
  assert.throws(
    () => validateAudioBuffer(Buffer.from('not-a-wav-file'.repeat(120)), 'audio/wav'),
    (err) => err.code === 'UNSUPPORTED_FORMAT'
  );
  assert.throws(
    () => validateAudioBuffer(Buffer.alloc(128), 'audio/wav'),
    (err) => err.code === 'EMPTY_AUDIO'
  );
  assert.throws(
    () => validateAudioBuffer(makeValidWavBuffer(32), 'audio/wav'),
    (err) => err.code === 'AUDIO_TOO_LONG'
  );
});

test('Adaptive Telugu multi-turn conversation builds context and updates assessments', () => {
  let state = createInitialSessionState('te');

  const t1 = processConversationTurn({
    userText: 'మా నాన్నగారు ఆసుపత్రిలో చేరారు. ఆయన చికిత్స ఖర్చుకు ఏ ప్రభుత్వ పథకం ద్వారా సహాయం పొందొచ్చు?',
    language: 'te',
    state,
  });
  assert.equal(t1.state.context.patientRelationship, 'father');
  assert.equal(t1.assessmentCards.length, 0);
  assert.ok(t1.nextQuestion);
  state = t1.state;

  const t2 = processConversationTurn({ userText: 'చిత్తూరు జిల్లా.', language: 'te', state });
  assert.equal(t2.state.context.district, 'Chittoor');
  assert.equal(t2.state.context.state, 'Andhra Pradesh');
  state = t2.state;

  const t3 = processConversationTurn({ userText: 'అరవై ఐదు సంవత్సరాలు.', language: 'te', state });
  assert.equal(t3.state.context.patientAge, 65);
  state = t3.state;

  const t4 = processConversationTurn({ userText: 'మాకు వైట్ రేషన్ కార్డు ఉంది, బీమా లేదు.', language: 'te', state });
  assert.equal(t4.state.context.rationCard, 'white_rice');
  const ntr = t4.assessmentCards.find((c) => c.schemeId === 'ap-ntr-vaidya-seva');
  assert.equal(ntr?.outcome, 'Potentially eligible');
});

test('Self-patient correction and non-destructive resetField preserve other details', () => {
  let state = createInitialSessionState('en');
  const t1 = processConversationTurn({
    userText: 'My father is admitted to a hospital in Guntur.',
    language: 'en',
    state,
  });
  const t2 = processConversationTurn({
    userText: 'Actually this is for me, not my father. I am 72 years old.',
    language: 'en',
    state: t1.state,
  });
  assert.equal(t2.state.context.patientRelationship, 'self');
  assert.equal(t2.state.context.patientAge, 72);
  assert.equal(t2.state.context.district, 'Guntur');

  const resetAge = processConversationTurn({
    userText: '',
    language: 'en',
    state: t2.state,
    resetField: 'patientAge',
  });
  assert.equal(resetAge.state.context.patientAge, null);
  assert.equal(resetAge.state.context.patientRelationship, 'self');
});

test('Mixed Telugu-English input and unclear speech recovery preserve context', () => {
  const mixed = processConversationTurn({
    userText: 'మా నాన్న hospital లో admit అయ్యారు. Insurance లేదు. Government scheme ఏమైనా ఉందా?',
    language: 'te',
    state: createInitialSessionState('te'),
  });
  assert.ok(mixed.state.context.existingCoverage.includes('none'));

  const u1 = processConversationTurn({ userText: '...', language: 'te', state: mixed.state });
  assert.equal(u1.unclear, true);
  assert.equal(u1.suggestTextFallback, false);
  assert.equal(u1.replyText, 'క్షమించండి, మీ మాటలు స్పష్టంగా వినిపించలేదు. దయచేసి మరోసారి చెప్పండి.');

  const u2 = processConversationTurn({ userText: '', language: 'te', state: u1.state });
  assert.equal(u2.unclear, true);
  assert.equal(u2.suggestTextFallback, true);
  assert.ok(u2.state.context.existingCoverage.includes('none'));
});

test('Privacy guard blocks Aadhaar-like numbers', () => {
  const res = processConversationTurn({
    userText: 'My Aadhaar is 1234 5678 9012',
    language: 'en',
    state: createInitialSessionState('en'),
  });
  assert.equal(res.privacyBlocked, true);
  assert.equal(res.state.context.district, null);
});

test('Backend HTTP routes respond accurately when SARVAM_API_KEY is unset', async () => {
  const testPort = 8793;
  const proc = spawn('node', ['server/index.mjs'], {
    env: { ...process.env, PORT: String(testPort), SARVAM_API_KEY: '' },
    stdio: 'pipe',
  });

  try {
    let ready = false;
    for (let i = 0; i < 20; i += 1) {
      try {
        const res = await fetch(`http://127.0.0.1:${testPort}/api/health`);
        if (res.ok) {
          ready = true;
          const json = await res.json();
          assert.equal(json.phase, 3);
          assert.equal(json.integrations.sarvamVoice, false);
          assert.equal(json.integrations.geminiReasoning, false);
          break;
        }
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    assert.ok(ready, 'Backend health endpoint did not start in time');

    const wavBase64 = makeValidWavBuffer(1.0).toString('base64');
    const sttRes = await fetch(`http://127.0.0.1:${testPort}/api/voice/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioBase64: wavBase64, mimeType: 'audio/wav', languageHint: 'te-IN' }),
    });
    assert.equal(sttRes.status, 503);
    const sttJson = await sttRes.json();
    assert.equal(sttJson.error.code, 'MISSING_API_KEY');

    const convRes = await fetch(`http://127.0.0.1:${testPort}/api/voice/conversation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'greet', language: 'te' }),
    });
    assert.equal(convRes.status, 200);
    const convJson = await convRes.json();
    assert.equal(convJson.replyText, GREETINGS.te);
  } finally {
    proc.kill();
  }
});

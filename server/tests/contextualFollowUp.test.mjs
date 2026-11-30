import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSessionState,
  processConversationTurn,
} from '../services/conversationEngine.mjs';

test('Exact user repro: "I am 21 years old." -> "Student." stays in context, stays English, and asks parent/family pathway', () => {
  // Start with default UI state ('te') just like browser initial load
  let state = createInitialSessionState('te');

  const t1 = processConversationTurn({
    userText: 'I am 21 years old.',
    language: 'te',
    languageExplicit: false,
    state,
  });
  assert.equal(t1.intent, 'scheme_discovery');
  assert.equal(t1.language, 'en');
  assert.equal(t1.state.context.patientAge, 21);
  assert.equal(t1.state.pendingQuestion?.field, 'employmentType');
  assert.equal(t1.assessmentCards.length, 0);
  state = t1.state;

  const t2 = processConversationTurn({
    userText: 'Student.',
    language: 'te', // Simulate client without UI switch still sending prior/default value when languageExplicit=false
    languageExplicit: false,
    state,
  });
  assert.notEqual(t2.intent, 'off_topic', 'Student answer MUST NOT be classified as off_topic');
  assert.equal(t2.language, 'en', 'Must preserve English conversation instead of reverting to Telugu');
  assert.equal(t2.state.context.profession, 'student');
  assert.equal(t2.state.context.educationalStatus, 'college_student');
  assert.equal(t2.state.pendingQuestion?.field, 'parentEmployment');
  assert.equal(t2.assessmentCards.length, 0, 'Must not prematurely dump schemes right after bare Student');
  state = t2.state;

  // Dynamic parent employment follow-up -> AP Govt employee parent
  const t3 = processConversationTurn({
    userText: 'Father is AP state govt teacher',
    languageExplicit: false,
    state,
  });
  assert.equal(t3.state.context.profession, 'student');
  assert.equal(t3.state.context.employmentHolder, 'parent');
  assert.equal(t3.state.context.employmentType, 'state_govt');
  assert.equal(t3.state.context.parentEmploymentAnswered, true);

  // District-only follow-up -> Guntur
  const t4 = processConversationTurn({
    userText: 'Guntur',
    languageExplicit: false,
    state: t3.state,
  });
  assert.notEqual(t4.intent, 'off_topic');
  assert.equal(t4.state.context.district, 'Guntur');
  assert.equal(t4.state.context.state, 'Andhra Pradesh');
  assert.ok(t4.assessmentCards.some((c) => c.schemeId === 'ap-ehs' && c.outcome === 'Potentially eligible'));
});

test('Telugu short contextual answers (విద్యార్థిని, చదువుకుంటున్నాను, గుంటూరు, లేదు, తెలియదు) resolve pending questions accurately', () => {
  let state = createInitialSessionState('te');

  const t1 = processConversationTurn({ userText: 'నాకు 20 ఏళ్లు.', language: 'te', state });
  assert.equal(t1.state.context.patientAge, 20);
  assert.equal(t1.state.pendingQuestion?.field, 'employmentType');

  const t2 = processConversationTurn({ userText: 'విద్యార్థిని', language: 'te', state: t1.state });
  assert.notEqual(t2.intent, 'off_topic');
  assert.equal(t2.state.context.profession, 'student');
  assert.equal(t2.state.pendingQuestion?.field, 'parentEmployment');

  const t3 = processConversationTurn({ userText: 'మా నాన్న రైతు', language: 'te', state: t2.state });
  assert.notEqual(t3.intent, 'off_topic');
  assert.equal(t3.state.context.employmentType, 'self_employed');
  assert.equal(t3.state.pendingQuestion?.field, 'state');

  const t4 = processConversationTurn({ userText: 'గుంటూరు', language: 'te', state: t3.state });
  assert.notEqual(t4.intent, 'off_topic');
  assert.equal(t4.state.context.district, 'Guntur');
  assert.equal(t4.state.pendingQuestion?.field, 'existingCoverage');

  const t5 = processConversationTurn({ userText: 'లేదు', language: 'te', state: t4.state });
  assert.notEqual(t5.intent, 'off_topic');
  assert.equal(t5.state.context.disclosedNoCoverage, true);
  assert.equal(t5.state.pendingQuestion?.field, 'rationCard');

  const t6 = processConversationTurn({ userText: 'తెలియదు', language: 'te', state: t5.state });
  assert.notEqual(t6.intent, 'off_topic');
  assert.ok(t6.state.context.skippedFields.includes('rationCard'));
});

test('Handles all profession replies, ambiguous "Other", bare "Yes"/"No", "Skip", and mixed-language replies', () => {
  const professions = ['Student', 'Farmer', 'Software engineer', 'Retired', 'Unemployed'];
  for (const ans of professions) {
    const t1 = processConversationTurn({ userText: 'Patient is 26 years old', state: createInitialSessionState('en') });
    const t2 = processConversationTurn({ userText: ans, state: t1.state });
    assert.notEqual(t2.intent, 'off_topic', `Profession "${ans}" must not be rejected as off_topic`);
    assert.ok(t2.state.context.profession || t2.state.context.employmentType);
  }

  // Bare "Other" asks polite clarification rather than triggering off_topic
  const tAge = processConversationTurn({ userText: 'I am 33 years old', state: createInitialSessionState('en') });
  const tOther = processConversationTurn({ userText: 'Other', state: tAge.state });
  assert.notEqual(tOther.intent, 'off_topic');
  assert.ok(tOther.replyText.toLowerCase().includes('occupation') || tOther.replyText.toLowerCase().includes('state'));

  // Bare "Yes" on existingCoverage triggers clarification of which insurance type
  const tCovSetup = processConversationTurn({
    userText: '30 year old software engineer in Vijayawada',
    state: createInitialSessionState('en'),
  });
  assert.equal(tCovSetup.state.pendingQuestion?.field, 'existingCoverage');
  const tBareYes = processConversationTurn({ userText: 'Yes', state: tCovSetup.state });
  assert.notEqual(tBareYes.intent, 'off_topic');
  assert.equal(tBareYes.state.context.hasUnspecifiedCoverage, true);
  assert.equal(tBareYes.state.pendingQuestion?.questionId, 'clarify_coverage_type');

  // Specific reply resolves it cleanly
  const tCovType = processConversationTurn({ userText: 'Employer corporate insurance', state: tBareYes.state });
  assert.ok(tCovType.state.context.existingCoverage.includes('employer'));
  assert.equal(tCovType.state.context.hasUnspecifiedCoverage, false);

  // "Skip" skips active pending field cleanly
  const tSkip = processConversationTurn({ userText: 'Skip', state: tCovType.state });
  assert.notEqual(tSkip.intent, 'off_topic');
  assert.ok(tSkip.state.context.skippedFields.includes('rationCard'));
});

test('District-only replies (including towns not in AP list) and private-parent students work seamlessly', () => {
  const t1 = processConversationTurn({ userText: 'I am 19 years old', state: createInitialSessionState('en') });
  const t2 = processConversationTurn({ userText: 'I am studying B.Tech', state: t1.state });
  assert.equal(t2.state.context.profession, 'student');
  assert.equal(t2.state.pendingQuestion?.field, 'parentEmployment');

  const t3 = processConversationTurn({ userText: 'Parent works in private company', state: t2.state });
  assert.equal(t3.state.context.employmentType, 'private_formal');
  assert.equal(t3.state.context.employmentHolder, 'parent');
  assert.equal(t3.state.pendingQuestion?.field, 'state');

  const t4 = processConversationTurn({ userText: 'Proddatur', state: t3.state });
  assert.notEqual(t4.intent, 'off_topic');
  assert.equal(t4.state.context.district, 'Proddatur');
});

test('Genuine off-topic questions are still caught mid-flow WITHOUT losing collected context or pendingQuestion', () => {
  const t1 = processConversationTurn({ userText: 'I am 21 years old.', state: createInitialSessionState('en') });
  assert.equal(t1.state.pendingQuestion?.field, 'employmentType');

  const tOff = processConversationTurn({
    userText: 'What is the cricket score today?',
    state: t1.state,
  });
  assert.equal(tOff.intent, 'off_topic');
  assert.equal(tOff.language, 'en');
  assert.equal(tOff.state.context.patientAge, 21, 'Previous patient age must be preserved');
  assert.equal(tOff.state.pendingQuestion?.field, 'employmentType', 'Pending question must be preserved');

  // Resuming right after off-topic with short "Student." STILL answers pending question!
  const tResume = processConversationTurn({
    userText: 'Student.',
    state: tOff.state,
  });
  assert.notEqual(tResume.intent, 'off_topic');
  assert.equal(tResume.state.context.profession, 'student');
});

test('Unexpected relevant workflow switch mid-flow preserves facts, and corrections update context accurately', () => {
  const t1 = processConversationTurn({ userText: 'I am 21 years old in Guntur', state: createInitialSessionState('en') });
  const t2 = processConversationTurn({ userText: 'Check my hospital bill please', state: t1.state });
  assert.equal(t2.intent, 'bill_review_request');
  assert.equal(t2.state.context.patientAge, 21);
  assert.equal(t2.state.context.district, 'Guntur');

  const t3 = processConversationTurn({ userText: 'Actually my mother is 74 years old, retired AP govt pensioner', state: t2.state });
  assert.equal(t3.state.context.patientAge, 74);
  assert.equal(t3.state.context.patientRelationship, 'mother');
  assert.equal(t3.state.context.employmentType, 'state_govt');
});

test('Goal-first Health Card Intelligence: "I have a health card" asks card type directly with selectable options and clarifies ABHA vs cashless cover', () => {
  const t1 = processConversationTurn({
    userText: 'I have a health card',
    state: createInitialSessionState('en'),
  });
  assert.equal(t1.intent, 'health_card_identification');
  assert.equal(t1.state.pendingQuestion?.field, 'healthCardType');
  assert.ok(t1.quickOptions.some((o) => o.label.includes('PM-JAY')));
  assert.ok(t1.quickOptions.some((o) => o.label.includes('ABHA')));
  assert.ok(t1.replyText.toLowerCase().includes('do not enter') || t1.replyText.toLowerCase().includes('aadhaar'));

  const tAbha = processConversationTurn({
    userText: 'ABHA card',
    state: t1.state,
  });
  assert.equal(tAbha.intent, 'health_card_identification');
  assert.equal(tAbha.state.context.healthCardType, 'abha');
  assert.ok(tAbha.replyText.toLowerCase().includes('not pay hospital bills') || tAbha.replyText.toLowerCase().includes('not cashless'));
  assert.ok(tAbha.actionPlan);
  assert.ok(tAbha.officialContacts?.contacts?.length > 0);

  // Telugu workflow
  const te1 = processConversationTurn({
    userText: 'నా దగ్గర హెల్త్ కార్డు ఉంది',
    state: createInitialSessionState('te'),
  });
  assert.equal(te1.intent, 'health_card_identification');
  assert.equal(te1.state.pendingQuestion?.field, 'healthCardType');

  const te2 = processConversationTurn({
    userText: 'Dr. NTR Vaidya Seva card',
    state: te1.state,
  });
  assert.equal(te2.intent, 'health_card_identification');
  assert.equal(te2.state.context.healthCardType, 'ntr_vaidya_seva');
  assert.ok(te2.assessmentCards.some((c) => c.schemeId === 'ap-ntr-vaidya-seva'));
});

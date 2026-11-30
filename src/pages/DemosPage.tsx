import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Mic,
  Pencil,
  Sparkles,
  CreditCard,
  ShieldCheck,
  Send,
  ExternalLink,
  Phone,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { DemoBadge } from '../components/ui/DemoBadge';
import {
  HEALTHCARE_JOURNEY_DEMOS,
  HEALTH_CARD_INTELLIGENCE_DEMOS,
} from '../data/demosCatalog';
import { sendConversationTurn } from '../services/voiceApi';
import { createClientInitialSession } from '../services/conversationEngine';
import type {
  ConversationResponse,
  ConversationSessionState,
  DemoScenarioProfile,
} from '../types';

interface DemoChatEntry {
  id: string;
  sender: 'family' | 'assistant';
  text: string;
}

export function DemosPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = searchParams.get('tab') === 'cards' ? 'cards' : 'journeys';
  const requestedDemoId = searchParams.get('demo');

  const [activeTab, setActiveTab] = useState<'journeys' | 'cards'>(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDemo, setSelectedDemo] = useState<DemoScenarioProfile>(
    () =>
      HEALTHCARE_JOURNEY_DEMOS.find((d) => d.id === requestedDemoId) ||
      HEALTHCARE_JOURNEY_DEMOS[0]
  );

  // Editable Scenario Controls
  const [editingScenario, setEditingScenario] = useState(false);
  const [editAge, setEditAge] = useState(String(selectedDemo.editableDefaults.age));
  const [editProfession, setEditProfession] = useState(selectedDemo.editableDefaults.employment);
  const [editCoverage, setEditCoverage] = useState(selectedDemo.editableDefaults.coverage);
  const [editDistrict, setEditDistrict] = useState(selectedDemo.editableDefaults.district);
  const [editState, setEditState] = useState(selectedDemo.editableDefaults.state);

  // Live Interactive Runner State (uses real backend conversation engine)
  const [demoSession, setDemoSession] = useState<ConversationSessionState>(() =>
    createClientInitialSession('en')
  );
  const [demoChat, setDemoChat] = useState<DemoChatEntry[]>([]);
  const [lastResponse, setLastResponse] = useState<ConversationResponse | null>(null);
  const [customTurnInput, setCustomTurnInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  useEffect(() => {
    if (requestedDemoId) {
      const match = HEALTHCARE_JOURNEY_DEMOS.find((d) => d.id === requestedDemoId);
      if (match) {
        selectScenario(match);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedDemoId]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(HEALTHCARE_JOURNEY_DEMOS.map((d) => d.category)));
    return ['All', ...cats];
  }, []);

  const filteredDemos = useMemo(() => {
    if (selectedCategory === 'All') return HEALTHCARE_JOURNEY_DEMOS;
    return HEALTHCARE_JOURNEY_DEMOS.filter((d) => d.category === selectedCategory);
  }, [selectedCategory]);

  function selectScenario(demo: DemoScenarioProfile) {
    setSelectedDemo(demo);
    setEditAge(demo.editableDefaults.ageDisplay || String(demo.editableDefaults.age));
    setEditProfession(demo.editableDefaults.employment);
    setEditCoverage(demo.editableDefaults.coverage);
    setEditDistrict(demo.editableDefaults.district);
    setEditState(demo.editableDefaults.state);
    setEditingScenario(false);
    setDemoChat([]);
    setLastResponse(null);
    setDemoError(null);
    setDemoSession(createClientInitialSession('en'));
  }

  function buildEditedPrompt(demo: DemoScenarioProfile) {
    const agePhrase = editAge.includes('day') || editAge.includes('month') ? editAge : `${editAge} years old`;
    return `For patient relationship ${demo.patientRelationship}, age ${agePhrase}, living in ${editDistrict}, ${editState}. Employment/profession: ${editProfession}. Existing insurance/card: ${editCoverage}. Problem: ${demo.healthcareProblem}`;
  }

  async function runDemoTurn(userText: string, freshStart = false) {
    const trimmed = userText.trim();
    if (!trimmed || isRunning) return;
    setIsRunning(true);
    setDemoError(null);
    const activeState = freshStart ? createClientInitialSession('en') : demoSession;
    if (freshStart) {
      setDemoChat([]);
    }
    setDemoChat((prev) => [
      ...(freshStart ? [] : prev),
      { id: `u-${Date.now()}`, sender: 'family', text: trimmed },
    ]);

    try {
      const conv = await sendConversationTurn({
        action: 'turn',
        userText: trimmed,
        language: 'en',
        languageExplicit: false,
        state: activeState,
      });
      setDemoSession(conv.state);
      setLastResponse(conv);
      setDemoChat((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, sender: 'assistant', text: conv.replyText },
      ]);
    } catch {
      setDemoError('Could not connect to the JeevanSetu backend engine. Ensure port 8787 is running.');
    } finally {
      setIsRunning(false);
    }
  }

  function handleContinueWithVoice() {
    navigate('/assistant', {
      state: {
        demoPrompt: buildEditedPrompt(selectedDemo),
        demoTitle: selectedDemo.title,
      },
    });
  }

  return (
    <PageTransition>
      <section className="relative min-h-[calc(100vh-5rem)] bg-mesh-sunset py-10 sm:py-14">
        <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-3 max-w-3xl">
              <DemoBadge label="Fictional Illustrative Demos · Live Conversation & Eligibility Engine" />
              <h1 className="text-section-editorial text-charcoal">
                Interactive <span className="italic text-gradient-sunset">Demo Centre</span>
              </h1>
              <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed">
                Explore 18 fictional healthcare assistance journeys and 10 Health Card Intelligence guides.
                Every demo runs through the real conversation engine, RAG knowledge base, and eligibility
                rules — edit any scenario or switch directly to live voice anytime.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/assistant')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-indigoDeep px-5 py-2 text-sm font-semibold text-white hover:bg-royalPurple transition cursor-pointer shadow-sm self-start lg:self-auto"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Start My Own Assessment</span>
            </button>
          </div>

          <div className="rounded-2xl bg-white/85 border border-indigoDeep/15 px-4 py-3 flex items-start sm:items-center gap-2.5 text-xs text-charcoal/80">
            <ShieldCheck className="h-4 w-4 shrink-0 text-indigoDeep mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              <strong>Fictional Demo Disclosure:</strong> All names, profiles, and scenarios below are
              synthetic demonstrations and never represent real patient records or official beneficiary
              verification. Never enter real Aadhaar, ABHA, or bank numbers.
            </span>
          </div>

          {/* Primary Category Tabs */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Demo Centre sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'journeys'}
              onClick={() => setActiveTab('journeys')}
              className={`min-h-[42px] rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'journeys'
                  ? 'bg-indigoDeep text-white shadow-sm'
                  : 'bg-white border border-indigoDeep/15 text-charcoal hover:bg-warmIvory'
              }`}
            >
              18 Healthcare Journeys
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'cards'}
              onClick={() => setActiveTab('cards')}
              className={`min-h-[42px] rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                activeTab === 'cards'
                  ? 'bg-indigoDeep text-white shadow-sm'
                  : 'bg-white border border-indigoDeep/15 text-charcoal hover:bg-warmIvory'
              }`}
            >
              10 Health Card Intelligence Demos
            </button>
          </div>

          {activeTab === 'journeys' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Left 5 Cols: Filter & Scenario Cards */}
              <div className="lg:col-span-5 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-indigoDeep text-white border-indigoDeep'
                          : 'bg-white text-charcoal/75 border-indigoDeep/15 hover:border-indigoDeep/40'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
                  {filteredDemos.map((demo) => {
                    const active = demo.id === selectedDemo.id;
                    return (
                      <button
                        key={demo.id}
                        type="button"
                        onClick={() => selectScenario(demo)}
                        className={`w-full text-left rounded-3xl p-4 border transition cursor-pointer space-y-1.5 ${
                          active
                            ? 'bg-white border-indigoDeep shadow-editorial ring-2 ring-indigoDeep/15'
                            : 'bg-white/85 border-indigoDeep/12 hover:border-indigoDeep/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-sunsetOrange">
                            {demo.category}
                          </span>
                          <span className="rounded-full bg-indigoDeep/10 px-2.5 py-0.5 text-[10px] font-bold text-indigoDeep">
                            Fictional Demo
                          </span>
                        </div>
                        <h2 className="font-serif text-lg text-charcoal">{demo.title}</h2>
                        <p className="text-xs text-charcoal/70">
                          {demo.ageDisplay} · {demo.professionOrEmployment} · {demo.locationDisplay}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right 7 Cols: Interactive Demo Journey Runner */}
              <div className="lg:col-span-7 rounded-[2rem] bg-white border border-indigoDeep/15 p-6 sm:p-7 shadow-editorial space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-charcoal/10 pb-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-sunsetOrange">
                      {selectedDemo.patientAlias} · Fictional Demonstration
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">
                      {selectedDemo.title}
                    </h2>
                    <p className="text-xs text-charcoal/75">{selectedDemo.healthcareProblem}</p>
                  </div>
                </div>

                {/* Scenario Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-2xl bg-warmIvory/80 p-3.5 space-y-1">
                    <span className="font-bold text-indigoDeep">Profile &amp; Circumstances</span>
                    <p className="text-charcoal/85">
                      Age: <strong>{editAge}</strong> · {editDistrict}, {editState}
                    </p>
                    <p className="text-charcoal/85">Work: {editProfession}</p>
                  </div>
                  <div className="rounded-2xl bg-peach/20 p-3.5 space-y-1">
                    <span className="font-bold text-sunsetOrange">Insurance &amp; Primary Objective</span>
                    <p className="text-charcoal/85">Coverage: {editCoverage}</p>
                    <p className="text-charcoal/85">Goal: {selectedDemo.primaryObjective}</p>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => void runDemoTurn(buildEditedPrompt(selectedDemo), true)}
                    className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigoDeep via-royalPurple to-sunsetOrange px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-md hover:brightness-105 transition cursor-pointer disabled:opacity-50"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{demoChat.length > 0 ? 'Run Updated Demo' : 'Start Demo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueWithVoice}
                    className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-indigoDeep/10 border border-indigoDeep/25 px-4 py-2 text-xs sm:text-sm font-semibold text-indigoDeep hover:bg-indigoDeep hover:text-white transition cursor-pointer"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>Continue with Voice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingScenario((prev) => !prev)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-full bg-white border border-indigoDeep/20 px-4 py-2 text-xs font-semibold text-charcoal hover:bg-warmIvory transition cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{editingScenario ? 'Done Editing' : 'Edit Scenario'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectScenario(selectedDemo)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-full bg-white border border-charcoal/15 px-4 py-2 text-xs font-semibold text-charcoal hover:bg-warmIvory transition cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restart Demo</span>
                  </button>
                </div>

                {/* Live Editable Scenario Fields */}
                {editingScenario && (
                  <div className="rounded-2xl bg-warmIvory border border-indigoDeep/15 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label htmlFor="demo-edit-age" className="block font-bold text-indigoDeep mb-1">
                        Fictional Patient Age (days/months/years)
                      </label>
                      <input
                        id="demo-edit-age"
                        type="text"
                        value={editAge}
                        onChange={(e) => setEditAge(e.target.value)}
                        className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 bg-white px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="demo-edit-prof" className="block font-bold text-indigoDeep mb-1">
                        Profession / Employment
                      </label>
                      <input
                        id="demo-edit-prof"
                        type="text"
                        value={editProfession}
                        onChange={(e) => setEditProfession(e.target.value)}
                        className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 bg-white px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="demo-edit-cov" className="block font-bold text-indigoDeep mb-1">
                        Insurance / Ration Card Status
                      </label>
                      <input
                        id="demo-edit-cov"
                        type="text"
                        value={editCoverage}
                        onChange={(e) => setEditCoverage(e.target.value)}
                        className="min-h-[38px] w-full rounded-xl border border-indigoDeep/20 bg-white px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="demo-edit-loc" className="block font-bold text-indigoDeep mb-1">
                        District &amp; State
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="demo-edit-loc"
                          type="text"
                          value={editDistrict}
                          onChange={(e) => setEditDistrict(e.target.value)}
                          className="min-h-[38px] w-1/2 rounded-xl border border-indigoDeep/20 bg-white px-3 text-xs"
                        />
                        <input
                          type="text"
                          aria-label="State"
                          value={editState}
                          onChange={(e) => setEditState(e.target.value)}
                          className="min-h-[38px] w-1/2 rounded-xl border border-indigoDeep/20 bg-white px-3 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {demoError && (
                  <p role="alert" className="rounded-xl bg-softCoral/25 p-3 text-xs font-semibold text-sunsetOrange">
                    {demoError}
                  </p>
                )}

                {/* Live Backend Conversation Stream */}
                <div className="rounded-3xl bg-warmIvory/80 border border-charcoal/10 p-4 min-h-[200px] max-h-[320px] overflow-y-auto space-y-3">
                  {demoChat.length === 0 ? (
                    <p className="text-xs sm:text-sm text-charcoal/65">
                      Click <strong>Start Demo</strong> above to run this scenario through the live
                      JeevanSetu backend, or edit the scenario parameters first.
                    </p>
                  ) : (
                    demoChat.map((entry) => (
                      <div
                        key={entry.id}
                        className={`flex flex-col ${entry.sender === 'family' ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[92%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm whitespace-pre-line ${
                            entry.sender === 'family'
                              ? 'bg-indigoDeep text-white'
                              : 'bg-white border border-indigoDeep/12 text-charcoal'
                          }`}
                        >
                          {entry.text}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Live Quick Options & Suggested Follow-Ups */}
                {lastResponse?.quickOptions && lastResponse.quickOptions.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {lastResponse.quickOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isRunning}
                        onClick={() => void runDemoTurn(opt.value)}
                        className="min-h-[36px] rounded-full bg-white border border-indigoDeep/25 px-3.5 py-1 text-xs font-semibold text-indigoDeep hover:bg-indigoDeep hover:text-white transition cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {selectedDemo.suggestedFollowUps.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={isRunning}
                      onClick={() => void runDemoTurn(q, demoChat.length === 0)}
                      className="min-h-[36px] inline-flex items-center gap-1.5 rounded-full bg-peach/35 border border-indigoDeep/15 px-3.5 py-1 text-xs font-semibold text-charcoal hover:brightness-95 transition cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3 text-sunsetOrange" aria-hidden="true" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>

                {/* Custom Follow-Up Input inside Demo */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customTurnInput.trim()) return;
                    const txt = customTurnInput;
                    setCustomTurnInput('');
                    void runDemoTurn(txt, demoChat.length === 0);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={customTurnInput}
                    onChange={(e) => setCustomTurnInput(e.target.value)}
                    placeholder="Ask a follow-up question in this live demo..."
                    aria-label="Follow-up question in demo"
                    className="min-h-[42px] flex-1 rounded-full border border-indigoDeep/20 px-4 text-xs sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={isRunning}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-full bg-indigoDeep px-5 text-xs font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ask</span>
                  </button>
                </form>

                {/* Live Preliminary Schemes & Official Contacts */}
                {lastResponse?.assessmentCards && lastResponse.assessmentCards.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-charcoal/10">
                    <h3 className="font-serif text-xl text-charcoal">
                      Live Preliminary Scheme Outcomes
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {lastResponse.assessmentCards.map((c) => (
                        <div
                          key={c.schemeId}
                          className="rounded-2xl bg-warmIvory/80 border border-indigoDeep/12 p-3.5 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigoDeep">{c.officialName}</span>
                            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-sunsetOrange border border-sunsetOrange/30">
                              {c.outcome}
                            </span>
                          </div>
                          <p className="text-charcoal/75">{c.whyApplies}</p>
                          <p className="font-semibold text-charcoal">Cover: {c.coverageLimits}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {lastResponse?.officialContacts && (
                  <div className="rounded-2xl bg-indigoDeep/[0.04] border border-indigoDeep/15 p-4 space-y-2 text-xs">
                    <p className="font-bold text-indigoDeep">Verified Official Contacts</p>
                    <div className="flex flex-wrap gap-2">
                      {lastResponse.officialContacts.contacts.slice(0, 3).map((oc) => (
                        <a
                          key={oc.id}
                          href={oc.phone ? `tel:${oc.phone}` : oc.website}
                          target={oc.phone ? undefined : '_blank'}
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-indigoDeep/15 px-3 py-1 font-semibold text-indigoDeep hover:bg-indigoDeep hover:text-white transition"
                        >
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {oc.organization}: {oc.phone || 'Official Portal'}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* 10 Health Card Intelligence Demos */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {HEALTH_CARD_INTELLIGENCE_DEMOS.map((card) => (
                <div
                  key={card.id}
                  className="rounded-3xl bg-white border border-indigoDeep/15 p-6 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                          card.isFinancialCoverage
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-peach/45 text-charcoal border border-sunsetOrange/35'
                        }`}
                      >
                        <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                        {card.isFinancialCoverage ? 'Pays Cashless / Financial Benefit' : 'Identity / Needs Verification Only'}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-serif text-2xl text-charcoal">{card.cardName}</h2>
                      <p className="text-xs font-telugu font-semibold text-indigoDeep">{card.teluguName}</p>
                    </div>

                    <p className="text-xs sm:text-sm text-charcoal/85 leading-relaxed">
                      {card.coverageSummary}
                    </p>

                    <div className="rounded-2xl bg-warmIvory p-3.5 space-y-1.5 text-xs">
                      <p>
                        <strong>Identity vs Coverage:</strong> {card.identityVsCoverageNote}
                      </p>
                      <p>
                        <strong>How to Identify (Do Not Enter Real Numbers):</strong> {card.howToIdentify}
                      </p>
                      <p>
                        <strong>How to Verify:</strong> {card.howToVerify}
                      </p>
                      <p>
                        <strong>Hospital Guidance:</strong> {card.hospitalsGuidance}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-charcoal/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-indigoDeep">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {card.officialHelpline}
                      </span>
                      <a
                        href={card.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-indigoDeep hover:underline"
                      >
                        Portal <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigate('/assistant', {
                          state: { demoPrompt: card.demoPrompt, demoTitle: card.cardName },
                        })
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-indigoDeep px-4 py-1.5 text-xs font-semibold text-white hover:bg-royalPurple transition cursor-pointer"
                    >
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      Ask Voice Assistant
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Landmark, ShieldAlert, Check, ArrowUpRight, FileCheck2 } from 'lucide-react';
import { SpotlightCard } from '../ui/SpotlightCard';
import { GradientButton } from '../ui/GradientButton';
import { AudioWaveform } from '../voice/AudioWaveform';
import { AnimatedCounter } from '../ui/AnimatedCounter';

const CHECKLIST_ITEMS = [
  'Household Ration / Food Security Card (Sample)',
  'Hospital Admission & Estimate Slip (Sample)',
  'Official Desk Verification at Aarogya Mitra',
];

export function FeatureShowcase() {
  const [checkedItems, setCheckedItems] = useState<number[]>([0, 1]);
  const [selectedLangPill, setSelectedLangPill] = useState<'te' | 'hi' | 'en'>('te');
  const [selectedBillFlag, setSelectedBillFlag] = useState<number>(1);

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const sampleSnippets: Record<'te' | 'hi' | 'en', string> = {
    te: '“మా నాన్నగారి బిల్లు గురించి తెలుగులో సులభంగా వివరించండి.”',
    hi: '“कृपया मेरे अस्पताल के बिल और सहायता विकल्प समझाएं।”',
    en: '“Explain these hospital charges and what documents to carry.”',
  };

  return (
    <section id="features" className="relative py-20 sm:py-28 bg-mesh-aurora overflow-hidden">
      <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-4 mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigoDeep">
            THREE CORE CAPABILITIES
          </p>
          <h2 className="text-section-editorial text-charcoal">
            Designed around how Indian families{' '}
            <span className="italic text-gradient-sunset">actually seek help.</span>
          </h2>
          <p className="text-base sm:text-lg text-charcoal/75">
            All figures, schemes, and hospital bill entries shown below are clearly labelled
            fictional examples for Phase 1 demonstration.
          </p>
        </div>

        {/* Expressive Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7">
          {/* FEATURE 1: Multilingual Voice Assistant (Indigo & Lavender, spans 7 cols) */}
          <SpotlightCard
            spotlightColor="rgba(121, 84, 200, 0.22)"
            className="lg:col-span-7 bg-gradient-to-br from-indigoDeep via-royalPurple to-lavender text-white p-7 sm:p-9 shadow-editorial"
          >
            <div className="flex flex-col justify-between h-full gap-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold tracking-wide">
                    <Mic className="h-3.5 w-3.5 text-peach" aria-hidden="true" />
                    Feature 01 · Voice Assistant
                  </span>
                  <span className="text-xs font-medium text-white/75">Simulated Sample</span>
                </div>

                <h3 className="text-feature-editorial text-white">
                  Your language. <span className="italic text-peach">Your voice.</span>
                </h3>
                <p className="max-w-xl text-sm sm:text-base text-white/85 leading-relaxed">
                  Speak naturally in your own language and receive understandable healthcare
                  administrative guidance.
                </p>
              </div>

              {/* Interactive Multilingual Voice Preview */}
              <div className="rounded-3xl bg-white/12 backdrop-blur-md border border-white/20 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {(['te', 'hi', 'en'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setSelectedLangPill(code)}
                        className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                          selectedLangPill === code
                            ? 'bg-white text-indigoDeep'
                            : 'bg-white/15 text-white hover:bg-white/25'
                        }`}
                      >
                        {code === 'te' ? 'తెలుగు' : code === 'hi' ? 'हिन्दी' : 'English'}
                      </button>
                    ))}
                  </div>
                  <div className="w-32">
                    <AudioWaveform state="speaking" bars={14} heightClass="h-8" />
                  </div>
                </div>

                <p className="text-sm sm:text-base font-medium text-white leading-relaxed">
                  {sampleSnippets[selectedLangPill]}
                </p>
              </div>

              <div>
                <GradientButton to="/assistant" variant="warm" size="md">
                  <span>Try Voice Assistant</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </GradientButton>
              </div>
            </div>
          </SpotlightCard>

          {/* FEATURE 2: Financial Aid Discovery (Orange & Peach, spans 5 cols) */}
          <SpotlightCard
            spotlightColor="rgba(240, 128, 73, 0.25)"
            className="lg:col-span-5 bg-gradient-to-br from-sunsetOrange via-softCoral to-peach text-charcoal p-7 sm:p-9 shadow-editorial"
          >
            <div className="flex flex-col justify-between h-full gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/65 px-3.5 py-1 text-xs font-bold text-charcoal">
                    <Landmark className="h-3.5 w-3.5 text-indigoDeep" aria-hidden="true" />
                    Feature 02 · Aid Discovery
                  </span>
                  <span className="text-xs font-semibold text-charcoal/70">Fictional Sample</span>
                </div>

                <h3 className="text-feature-editorial text-charcoal">
                  Discover the support <span className="italic">you deserve.</span>
                </h3>
                <p className="text-sm sm:text-base text-charcoal/85 leading-relaxed">
                  Explore potentially applicable healthcare assistance programmes based on your
                  circumstances.
                </p>
              </div>

              {/* Sample Scheme Card + Interactive Checklist */}
              <div className="space-y-3 rounded-3xl bg-white/85 backdrop-blur-sm p-4 border border-white">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-sunsetOrange">
                      Illustrative Match Preview
                    </p>
                    <p className="text-sm font-bold text-charcoal">
                      State Health Assurance (Sample)
                    </p>
                  </div>
                  <span className="rounded-full bg-indigoDeep/10 text-indigoDeep px-2.5 py-1 text-[11px] font-bold">
                    Verify Officially
                  </span>
                </div>

                <div className="space-y-2 pt-1">
                  {CHECKLIST_ITEMS.map((item, idx) => {
                    const checked = checkedItems.includes(idx);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleCheck(idx)}
                        className="w-full min-h-[38px] flex items-center gap-2.5 rounded-xl bg-warmIvory px-3 py-2 text-left text-xs font-medium text-charcoal hover:bg-peach/30 transition cursor-pointer"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                            checked
                              ? 'bg-indigoDeep border-indigoDeep text-white'
                              : 'border-charcoal/25 bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        </span>
                        <span className={checked ? 'line-through text-charcoal/55' : ''}>
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <GradientButton to="/financial-aid" variant="secondary" size="md">
                  <FileCheck2 className="h-4 w-4 text-indigoDeep" aria-hidden="true" />
                  <span>Explore Aid Questionnaire</span>
                </GradientButton>
              </div>
            </div>
          </SpotlightCard>

          {/* FEATURE 3: Bill Shield (Lavender, Coral & Ivory full-width horizontal editorial card, spans 12 cols) */}
          <SpotlightCard
            spotlightColor="rgba(234, 176, 172, 0.35)"
            className="lg:col-span-12 gradient-border-card bg-gradient-to-r from-white via-warmIvory to-softCoral/25 p-7 sm:p-10 shadow-editorial"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-lavender/20 border border-lavender/40 px-3.5 py-1 text-xs font-bold text-indigoDeep">
                  <ShieldAlert className="h-3.5 w-3.5 text-sunsetOrange" aria-hidden="true" />
                  Feature 03 · Bill Shield
                </div>

                <h3 className="text-feature-editorial text-charcoal">
                  Understand <span className="italic text-gradient-compassion">every rupee.</span>
                </h3>
                <p className="text-sm sm:text-base text-charcoal/80 leading-relaxed">
                  Understand hospital expenses and identify charges that may require further
                  clarification. All amounts below are synthetic examples — JeevanSetu never claims
                  confirmed billing errors or guaranteed savings.
                </p>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="rounded-2xl bg-warmIvory border border-charcoal/10 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal/60">
                      Sample Bill Total
                    </p>
                    <p className="font-serif text-3xl text-charcoal mt-1">
                      <AnimatedCounter value={41900} />
                    </p>
                  </div>
                  <div className="rounded-2xl bg-peach/30 border border-sunsetOrange/30 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sunsetOrange">
                      Items to Clarify (Demo)
                    </p>
                    <p className="font-serif text-3xl text-indigoDeep mt-1">
                      <AnimatedCounter value={14200} />
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <GradientButton to="/bill-shield" variant="primary" size="md">
                    <span>Inspect Sample Bill Shield</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </GradientButton>
                </div>
              </div>

              {/* Interactive Fictional Hospital Bill Preview */}
              <div className="lg:col-span-7 rounded-3xl bg-white border border-indigoDeep/12 p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-charcoal/10">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-indigoDeep">
                      Fictional Hospital Statement Preview
                    </p>
                    <p className="text-xs text-charcoal/60">
                      Click a highlighted row to see what a family might ask the billing desk
                    </p>
                  </div>
                  <span className="rounded-full bg-warmIvory px-3 py-1 text-[11px] font-semibold text-charcoal/70 border border-charcoal/10">
                    Synthetic Data
                  </span>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      title: 'Step-down Cardiac Bed Charges (4 Days)',
                      amount: '₹18,000',
                      status: 'Standard Category',
                      flagged: false,
                    },
                    {
                      title: 'Metabolic & Lipid Panel (#402) — Duplicate Entry Check (13 Oct)',
                      amount: '₹3,200 × 2',
                      status: 'Needs Clarification',
                      flagged: true,
                    },
                    {
                      title: 'Ward Consumables Bundle (Unsplit Lump Sum)',
                      amount: '₹8,600',
                      status: 'Request Itemization',
                      flagged: true,
                    },
                  ].map((row, index) => (
                    <motion.button
                      key={row.title}
                      type="button"
                      whileHover={{ x: 2 }}
                      onClick={() => setSelectedBillFlag(index)}
                      className={`w-full min-h-[48px] flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left border transition cursor-pointer ${
                        selectedBillFlag === index
                          ? 'bg-gradient-to-r from-peach/35 to-lavender/20 border-sunsetOrange/45'
                          : row.flagged
                            ? 'bg-peach/15 border-sunsetOrange/25 hover:bg-peach/25'
                            : 'bg-warmIvory/60 border-charcoal/10'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs sm:text-sm font-semibold text-charcoal">{row.title}</p>
                        <p className="text-[11px] font-medium text-charcoal/60">{row.status}</p>
                      </div>
                      <span className="text-sm font-bold tabular-nums text-indigoDeep">
                        {row.amount}
                      </span>
                    </motion.button>
                  ))}
                </div>

                <div className="rounded-2xl bg-warmIvory p-3.5 text-xs text-charcoal/80 leading-relaxed">
                  <strong className="text-indigoDeep">Clarification Note:</strong>{' '}
                  {selectedBillFlag === 1
                    ? 'Lab Code #402 appears twice on 13 Oct in this fictional bill. Families can ask the billing coordinator whether two timed lab draws occurred or if one entry was repeated.'
                    : selectedBillFlag === 2
                      ? 'A bundled ₹8,600 consumables line lacks item-level detail. Asking for the pharmacy sub-slip helps verify quantities calmly.'
                      : 'Room charges match the 4-night stay period shown in this fictional example.'}
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}

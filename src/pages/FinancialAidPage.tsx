import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, RotateCcw, Landmark, ClipboardList, AlertCircle } from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { DemoBadge } from '../components/ui/DemoBadge';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import {
  AGE_OPTIONS,
  COVERAGE_OPTIONS,
  HOSPITAL_TYPE_OPTIONS,
  RATION_CARD_OPTIONS,
  STATE_OPTIONS,
  getIllustrativeSchemes,
  type AidFormState,
} from '../data/financialAidMock';

const INITIAL_FORM: AidFormState = {
  state: STATE_OPTIONS[0],
  ageCategory: AGE_OPTIONS[2],
  rationCard: RATION_CARD_OPTIONS[0],
  existingCoverage: COVERAGE_OPTIONS[0],
  hospitalType: HOSPITAL_TYPE_OPTIONS[1],
};

export function FinancialAidPage() {
  const [form, setForm] = useState<AidFormState>(INITIAL_FORM);
  const [touchedFields, setTouchedFields] = useState<string[]>(['state']);
  const [checkedDocs, setCheckedDocs] = useState<string[]>([
    'Household ration card or family entitlement slip',
  ]);

  const updateField = (key: keyof AidFormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (!touchedFields.includes(key)) {
      setTouchedFields((prev) => [...prev, key]);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setTouchedFields(['state']);
    setCheckedDocs([]);
  };

  const toggleDoc = (doc: string) => {
    setCheckedDocs((prev) =>
      prev.includes(doc) ? prev.filter((item) => item !== doc) : [...prev, doc]
    );
  };

  const schemes = useMemo(() => getIllustrativeSchemes(form), [form]);
  const progressPercent = Math.min(100, Math.round((touchedFields.length / 5) * 100));

  const allDocuments = useMemo(() => {
    const set = new Set<string>();
    schemes.forEach((s) => s.documentsNeeded.forEach((d) => set.add(d)));
    return Array.from(set);
  }, [schemes]);

  return (
    <PageTransition>
      <section className="relative min-h-[calc(100vh-5rem)] bg-mesh-aurora py-10 sm:py-14">
        <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-3 max-w-2xl">
              <DemoBadge label="Fictional Demonstration Results · Real Scheme Database in Phase 4" />
              <h1 className="text-section-editorial text-charcoal">
                Financial Aid <span className="italic text-gradient-compassion">Discovery</span>
              </h1>
              <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed">
                Answer five simple household and hospital questions to explore illustrative support
                pathways and prepare verification paperwork. No Aadhaar or ABHA ID is ever requested.
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white border border-indigoDeep/15 px-5 py-2.5 text-sm font-semibold text-charcoal hover:border-sunsetOrange transition cursor-pointer shadow-sm self-start md:self-auto"
            >
              <RotateCcw className="h-4 w-4 text-sunsetOrange" aria-hidden="true" />
              <span>Reset Questionnaire</span>
            </button>
          </div>

          {/* Progress Indicator */}
          <div className="rounded-2xl bg-white/85 border border-indigoDeep/12 p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-indigoDeep mb-2">
              <span>Questionnaire Exploration Progress</span>
              <span>{touchedFields.length} of 5 selections reviewed ({progressPercent}%)</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-warmIvory border border-charcoal/10">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-indigoDeep via-lavender to-sunsetOrange"
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.35 }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 5 Cols: Accessible Questionnaire */}
            <div className="lg:col-span-5 rounded-[2rem] gradient-border-card p-6 sm:p-8 shadow-editorial space-y-6">
              <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">
                Household & Care Context
              </h2>

              {/* 1. State Selection */}
              <div className="space-y-2">
                <label htmlFor="aid-state" className="block text-sm font-semibold text-charcoal">
                  1. State / Region
                </label>
                <select
                  id="aid-state"
                  value={form.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-4 text-sm font-medium text-charcoal focus:border-indigoDeep focus:outline-none"
                >
                  {STATE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Age Category */}
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-charcoal">
                  2. Patient Age Category
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {AGE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateField('ageCategory', opt)}
                      className={`min-h-[44px] rounded-2xl border px-4 py-2.5 text-left text-sm font-medium transition cursor-pointer ${
                        form.ageCategory === opt
                          ? 'bg-gradient-to-r from-indigoDeep to-royalPurple text-white border-transparent shadow-sm'
                          : 'bg-warmIvory text-charcoal border-charcoal/12 hover:border-indigoDeep/35'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Ration Card Category */}
              <div className="space-y-2">
                <label htmlFor="aid-ration" className="block text-sm font-semibold text-charcoal">
                  3. Ration Card Category
                </label>
                <select
                  id="aid-ration"
                  value={form.rationCard}
                  onChange={(e) => updateField('rationCard', e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-4 text-sm font-medium text-charcoal focus:border-indigoDeep focus:outline-none"
                >
                  {RATION_CARD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Existing Health Coverage */}
              <div className="space-y-2">
                <label htmlFor="aid-coverage" className="block text-sm font-semibold text-charcoal">
                  4. Existing Health Coverage
                </label>
                <select
                  id="aid-coverage"
                  value={form.existingCoverage}
                  onChange={(e) => updateField('existingCoverage', e.target.value)}
                  className="min-h-[48px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-4 text-sm font-medium text-charcoal focus:border-indigoDeep focus:outline-none"
                >
                  {COVERAGE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* 5. Hospital Type */}
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-charcoal">
                  5. Hospital Type
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {HOSPITAL_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateField('hospitalType', opt)}
                      className={`min-h-[44px] rounded-2xl border px-3.5 py-2 text-left text-xs sm:text-sm font-medium transition cursor-pointer ${
                        form.hospitalType === opt
                          ? 'bg-gradient-to-r from-sunsetOrange to-softCoral text-charcoal font-bold border-transparent shadow-sm'
                          : 'bg-warmIvory text-charcoal border-charcoal/12 hover:border-sunsetOrange/45'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Sample Scheme Cards & Document Checklist */}
            <div className="lg:col-span-7 space-y-6">
              {/* Disclaimer Callout */}
              <div className="flex items-start gap-3 rounded-2xl bg-white border border-sunsetOrange/35 p-4 text-xs sm:text-sm text-charcoal/80 shadow-sm">
                <AlertCircle className="h-5 w-5 shrink-0 text-sunsetOrange mt-0.5" aria-hidden="true" />
                <p>
                  <strong className="text-charcoal">Illustrative Preview Only:</strong> The schemes
                  below are fictional demonstration models. JeevanSetu AI does not guarantee
                  eligibility; official verification at an empaneled hospital desk is required.
                </p>
              </div>

              {/* Sample Scheme Cards */}
              <div className="space-y-4">
                {schemes.map((scheme) => {
                  const badgeStyle =
                    scheme.relevanceLabel.startsWith('High')
                      ? 'bg-gradient-to-r from-indigoDeep to-royalPurple text-white'
                      : scheme.relevanceLabel.startsWith('Possible')
                        ? 'bg-peach text-charcoal'
                        : 'bg-lavender/25 text-indigoDeep';

                  return (
                    <SpotlightCard
                      key={scheme.id}
                      className="gradient-border-card p-6 shadow-sm hover:shadow-editorial"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sunsetOrange">
                            <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{scheme.scope}</span>
                          </div>
                          <h3 className="font-serif text-2xl text-charcoal">{scheme.name}</h3>
                          {scheme.localName && (
                            <p className="text-xs font-semibold text-indigoDeep font-telugu">
                              {scheme.localName}
                            </p>
                          )}
                        </div>

                        <span className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${badgeStyle}`}>
                          {scheme.relevanceLabel}
                        </span>
                      </div>

                      <p className="text-sm text-charcoal/80 leading-relaxed mb-4">
                        {scheme.summary}
                      </p>

                      <div className="rounded-2xl bg-warmIvory border border-charcoal/10 px-4 py-3 text-xs font-semibold text-indigoDeep">
                        {scheme.indicativeCoverage}
                      </div>
                    </SpotlightCard>
                  );
                })}
              </div>

              {/* Interactive Document Checklist */}
              <div className="rounded-[2rem] bg-white border border-indigoDeep/15 p-6 sm:p-7 shadow-editorial space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <ClipboardList className="h-5 w-5 text-indigoDeep" aria-hidden="true" />
                    <h3 className="font-serif text-2xl text-charcoal">
                      Suggested Document Preparation Checklist
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-royalPurple">
                    {checkedDocs.length}/{allDocuments.length} Ready
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {allDocuments.map((doc) => {
                    const isChecked = checkedDocs.includes(doc);
                    return (
                      <button
                        key={doc}
                        type="button"
                        onClick={() => toggleDoc(doc)}
                        className={`min-h-[48px] flex items-start gap-3 rounded-2xl border p-3.5 text-left text-xs sm:text-sm transition cursor-pointer ${
                          isChecked
                            ? 'bg-gradient-to-r from-indigoDeep/8 to-lavender/20 border-indigoDeep/35 text-charcoal'
                            : 'bg-warmIvory/70 border-charcoal/10 text-charcoal/80 hover:border-indigoDeep/25'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            isChecked
                              ? 'bg-indigoDeep border-indigoDeep text-white'
                              : 'bg-white border-charcoal/25'
                          }`}
                        >
                          {isChecked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        </span>
                        <span className={isChecked ? 'font-semibold' : ''}>{doc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

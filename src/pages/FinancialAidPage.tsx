import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  RotateCcw,
  Landmark,
  ClipboardList,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { PageTransition } from '../components/layout/PageTransition';
import { DemoBadge } from '../components/ui/DemoBadge';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { SkeletonLoader } from '../components/ui/SkeletonLoader';
import { assessFinancialAid } from '../services/voiceApi';
import type { EligibilityAssessmentResponse, ExtractedContext } from '../types';

const AP_DISTRICTS = [
  'Chittoor',
  'Guntur',
  'Visakhapatnam',
  'NTR (Vijayawada)',
  'Tirupati',
  'Kurnool',
  'Anantapur',
  'East Godavari',
  'SPSR Nellore',
  'Other AP District',
];

const INITIAL_CONTEXT: Partial<ExtractedContext> = {
  patientRelationship: 'father',
  patientAge: 65,
  state: 'Andhra Pradesh',
  district: 'Chittoor',
  employmentType: 'self_employed',
  employmentMode: 'permanent',
  rationCard: 'white_rice',
  incomeTier: 'under_5lakh',
  existingCoverage: [],
  hospitalType: 'private_empaneled',
  patientMaritalStatus: null,
  patientEarning: null,
  parentMonthlyIncomeUnder9k: null,
  employeeMonthlyWageUnder21k: null,
  disabilityDisclosed: false,
};

function getOutcomeBadgeStyle(outcome: string) {
  if (outcome === 'Potentially eligible') {
    return 'bg-gradient-to-r from-indigoDeep to-royalPurple text-white';
  }
  if (outcome === 'Official verification required') {
    return 'bg-indigoDeep/12 text-indigoDeep border border-indigoDeep/25';
  }
  if (outcome.startsWith('Possibly')) {
    return 'bg-peach text-charcoal';
  }
  if (outcome.startsWith('Does not')) {
    return 'bg-charcoal/8 text-charcoal/70';
  }
  return 'bg-lavender/30 text-indigoDeep';
}

export function FinancialAidPage() {
  const [ctx, setCtx] = useState<Partial<ExtractedContext>>(INITIAL_CONTEXT);
  const [result, setResult] = useState<EligibilityAssessmentResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showNotMeeting, setShowNotMeeting] = useState<boolean>(false);
  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErrorMsg(null);

    assessFinancialAid(ctx, controller.signal)
      .then((res) => {
        setResult(res);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.code === 'CANCELLED') return;
        setErrorMsg(err?.message || 'Could not load verified scheme assessment from backend.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [ctx]);

  const toggleCoverage = (cov: string) => {
    setCtx((prev) => {
      const current = prev.existingCoverage || [];
      if (cov === 'none') {
        return { ...prev, existingCoverage: [] };
      }
      const next = current.includes(cov)
        ? current.filter((item) => item !== cov)
        : [...current.filter((item) => item !== 'none'), cov];
      return { ...prev, existingCoverage: next };
    });
  };

  const handleReset = () => {
    setCtx(INITIAL_CONTEXT);
    setCheckedDocs([]);
    setShowNotMeeting(false);
  };

  const toggleDoc = (doc: string) => {
    setCheckedDocs((prev) =>
      prev.includes(doc) ? prev.filter((item) => item !== doc) : [...prev, doc]
    );
  };

  const visibleSchemes = useMemo(() => {
    if (!result) return [];
    if (showNotMeeting) return result.assessments;
    return result.assessments.filter(
      (a) => a.outcome !== 'Does not appear to meet a specific verified requirement'
    );
  }, [result, showNotMeeting]);

  const allDocuments = useMemo(() => {
    const set = new Set<string>();
    (result?.topRelevant || []).forEach((s) =>
      s.requiredDocuments.forEach((d) => set.add(d))
    );
    return Array.from(set);
  }, [result]);

  const isGovtEmployment =
    ctx.employmentType === 'state_govt' ||
    ctx.employmentType === 'central_govt' ||
    ctx.employmentType === 'defence_ex_serviceman';
  const isChild = ctx.patientRelationship === 'son' || ctx.patientRelationship === 'daughter';
  const isParent = ctx.patientRelationship === 'father' || ctx.patientRelationship === 'mother';

  return (
    <PageTransition>
      <section className="relative min-h-[calc(100vh-5rem)] bg-mesh-aurora py-10 sm:py-14">
        <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-3 max-w-3xl">
              <DemoBadge
                label={
                  result
                    ? `Verified Scheme Knowledge Base (${result.schemaVersion}) · Last Reviewed ${result.lastReviewed}`
                    : 'Connected to Verified Healthcare Scheme Rules Engine'
                }
              />
              <h1 className="text-section-editorial text-charcoal">
                Financial Aid <span className="italic text-gradient-compassion">Discovery</span>
              </h1>
              <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed">
                Evaluate potentially applicable Central and Andhra Pradesh healthcare programmes
                against verified government rules. JeevanSetu provides preliminary guidance only —
                never official approval or fabricated eligibility scores.
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-white border border-indigoDeep/15 px-5 py-2.5 text-sm font-semibold text-charcoal hover:border-sunsetOrange transition cursor-pointer shadow-sm self-start md:self-auto"
            >
              <RotateCcw className="h-4 w-4 text-sunsetOrange" aria-hidden="true" />
              <span>Reset Inputs</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 5 Cols: Evidence-Based Context Inputs */}
            <div className="lg:col-span-5 rounded-[2rem] gradient-border-card p-6 sm:p-8 shadow-editorial space-y-5">
              <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">
                Patient &amp; Household Context
              </h2>

              {/* 1. Patient Relationship & Age */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="aid-rel" className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                    1. Patient Relationship
                  </label>
                  <select
                    id="aid-rel"
                    value={ctx.patientRelationship || 'father'}
                    onChange={(e) => setCtx((p) => ({ ...p, patientRelationship: e.target.value }))}
                    className="min-h-[46px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-3.5 text-sm font-medium text-charcoal"
                  >
                    <option value="self">Self</option>
                    <option value="father">Father</option>
                    <option value="mother">Mother</option>
                    <option value="spouse">Spouse</option>
                    <option value="son">Son</option>
                    <option value="daughter">Daughter</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="aid-age" className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                    2. Patient Age (Years)
                  </label>
                  <input
                    id="aid-age"
                    type="number"
                    min={0}
                    max={115}
                    value={ctx.patientAge ?? ''}
                    onChange={(e) =>
                      setCtx((p) => ({
                        ...p,
                        patientAge: e.target.value === '' ? null : Number(e.target.value),
                      }))
                    }
                    className="min-h-[46px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-3.5 text-sm font-medium text-charcoal"
                  />
                </div>
              </div>

              {/* Conditional Child / Parent Dependency Fields */}
              {isGovtEmployment && isChild && (
                <div className="rounded-2xl bg-warmIvory border border-indigoDeep/15 p-3.5 space-y-2.5 text-xs">
                  <p className="font-bold text-indigoDeep">Dependant Child Rules (EHS / CGHS / ECHS)</p>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      aria-label="Marital status"
                      value={ctx.patientMaritalStatus || ''}
                      onChange={(e) =>
                        setCtx((p) => ({ ...p, patientMaritalStatus: e.target.value || null }))
                      }
                      className="min-h-[40px] rounded-xl border border-indigoDeep/20 bg-white px-2.5 text-xs"
                    >
                      <option value="">Marital Status...</option>
                      <option value="unmarried">Unmarried</option>
                      <option value="married">Married</option>
                      <option value="widowed_divorced">Widowed / Divorced</option>
                    </select>
                    <select
                      aria-label="Earning status"
                      value={
                        ctx.patientEarning === null ? '' : ctx.patientEarning ? 'yes' : 'no'
                      }
                      onChange={(e) =>
                        setCtx((p) => ({
                          ...p,
                          patientEarning: e.target.value === '' ? null : e.target.value === 'yes',
                        }))
                      }
                      className="min-h-[40px] rounded-xl border border-indigoDeep/20 bg-white px-2.5 text-xs"
                    >
                      <option value="">Earning Status...</option>
                      <option value="no">Not Earning</option>
                      <option value="yes">Employed / Earning</option>
                    </select>
                  </div>
                </div>
              )}

              {isGovtEmployment && isParent && (
                <div className="rounded-2xl bg-warmIvory border border-indigoDeep/15 p-3.5 space-y-2 text-xs">
                  <label htmlFor="aid-parent-inc" className="block font-bold text-indigoDeep">
                    Parent Monthly Income (CGHS / ECHS / ESIC Dependency)
                  </label>
                  <select
                    id="aid-parent-inc"
                    value={
                      ctx.parentMonthlyIncomeUnder9k === null
                        ? ''
                        : ctx.parentMonthlyIncomeUnder9k
                          ? 'under'
                          : 'over'
                    }
                    onChange={(e) =>
                      setCtx((p) => ({
                        ...p,
                        parentMonthlyIncomeUnder9k:
                          e.target.value === '' ? null : e.target.value === 'under',
                      }))
                    }
                    className="min-h-[40px] w-full rounded-xl border border-indigoDeep/20 bg-white px-3 text-xs"
                  >
                    <option value="">Select parent income status...</option>
                    <option value="under">&lt;= ₹9,000/month (+ DR) &amp; dependent</option>
                    <option value="over">&gt; ₹9,000/month (+ DR)</option>
                  </select>
                </div>
              )}

              {/* 3. State & District */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="aid-state" className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                    3. State
                  </label>
                  <select
                    id="aid-state"
                    value={ctx.state || 'Andhra Pradesh'}
                    onChange={(e) => setCtx((p) => ({ ...p, state: e.target.value }))}
                    className="min-h-[46px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-3.5 text-sm font-medium text-charcoal"
                  >
                    <option value="Andhra Pradesh">Andhra Pradesh</option>
                    <option value="Telangana">Telangana</option>
                    <option value="Other Indian State">Other Indian State</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="aid-dist" className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                    District
                  </label>
                  <select
                    id="aid-dist"
                    disabled={ctx.state !== 'Andhra Pradesh'}
                    value={ctx.district || 'Chittoor'}
                    onChange={(e) => setCtx((p) => ({ ...p, district: e.target.value }))}
                    className="min-h-[46px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-3.5 text-sm font-medium text-charcoal disabled:opacity-50"
                  >
                    {AP_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4. Employment & Govt Cadre Category */}
              <div className="space-y-1.5">
                <label htmlFor="aid-emp" className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                  4. Household Employment / Cadre
                </label>
                <select
                  id="aid-emp"
                  value={ctx.employmentType || 'self_employed'}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCtx((p) => ({
                      ...p,
                      employmentType: val,
                      employmentMode: val === 'contractual_govt' ? 'contractual' : 'permanent',
                      employeeMonthlyWageUnder21k: val === 'private_formal' ? true : null,
                    }));
                  }}
                  className="min-h-[46px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-3.5 text-sm font-medium text-charcoal"
                >
                  <option value="self_employed">General / Informal / Self-Employed</option>
                  <option value="state_govt">Regular AP State Govt Employee / Pensioner (EHS)</option>
                  <option value="central_govt">Central Govt Civil Employee / Pensioner (CGHS)</option>
                  <option value="contractual_govt">Contractual / Outsourced Staff in Govt Office</option>
                  <option value="defence_ex_serviceman">Defence Ex-Serviceman Pensioner (ECHS)</option>
                  <option value="private_formal">Private Establishment Worker (ESIC &lt;= ₹21,000/mo)</option>
                  <option value="journalist">Accredited Working Journalist (AP I&amp;PR)</option>
                </select>
              </div>

              {/* 5. Ration Card & Income */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="aid-ration" className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                    5. Ration / Rice Card
                  </label>
                  <select
                    id="aid-ration"
                    value={ctx.rationCard || 'white_rice'}
                    onChange={(e) => setCtx((p) => ({ ...p, rationCard: e.target.value }))}
                    className="min-h-[46px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-3.5 text-sm font-medium text-charcoal"
                  >
                    <option value="white_rice">White Ration / Rice Card</option>
                    <option value="aay">Antyodaya (AAY) Card</option>
                    <option value="apl">APL / General</option>
                    <option value="none">No Ration Card</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="aid-income" className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                    Annual Income Bracket
                  </label>
                  <select
                    id="aid-income"
                    value={ctx.incomeTier || 'under_5lakh'}
                    onChange={(e) => setCtx((p) => ({ ...p, incomeTier: e.target.value }))}
                    className="min-h-[46px] w-full rounded-2xl border border-indigoDeep/20 bg-warmIvory px-3.5 text-sm font-medium text-charcoal"
                  >
                    <option value="bpl_low">Up to ₹1,25,000 / BPL</option>
                    <option value="under_5lakh">Up to ₹5,00,000</option>
                    <option value="above_5lakh">Above ₹5,00,000</option>
                  </select>
                </div>
              </div>

              {/* 6. Existing Coverage */}
              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                  6. Existing Health Coverage (Select any)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'none', label: 'None' },
                    { id: 'private', label: 'Private Policy' },
                    { id: 'cghs', label: 'CGHS' },
                    { id: 'echs', label: 'ECHS' },
                    { id: 'esic', label: 'ESIC' },
                    { id: 'ehs', label: 'AP EHS' },
                  ].map((item) => {
                    const active =
                      item.id === 'none'
                        ? (ctx.existingCoverage || []).length === 0
                        : (ctx.existingCoverage || []).includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleCoverage(item.id)}
                        className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-indigoDeep text-white border-indigoDeep'
                            : 'bg-warmIvory text-charcoal border-charcoal/15 hover:border-indigoDeep/40'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 7. Hospital Type & Disability */}
              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-charcoal/70">
                  7. Hospital Type
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'government', label: 'Government Hospital' },
                    { id: 'private_empaneled', label: 'Private Network' },
                    { id: 'private_non_empaneled', label: 'Private Non-Network' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCtx((p) => ({ ...p, hospitalType: opt.id }))}
                      className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                        ctx.hospitalType === opt.id
                          ? 'bg-gradient-to-r from-sunsetOrange to-softCoral text-charcoal border-transparent shadow-sm'
                          : 'bg-warmIvory text-charcoal border-charcoal/12'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-medium text-charcoal cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(ctx.disabilityDisclosed)}
                  onChange={(e) => setCtx((p) => ({ ...p, disabilityDisclosed: e.target.checked }))}
                  className="h-4 w-4 accent-indigoDeep rounded"
                />
                <span>Patient has a certified permanent disability (RPwD / PwD exception check)</span>
              </label>
            </div>

            {/* Right 7 Cols: Dynamic Verified Scheme Cards */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-start gap-3 rounded-2xl bg-white border border-sunsetOrange/35 p-4 text-xs sm:text-sm text-charcoal/80 shadow-sm">
                <ShieldCheck className="h-5 w-5 shrink-0 text-indigoDeep mt-0.5" aria-hidden="true" />
                <p>
                  <strong className="text-charcoal">Evidence-Grounded Preliminary Assessment:</strong>{' '}
                  Results below are evaluated dynamically against verified government scheme rules.
                  Official verification at the hospital helpdesk or portal is mandatory.
                </p>
              </div>

              {result?.overlappingGuidance && result.overlappingGuidance.length > 0 && (
                <div className="rounded-2xl bg-peach/30 border border-sunsetOrange/40 p-4 text-xs sm:text-sm text-charcoal space-y-1">
                  {result.overlappingGuidance.map((note) => (
                    <p key={note} className="font-medium">
                      • {note}
                    </p>
                  ))}
                </div>
              )}

              {errorMsg && (
                <div className="rounded-2xl bg-softCoral/25 border border-sunsetOrange p-4 flex items-center gap-2.5 text-sm text-charcoal">
                  <AlertCircle className="h-5 w-5 text-sunsetOrange shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {loading && !result ? (
                <div className="rounded-3xl bg-white p-8 shadow-sm">
                  <SkeletonLoader lines={5} />
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-indigoDeep">
                      Showing {visibleSchemes.length} of {result?.assessments.length || 0} Verified Schemes
                      {loading && result ? ' · Updating assessment…' : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowNotMeeting((p) => !p)}
                      className="text-xs font-semibold text-indigoDeep hover:underline cursor-pointer"
                    >
                      {showNotMeeting ? 'Hide excluded schemes' : 'Show non-matching schemes too'}
                    </button>
                  </div>

                  <div className="space-y-4">
                    {visibleSchemes.map((scheme) => (
                      <SpotlightCard
                        key={scheme.schemeId}
                        className="gradient-border-card p-6 shadow-sm hover:shadow-editorial"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sunsetOrange">
                              <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {scheme.jurisdiction === 'central'
                                  ? 'Central Government'
                                  : 'Andhra Pradesh State'}{' '}
                                · {scheme.operationalStatus.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <h3 className="font-serif text-2xl text-charcoal">
                              {scheme.officialName}
                            </h3>
                            <p className="text-xs font-semibold text-indigoDeep font-telugu">
                              {scheme.teluguName}
                            </p>
                          </div>

                          <span
                            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${getOutcomeBadgeStyle(scheme.outcome)}`}
                          >
                            {scheme.outcome}
                          </span>
                        </div>

                        <p className="text-sm text-charcoal/85 leading-relaxed mb-3">
                          {scheme.whyApplies}
                        </p>

                        <div className="rounded-2xl bg-warmIvory border border-charcoal/10 px-4 py-2.5 text-xs font-semibold text-indigoDeep mb-3">
                          Verified Benefit: {scheme.coverageLimits}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-3">
                          {scheme.satisfiedConditions.length > 0 && (
                            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 space-y-1">
                              <span className="font-bold text-emerald-900">Conditions Satisfied</span>
                              <ul className="list-disc pl-4 text-emerald-900/80">
                                {scheme.satisfiedConditions.map((c) => (
                                  <li key={c}>{c}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {scheme.missingInformation.length > 0 && (
                            <div className="rounded-xl bg-peach/25 border border-sunsetOrange/30 p-3 space-y-1">
                              <span className="font-bold text-charcoal">Missing Information</span>
                              <ul className="list-disc pl-4 text-charcoal/80">
                                {scheme.missingInformation.map((m) => (
                                  <li key={m}>{m}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {scheme.potentialExclusions.length > 0 && (
                          <p className="text-xs text-charcoal/70 mb-3">
                            <strong>Exclusions / Notes:</strong> {scheme.potentialExclusions.join(' ')}
                          </p>
                        )}

                        <div className="pt-3 border-t border-charcoal/10 flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal/65">
                          <span>
                            Ref: {scheme.governmentOrderRef} · Verified {scheme.lastVerifiedDate}
                          </span>
                          <div className="flex flex-wrap gap-3">
                            {scheme.officialSourceUrls.map((url) => (
                              <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-indigoDeep hover:underline"
                              >
                                <span>{new URL(url).hostname}</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        </div>
                      </SpotlightCard>
                    ))}
                  </div>

                  {/* Dynamic Document Checklist */}
                  {allDocuments.length > 0 && (
                    <div className="rounded-[2rem] bg-white border border-indigoDeep/15 p-6 sm:p-7 shadow-editorial space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <ClipboardList className="h-5 w-5 text-indigoDeep" aria-hidden="true" />
                          <h3 className="font-serif text-2xl text-charcoal">
                            Required Documents for Relevant Schemes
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
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

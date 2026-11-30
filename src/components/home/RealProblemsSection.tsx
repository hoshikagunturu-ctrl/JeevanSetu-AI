import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Laptop,
  GraduationCap,
  Baby,
  Briefcase,
  HeartHandshake,
  CreditCard,
  ReceiptText,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { SpotlightCard } from '../ui/SpotlightCard';

interface FeaturedProblemCard {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  outcomePreview: string;
  to: string;
  icon: typeof Laptop;
  accent: string;
}

const FEATURED_CARDS: FeaturedProblemCard[] = [
  {
    id: 'home-software',
    badge: 'Software Employee',
    title: 'Corporate Cover & Room-Rent Clarity',
    subtitle: '29 yrs · Private IT Firm · Vijayawada',
    outcomePreview: 'Check employer GMC pre-auth, parental co-pay, and consumables gaps before admission.',
    to: '/demos?demo=demo-software-employee',
    icon: Laptop,
    accent: 'from-indigoDeep to-royalPurple',
  },
  {
    id: 'home-student',
    badge: 'Student',
    title: 'Dependant & Household Protection',
    subtitle: '21 yrs · College Student · Guntur',
    outcomePreview: 'Evaluates parents’ employment (Govt/Private/Farmer) & household schemes without assumptions.',
    to: '/demos?demo=demo-college-student',
    icon: GraduationCap,
    accent: 'from-royalPurple to-lavender',
  },
  {
    id: 'home-child',
    badge: 'Child Healthcare',
    title: 'Pediatric & Parental ESIC / State Aid',
    subtitle: '8 yrs · Minor (Guardian Advised) · Vizag',
    outcomePreview: 'Resolves parental ESIC e-Pehchan & Dr. NTR Vaidya Seva with minor guardian guidance.',
    to: '/demos?demo=demo-child-parental',
    icon: Baby,
    accent: 'from-sunsetOrange to-peach',
  },
  {
    id: 'home-middle-aged',
    badge: 'Middle-Aged Patient',
    title: 'Planned Surgery Financial Guardrails',
    subtitle: '46 yrs · Working Family · Tirupati',
    outcomePreview: 'Compares estimate vs final bill, network empanelment, and ask-the-doctor questions.',
    to: '/demos?demo=demo-middle-aged',
    icon: Briefcase,
    accent: 'from-indigoDeep to-lavender',
  },
  {
    id: 'home-senior',
    badge: 'Senior Citizen',
    title: '70+ Universal Vay Vandana & State Options',
    subtitle: '76 yrs · Retired Family Elder · Kurnool',
    outcomePreview: 'Checks AB PM-JAY Vay Vandana, non-summing CGHS/ECHS rules, and local hospitals.',
    to: '/demos?demo=demo-elderly-senior',
    icon: HeartHandshake,
    accent: 'from-sunsetOrange to-softCoral',
  },
  {
    id: 'home-health-card',
    badge: 'Health Card Holder',
    title: 'Identify Real Cover vs. ABHA / Life Bima',
    subtitle: '54 yrs · ABHA + Old Card Holder · Guntur',
    outcomePreview: 'Explains what ABHA, LIC, PM-JAY, NTR Vaidya Seva, EHS, CGHS, ECHS & ESIC actually pay.',
    to: '/demos?tab=cards',
    icon: CreditCard,
    accent: 'from-royalPurple to-sunsetOrange',
  },
  {
    id: 'home-bill-shield',
    badge: 'Hospital Bill Analysis',
    title: 'Flagship Three-Level Bill Shield',
    subtitle: '12 Interactive Fictional Hospital Bills',
    outcomePreview: 'Separates RED confirmed arithmetic errors from AMBER unclear charges & GREEN consistent lines.',
    to: '/bill-shield',
    icon: ReceiptText,
    accent: 'from-indigoDeep to-sunsetOrange',
  },
];

export function RealProblemsSection() {
  return (
    <section id="real-problems" className="relative py-20 sm:py-28 bg-warmIvory overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-indigoDeep/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.18em] text-indigoDeep">
              <ShieldCheck className="h-3.5 w-3.5 text-sunsetOrange" aria-hidden="true" />
              Interactive Demo Centre
            </span>
            <h2 className="text-section-editorial text-charcoal">
              Real Problems. <span className="italic text-gradient-sunset">Practical Solutions.</span>
            </h2>
            <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed">
              Explore 18 fictional healthcare journeys, 10 health card intelligence guides, and 12 live
              hospital bill audits — or jump straight into the voice assistant without selecting any demo.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/demos"
              className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigoDeep via-royalPurple to-sunsetOrange px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:brightness-105 transition"
            >
              <span>Explore All Demos</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/bill-shield"
              className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-white border border-indigoDeep/20 px-6 py-2.5 text-sm font-semibold text-indigoDeep hover:bg-indigoDeep hover:text-white transition shadow-sm"
            >
              <span>Try Bill Shield</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {FEATURED_CARDS.map((card, index) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.04 }}
              >
                <SpotlightCard className="h-full rounded-3xl bg-white border border-indigoDeep/12 p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-indigoDeep/35 transition">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${card.accent} text-white shadow-sm`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="rounded-full bg-peach/35 px-2.5 py-0.5 text-[11px] font-bold text-charcoal">
                        {card.badge}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl text-charcoal leading-snug">{card.title}</h3>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-indigoDeep/75">
                      {card.subtitle}
                    </p>
                    <p className="text-xs text-charcoal/75 leading-relaxed">{card.outcomePreview}</p>
                  </div>

                  <Link
                    to={card.to}
                    className="inline-flex items-center justify-between rounded-full bg-warmIvory px-4 py-2 text-xs font-bold text-indigoDeep hover:bg-indigoDeep hover:text-white transition"
                  >
                    <span>Launch Interactive Demo</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

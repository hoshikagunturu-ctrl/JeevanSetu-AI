import { motion, useReducedMotion } from 'framer-motion';
import { BridgeArchIllustration } from '../brand/GeometricMotifs';

const STEPS = [
  {
    num: '01',
    title: 'Speak in your language.',
    description:
      'Share your family’s hospital bill question or financial aid concern in natural Telugu, Hindi, or English without worrying about technical jargon.',
    step: 1 as const,
    accent: 'from-indigoDeep/12 to-lavender/25 border-indigoDeep/20',
  },
  {
    num: '02',
    title: 'JeevanSetu understands your situation.',
    description:
      'The platform organizes your context—hospital type, household cards, or billing categories—into clear administrative steps.',
    step: 2 as const,
    accent: 'from-lavender/25 to-softCoral/25 border-royalPurple/20',
  },
  {
    num: '03',
    title: 'Receive personalized financial and administrative guidance.',
    description:
      'Get a calm checklist of documents to prepare, questions to ask the billing counter, and official desks to visit for verification.',
    step: 3 as const,
    accent: 'from-softCoral/25 to-peach/35 border-sunsetOrange/25',
  },
];

export function HowItWorksSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="relative py-20 sm:py-28 bg-white overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-4 mb-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigoDeep">
            HOW JEEVANSETU WORKS
          </p>
          <h2 className="text-section-editorial text-charcoal">
            Three gentle steps from{' '}
            <span className="italic text-gradient-sunset">confusion to clarity.</span>
          </h2>
        </div>

        <div className="relative">
          {/* Animated Connecting Line (Desktop) */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-16 left-[16%] right-[16%] h-0.5 bg-charcoal/10 overflow-hidden"
          >
            <motion.div
              initial={reduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full origin-left bg-gradient-to-r from-indigoDeep via-lavender to-sunsetOrange"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {STEPS.map((item, idx) => (
              <motion.article
                key={item.num}
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{
                  duration: 0.52,
                  delay: idx * 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -5 }}
                className={`relative rounded-3xl bg-gradient-to-br ${item.accent} border p-7 sm:p-8 shadow-sm hover:shadow-editorial transition-shadow duration-300`}
              >
                <div className="flex items-start justify-between gap-4 mb-6">
                  <span className="font-serif text-6xl sm:text-7xl leading-none text-gradient-sunset select-none">
                    {item.num}
                  </span>
                  <span className="rounded-full bg-white/85 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-indigoDeep border border-indigoDeep/10">
                    Step {item.num}
                  </span>
                </div>

                <div className="mb-6 rounded-2xl bg-white/85 p-3 border border-white">
                  <BridgeArchIllustration step={item.step} />
                </div>

                <h3 className="font-serif text-2xl sm:text-3xl text-charcoal mb-3 leading-snug">
                  {item.title}
                </h3>
                <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed">
                  {item.description}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

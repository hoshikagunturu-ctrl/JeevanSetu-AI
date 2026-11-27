import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { HeartHandshake, ArrowRight } from 'lucide-react';
import { IndianMandalaBackdrop } from '../brand/GeometricMotifs';
import { GradientButton } from '../ui/GradientButton';

export function MissionSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const parallaxY = useTransform(scrollYProgress, [0, 1], [-36, 36]);

  return (
    <section
      id="mission"
      ref={sectionRef}
      className="relative py-24 sm:py-32 overflow-hidden bg-gradient-to-b from-warmIvory via-peach/25 to-softCoral/20"
    >
      <div aria-hidden="true" className="grain-overlay pointer-events-none absolute inset-0" />

      {/* Subtle Parallax Indian Geometric Artwork */}
      <motion.div
        style={reduceMotion ? undefined : { y: parallaxY }}
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-1/2 -translate-y-1/2 w-[460px] sm:w-[580px] opacity-55"
      >
        <IndianMandalaBackdrop className="w-full h-full" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-8"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-sunsetOrange/25 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-indigoDeep shadow-sm">
            <HeartHandshake className="h-4 w-4 text-sunsetOrange" aria-hidden="true" />
            <span>OUR MISSION</span>
          </div>

          <h2 className="text-section-editorial sm:text-[clamp(2.8rem,5.2vw,4.5rem)] text-charcoal leading-[1.03]">
            No family should miss{' '}
            <span className="italic text-gradient-sunset">the help they deserve.</span>
          </h2>

          <p className="mx-auto max-w-2xl text-lg sm:text-xl leading-relaxed text-charcoal/80">
            Language, literacy and complicated administrative procedures should not prevent families
            from understanding and accessing healthcare assistance.
          </p>

          <div className="mx-auto max-w-3xl rounded-3xl bg-white/75 backdrop-blur-md border border-white p-7 sm:p-9 text-left shadow-editorial">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm sm:text-base text-charcoal/80 leading-relaxed">
              <p>
                During a hospital stay, families are often handed dense bills, unfamiliar medical
                abbreviations, and multi-page scheme forms—frequently in English, while relatives are
                already under emotional and financial strain.
              </p>
              <p>
                JeevanSetu AI bridges that gap with calm, voice-first clarity in regional languages,
                helping families prepare questions, gather paperwork, and approach official hospital
                welfare desks with dignity.
              </p>
            </div>
          </div>

          <div className="pt-2 flex justify-center">
            <GradientButton to="/assistant" variant="primary" size="lg">
              <span>Try Voice Assistance Demo</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </GradientButton>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

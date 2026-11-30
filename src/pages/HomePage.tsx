import { PageTransition } from '../components/layout/PageTransition';
import { HeroSection } from '../components/home/HeroSection';
import { VoiceDemoSection } from '../components/home/VoiceDemoSection';
import { FeatureShowcase } from '../components/home/FeatureShowcase';
import { RealProblemsSection } from '../components/home/RealProblemsSection';
import { HowItWorksSection } from '../components/home/HowItWorksSection';
import { MissionSection } from '../components/home/MissionSection';
import { PrivacyTrustSection } from '../components/home/PrivacyTrustSection';

export function HomePage() {
  return (
    <PageTransition>
      <HeroSection />
      <VoiceDemoSection />
      <FeatureShowcase />
      <RealProblemsSection />
      <HowItWorksSection />
      <MissionSection />
      <PrivacyTrustSection />
    </PageTransition>
  );
}

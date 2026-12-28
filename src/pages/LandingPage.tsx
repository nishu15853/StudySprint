import { LandingFooter } from '@/components/layout/LandingFooter';
import { LandingHeader } from '@/components/layout/LandingHeader';
import { CommunitySection } from '@/components/landing/CommunitySection';
import { FaqSection } from '@/components/landing/FaqSection';
import { FinalCTASection } from '@/components/landing/FinalCTASection';
import { HeroSection } from '@/components/landing/HeroSection';
import { HowItWorksSection } from '@/components/landing/HowItWorksSection';
import { StudyRoomsSection } from '@/components/landing/StudyRoomsSection';
import { SyllabusImportSection } from '@/components/landing/SyllabusImportSection';

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-[#FAF9FF] text-[#171735]">
      <LandingHeader />
      <main>
        <HeroSection />
        <SyllabusImportSection />
        <StudyRoomsSection />
        <HowItWorksSection />
        <CommunitySection />
        <FaqSection />
        <FinalCTASection />
      </main>
      <LandingFooter />
    </div>
  );
}

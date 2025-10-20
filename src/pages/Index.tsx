import { Header } from "@/components/Header";
import { Hero } from "@/components/landing/Hero";
import { Problem } from "@/components/landing/Problem";
import { Solution } from "@/components/landing/Solution";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { ProfessionalSite } from "@/components/landing/ProfessionalSite";
import { CRMSection } from "@/components/landing/CRMSection";
import { Features } from "@/components/landing/Features";
import { ComingSoon } from "@/components/landing/ComingSoon";
import { PremiumCampaigns } from "@/components/landing/PremiumCampaigns";
import { SecurityBadge } from "@/components/landing/SecurityBadge";
import { SocialProof } from "@/components/landing/SocialProof";
import { PricingComparison } from "@/components/landing/PricingComparison";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Header />
      <Hero />
      <Problem />
      <Solution />
      <HowItWorks />
      <ProfessionalSite />
      <CRMSection />
      <Features />
      <ComingSoon />
      <PremiumCampaigns />
      <SecurityBadge />
      <SocialProof />
      <PricingComparison />
      <FinalCTA />
      <Footer />
    </div>
  );
};

export default Index;

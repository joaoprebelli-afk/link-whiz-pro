import { Helmet } from "react-helmet";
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
    <>
      <Helmet>
        <title>ImobiZap - Links de WhatsApp para Corretores</title>
        <meta name="description" content="Transforme visitas em conversas no WhatsApp. Crie links personalizados para aumentar suas vendas." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://imobizap.app/" />
        <meta property="og:title" content="ImobiZap - Links de WhatsApp para Corretores" />
        <meta property="og:description" content="Transforme visitas em conversas no WhatsApp." />
        <meta property="og:image" content="https://imobizap.app/og-default.png" />
        <meta property="og:site_name" content="ImobiZap" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content="https://imobizap.app/" />
        <meta name="twitter:title" content="ImobiZap - Links de WhatsApp para Corretores" />
        <meta name="twitter:description" content="Transforme visitas em conversas no WhatsApp." />
        <meta name="twitter:image" content="https://imobizap.app/og-default.png" />
      </Helmet>
      <div className="min-h-screen min-h-screen-ios bg-background overflow-x-hidden">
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
    </>
  );
};

export default Index;

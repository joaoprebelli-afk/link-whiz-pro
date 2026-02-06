import { Helmet } from "react-helmet";
import { Header } from "@/components/Header";
import { Hero } from "@/components/landing/Hero";
import { WhyImobiZap } from "@/components/landing/WhyImobiZap";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Features } from "@/components/landing/Features";
import { SocialProof } from "@/components/landing/SocialProof";
import { PricingComparison } from "@/components/landing/PricingComparison";
import { FAQ } from "@/components/landing/FAQ";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { StickyBottomCTA } from "@/components/landing/StickyBottomCTA";

const Index = () => {
  return (
    <>
      <Helmet>
        <title>ImobiZap - Site Profissional para Corretores de Imóveis</title>
        <meta name="description" content="Crie seu site profissional de imóveis em 5 minutos. Perfil completo, portfólio de imóveis e captura automática de leads no WhatsApp." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://imobizap.app/" />
        <meta property="og:title" content="ImobiZap - Site Profissional para Corretores de Imóveis" />
        <meta property="og:description" content="Crie seu site profissional de imóveis em 5 minutos." />
        <meta property="og:image" content="https://imobizap.app/og-default.png" />
        <meta property="og:site_name" content="ImobiZap" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content="https://imobizap.app/" />
        <meta name="twitter:title" content="ImobiZap - Site Profissional para Corretores" />
        <meta name="twitter:description" content="Crie seu site profissional de imóveis em 5 minutos." />
        <meta name="twitter:image" content="https://imobizap.app/og-default.png" />
      </Helmet>
      <div className="min-h-screen min-h-screen-ios bg-background overflow-x-hidden">
        <Header />
        <Hero />
        <WhyImobiZap />
        <HowItWorks />
        <Features />
        <SocialProof />
        <PricingComparison />
        <FAQ />
        <FinalCTA />
        <Footer />
        <StickyBottomCTA />
      </div>
    </>
  );
};

export default Index;

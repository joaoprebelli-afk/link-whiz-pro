import { useState } from "react";
import { X, ArrowRight, Image, User, FileText, Home, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

interface ProfileTourProps {
  realtorName: string;
  hasProperties: boolean;
  onDismiss: () => void;
}

const TOUR_STEPS = [
  {
    id: "welcome",
    icon: User,
    title: "🎉 Parabéns! Este é o seu site profissional",
    description: "É assim que seus clientes te veem quando acessam o seu link. Vamos te mostrar rapidinho como funciona!",
    scrollTo: null,
  },
  {
    id: "hero",
    icon: Image,
    title: "📸 Destaque do topo (Hero)",
    description: "Aqui aparece a foto do seu imóvel em destaque. Como você ainda não tem imóveis cadastrados, aparece seu nome. Cadastre um imóvel e marque como 'Destaque' para aparecer aqui!",
    descriptionWithProperties: "Aqui aparece o seu imóvel em destaque! Você pode trocar o destaque na aba 'Imóveis' do seu painel.",
    scrollTo: null, // hero is at top
  },
  {
    id: "profile",
    icon: User,
    title: "👤 Seu cartão de apresentação",
    description: "Foto, nome, CRECI, cidade e avaliações. Tudo que o cliente precisa para confiar em você. Edite no seu painel em 'Perfil'.",
    scrollTo: null, // right below hero
  },
  {
    id: "bio",
    icon: FileText,
    title: "📝 Sobre você",
    description: "Sua bio, áreas de atuação e redes sociais aparecem aqui. Quanto mais completo, mais profissional você parece!",
    scrollTo: "bio-section",
  },
  {
    id: "imoveis",
    icon: Home,
    title: "🏠 Seus imóveis",
    description: "Cadastre imóveis no painel e eles aparecem aqui automaticamente. Seus clientes podem ver fotos, preço e entrar em contato direto!",
    scrollTo: "outros-imoveis",
  },
  {
    id: "whatsapp",
    icon: MessageSquare,
    title: "💬 Botão de contato",
    description: "O botão 'Falar no WhatsApp' abre direto a conversa com você. É assim que os leads chegam! Compartilhe seu link para receber mais contatos.",
    scrollTo: null,
  },
];

export const ProfileTour = ({ realtorName, hasProperties, onDismiss }: ProfileTourProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const step = TOUR_STEPS[currentStep];
  const isLastStep = currentStep === TOUR_STEPS.length - 1;
  const Icon = step.icon;

  const handleNext = () => {
    if (isLastStep) {
      onDismiss();
      return;
    }
    const nextStep = TOUR_STEPS[currentStep + 1];
    if (nextStep.scrollTo) {
      const el = document.getElementById(nextStep.scrollTo);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setCurrentStep((prev) => prev + 1);
  };

  const handleSkip = () => {
    onDismiss();
  };

  const description =
    step.id === "hero" && hasProperties
      ? step.descriptionWithProperties || step.description
      : step.description;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] pointer-events-none">
        {/* Semi-transparent backdrop */}
        <motion.div
          className="absolute inset-0 bg-black/40 pointer-events-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleSkip}
        />

        {/* Tour card - fixed at bottom on mobile, centered on desktop */}
        <motion.div
          className="absolute bottom-0 left-0 right-0 md:bottom-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:max-w-md pointer-events-auto"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          key={step.id}
        >
          <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl border border-slate-200 p-5 md:p-6 safe-bottom">
            {/* Close button */}
            <button
              onClick={handleSkip}
              className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Step indicator */}
            <div className="flex gap-1.5 mb-4">
              {TOUR_STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    i <= currentStep ? "bg-primary" : "bg-slate-200"
                  }`}
                />
              ))}
            </div>

            {/* Icon */}
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 mb-3">
              <Icon className="w-5 h-5 text-primary" />
            </div>

            {/* Content */}
            <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              {description}
            </p>

            {/* Actions */}
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={handleSkip}
                className="text-sm text-slate-400 hover:text-slate-600 transition-colors"
              >
                Pular tour
              </button>
              <Button onClick={handleNext} size="sm" className="gap-2">
                {isLastStep ? "Entendi! 🚀" : "Próximo"}
                {!isLastStep && <ArrowRight className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

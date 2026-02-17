import { useState } from "react";
import { X, MessageCircle, AlertTriangle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SubscriptionData {
  subscription_status: string;
  trial_ends_at: string | null;
  is_early_adopter: boolean;
  subscription_price: number | null;
}

interface TrialBannerProps {
  subscription: SubscriptionData;
}

const WHATSAPP_NUMBER = "14155909677";
const WHATSAPP_MESSAGE = encodeURIComponent(
  "Oi João! Quero garantir minha vaga de fundador do ImobiZap com 50% OFF."
);
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${WHATSAPP_MESSAGE}`;

const REACTIVATE_MESSAGE = encodeURIComponent(
  "Oi João! Quero reativar meu plano do ImobiZap."
);
const REACTIVATE_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${REACTIVATE_MESSAGE}`;

export const TrialBanner = ({ subscription }: TrialBannerProps) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const { subscription_status, trial_ends_at, is_early_adopter } = subscription;

  // Case 3: Active subscriber — no banner, just optional founder badge
  if (subscription_status === "active") {
    if (is_early_adopter) {
      return (
        <div className="flex justify-center py-1">
          <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">
            <Star className="w-3 h-3 mr-1 fill-primary" />
            Fundador ImobiZap
          </Badge>
        </div>
      );
    }
    return null;
  }

  const now = new Date();
  const trialEnd = trial_ends_at ? new Date(trial_ends_at) : null;
  const isTrialExpired = trialEnd ? trialEnd < now : false;
  const daysRemaining = trialEnd
    ? Math.max(0, Math.ceil((trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  // Case 4: Expired or cancelled subscription
  if (subscription_status === "expired" || subscription_status === "cancelled") {
    return (
      <div className="relative bg-destructive/10 border-b border-destructive/20 px-4 py-3">
        <div className="container mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm">
            <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0" />
            <span className="text-destructive font-medium">
              Sua assinatura está inativa. Reative para continuar usando o ImobiZap.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="destructive" asChild>
              <a href={REACTIVATE_URL} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4 mr-1" />
                Reativar plano
              </a>
            </Button>
            <button onClick={() => setDismissed(true)} className="text-destructive/60 hover:text-destructive">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Trial expired
  if (subscription_status === "trial" && isTrialExpired) {
    return (
      <div className="relative bg-amber-500/10 border-b border-amber-500/20 px-4 py-3">
        <div className="container mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <span className="text-amber-600 dark:text-amber-400 font-medium">
              Seu período de teste acabou. Para continuar usando o ImobiZap, ative seu plano.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white" asChild>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4 mr-1" />
                Ativar meu plano
              </a>
            </Button>
            <button onClick={() => setDismissed(true)} className="text-amber-500/60 hover:text-amber-500">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Case 1: Trial active
  if (subscription_status === "trial" || subscription_status === "free") {
    return (
      <div className="relative bg-primary/5 border-b border-primary/10 px-4 py-3">
        <div className="container mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="text-sm">
            <span className="text-foreground font-medium">
              Você está no período de teste gratuito. Restam {daysRemaining} dias.
            </span>
            <span className="text-muted-foreground ml-2 hidden sm:inline">
              Depois do teste: R$ 49/mês (ou R$ 24,50 se garantir sua vaga de fundador)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="default" asChild>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Garantir minha vaga com 50% OFF</span>
                <span className="sm:hidden">50% OFF</span>
              </a>
            </Button>
            <button onClick={() => setDismissed(true)} className="text-muted-foreground/60 hover:text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

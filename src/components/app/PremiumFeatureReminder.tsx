import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";

interface PremiumFeatureReminderProps {
  feature: 'bio' | 'imoveis' | 'redes';
  userPlan: string;
}

export const PremiumFeatureReminder = ({ feature, userPlan }: PremiumFeatureReminderProps) => {
  // Só exibir para usuários do plano free/gratuito
  const isPlanFree = userPlan === 'free' || userPlan === 'gratuito';
  if (!isPlanFree) return null;

  const messages = {
    bio: "Edição de bio profissional disponível apenas no plano Corretor Autônomo (liberado temporariamente).",
    imoveis: "Cadastro e edição de imóveis fazem parte do plano Corretor Autônomo — aproveite o teste gratuito!",
    redes: "Links de redes sociais são um recurso exclusivo do plano Corretor Autônomo."
  };

  return (
    <Card className="border-primary/50 bg-primary/5 mb-6">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Lightbulb className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <p className="text-sm">
            <strong>💡 {messages[feature]}</strong>
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
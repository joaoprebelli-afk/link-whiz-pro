import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageSquare, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface BetaFeedbackButtonProps {
  userId: string;
  userName: string;
  userEmail: string;
  userPlan: string;
}

export default function BetaFeedbackButton({
  userId,
  userName,
  userEmail,
  userPlan,
}: BetaFeedbackButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [feedbackGostou, setFeedbackGostou] = useState("");
  const [feedbackMelhorar, setFeedbackMelhorar] = useState("");
  const [feedbackFaltando, setFeedbackFaltando] = useState("");

  const handleSubmit = async () => {
    if (!feedbackGostou && !feedbackMelhorar && !feedbackFaltando) {
      toast.error("Por favor, preencha pelo menos um campo de feedback.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.from("feedbacks").insert({
        corretor_id: userId,
        nome: userName,
        email: userEmail,
        plano: userPlan,
        feedback_gostou: feedbackGostou || null,
        feedback_melhorar: feedbackMelhorar || null,
        feedback_faltando: feedbackFaltando || null,
      });

      if (error) throw error;

      setShowSuccess(true);
      setFeedbackGostou("");
      setFeedbackMelhorar("");
      setFeedbackFaltando("");

      toast.success("Feedback enviado com sucesso!");
    } catch (error) {
      console.error("Erro ao enviar feedback:", error);
      toast.error("Erro ao enviar feedback. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setShowSuccess(false);
    setFeedbackGostou("");
    setFeedbackMelhorar("");
    setFeedbackFaltando("");
  };

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        variant="default"
        className="w-full sm:w-auto"
      >
        <MessageSquare className="w-4 h-4 mr-2" />
        💬 Enviar feedback Beta
      </Button>

      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {showSuccess ? (
            <div className="text-center py-8 space-y-4">
              <div className="text-6xl">🎉</div>
              <DialogHeader>
                <DialogTitle className="text-2xl">
                  Obrigado pelo seu feedback!
                </DialogTitle>
                <DialogDescription className="text-base">
                  Sua opinião está ajudando a moldar o futuro do ImobiZap.
                </DialogDescription>
              </DialogHeader>
              <Button onClick={handleClose} className="mt-4">
                Fechar
              </Button>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">
                  💭 Sua opinião ajuda a construir o futuro do ImobiZap!
                </DialogTitle>
                <DialogDescription className="text-base">
                  Você está participando do modo Beta do plano Corretor Autônomo.
                  <br />
                  Queremos saber o que você achou — suas sugestões e ideias
                  ajudam a melhorar o produto antes do lançamento oficial 🚀
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                <div className="space-y-2">
                  <Label htmlFor="gostou" className="text-base font-semibold">
                    🟢 O que você mais gostou?
                  </Label>
                  <Textarea
                    id="gostou"
                    placeholder="Ex: gostei da facilidade de criar meu link e ver os cliques…"
                    value={feedbackGostou}
                    onChange={(e) => setFeedbackGostou(e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="melhorar" className="text-base font-semibold">
                    ⚙️ O que podemos melhorar?
                  </Label>
                  <Textarea
                    id="melhorar"
                    placeholder="Ex: seria bom ver mais estatísticas ou editar as cores do link…"
                    value={feedbackMelhorar}
                    onChange={(e) => setFeedbackMelhorar(e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="faltando" className="text-base font-semibold">
                    💡 O que está faltando ou você gostaria de ver?
                  </Label>
                  <Textarea
                    id="faltando"
                    placeholder="Ex: integração com Instagram, mais tipos de chatbot…"
                    value={feedbackFaltando}
                    onChange={(e) => setFeedbackFaltando(e.target.value)}
                    rows={4}
                  />
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="w-full"
                  size="lg"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {isSubmitting ? "Enviando..." : "🟩 Enviar feedback"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

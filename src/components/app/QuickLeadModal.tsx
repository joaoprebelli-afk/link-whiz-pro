import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface QuickLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  corretorId: string;
  corretorName: string;
  corretorSlug?: string;
  /** origem field for the lead */
  origem: string;
  /** auto_action field for the lead */
  autoAction: string;
  /** Optional imovel_id to attach to the lead */
  imovelId?: string | null;
  /** Optional property title for context display */
  propertyTitle?: string | null;
  /** WhatsApp URL to redirect after submission */
  whatsappUrl?: string;
  /** Modal title override */
  title?: string;
  /** Modal description override */
  description?: string;
}

const countries = [
  { code: "+55", name: "Brasil", flag: "🇧🇷" },
  { code: "+1", name: "EUA/Canadá", flag: "🇺🇸" },
  { code: "+351", name: "Portugal", flag: "🇵🇹" },
];

export const QuickLeadModal = ({
  isOpen,
  onClose,
  corretorId,
  corretorName,
  corretorSlug,
  origem,
  autoAction,
  imovelId,
  propertyTitle,
  whatsappUrl,
  title = "Vamos iniciar seu atendimento",
  description,
}: QuickLeadModalProps) => {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [countryCode, setCountryCode] = useState("+55");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = nome.trim().length >= 2 && telefone.replace(/\D/g, "").length >= 8;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);

    try {
      const sanitizedPhone = telefone.replace(/\D/g, "");
      const fullPhone = countryCode + sanitizedPhone;

      const payload = {
        corretor_id: corretorId,
        nome: nome.trim(),
        telefone: fullPhone,
        imovel_id: imovelId || null,
        intent: "CONTACT",
        source: autoAction === "contato_whatsapp" ? "PROFILE_WHATSAPP" : "PROPERTY_PAGE_INTEREST",
        corretor_slug: corretorSlug || null,
        property_slug: null,
        property_title: propertyTitle || null,
        origin: origem,
        interest: autoAction,
        observacoes: null,
        cidade: null,
        bairro: null,
        tipo_imovel: null,
        budget: null,
      };

      console.log("[QUICK_LEAD] submitting", origem, autoAction, imovelId || "no-property");

      const { data, error } = await supabase.functions.invoke("create_public_lead", { body: payload });

      if (error || !data || (data as any).success !== true) {
        if ((data as any)?.error === "leads_limit_reached") {
          toast.error("Limite de leads atingido. Fale diretamente pelo WhatsApp.");
        } else {
          toast.error("Erro ao enviar. Tente novamente.");
        }
        return;
      }

      console.log("[QUICK_LEAD] lead saved", (data as any).lead_id);

      // Reset
      setNome("");
      setTelefone("");
      onClose();

      // Redirect to WhatsApp
      if (whatsappUrl) {
        setTimeout(() => {
          window.location.href = whatsappUrl;
        }, 100);
      } else {
        toast.success(`Perfeito! ${corretorName} vai entrar em contato pelo WhatsApp.`);
      }
    } catch {
      toast.error("Erro ao enviar. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setNome("");
      setTelefone("");
      onClose();
    }
  };

  const defaultDescription = description || `Preencha seus dados para que ${corretorName} entre em contato pelo WhatsApp.`;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="
        fixed z-50 w-full bg-background border shadow-lg
        bottom-0 left-0 right-0 top-auto translate-y-0 translate-x-0
        rounded-t-2xl rounded-b-none
        max-h-[85vh] max-h-[85dvh]
        m-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]
        md:bottom-auto md:left-[50%] md:right-auto md:top-[50%]
        md:translate-x-[-50%] md:translate-y-[-50%]
        md:rounded-lg md:max-w-sm md:m-0 md:p-6
        overflow-y-auto overscroll-contain
        data-[state=open]:animate-in data-[state=closed]:animate-out
        data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0
        data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom
        md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=closed]:slide-out-to-bottom-0
        md:data-[state=open]:slide-in-from-left-1/2 md:data-[state=closed]:slide-out-to-left-1/2
        md:data-[state=open]:slide-in-from-top-[48%] md:data-[state=closed]:slide-out-to-top-[48%]
        md:data-[state=closed]:zoom-out-95 md:data-[state=open]:zoom-in-95
      ">
        {/* Drag handle */}
        <div className="mx-auto w-12 h-1.5 bg-muted-foreground/30 rounded-full mb-3 md:hidden" />

        <DialogHeader className="text-left space-y-1 mb-4">
          <DialogTitle className="text-lg font-semibold">
            {title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {defaultDescription}
          </DialogDescription>
          {propertyTitle && (
            <p className="text-xs text-muted-foreground line-clamp-1 pt-1">
              📍 {propertyTitle}
            </p>
          )}
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Nome completo *</Label>
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Seu nome"
              className="h-12 text-base"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">WhatsApp *</Label>
            <div className="flex gap-2">
              <Select value={countryCode} onValueChange={setCountryCode}>
                <SelectTrigger className="w-[110px] h-12 text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      <span className="flex items-center gap-1.5">
                        <span>{c.flag}</span>
                        <span className="font-mono text-sm">{c.code}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="tel"
                inputMode="tel"
                placeholder="11987654321"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                className="flex-1 font-mono h-12 text-base"
              />
            </div>
          </div>
        </div>

        <div className="pt-4">
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit || isSubmitting}
            className="w-full h-14 text-base font-semibold bg-green-600 hover:bg-green-700 text-white rounded-xl"
          >
            {isSubmitting ? (
              <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Enviando...</>
            ) : whatsappUrl ? (
              "Enviar e abrir WhatsApp"
            ) : (
              "Enviar e receber contato"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

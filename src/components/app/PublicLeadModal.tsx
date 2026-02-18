import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ChevronDown } from "lucide-react";
import { z } from "zod";
import { LeadIntent, LeadSource, PropertyContext, SOURCE_LABELS } from "@/hooks/useLeadModal";

interface PublicLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  corretorId: string;
  corretorName: string;
  corretorSlug?: string;
  imovelId?: string;
  /** Lead intent: CONTACT or WHATSAPP */
  intent?: LeadIntent;
  /** Lead source for tracking */
  source?: LeadSource;
  /** Property context for tracking */
  propertyContext?: PropertyContext | null;
  /** If true, redirects to WhatsApp after successful submission */
  redirectToWhatsApp?: boolean;
  /** WhatsApp URL to redirect to (required when redirectToWhatsApp is true) */
  whatsappUrl?: string;
}

const publicLeadSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100, "Nome muito longo"),
  telefone: z.string().regex(/^\+?[0-9]{10,15}$/, "Telefone inválido"),
  observacoes: z.string().max(1000, "Observações muito longas").optional().or(z.literal("")),
  budget: z.number().min(0, "Orçamento inválido").max(1e9, "Orçamento muito alto").optional().nullable(),
});

const countries = [
  { code: "+55", name: "Brasil", flag: "🇧🇷" },
  { code: "+1", name: "EUA/Canadá", flag: "🇺🇸" },
  { code: "+351", name: "Portugal", flag: "🇵🇹" },
  { code: "+34", name: "Espanha", flag: "🇪🇸" },
  { code: "+44", name: "Reino Unido", flag: "🇬🇧" },
  { code: "+33", name: "França", flag: "🇫🇷" },
  { code: "+49", name: "Alemanha", flag: "🇩🇪" },
  { code: "+39", name: "Itália", flag: "🇮🇹" },
  { code: "+52", name: "México", flag: "🇲🇽" },
  { code: "+54", name: "Argentina", flag: "🇦🇷" },
];

export const PublicLeadModal = ({ 
  isOpen, 
  onClose, 
  corretorId, 
  corretorName, 
  corretorSlug,
  imovelId, 
  intent = 'CONTACT',
  source = 'PROFILE_CONTACT',
  propertyContext,
  redirectToWhatsApp = false, 
  whatsappUrl 
}: PublicLeadModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [countryCode, setCountryCode] = useState("+55");
  const [formData, setFormData] = useState({
    nome: "",
    telefone: "",
    cidade: "",
    bairro: "",
    tipo_imovel: "",
    budget: "",
    observacoes: ""
  });

  const sanitizePhone = (phone: string): string => {
    // Remove all non-numeric characters
    return phone.replace(/\D/g, '');
  };

  const setBudgetQuickValue = (value: string) => {
    setFormData({ ...formData, budget: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const sanitizedPhone = sanitizePhone(formData.telefone);
      
      // Validate phone: 8-18 digits
      if (sanitizedPhone.length < 8 || sanitizedPhone.length > 18) {
        toast.error("Telefone inválido. Digite entre 8 e 18 dígitos.");
        return;
      }

      // Concatenate country code + phone number
      const fullPhone = countryCode + sanitizedPhone;

      // Determine the effective imovel_id (prefer propertyContext if provided)
      const effectiveImovelId = propertyContext?.propertyId || imovelId || null;
      
      // Build origin text with source label
      const sourceLabel = SOURCE_LABELS[source] || source;
      const originText = `Página pública - ${sourceLabel}`;
      
      const payload = {
        corretor_id: corretorId,
        nome: formData.nome.trim(),
        telefone: fullPhone,
        cidade: formData.cidade || null,
        bairro: formData.bairro || null,
        tipo_imovel: formData.tipo_imovel || null,
        budget: formData.budget ? Number(formData.budget) : null,
        observacoes: formData.observacoes?.trim() || null,
        imovel_id: effectiveImovelId,
        // New tracking fields
        intent,
        source,
        corretor_slug: corretorSlug || null,
        property_slug: propertyContext?.propertySlug || null,
        property_title: propertyContext?.propertyTitle || null,
        origin: originText,
      };

      const { data, error } = await supabase.functions.invoke(
        "create_public_lead",
        { body: payload }
      );

      if (error) {
        console.error("create_public_lead error", error);
        toast.error("Erro ao enviar contato. Tente novamente.");
        return;
      }

      // Check if leads limit was reached
      if (data && (data as any).error === 'leads_limit_reached') {
        setError((data as any).message);
        toast.error("Este corretor atingiu o limite de leads. Fale diretamente pelo WhatsApp.");
        return;
      }

      if (!data || (data as any).success !== true) {
        console.error("[LEAD_FLOW] create_public_lead unexpected response", data);
        toast.error("Erro ao enviar contato. Tente novamente.");
        return;
      }

      // Log success
      console.log('[LEAD_FLOW] lead saved', (data as any).lead_id, source, intent, propertyContext?.propertySlug || 'no-property');

      // Reset form data
      setFormData({
        nome: "",
        telefone: "",
        cidade: "",
        bairro: "",
        tipo_imovel: "",
        budget: "",
        observacoes: ""
      });
      setIsAdvancedOpen(false);

      // Redirect to WhatsApp if intent is WHATSAPP or redirectToWhatsApp flag is set
      const shouldRedirectToWhatsApp = intent === 'WHATSAPP' || redirectToWhatsApp;
      if (shouldRedirectToWhatsApp && whatsappUrl) {
        console.log('[LEAD_FLOW] redirecting to WhatsApp after lead saved');
        onClose();
        // Small delay to ensure modal closes before redirect
        setTimeout(() => {
          window.location.href = whatsappUrl;
        }, 100);
      } else {
        const displayName = corretorName || "O corretor";
        toast.success(`Contato enviado com sucesso! ${displayName} entrará em contato com você pelo WhatsApp.`);
        onClose();
      }
    } catch (err) {
      console.error("PublicLeadModal handleSubmit exception", err);
      toast.error("Erro ao enviar contato. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="
        fixed z-50 w-full bg-background border shadow-lg
        
        /* Mobile: Bottom Sheet */
        bottom-0 left-0 right-0 top-auto translate-y-0 translate-x-0
        rounded-t-2xl rounded-b-none
        max-h-[85vh] max-h-[85dvh]
        m-0
        p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]
        
        /* Desktop: Centered Modal */
        md:bottom-auto md:left-[50%] md:right-auto md:top-[50%]
        md:translate-x-[-50%] md:translate-y-[-50%]
        md:rounded-lg md:max-w-md
        md:m-0
        md:p-6
        
        overflow-y-auto overscroll-contain
        
        /* Animations */
        data-[state=open]:animate-in data-[state=closed]:animate-out
        data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0
        data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom
        md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=closed]:slide-out-to-bottom-0
        md:data-[state=open]:slide-in-from-left-1/2 md:data-[state=closed]:slide-out-to-left-1/2
        md:data-[state=open]:slide-in-from-top-[48%] md:data-[state=closed]:slide-out-to-top-[48%]
        md:data-[state=closed]:zoom-out-95 md:data-[state=open]:zoom-in-95
      ">
        {/* Drag handle indicator - mobile only */}
        <div className="mx-auto w-12 h-1.5 bg-muted-foreground/30 rounded-full mb-4 md:hidden" />
        
        <DialogHeader className="text-left space-y-2">
          <DialogTitle className="text-xl font-semibold">
            {redirectToWhatsApp ? "Vamos iniciar seu atendimento" : "Solicitar Contato"}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {redirectToWhatsApp 
              ? "Preencha seus dados para que possamos te atender melhor no WhatsApp."
              : `${corretorName || "O corretor"} entrará em contato com você através do WhatsApp.`
            }
          </DialogDescription>
        </DialogHeader>

        {/* Error message when leads limit reached */}
        {error && (
          <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg mt-4">
            <p className="text-sm text-amber-800 dark:text-amber-200">
              {error}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-5">
          {/* Campos principais - sempre visíveis */}
          <div className="space-y-2">
            <Label htmlFor="nome" className="text-sm font-medium">Nome completo *</Label>
            <Input
              id="nome"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              placeholder="Seu nome completo"
              required
              className="h-12 text-base px-4"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone" className="text-sm font-medium">WhatsApp *</Label>
            <div className="flex gap-2">
              <Select value={countryCode} onValueChange={setCountryCode}>
                <SelectTrigger className="w-[130px] h-12 text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      <span className="flex items-center gap-2">
                        <span>{country.flag}</span>
                        <span className="font-mono">{country.code}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="telefone"
                type="tel"
                inputMode="tel"
                placeholder="11987654321"
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                required
                className="flex-1 font-mono h-12 text-base px-4"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Selecione o país e digite apenas o número
            </p>
          </div>

          {/* Campos avançados - colapsáveis */}
          <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen} className="pt-1">
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-center gap-2 text-muted-foreground hover:text-foreground transition-colors h-10"
              >
                <span className="text-sm">Mais detalhes (opcional)</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isAdvancedOpen ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            
            <CollapsibleContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="cidade" className="text-sm font-medium">Cidade</Label>
                <Input
                  id="cidade"
                  value={formData.cidade}
                  onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                  placeholder="Ex: São Paulo"
                  className="h-12 text-base px-4"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bairro" className="text-sm font-medium">Bairro / Região</Label>
                <Input
                  id="bairro"
                  value={formData.bairro}
                  onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                  placeholder="Ex: Jardins"
                  className="h-12 text-base px-4"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tipo_imovel" className="text-sm font-medium">Tipo de Imóvel</Label>
                <Select
                  value={formData.tipo_imovel}
                  onValueChange={(value) => setFormData({ ...formData, tipo_imovel: value })}
                >
                  <SelectTrigger className="h-12 text-base">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Casa">Casa</SelectItem>
                    <SelectItem value="Apartamento">Apartamento</SelectItem>
                    <SelectItem value="Terreno">Terreno</SelectItem>
                    <SelectItem value="Comercial">Comercial</SelectItem>
                    <SelectItem value="Remanescente">Remanescente</SelectItem>
                    <SelectItem value="Outros">Outros</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="budget" className="text-sm font-medium">Orçamento</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {[
                    { label: "Até 200k", value: "200000" },
                    { label: "200k - 400k", value: "400000" },
                    { label: "400k - 600k", value: "600000" },
                    { label: "600k+", value: "600000" },
                  ].map((option) => (
                    <Button
                      key={option.value}
                      type="button"
                      variant={formData.budget === option.value ? "default" : "outline"}
                      size="sm"
                      className="h-9 text-sm"
                      onClick={() => setBudgetQuickValue(option.value)}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
                <Input
                  id="budget"
                  type="number"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  placeholder="Ou digite um valor"
                  className="h-12 text-base px-4"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="observacoes" className="text-sm font-medium">Observações</Label>
                <Textarea
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                  placeholder="Informações adicionais..."
                  rows={3}
                  className="resize-none text-base px-4 py-3"
                />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Actions - stacked on mobile, side-by-side on desktop */}
          <div className="flex flex-col-reverse gap-3 pt-4 md:flex-row md:gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={handleClose}
              disabled={isSubmitting}
              className="h-11 md:h-10 md:flex-1 text-muted-foreground"
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className="h-14 md:h-10 md:flex-1 bg-green-600 hover:bg-green-700 text-white text-base font-semibold"
            >
              {isSubmitting ? "Enviando..." : "Enviar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default PublicLeadModal;

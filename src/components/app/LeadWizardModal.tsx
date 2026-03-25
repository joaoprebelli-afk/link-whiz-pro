import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Home, Building2, MapPin, BedDouble, Clock, Check, Loader2 } from "lucide-react";
import { SOURCE_LABELS, LeadSource } from "@/hooks/useLeadModal";

interface LeadWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  corretorId: string;
  corretorName: string;
  corretorSlug?: string;
  corretorCity?: string;
  source?: LeadSource;
}

interface WizardData {
  tipo_negocio: string;     // compra | aluguel
  tipo_imovel: string;      // Casa | Apartamento | etc
  faixa_preco: string;      // range
  localizacao: string;      // cidade/bairro
  quartos: string;          // 1 | 2 | 3 | 4+
  prazo: string;            // imediato | 1-3 meses | 3-6 meses | sem pressa
  nome: string;
  telefone: string;
}

const STEPS = [
  { key: 'tipo_negocio', title: 'O que você procura?', icon: Home },
  { key: 'tipo_imovel', title: 'Que tipo de imóvel?', icon: Building2 },
  { key: 'faixa_preco', title: 'Qual sua faixa de preço?', icon: null },
  { key: 'quartos', title: 'Quantos quartos?', icon: BedDouble },
  { key: 'prazo', title: 'Em quanto tempo pretende fechar?', icon: Clock },
  { key: 'contato', title: 'Quase lá! Seus dados de contato', icon: Check },
] as const;

const FAIXAS_COMPRA = [
  { label: "Até R$ 200 mil", value: "0-200000" },
  { label: "R$ 200 mil - R$ 400 mil", value: "200000-400000" },
  { label: "R$ 400 mil - R$ 600 mil", value: "400000-600000" },
  { label: "R$ 600 mil - R$ 1 milhão", value: "600000-1000000" },
  { label: "Acima de R$ 1 milhão", value: "1000000+" },
];

const FAIXAS_ALUGUEL = [
  { label: "Até R$ 1.500", value: "0-1500" },
  { label: "R$ 1.500 - R$ 3.000", value: "1500-3000" },
  { label: "R$ 3.000 - R$ 5.000", value: "3000-5000" },
  { label: "Acima de R$ 5.000", value: "5000+" },
];

const countries = [
  { code: "+55", name: "Brasil", flag: "🇧🇷" },
  { code: "+1", name: "EUA/Canadá", flag: "🇺🇸" },
  { code: "+351", name: "Portugal", flag: "🇵🇹" },
];

export const LeadWizardModal = ({
  isOpen,
  onClose,
  corretorId,
  corretorName,
  corretorSlug,
  corretorCity,
  source = 'PROFILE_CONTACT',
}: LeadWizardModalProps) => {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countryCode, setCountryCode] = useState("+55");
  const [data, setData] = useState<WizardData>({
    tipo_negocio: '',
    tipo_imovel: '',
    faixa_preco: '',
    localizacao: corretorCity || '',
    quartos: '',
    prazo: '',
    nome: '',
    telefone: '',
  });

  const totalSteps = STEPS.length;
  const progress = ((step + 1) / totalSteps) * 100;

  const canProceed = () => {
    switch (step) {
      case 0: return !!data.tipo_negocio;
      case 1: return !!data.tipo_imovel;
      case 2: return !!data.faixa_preco;
      case 3: return !!data.quartos;
      case 4: return !!data.prazo;
      case 5: return data.nome.trim().length >= 2 && data.telefone.replace(/\D/g, '').length >= 8;
      default: return false;
    }
  };

  const handleNext = () => {
    if (step < totalSteps - 1) setStep(step + 1);
    else handleSubmit();
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const selectOption = (key: keyof WizardData, value: string) => {
    setData({ ...data, [key]: value });
    // Auto-advance after selection (except contact step)
    if (step < totalSteps - 1) {
      setTimeout(() => setStep(step + 1), 250);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const sanitizedPhone = data.telefone.replace(/\D/g, '');
      const fullPhone = countryCode + sanitizedPhone;

      // Parse budget from range
      const budgetParts = data.faixa_preco.split('-');
      const budgetValue = budgetParts.length > 1 ? Number(budgetParts[1]) : budgetParts[0]?.endsWith('+') ? Number(budgetParts[0].replace('+', '')) : null;

      const sourceLabel = SOURCE_LABELS[source] || source;
      const observacoes = [
        `Tipo: ${data.tipo_negocio === 'compra' ? 'Compra' : 'Aluguel'}`,
        `Faixa: ${data.faixa_preco}`,
        `Quartos: ${data.quartos}`,
        `Prazo: ${data.prazo}`,
        data.localizacao ? `Localização: ${data.localizacao}` : null,
      ].filter(Boolean).join(' | ');

      const payload = {
        corretor_id: corretorId,
        nome: data.nome.trim(),
        telefone: fullPhone,
        cidade: data.localizacao || null,
        tipo_imovel: data.tipo_imovel || null,
        budget: budgetValue,
        observacoes,
        imovel_id: null,
        intent: 'CONTACT',
        source,
        corretor_slug: corretorSlug || null,
        property_slug: null,
        property_title: null,
        origin: `Página pública - Wizard - ${sourceLabel}`,
        interest: data.tipo_negocio,
      };

      const { data: result, error } = await supabase.functions.invoke("create_public_lead", { body: payload });

      if (error || !result || (result as any).success !== true) {
        if ((result as any)?.error === 'leads_limit_reached') {
          toast.error("Limite de leads atingido. Fale diretamente pelo WhatsApp.");
        } else {
          toast.error("Erro ao enviar. Tente novamente.");
        }
        return;
      }

      toast.success(`Perfeito! ${corretorName} vai entrar em contato pelo WhatsApp.`);
      handleClose();
    } catch {
      toast.error("Erro ao enviar. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setStep(0);
      setData({ tipo_negocio: '', tipo_imovel: '', faixa_preco: '', localizacao: corretorCity || '', quartos: '', prazo: '', nome: '', telefone: '' });
      onClose();
    }
  };

  const OptionButton = ({ label, value, selected, icon, onClick }: { label: string; value: string; selected: boolean; icon?: React.ReactNode; onClick: () => void }) => (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 text-left transition-all active:scale-[0.97] ${
        selected
          ? 'border-primary bg-primary/5 text-foreground shadow-sm'
          : 'border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted/50'
      }`}
    >
      {icon && <span className="text-lg flex-shrink-0">{icon}</span>}
      <span className="text-sm font-medium">{label}</span>
      {selected && <Check className="w-4 h-4 text-primary ml-auto" />}
    </button>
  );

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-3">
            <OptionButton label="Quero comprar" value="compra" selected={data.tipo_negocio === 'compra'} icon="🏠" onClick={() => selectOption('tipo_negocio', 'compra')} />
            <OptionButton label="Quero alugar" value="aluguel" selected={data.tipo_negocio === 'aluguel'} icon="🔑" onClick={() => selectOption('tipo_negocio', 'aluguel')} />
          </div>
        );

      case 1:
        return (
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Apartamento', value: 'Apartamento', icon: '🏢' },
              { label: 'Casa', value: 'Casa', icon: '🏡' },
              { label: 'Terreno', value: 'Terreno', icon: '🏗️' },
              { label: 'Comercial', value: 'Comercial', icon: '🏪' },
            ].map(opt => (
              <OptionButton key={opt.value} {...opt} selected={data.tipo_imovel === opt.value} onClick={() => selectOption('tipo_imovel', opt.value)} />
            ))}
          </div>
        );

      case 2: {
        const faixas = data.tipo_negocio === 'aluguel' ? FAIXAS_ALUGUEL : FAIXAS_COMPRA;
        return (
          <div className="space-y-3">
            {faixas.map(opt => (
              <OptionButton key={opt.value} label={opt.label} value={opt.value} selected={data.faixa_preco === opt.value} icon="💰" onClick={() => selectOption('faixa_preco', opt.value)} />
            ))}
          </div>
        );
      }

      case 3:
        return (
          <div className="grid grid-cols-2 gap-3">
            {['1', '2', '3', '4+'].map(q => (
              <OptionButton key={q} label={`${q} ${q === '1' ? 'quarto' : 'quartos'}`} value={q} selected={data.quartos === q} icon="🛏️" onClick={() => selectOption('quartos', q)} />
            ))}
          </div>
        );

      case 4:
        return (
          <div className="space-y-3">
            {[
              { label: 'Imediato', value: 'imediato', icon: '⚡' },
              { label: '1 a 3 meses', value: '1-3 meses', icon: '📅' },
              { label: '3 a 6 meses', value: '3-6 meses', icon: '🗓️' },
              { label: 'Sem pressa', value: 'sem pressa', icon: '🧘' },
            ].map(opt => (
              <OptionButton key={opt.value} {...opt} selected={data.prazo === opt.value} onClick={() => selectOption('prazo', opt.value)} />
            ))}
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Nome completo *</Label>
              <Input
                value={data.nome}
                onChange={e => setData({ ...data, nome: e.target.value })}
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
                    {countries.map(c => (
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
                  value={data.telefone}
                  onChange={e => setData({ ...data, telefone: e.target.value })}
                  className="flex-1 font-mono h-12 text-base"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Cidade / Bairro</Label>
              <Input
                value={data.localizacao}
                onChange={e => setData({ ...data, localizacao: e.target.value })}
                placeholder="Ex: Jardins, São Paulo"
                className="h-12 text-base"
              />
            </div>
          </div>
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="
        fixed z-50 w-full bg-background border shadow-lg
        bottom-0 left-0 right-0 top-auto translate-y-0 translate-x-0
        rounded-t-2xl rounded-b-none
        max-h-[90vh] max-h-[90dvh]
        m-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]
        md:bottom-auto md:left-[50%] md:right-auto md:top-[50%]
        md:translate-x-[-50%] md:translate-y-[-50%]
        md:rounded-lg md:max-w-md md:m-0 md:p-6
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

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-muted rounded-full mb-4 overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Step counter */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground font-medium">
            Passo {step + 1} de {totalSteps}
          </span>
          {step > 0 && (
            <button onClick={handleBack} className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
              <ArrowLeft className="w-3 h-3" /> Voltar
            </button>
          )}
        </div>

        <DialogHeader className="text-left space-y-1 mb-4">
          <DialogTitle className="text-lg font-semibold">
            {STEPS[step].title}
          </DialogTitle>
          {step === 5 && (
            <DialogDescription className="text-sm text-muted-foreground">
              {corretorName} vai entrar em contato pelo WhatsApp
            </DialogDescription>
          )}
        </DialogHeader>

        {/* Step content */}
        <div className="min-h-[180px]">
          {renderStep()}
        </div>

        {/* Navigation */}
        {step === 5 && (
          <div className="pt-4">
            <Button
              onClick={handleSubmit}
              disabled={!canProceed() || isSubmitting}
              className="w-full h-14 text-base font-semibold bg-green-600 hover:bg-green-700 text-white rounded-xl"
            >
              {isSubmitting ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Enviando...</>
              ) : (
                'Enviar e receber contato'
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

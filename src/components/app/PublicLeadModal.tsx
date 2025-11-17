import { useState } from "react";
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

interface PublicLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  corretorId: string;
  corretorName: string;
}

const publicLeadSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100, "Nome muito longo"),
  telefone: z.string().regex(/^\+?[0-9]{10,15}$/, "Telefone inválido"),
  observacoes: z.string().max(1000, "Observações muito longas").optional().or(z.literal("")),
  budget: z.number().min(0, "Orçamento inválido").max(1e9, "Orçamento muito alto").optional().nullable(),
});

export const PublicLeadModal = ({ isOpen, onClose, corretorId, corretorName }: PublicLeadModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [formData, setFormData] = useState({
    nome: "",
    telefone: "",
    countryCode: "+55",
    cidade: "",
    bairro: "",
    tipo_imovel: "",
    budget: "",
    observacoes: ""
  });

  const normalizePhone = (phone: string, countryCode: string): string => {
    const cleaned = phone.replace(/\D/g, '');
    const codeWithoutPlus = countryCode.replace('+', '');
    return `+${codeWithoutPlus}${cleaned}`;
  };

  const setBudgetQuickValue = (value: string) => {
    setFormData({ ...formData, budget: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const normalizedPhone = normalizePhone(formData.telefone, formData.countryCode);

      const payload = {
        corretor_id: corretorId,
        nome: formData.nome.trim(),
        telefone: normalizedPhone,
        cidade: formData.cidade || null,
        bairro: formData.bairro || null,
        tipo_imovel: formData.tipo_imovel || null,
        budget: formData.budget ? Number(formData.budget) : null,
        observacoes: formData.observacoes?.trim() || null,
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

      if (!data || (data as any).success !== true) {
        console.error("create_public_lead unexpected response", data);
        toast.error("Erro ao enviar contato. Tente novamente.");
        return;
      }

      toast.success("Contato enviado com sucesso!");
      onClose();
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
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Solicitar Contato</DialogTitle>
          <DialogDescription>
            Preencha seus dados e {corretorName} entrará em contato com você em breve.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 mt-4">
          {/* Campos principais - sempre visíveis */}
          <div className="space-y-1.5">
            <Label htmlFor="nome" className="text-sm">Nome completo *</Label>
            <Input
              id="nome"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              placeholder="Seu nome completo"
              required
              className="h-10"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="telefone" className="text-sm">Telefone *</Label>
            <div className="flex gap-2">
              <Select
                value={formData.countryCode}
                onValueChange={(value) => setFormData({ ...formData, countryCode: value })}
              >
                <SelectTrigger className="w-[100px] h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="+55">🇧🇷 +55</SelectItem>
                  <SelectItem value="+1">🇺🇸 +1</SelectItem>
                  <SelectItem value="+351">🇵🇹 +351</SelectItem>
                </SelectContent>
              </Select>
              <Input
                id="telefone"
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                placeholder="(00) 00000-0000"
                required
                className="flex-1 h-10"
              />
            </div>
          </div>

          {/* Campos avançados - colapsáveis */}
          <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen} className="pt-2">
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <span className="text-sm">Mais detalhes (opcional)</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isAdvancedOpen ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            
            <CollapsibleContent className="space-y-3 pt-3">
              <div className="space-y-1.5">
                <Label htmlFor="cidade" className="text-sm">Cidade</Label>
                <Input
                  id="cidade"
                  value={formData.cidade}
                  onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                  placeholder="Ex: São Paulo"
                  className="h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bairro" className="text-sm">Bairro / Região</Label>
                <Input
                  id="bairro"
                  value={formData.bairro}
                  onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                  placeholder="Ex: Jardins"
                  className="h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tipo_imovel" className="text-sm">Tipo de Imóvel</Label>
                <Select
                  value={formData.tipo_imovel}
                  onValueChange={(value) => setFormData({ ...formData, tipo_imovel: value })}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Casa">Casa</SelectItem>
                    <SelectItem value="Apartamento">Apartamento</SelectItem>
                    <SelectItem value="Terreno">Terreno</SelectItem>
                    <SelectItem value="Comercial">Comercial</SelectItem>
                    <SelectItem value="Outros">Outros</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="budget" className="text-sm">Orçamento</Label>
                <div className="flex flex-wrap gap-1.5 mb-2">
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
                      className="h-8 text-xs"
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
                  className="h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="observacoes" className="text-sm">Observações</Label>
                <Textarea
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                  placeholder="Informações adicionais..."
                  rows={3}
                  className="resize-none"
                />
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 h-10"
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className="flex-1 h-10 bg-green-600 hover:bg-green-700 text-white"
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

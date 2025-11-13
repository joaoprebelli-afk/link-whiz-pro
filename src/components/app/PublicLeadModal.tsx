import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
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
  const [formData, setFormData] = useState({
    nome: "",
    telefone: "",
    countryCode: "+55",
    cidade_bairro: "",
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
    
    const normalizedPhone = normalizePhone(formData.telefone, formData.countryCode);
    
    // Validation
    try {
      publicLeadSchema.parse({
        nome: formData.nome.trim(),
        telefone: normalizedPhone,
        observacoes: formData.observacoes?.trim() || "",
        budget: formData.budget ? parseFloat(formData.budget) : null,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.issues[0].message);
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // Build observacoes with optional fields
      let observacoesCompletas = formData.observacoes || "";
      if (formData.cidade_bairro) {
        observacoesCompletas = `Cidade/Bairro: ${formData.cidade_bairro}\n${observacoesCompletas}`;
      }
      if (formData.tipo_imovel) {
        observacoesCompletas = `Tipo de imóvel: ${formData.tipo_imovel}\n${observacoesCompletas}`;
      }

      const { error } = await supabase
        .from('leads')
        .insert({
          corretor_id: corretorId,
          nome: formData.nome.trim(),
          telefone: normalizedPhone,
          origem: 'public_profile',
          status: 'Novo',
          observacoes: observacoesCompletas.trim() || null,
          budget: formData.budget ? parseFloat(formData.budget) : null,
          mensagem_inicial: `Contato via perfil público - ${corretorName}`
        });

      if (error) throw error;
      
      toast.success("✅ Seu contato foi enviado! O corretor retornará em breve.");
      
      // Reset form
      setFormData({
        nome: "",
        telefone: "",
        countryCode: "+55",
        cidade_bairro: "",
        tipo_imovel: "",
        budget: "",
        observacoes: ""
      });
      
      onClose();
    } catch (error: any) {
      console.error('Error creating lead:', error);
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
          <DialogTitle>Quero ser contactado</DialogTitle>
          <DialogDescription>
            Preencha seus dados e {corretorName} entrará em contato com você em breve.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nome completo */}
          <div>
            <Label htmlFor="nome">Nome completo *</Label>
            <Input
              id="nome"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              placeholder="Seu nome completo"
              required
              maxLength={100}
            />
          </div>

          {/* Telefone */}
          <div>
            <Label htmlFor="telefone">Telefone *</Label>
            <div className="flex gap-2">
              <Select
                value={formData.countryCode}
                onValueChange={(value) => setFormData({ ...formData, countryCode: value })}
              >
                <SelectTrigger className="w-24">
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
                type="tel"
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                placeholder="(11) 98765-4321"
                required
                className="flex-1"
              />
            </div>
          </div>

          {/* Cidade / Bairro */}
          <div>
            <Label htmlFor="cidade_bairro">Cidade / Bairro</Label>
            <Input
              id="cidade_bairro"
              value={formData.cidade_bairro}
              onChange={(e) => setFormData({ ...formData, cidade_bairro: e.target.value })}
              placeholder="Ex: São Paulo - Vila Mariana"
            />
          </div>

          {/* Tipo de imóvel */}
          <div>
            <Label htmlFor="tipo_imovel">Tipo de imóvel</Label>
            <Select
              value={formData.tipo_imovel}
              onValueChange={(value) => setFormData({ ...formData, tipo_imovel: value })}
            >
              <SelectTrigger id="tipo_imovel">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Apartamento">Apartamento</SelectItem>
                <SelectItem value="Casa">Casa</SelectItem>
                <SelectItem value="Cobertura">Cobertura</SelectItem>
                <SelectItem value="Sobrado">Sobrado</SelectItem>
                <SelectItem value="Terreno">Terreno</SelectItem>
                <SelectItem value="Comercial">Comercial</SelectItem>
                <SelectItem value="Rural">Rural</SelectItem>
                <SelectItem value="Outro">Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Orçamento */}
          <div>
            <Label htmlFor="budget">Orçamento</Label>
            <div className="space-y-2">
              <div className="flex gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBudgetQuickValue("250000")}
                  className="text-xs"
                >
                  R$ 250k
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBudgetQuickValue("500000")}
                  className="text-xs"
                >
                  R$ 500k
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBudgetQuickValue("1000000")}
                  className="text-xs"
                >
                  R$ 1M
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBudgetQuickValue("2000000")}
                  className="text-xs"
                >
                  R$ 2M+
                </Button>
              </div>
              <Input
                id="budget"
                type="number"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                placeholder="Ou digite o valor"
                min="0"
                step="1000"
              />
            </div>
          </div>

          {/* Observações */}
          <div>
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes}
              onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              placeholder="Conte mais sobre o que você procura..."
              rows={3}
              maxLength={1000}
            />
          </div>

          {/* Submit buttons */}
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                "Enviar"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

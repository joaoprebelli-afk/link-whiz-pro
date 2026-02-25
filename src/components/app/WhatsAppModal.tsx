import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageCircle, Loader2, Sparkles, Bookmark, Trash2, Copy } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  phoneNumber: string;
  leadName: string;
  lead?: any;
  imovel?: any;
  corretor?: any;
}

type MessageTone = 'formal' | 'casual' | 'objective';

interface SavedTemplate {
  id: string;
  name: string;
  text: string;
  createdAt: number;
}

const TEMPLATES_KEY = 'imobizap_whatsapp_templates';
const MAX_TEMPLATES = 10;

const loadTemplates = (): SavedTemplate[] => {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

const saveTemplates = (templates: SavedTemplate[]) => {
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
};

export const WhatsAppModal = ({ 
  isOpen, 
  onClose, 
  phoneNumber, 
  leadName,
  lead,
  imovel,
  corretor
}: WhatsAppModalProps) => {
  const defaultMessage = `Olá ${leadName}, tudo bem? Estou entrando em contato sobre seu interesse em nossos imóveis.`;
  const [message, setMessage] = useState(defaultMessage);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedTone, setSelectedTone] = useState<MessageTone | null>(null);
  const [variacoes, setVariacoes] = useState<string[]>([]);
  const [selectedVariacao, setSelectedVariacao] = useState(0);
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTemplates(loadTemplates());
      if (lead && corretor) {
        generateSmartMessage();
      }
    }
    if (!isOpen) {
      setVariacoes([]);
      setSelectedVariacao(0);
      setShowTemplates(false);
    }
  }, [isOpen, lead, corretor, imovel]);

  const hasImovel = !!imovel;
  const tabLabels = hasImovel
    ? ["🏠 Imóvel", "🤝 Atendimento", "⚡ Urgência"]
    : ["📋 Preferências", "⏰ Prazo", "💡 Consultivo"];

  const generateSmartMessage = async (tone?: MessageTone) => {
    if (!lead || !corretor) return;
    
    setIsGenerating(true);
    setSelectedTone(tone || null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error("Você precisa estar logado para usar a IA.");
        setIsGenerating(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke('gerar-mensagem-lead', {
        body: { lead, imovel, corretor, tone }
      });

      if (error) throw error;

      if (data?.variacoes && data.variacoes.length > 1) {
        setVariacoes(data.variacoes);
        setSelectedVariacao(0);
        setMessage(data.variacoes[0]);
        toast.success("✨ Variações geradas com IA");
      } else if (data?.mensagem) {
        setMessage(data.mensagem);
        setVariacoes([]);
        toast.success("✨ Mensagem gerada com IA");
      }
    } catch (error: any) {
      console.error("Erro ao gerar mensagem:", error);
      if (error.message?.includes("429")) {
        toast.error("Limite de requisições atingido. Tente novamente em instantes.");
      } else if (error.message?.includes("402")) {
        toast.error("Créditos insuficientes. Adicione créditos na sua workspace.");
      } else {
        toast.error("Erro ao gerar mensagem. Usando mensagem padrão.");
      }
      setMessage(defaultMessage);
      setVariacoes([]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectVariacao = (index: number) => {
    setSelectedVariacao(index);
    setMessage(variacoes[index]);
  };

  const handleSaveTemplate = (text: string) => {
    const current = loadTemplates();
    if (current.length >= MAX_TEMPLATES) {
      toast.error(`Limite de ${MAX_TEMPLATES} templates atingido. Exclua um para salvar outro.`);
      return;
    }
    const newTemplate: SavedTemplate = {
      id: crypto.randomUUID(),
      name: `Template ${current.length + 1}`,
      text,
      createdAt: Date.now(),
    };
    const updated = [...current, newTemplate];
    saveTemplates(updated);
    setTemplates(updated);
    toast.success("Template salvo!");
  };

  const handleDeleteTemplate = (id: string) => {
    const updated = templates.filter(t => t.id !== id);
    saveTemplates(updated);
    setTemplates(updated);
    toast.success("Template excluído");
  };

  const handleUseTemplate = (text: string) => {
    setMessage(text);
    setShowTemplates(false);
    toast.success("Template aplicado!");
  };

  const handleSendWhatsApp = async () => {
    if (lead?.id) {
      try {
        await supabase
          .from('leads')
          .update({ last_contacted_at: new Date().toISOString() })
          .eq('id', lead.id);
      } catch (error) {
        console.error('Error updating last_contacted_at:', error);
      }
    }
    
    const sanitized = phoneNumber.replace(/[^0-9+]/g, "");
    const normalized = sanitized.replace(/^\+/, "");
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${normalized}&text=${encodedMessage}`;
    
    window.open(whatsappUrl, "_blank");
    toast.success("✅ Abrindo WhatsApp...");
    onClose();
  };

  const characterCount = message.length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            Enviar mensagem no WhatsApp
          </DialogTitle>
          <DialogDescription>
            Personalize a mensagem antes de enviar para {leadName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Quick Templates */}
          {lead && corretor && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Tom da mensagem</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={selectedTone === 'formal' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => generateSmartMessage('formal')}
                  disabled={isGenerating}
                  className="flex-1 text-xs"
                >
                  Formal
                </Button>
                <Button
                  type="button"
                  variant={selectedTone === 'casual' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => generateSmartMessage('casual')}
                  disabled={isGenerating}
                  className="flex-1 text-xs"
                >
                  Casual
                </Button>
                <Button
                  type="button"
                  variant={selectedTone === 'objective' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => generateSmartMessage('objective')}
                  disabled={isGenerating}
                  className="flex-1 text-xs"
                >
                  Objetivo
                </Button>
              </div>
            </div>
          )}

          {/* Variations tabs */}
          {variacoes.length > 1 && !isGenerating && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Variações geradas</Label>
              <Tabs value={String(selectedVariacao)} onValueChange={(v) => handleSelectVariacao(Number(v))}>
                <TabsList className="w-full">
                  {variacoes.map((_, i) => (
                    <TabsTrigger key={i} value={String(i)} className="flex-1 text-xs">
                      {tabLabels[i] || `Variação ${i + 1}`}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="whatsapp-message">Mensagem</Label>
              <div className="flex gap-1">
                {/* Save as template button */}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSaveTemplate(message)}
                  disabled={isGenerating || !message.trim()}
                  className="h-8 text-xs"
                  title="Salvar como template"
                >
                  <Bookmark className="w-3 h-3 mr-1" />
                  Salvar
                </Button>
                {/* My templates toggle */}
                <Button
                  type="button"
                  variant={showTemplates ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setShowTemplates(!showTemplates)}
                  className="h-8 text-xs"
                >
                  📋 Templates {templates.length > 0 && `(${templates.length})`}
                </Button>
                {lead && corretor && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => generateSmartMessage()}
                    disabled={isGenerating}
                    className="h-8 text-xs"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        Gerando...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 mr-1" />
                        Regenerar
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>

            {/* Saved Templates Section */}
            {showTemplates && (
              <div className="mb-3 border rounded-lg p-3 bg-muted/30 space-y-2 max-h-40 overflow-y-auto">
                <p className="text-xs font-medium text-muted-foreground">Meus Templates</p>
                {templates.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    Nenhum template salvo. Gere uma mensagem com IA e salve como template.
                  </p>
                ) : (
                  templates.map((tpl) => (
                    <div key={tpl.id} className="flex items-center gap-2 p-2 bg-background rounded border text-xs">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{tpl.name}</p>
                        <p className="text-muted-foreground truncate">{tpl.text.slice(0, 50)}...</p>
                      </div>
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => handleUseTemplate(tpl.text)}>
                        Usar
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive" onClick={() => handleDeleteTemplate(tpl.id)}>
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
            
            {isGenerating ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            ) : (
              <Textarea
                id="whatsapp-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
                className="mt-1"
                placeholder="Digite sua mensagem..."
              />
            )}
            
            <div className="flex justify-between items-center mt-1">
              {lead && corretor && (
                <p className="text-xs text-muted-foreground">
                  💡 Edite a mensagem se necessário
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {characterCount} caracteres
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleSendWhatsApp}
              className="flex-1 bg-[#25D366] hover:bg-[#20BA5A] text-white"
              disabled={isGenerating}
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Enviar pelo WhatsApp
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
              disabled={isGenerating}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

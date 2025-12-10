import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Loader2, Pencil, Trash2, Phone, MapPin, MessageCircle, FileText, DollarSign, AlertTriangle, Info } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { format, isPast, isToday } from "date-fns";
import { ptBR } from "date-fns/locale";
import { z } from "zod";
import { LeadNotesModal } from "./LeadNotesModal";
import { WhatsAppModal } from "./WhatsAppModal";
import { LeadsListSkeleton } from "./LoadingSkeletons";
import { LeadsEmptyState } from "./EmptyStates";
import { getLeadsLimitStatus, PLAN_AUTONOMO } from "@/lib/planLimits";

// Zod validation schema
const leadSchema = z.object({
  nome: z.string().min(2, "Nome deve ter no mínimo 2 caracteres").max(100, "Nome muito longo"),
  telefone: z.string().regex(/^\+?[0-9]{10,15}$/, "Telefone inválido"),
  observacoes: z.string().max(1000, "Observações muito longas").optional().or(z.literal("")),
  budget: z.number().min(0, "Orçamento inválido").max(1e9, "Orçamento muito alto").optional().nullable(),
  status: z.enum(["Novo", "Prospect", "Em contato", "Agendado", "Vendido", "Perdido", "Curioso"]),
  imovel_id: z.string().uuid().optional().nullable(),
});

interface Lead {
  id: string;
  nome: string;
  telefone: string;
  origem: string | null;
  status: string;
  observacoes: string | null;
  budget: number | null;
  valor_entrada: number | null;
  financiamento_aprovado: boolean;
  created_at: string;
  cidade: string | null;
  bairro: string | null;
  tipo_imovel: string | null;
  imovel_id: string | null;
}

interface LeadsManagerTabProps {
  userId: string;
  profileSlug?: string;
}

// Cores oficiais por status (HEX)
const STATUS_COLORS_HEX: Record<string, string> = {
  'Novo': '#22c55e',      // verde
  'Prospect': '#3b82f6',  // azul
  'Em contato': '#3b82f6', // azul
  'Agendado': '#eab308',  // amarelo
  'Vendido': '#10b981',   // esmeralda
  'Perdido': '#ef4444',   // vermelho
  'Curioso': '#f97316',   // laranja
};

// Classes para tags de status (pills)
const statusColors: Record<string, string> = {
  'Novo': 'bg-green-500/15 text-green-600 dark:text-green-400 border-green-500/30',
  'Prospect': 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
  'Em contato': 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
  'Agendado': 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30',
  'Vendido': 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  'Perdido': 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30',
  'Curioso': 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30'
};

// Helper para cor da barra lateral
const getStatusBarColor = (status: string): string => {
  return STATUS_COLORS_HEX[status] || '#6b7280';
};

const STATUS_ORDER = ['Novo', 'Prospect', 'Em contato', 'Agendado', 'Vendido', 'Perdido', 'Curioso'];

export const LeadsManagerTab = ({ userId, profileSlug }: LeadsManagerTabProps) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filteredLeads, setFilteredLeads] = useState<Lead[]>([]);
  const [imoveis, setImoveis] = useState<any[]>([]); // Initialize with empty array
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedImovel, setSelectedImovel] = useState<any | null>(null);
  const [corretor, setCorretor] = useState<any | null>(null);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [notesLead, setNotesLead] = useState<Lead | null>(null);
  const [formData, setFormData] = useState({
    nome: "",
    telefone: "",
    countryCode: "+55",
    origem: undefined as string | undefined,
    status: "Novo",
    observacoes: "",
    budget: "",
    valor_entrada: "",
    financiamento_aprovado: false,
    next_follow_up: "",
    cidade: "",
    bairro: "",
    tipo_imovel: undefined as string | undefined,
    imovel_id: undefined as string | undefined,
  });

  useEffect(() => {
    fetchLeads();
    fetchImoveis();
    fetchCorretor();
  }, [userId]);

  useEffect(() => {
    if (statusFilter === 'all') {
      setFilteredLeads(leads);
    } else {
      setFilteredLeads(leads.filter(lead => lead.status === statusFilter));
    }
  }, [statusFilter, leads]);

  const fetchLeads = async () => {
    try {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('corretor_id', userId)
      .order('created_at', { ascending: false });

      if (error) throw error;
      setLeads((data as unknown as Lead[]) || []);
      setFilteredLeads((data as unknown as Lead[]) || []);
    } catch (error: any) {
      toast.error("Erro ao carregar leads");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchImoveis = async () => {
    try {
      const { data, error } = await supabase
        .from('imoveis')
        .select('id, titulo, tipo, preco, cidade, bairro, ativo, quartos, metragem')
        .eq('corretor_id', userId)
        .eq('ativo', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setImoveis(data || []);
    } catch (error: any) {
      console.error("Erro ao carregar imóveis:", error);
      setImoveis([]);
    }
  };

  const fetchCorretor = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setCorretor(data || null);
    } catch (error: any) {
      console.error("Erro ao carregar perfil:", error);
      setCorretor(null);
    }
  };

  const formatCurrency = (value: number | null): string => {
    if (!value) return "—";
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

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

    // Zod validation
    const normalizedPhone = normalizePhone(formData.telefone, formData.countryCode);
    
    try {
      leadSchema.parse({
        nome: formData.nome.trim(),
        telefone: normalizedPhone,
        observacoes: formData.observacoes?.trim() || "",
        budget: formData.budget ? parseFloat(formData.budget) : null,
        status: formData.status as any
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.issues[0].message);
        return;
      }
    }

    try {
      if (editingLead) {
        const statusChanged = editingLead.status !== formData.status;
        
        const { error } = await supabase
          .from('leads')
          .update({
            nome: formData.nome,
            telefone: normalizedPhone,
            origem: formData.origem || null,
            status: formData.status,
            observacoes: formData.observacoes || null,
            budget: formData.budget ? parseFloat(formData.budget) : null,
            valor_entrada: formData.valor_entrada ? parseFloat(formData.valor_entrada) : null,
            financiamento_aprovado: formData.financiamento_aprovado,
            next_follow_up: formData.next_follow_up || null,
            cidade: formData.cidade || null,
            bairro: formData.bairro || null,
            tipo_imovel: formData.tipo_imovel || null,
            imovel_id: formData.imovel_id || null,
          })
          .eq('id', editingLead.id);

        if (error) throw error;
        
        if (statusChanged) {
          toast.success("✅ Status atualizado com sucesso!");
        } else {
          toast.success("Lead atualizado!");
        }
      } else {
        // Check leads limit before creating
        const leadsStatus = getLeadsLimitStatus(leads.length);
        if (leadsStatus.isAtLimit) {
          toast.error(`Você atingiu o limite de ${PLAN_AUTONOMO.limits.leads} leads do Plano Corretor Autônomo. Em breve o plano Profissional estará disponível.`);
          return;
        }

        const { error } = await supabase
          .from('leads')
          .insert({
            corretor_id: userId,
            nome: formData.nome,
            telefone: normalizedPhone,
            origem: formData.origem || null,
            status: formData.status,
            observacoes: formData.observacoes || null,
            budget: formData.budget ? parseFloat(formData.budget) : null,
            valor_entrada: formData.valor_entrada ? parseFloat(formData.valor_entrada) : null,
            financiamento_aprovado: formData.financiamento_aprovado,
            next_follow_up: formData.next_follow_up || null,
            cidade: formData.cidade || null,
            bairro: formData.bairro || null,
            tipo_imovel: formData.tipo_imovel || null,
            imovel_id: formData.imovel_id || null,
          });

        if (error) throw error;
        toast.success("Lead criado!");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchLeads();
    } catch (error: any) {
      toast.error(editingLead ? "Erro ao atualizar lead" : "Erro ao criar lead");
      console.error(error);
    }
  };

  const handleEdit = (lead: Lead) => {
    setEditingLead(lead);
    // Extract country code from phone
    const phoneMatch = lead.telefone.match(/^\+(\d{1,3})(.+)$/);
    const countryCode = phoneMatch ? `+${phoneMatch[1]}` : "+55";
    const phoneWithoutCode = phoneMatch ? phoneMatch[2] : lead.telefone;
    
    // Sanitize values from DB
    const safeOrigem = lead.origem && lead.origem.trim() !== "" ? lead.origem : undefined;
    const safeImovelId = lead.imovel_id && lead.imovel_id.trim() !== "" ? lead.imovel_id : undefined;
    const safeTipoImovel = lead.tipo_imovel && lead.tipo_imovel.trim() !== "" ? lead.tipo_imovel : undefined;
    
    setFormData({
      nome: lead.nome,
      telefone: phoneWithoutCode,
      countryCode: countryCode,
      origem: safeOrigem,
      status: lead.status,
      observacoes: lead.observacoes || "",
      budget: lead.budget?.toString() || "",
      valor_entrada: lead.valor_entrada?.toString() || "",
      financiamento_aprovado: lead.financiamento_aprovado,
      next_follow_up: (lead as any).next_follow_up ? new Date((lead as any).next_follow_up).toISOString().slice(0, 16) : "",
      cidade: lead.cidade || "",
      bairro: lead.bairro || "",
      tipo_imovel: safeTipoImovel,
      imovel_id: safeImovelId,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (leadId: string) => {
    if (!confirm("Tem certeza que deseja excluir este lead?")) return;

    try {
      const { error } = await supabase
        .from('leads')
        .delete()
        .eq('id', leadId);

      if (error) throw error;
      toast.success("Lead excluído!");
      fetchLeads();
    } catch (error: any) {
      toast.error("Erro ao excluir lead");
      console.error(error);
    }
  };

  const resetForm = () => {
    setFormData({
      nome: "",
      telefone: "",
      countryCode: "+55",
      origem: undefined,
      status: "Novo",
      observacoes: "",
      budget: "",
      valor_entrada: "",
      financiamento_aprovado: false,
      next_follow_up: "",
      cidade: "",
      bairro: "",
      tipo_imovel: undefined,
      imovel_id: undefined,
    });
    setEditingLead(null);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  const handleCallLead = (phone: string) => {
    window.location.href = `tel:${phone}`;
  };

  const handleOpenWhatsApp = async (lead: Lead) => {
    setSelectedLead(lead);
    
    // Buscar imóvel relacionado se existir
    let imovel = null;
    if (lead.imovel_id) {
      const imovelEncontrado = imoveis.find(i => i.id === lead.imovel_id);
      if (imovelEncontrado) {
        imovel = imovelEncontrado;
      }
    }
    setSelectedImovel(imovel);
    setWhatsappModalOpen(true);
  };

  const getLeadCounts = () => {
    const counts: Record<string, number> = {};
    STATUS_ORDER.forEach(status => {
      counts[status] = leads.filter(lead => lead.status === status).length;
    });
    return counts;
  };

  const leadCounts = getLeadCounts();
  const isLeadInactive = (status: string) => status === 'Vendido' || status === 'Perdido';
  
  const getFollowUpBadge = (date: string | null) => {
    if (!date) {
      return <Badge variant="outline" className="bg-gray-500/10 text-gray-700 border-gray-500/20 text-xs">⚪️ Sem próximo contato definido</Badge>;
    }
    const followUpDate = new Date(date);
    if (isPast(followUpDate) && !isToday(followUpDate)) {
      return <Badge variant="destructive" className="text-xs">🔴 Atrasado</Badge>;
    }
    if (isToday(followUpDate)) {
      return <Badge variant="outline" className="bg-yellow-500/10 text-yellow-700 border-yellow-500/20 text-xs">🟡 Hoje</Badge>;
    }
    return <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/20 text-xs">🟢 Enviar próxima mensagem em</Badge>;
  };

  const handleViewProfile = () => {
    if (profileSlug) {
      window.open(`https://imobizap.app/${profileSlug}`, '_blank');
    }
  };

  if (loading || !corretor) {
    return (
      <div className="space-y-4">
        {/* Summary skeleton */}
        <div className="bg-card rounded-xl p-4 border shadow-sm">
          <div className="h-4 w-32 bg-muted animate-pulse rounded mb-4" />
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="flex flex-col items-center p-2 rounded-lg border">
                <div className="h-8 w-8 bg-muted animate-pulse rounded mb-1" />
                <div className="h-3 w-12 bg-muted animate-pulse rounded" />
              </div>
            ))}
          </div>
        </div>
        <LeadsListSkeleton />
      </div>
    );
  }

  // Get leads limit status
  const leadsLimitStatus = getLeadsLimitStatus(leads.length);

  return (
    <div className="space-y-4" data-leads-section>
      <LeadNotesModal
        isOpen={notesModalOpen}
        onClose={() => setNotesModalOpen(false)}
        leadName={notesLead?.nome || ""}
        notes={notesLead?.observacoes || null}
      />

      {/* Leads Limit Banner */}
      {leadsLimitStatus.isAtLimit && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-800 dark:text-red-200">
              Você atingiu o limite de {PLAN_AUTONOMO.limits.leads} leads do Plano Corretor Autônomo.
            </p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
              Em breve o plano Profissional estará disponível com mais recursos.
            </p>
          </div>
        </div>
      )}

      {leadsLimitStatus.isNearLimit && !leadsLimitStatus.isAtLimit && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
              Você já atingiu mais de 80% do seu limite de leads no Plano Corretor Autônomo.
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
              {leads.length} de {PLAN_AUTONOMO.limits.leads} leads utilizados ({leadsLimitStatus.remaining} restantes)
            </p>
          </div>
        </div>
      )}

      {/* Info banner - only show when not near or at limit */}
      {!leadsLimitStatus.isNearLimit && !leadsLimitStatus.isAtLimit && (
        <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 border border-border rounded-lg">
          <Info className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <p className="text-xs text-muted-foreground">
            Seu plano permite até {PLAN_AUTONOMO.limits.leads} leads cadastrados (públicos + manuais). Você tem {leads.length} leads.
          </p>
        </div>
      )}
      
      {/* Lead Counts - Resumo melhorado para mobile */}
      <div className="bg-card rounded-xl p-3 sm:p-4 border shadow-sm overflow-hidden">
        <h3 className="text-xs sm:text-sm font-medium mb-3 sm:mb-4 flex items-center gap-2">
          📊 Resumo de Leads
          <span className="text-xs text-muted-foreground font-normal">
            ({leads.length} total)
          </span>
        </h3>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
          {STATUS_ORDER.map(status => {
            const count = leadCounts[status];
            const isActive = statusFilter === status;
            const colorClass = statusColors[status as keyof typeof statusColors] || '';
            
            return (
              <button
                key={status}
                onClick={() => setStatusFilter(status === statusFilter ? 'all' : status)}
                className={`
                  flex flex-col items-center justify-center p-2 rounded-lg border transition-all
                  ${isActive 
                    ? 'ring-2 ring-primary ring-offset-1 bg-primary/5' 
                    : 'hover:bg-muted/50'
                  }
                  ${colorClass.replace('text-', 'border-').split(' ')[2] || 'border-border'}
                `}
              >
                <span className={`text-2xl md:text-3xl font-bold ${colorClass.split(' ')[1] || 'text-foreground'}`}>
                  {count}
                </span>
                <span className="text-[10px] md:text-xs text-muted-foreground text-center leading-tight mt-1 truncate w-full">
                  {status}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Filter Chips - Melhorado com realce visual */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        <button
          onClick={() => setStatusFilter('all')}
          className={`
            flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all
            ${statusFilter === 'all' 
              ? 'bg-primary text-primary-foreground shadow-md' 
              : 'bg-muted hover:bg-muted/80 text-muted-foreground'
            }
          `}
        >
          Todos ({leads.length})
        </button>
        {STATUS_ORDER.map((status) => {
          const count = leadCounts[status];
          const isActive = statusFilter === status;
          const colorClass = statusColors[status as keyof typeof statusColors] || '';
          
          return (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`
                flex-shrink-0 px-3 py-2 rounded-full text-sm font-medium transition-all
                flex items-center gap-1.5
                ${isActive 
                  ? `${colorClass} ring-2 ring-offset-1 shadow-md` 
                  : `bg-muted hover:bg-muted/80 text-muted-foreground`
                }
              `}
            >
              <span className="font-bold">{count}</span>
              <span>{status}</span>
            </button>
          );
        })}
      </div>

      {/* Leads List */}
      <div className="space-y-3">
        {filteredLeads.length === 0 ? (
          statusFilter === 'all' && leads.length === 0 ? (
            <LeadsEmptyState onViewProfile={profileSlug ? handleViewProfile : undefined} />
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                {statusFilter === 'all' 
                  ? "Você ainda não tem nenhum lead cadastrado"
                  : `Nenhum lead com status "${statusFilter}"`
                }
              </p>
              <p className="text-sm text-muted-foreground">
                Clique no botão + para adicionar seu primeiro lead
              </p>
            </div>
          )
        ) : (
          filteredLeads.map((lead) => (
            <div 
              key={lead.id} 
              className="bg-card border border-border/50 rounded-lg overflow-hidden hover:border-border/80 hover:shadow-md transition-all duration-200 flex"
            >
              {/* Barra lateral colorida */}
              <div 
                className="w-1.5 flex-shrink-0 rounded-l-lg"
                style={{ backgroundColor: getStatusBarColor(lead.status) }}
              />
              
              {/* Conteúdo do card */}
              <div className="flex-1 p-4">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                  {/* Info principal */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-base truncate">{lead.nome}</h3>
                      <Badge 
                        variant="outline" 
                        className={`${statusColors[lead.status as keyof typeof statusColors] || ''} text-xs font-medium px-2 py-0.5`}
                      >
                        {lead.status}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-2 mt-1.5 text-sm text-muted-foreground">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{lead.telefone}</span>
                    </div>
                    
                    {lead.budget && (
                      <div className="flex items-center gap-1.5 text-sm font-medium text-primary mt-1.5">
                        <DollarSign className="w-3.5 h-3.5" />
                        {formatCurrency(lead.budget)}
                      </div>
                    )}
                    
                    {lead.origem && (
                      <div className="flex items-center gap-2 mt-1.5 text-sm text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{lead.origem}</span>
                      </div>
                    )}
                    
                    {(lead.cidade || lead.bairro || lead.tipo_imovel) && (
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                        {lead.cidade && <span>📍 {lead.cidade}</span>}
                        {lead.bairro && <span>• {lead.bairro}</span>}
                        {lead.tipo_imovel && <span>• 🏠 {lead.tipo_imovel}</span>}
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2 mt-2">
                      {getFollowUpBadge((lead as any).next_follow_up)}
                      {(lead as any).next_follow_up && (
                        <span className="text-xs text-muted-foreground">
                          {format(new Date((lead as any).next_follow_up), "dd/MM 'às' HH:mm", { locale: ptBR })}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Notas - mobile e desktop */}
                  {lead.observacoes && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setNotesLead(lead);
                        setNotesModalOpen(true);
                      }}
                      className="h-7 gap-1 text-xs self-start"
                    >
                      <FileText className="w-3 h-3" />
                      Notas
                    </Button>
                  )}
                </div>
                
                {/* Footer com data e ações */}
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-4 pt-3 border-t border-border/50">
                  <span className="text-xs text-muted-foreground">
                    Criado em {format(new Date(lead.created_at), "dd/MM/yyyy", { locale: ptBR })}
                  </span>
                  
                  <div className="flex gap-1.5 flex-wrap">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCallLead(lead.telefone)}
                      disabled={isLeadInactive(lead.status)}
                      className="gap-1.5 h-8"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span className="hidden xs:inline">Ligar</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenWhatsApp(lead)}
                      disabled={isLeadInactive(lead.status)}
                      className="gap-1.5 h-8 text-green-600 border-green-600/30 hover:bg-green-600/10"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span className="hidden xs:inline">WhatsApp</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(lead)}
                      className="h-8 w-8"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(lead.id)}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Floating CTA */}
      <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogTrigger asChild>
          <Button 
            size="lg" 
            className="fixed bottom-6 right-6 rounded-full h-14 w-14 shadow-lg z-50"
            onClick={() => {
              // Force safe state on dialog open
              if (!Array.isArray(imoveis)) {
                setImoveis([]);
              }
              if (!corretor) {
                fetchCorretor();
              }
            }}
          >
            <Plus className="w-6 h-6" />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {!corretor ? (
            <div className="py-8 flex flex-col items-center gap-4">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Carregando perfil...</p>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{editingLead ? "Editar Lead" : "Novo Lead (manual)"}</DialogTitle>
                <DialogDescription>
                  Preencha as informações do lead
                </DialogDescription>
              </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Fail-safe: force safe arrays */}
            {(() => {
              try {
                // Ensure imoveis is always an array
                const safeImoveis = Array.isArray(imoveis) ? imoveis : [];
                return null;
              } catch (e) {
                console.error('Modal render error:', e);
                return (
                  <div className="text-sm text-destructive p-4 bg-destructive/10 rounded">
                    Erro ao carregar dados. Tente novamente.
                  </div>
                );
              }
            })()}
            <div>
              <Label htmlFor="nome">Nome *</Label>
              <Input
                id="nome"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                placeholder="Nome completo"
                required
              />
            </div>

            <div>
              <Label htmlFor="telefone">Telefone *</Label>
              <div className="flex gap-2">
                <Select
                  value={formData.countryCode}
                  onValueChange={(value) => setFormData({ ...formData, countryCode: value })}
                >
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="+1">🇺🇸 +1</SelectItem>
                    <SelectItem value="+55">🇧🇷 +55</SelectItem>
                    <SelectItem value="+351">🇵🇹 +351</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  id="telefone"
                  type="tel"
                  inputMode="tel"
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                  placeholder="11 99999-9999"
                  required
                  className="flex-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="origem">Origem</Label>
              <Select
                value={formData.origem || undefined}
                onValueChange={(value) => setFormData({ ...formData, origem: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a origem" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Instagram">Instagram</SelectItem>
                  <SelectItem value="Facebook">Facebook</SelectItem>
                  <SelectItem value="QR Code">QR Code</SelectItem>
                  <SelectItem value="Google">Google</SelectItem>
                  <SelectItem value="Indicação">Indicação</SelectItem>
                  <SelectItem value="Site">Site</SelectItem>
                  <SelectItem value="Outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="cidade">Cidade</Label>
              <Input
                id="cidade"
                value={formData.cidade}
                onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                placeholder="Ex: São Paulo"
              />
            </div>

            <div>
              <Label htmlFor="bairro">Bairro / Região</Label>
              <Input
                id="bairro"
                value={formData.bairro}
                onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                placeholder="Ex: Vila Mariana"
              />
            </div>

            <div>
              <Label htmlFor="tipo_imovel">Tipo de imóvel</Label>
              <Select
                value={formData.tipo_imovel || undefined}
                onValueChange={(value) => setFormData({ ...formData, tipo_imovel: value })}
              >
                <SelectTrigger>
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

            <div>
              <Label htmlFor="imovel_id">Imóvel relacionado (opcional)</Label>
              <Select
                value={formData.imovel_id || undefined}
                onValueChange={(value) => setFormData({ ...formData, imovel_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Nenhum imóvel" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {Array.isArray(imoveis) && imoveis.filter(Boolean).map((imovel) => {
                    if (!imovel || !imovel.id) return null;
                    return (
                      <SelectItem key={imovel.id} value={imovel.id}>
                        {imovel.titulo || 'Sem título'} - {imovel.tipo || 'Sem tipo'}
                        {imovel.cidade && ` • ${imovel.cidade}`}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {formData.imovel_id && Array.isArray(imoveis) && imoveis.length > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  💡 Lead será vinculado a este imóvel para contexto nas mensagens
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="status">Status *</Label>
              <Select
                value={formData.status || undefined}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Novo">Novo</SelectItem>
                  <SelectItem value="Prospect">Prospect</SelectItem>
                  <SelectItem value="Em contato">Em contato</SelectItem>
                  <SelectItem value="Agendado">Agendado</SelectItem>
                  <SelectItem value="Vendido">Vendido</SelectItem>
                  <SelectItem value="Perdido">Perdido</SelectItem>
                  <SelectItem value="Curioso">Curioso</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="budget">💰 Orçamento (R$)</Label>
              <Input
                id="budget"
                type="number"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                placeholder="Ex: 500000"
              />
              <div className="flex gap-2 mt-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBudgetQuickValue("250000")}
                >
                  R$ 250k
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBudgetQuickValue("500000")}
                >
                  R$ 500k
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBudgetQuickValue("1000000")}
                >
                  R$ 1M
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBudgetQuickValue("2000000")}
                >
                  R$ 2M+
                </Button>
              </div>
            </div>

            <div>
              <Label htmlFor="valor_entrada">💵 Valor de Entrada (R$)</Label>
              <Input
                id="valor_entrada"
                type="number"
                value={formData.valor_entrada}
                onChange={(e) => setFormData({ ...formData, valor_entrada: e.target.value })}
                placeholder="Ex: 100000"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="financiamento_aprovado"
                checked={formData.financiamento_aprovado}
                onCheckedChange={(checked) => setFormData({ ...formData, financiamento_aprovado: checked as boolean })}
              />
              <Label htmlFor="financiamento_aprovado" className="text-sm font-normal cursor-pointer">
                ✅ Cliente já possui financiamento aprovado
              </Label>
            </div>

                <div>
                  <Label htmlFor="observacoes">Observações</Label>
                  <Textarea
                    id="observacoes"
                    value={formData.observacoes}
                    onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                    placeholder="Notas sobre o cliente"
                    rows={3}
                  />
                </div>

            <div>
              <Label htmlFor="next_follow_up">📅 Próximo Contato</Label>
              <Input
                id="next_follow_up"
                type="datetime-local"
                value={formData.next_follow_up}
                onChange={(e) => setFormData({ ...formData, next_follow_up: e.target.value })}
                placeholder="dd/mm/aaaa, hh:mm"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Defina aqui o melhor dia e hora para enviar a próxima mensagem ou fazer o próximo contato com o cliente.
              </p>
            </div>

            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                {editingLead ? "Salvar" : "Criar Lead"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDialogOpenChange(false)}
              >
                Cancelar
              </Button>
            </div>
          </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* WhatsApp Modal */}
      <WhatsAppModal
        isOpen={whatsappModalOpen}
        onClose={() => {
          setWhatsappModalOpen(false);
          setSelectedLead(null);
          setSelectedImovel(null);
        }}
        phoneNumber={selectedLead?.telefone || ""}
        leadName={selectedLead?.nome || ""}
        lead={selectedLead}
        imovel={selectedImovel}
        corretor={corretor}
      />
    </div>
  );
};

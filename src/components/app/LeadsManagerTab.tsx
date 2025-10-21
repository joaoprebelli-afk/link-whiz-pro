import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Loader2, Pencil, Trash2, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Lead {
  id: string;
  nome: string;
  telefone: string;
  mensagem_inicial: string | null;
  origem: string | null;
  status: string;
  observacoes: string | null;
  budget: number | null;
  valor_entrada: number | null;
  financiamento_aprovado: boolean;
  created_at: string;
}

interface LeadsManagerTabProps {
  userId: string;
}

const statusColors = {
  'Novo': 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20',
  'Em contato': 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
  'Agendado': 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20',
  'Vendido': 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20',
  'Perdido': 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
};

export const LeadsManagerTab = ({ userId }: LeadsManagerTabProps) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filteredLeads, setFilteredLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [formData, setFormData] = useState({
    nome: "",
    telefone: "",
    mensagem_inicial: "",
    origem: "",
    status: "Novo",
    observacoes: "",
    budget: "",
    valor_entrada: "",
    financiamento_aprovado: false
  });

  useEffect(() => {
    fetchLeads();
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
      setLeads(data || []);
      setFilteredLeads(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar leads");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.nome.trim() || !formData.telefone.trim()) {
      toast.error("Nome e telefone são obrigatórios");
      return;
    }

    try {
      if (editingLead) {
        const { error } = await supabase
          .from('leads')
          .update({
            nome: formData.nome,
            telefone: formData.telefone,
            mensagem_inicial: formData.mensagem_inicial || null,
            origem: formData.origem || null,
            status: formData.status,
            observacoes: formData.observacoes || null,
            budget: formData.budget ? parseFloat(formData.budget) : null,
            valor_entrada: formData.valor_entrada ? parseFloat(formData.valor_entrada) : null,
            financiamento_aprovado: formData.financiamento_aprovado
          })
          .eq('id', editingLead.id);

        if (error) throw error;
        toast.success("Lead atualizado!");
      } else {
        const { error } = await supabase
          .from('leads')
          .insert({
            corretor_id: userId,
            nome: formData.nome,
            telefone: formData.telefone,
            mensagem_inicial: formData.mensagem_inicial || null,
            origem: formData.origem || null,
            status: formData.status,
            observacoes: formData.observacoes || null,
            budget: formData.budget ? parseFloat(formData.budget) : null,
            valor_entrada: formData.valor_entrada ? parseFloat(formData.valor_entrada) : null,
            financiamento_aprovado: formData.financiamento_aprovado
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
    setFormData({
      nome: lead.nome,
      telefone: lead.telefone,
      mensagem_inicial: lead.mensagem_inicial || "",
      origem: lead.origem || "",
      status: lead.status,
      observacoes: lead.observacoes || "",
      budget: lead.budget?.toString() || "",
      valor_entrada: lead.valor_entrada?.toString() || "",
      financiamento_aprovado: lead.financiamento_aprovado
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
      mensagem_inicial: "",
      origem: "",
      status: "Novo",
      observacoes: "",
      budget: "",
      valor_entrada: "",
      financiamento_aprovado: false
    });
    setEditingLead(null);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {['all', 'Novo', 'Em contato', 'Agendado', 'Vendido', 'Perdido'].map((status) => (
          <Button
            key={status}
            variant={statusFilter === status ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter(status)}
            className="flex-shrink-0"
          >
            {status === 'all' ? 'Todos' : status}
          </Button>
        ))}
      </div>

      {/* Leads List */}
      <div className="space-y-3">
        {filteredLeads.length === 0 ? (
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
        ) : (
          filteredLeads.map((lead) => (
            <Card key={lead.id} className="p-4">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-base">{lead.nome}</h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                    <Phone className="w-3 h-3" />
                    <span>{lead.telefone}</span>
                  </div>
                  {lead.origem && (
                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                      <MapPin className="w-3 h-3" />
                      <span>{lead.origem}</span>
                    </div>
                  )}
                </div>
                <Badge 
                  variant="outline" 
                  className={statusColors[lead.status as keyof typeof statusColors] || ''}
                >
                  {lead.status}
                </Badge>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">
                  {format(new Date(lead.created_at), "dd/MM/yyyy", { locale: ptBR })}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(lead)}
                  >
                    Ver detalhes
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(lead.id)}
                    className="h-8 w-8 text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Floating CTA */}
      <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogTrigger asChild>
          <Button 
            size="lg" 
            className="fixed bottom-6 right-6 rounded-full h-14 w-14 shadow-lg z-50"
          >
            <Plus className="w-6 h-6" />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingLead ? "Editar Lead" : "Novo Lead (manual)"}</DialogTitle>
            <DialogDescription>
              Preencha as informações do lead
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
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
              <Input
                id="telefone"
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                placeholder="+55 11 99999-9999"
                required
              />
            </div>

            <div>
              <Label htmlFor="origem">Origem</Label>
              <Select
                value={formData.origem}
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
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Novo">Novo</SelectItem>
                  <SelectItem value="Em contato">Em contato</SelectItem>
                  <SelectItem value="Agendado">Agendado</SelectItem>
                  <SelectItem value="Vendido">Vendido</SelectItem>
                  <SelectItem value="Perdido">Perdido</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="mensagem_inicial">Mensagem Inicial</Label>
              <Textarea
                id="mensagem_inicial"
                value={formData.mensagem_inicial}
                onChange={(e) => setFormData({ ...formData, mensagem_inicial: e.target.value })}
                placeholder="Primeira mensagem do cliente"
                rows={3}
              />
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
        </DialogContent>
      </Dialog>
    </div>
  );
};

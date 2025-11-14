import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Loader2, Pencil, Trash2, Phone, MessageCircle, Instagram, Facebook, QrCode, MapPin, Globe, Users, FileText } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { WhatsAppModal } from "./WhatsAppModal";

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
}

interface LeadsManagerProps {
  userId: string;
}

const statusColors = {
  'Novo': 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20',
  'Prospect': 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
  'Em contato': 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20',
  'Agendado': 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20',
  'Vendido': 'bg-green-600/10 text-green-800 dark:text-green-300 border-green-600/20',
  'Perdido': 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20',
  'Curioso': 'bg-gray-500/10 text-gray-700 dark:text-gray-400 border-gray-500/20'
};

const origemIcons: Record<string, React.ReactNode> = {
  'Instagram': <Instagram className="w-4 h-4" />,
  'Facebook': <Facebook className="w-4 h-4" />,
  'QR Code': <QrCode className="w-4 h-4" />,
  'Placa': <MapPin className="w-4 h-4" />,
  'Google': <Globe className="w-4 h-4" />,
  'Indicação': <Users className="w-4 h-4" />,
  'Site': <Globe className="w-4 h-4" />,
  'Outro': <FileText className="w-4 h-4" />
};

export const LeadsManager = ({ userId }: LeadsManagerProps) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [formData, setFormData] = useState({
    nome: "",
    telefone: "",
    country_code: "+55",
    origem: "",
    status: "Novo",
    observacoes: "",
    budget: "",
    valor_entrada: "",
    financiamento_aprovado: false,
    cidade: "",
    bairro: "",
    tipo_imovel: ""
  });

  useEffect(() => {
    fetchLeads();
  }, [userId]);

  const fetchLeads = async () => {
    try {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('corretor_id', userId)
      .order('created_at', { ascending: false });

      if (error) throw error;
      setLeads((data as unknown as Lead[]) || []);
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
      // Normalize phone number
      const fullPhone = `${formData.country_code}${formData.telefone.replace(/\D/g, '')}`;

      if (editingLead) {
        // Update existing lead
        const { error } = await supabase
          .from('leads')
          .update({
            nome: formData.nome,
            telefone: fullPhone,
            origem: formData.origem || null,
            status: formData.status,
            observacoes: formData.observacoes || null,
            budget: formData.budget ? parseFloat(formData.budget) : null,
            valor_entrada: formData.valor_entrada ? parseFloat(formData.valor_entrada) : null,
            financiamento_aprovado: formData.financiamento_aprovado,
            cidade: formData.cidade || null,
            bairro: formData.bairro || null,
            tipo_imovel: formData.tipo_imovel || null
          })
          .eq('id', editingLead.id);

        if (error) throw error;
        toast.success("Lead atualizado com sucesso!");
      } else {
        // Create new lead
        const { error } = await supabase
          .from('leads')
          .insert({
            corretor_id: userId,
            nome: formData.nome,
            telefone: fullPhone,
            origem: formData.origem || null,
            status: formData.status,
            observacoes: formData.observacoes || null,
            budget: formData.budget ? parseFloat(formData.budget) : null,
            valor_entrada: formData.valor_entrada ? parseFloat(formData.valor_entrada) : null,
            financiamento_aprovado: formData.financiamento_aprovado,
            cidade: formData.cidade || null,
            bairro: formData.bairro || null,
            tipo_imovel: formData.tipo_imovel || null
          });

        if (error) throw error;
        
        toast.success("✅ Lead criado com sucesso!");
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
    
    // Extract country code from phone number
    let countryCode = "+55";
    let phoneNumber = lead.telefone;
    
    if (lead.telefone.startsWith("+")) {
      const match = lead.telefone.match(/^(\+\d{1,3})(.*)/);
      if (match) {
        countryCode = match[1];
        phoneNumber = match[2];
      }
    }

    setFormData({
      nome: lead.nome,
      telefone: phoneNumber,
      country_code: countryCode,
      origem: lead.origem || "",
      status: lead.status,
      observacoes: lead.observacoes || "",
      budget: lead.budget?.toString() || "",
      valor_entrada: lead.valor_entrada?.toString() || "",
      financiamento_aprovado: lead.financiamento_aprovado,
      cidade: lead.cidade || "",
      bairro: lead.bairro || "",
      tipo_imovel: lead.tipo_imovel || ""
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
      toast.success("Lead excluído com sucesso!");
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
      country_code: "+55",
      origem: "",
      status: "Novo",
      observacoes: "",
      budget: "",
      valor_entrada: "",
      financiamento_aprovado: false,
      cidade: "",
      bairro: "",
      tipo_imovel: ""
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
      <Card>
        <CardContent className="py-12 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  // Calculate summary counts
  const statusCounts = {
    'Novo': leads.filter(l => l.status === 'Novo').length,
    'Prospect': leads.filter(l => l.status === 'Prospect').length,
    'Em contato': leads.filter(l => l.status === 'Em contato').length,
    'Agendado': leads.filter(l => l.status === 'Agendado').length,
    'Vendido': leads.filter(l => l.status === 'Vendido').length,
    'Perdido': leads.filter(l => l.status === 'Perdido').length,
    'Curioso': leads.filter(l => l.status === 'Curioso').length
  };

  const handleOpenWhatsAppModal = (lead: Lead) => {
    setSelectedLead(lead);
    setWhatsappModalOpen(true);
  };

  const handleCallLead = (phone: string) => {
    window.location.href = `tel:${phone}`;
    toast.success("📞 Abrindo discador...");
  };

  const isLeadDisabled = (status: string) => {
    return status === 'Vendido' || status === 'Perdido';
  };

  return (
    <>
      <WhatsAppModal
        isOpen={whatsappModalOpen}
        onClose={() => setWhatsappModalOpen(false)}
        phoneNumber={selectedLead?.telefone || ""}
        leadName={selectedLead?.nome || ""}
      />

      <Card className="shadow-sm rounded-xl">
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  📇 Meus Leads
                </CardTitle>
                <CardDescription>
                  Gerencie seus clientes e acompanhe o status de cada lead
                </CardDescription>
              </div>
              <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="w-4 h-4 mr-2" />
                Novo Lead
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingLead ? "Editar Lead" : "Novo Lead"}</DialogTitle>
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
                    placeholder="Nome completo do cliente"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="telefone">Telefone *</Label>
                  <div className="flex gap-2 mt-1">
                    <Select
                      value={formData.country_code}
                      onValueChange={(value) => setFormData({ ...formData, country_code: value })}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="+55">🇧🇷 +55</SelectItem>
                        <SelectItem value="+1">🇺🇸 +1</SelectItem>
                        <SelectItem value="+351">🇵🇹 +351</SelectItem>
                        <SelectItem value="+34">🇪🇸 +34</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      id="telefone"
                      value={formData.telefone}
                      onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                      placeholder="11999999999"
                      required
                      className="flex-1"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Apenas números, sem espaços ou caracteres especiais
                  </p>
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
                      <SelectItem value="Placa">Placa</SelectItem>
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
                    value={formData.tipo_imovel}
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
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Novo">🟢 Novo</SelectItem>
                      <SelectItem value="Prospect">🔵 Prospect</SelectItem>
                      <SelectItem value="Em contato">🟡 Em contato</SelectItem>
                      <SelectItem value="Agendado">🟣 Agendado</SelectItem>
                      <SelectItem value="Vendido">🟢 Vendido</SelectItem>
                      <SelectItem value="Perdido">🔴 Perdido</SelectItem>
                      <SelectItem value="Curioso">⚪ Curioso</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="budget">💰 Orçamento (R$)</Label>
                    <Input
                      id="budget"
                      type="number"
                      step="0.01"
                      value={formData.budget}
                      onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                      placeholder="Ex: 500000"
                    />
                  </div>

                  <div>
                    <Label htmlFor="valor_entrada">💸 Valor de Entrada (R$)</Label>
                    <Input
                      id="valor_entrada"
                      type="number"
                      step="0.01"
                      value={formData.valor_entrada}
                      onChange={(e) => setFormData({ ...formData, valor_entrada: e.target.value })}
                      placeholder="Ex: 100000"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="financiamento_aprovado"
                    checked={formData.financiamento_aprovado}
                    onChange={(e) => setFormData({ ...formData, financiamento_aprovado: e.target.checked })}
                    className="w-4 h-4 rounded border-input"
                  />
                  <Label htmlFor="financiamento_aprovado" className="cursor-pointer">
                    ✅ Financiamento Aprovado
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

            {/* Summary Bar */}
            {leads.length > 0 && (
              <div className="flex flex-wrap gap-2 p-4 bg-muted/30 rounded-lg">
                <div className="text-sm font-medium text-muted-foreground mr-2">📊 Resumo:</div>
                <Badge variant="outline" className={statusCounts['Novo'] > 0 ? statusColors['Novo'] : ''}>
                  {statusCounts['Novo']} Novos
                </Badge>
                <Badge variant="outline" className={statusCounts['Prospect'] > 0 ? statusColors['Prospect'] : ''}>
                  {statusCounts['Prospect']} Prospect
                </Badge>
                <Badge variant="outline" className={statusCounts['Em contato'] > 0 ? statusColors['Em contato'] : ''}>
                  {statusCounts['Em contato']} Em contato
                </Badge>
                <Badge variant="outline" className={statusCounts['Agendado'] > 0 ? statusColors['Agendado'] : ''}>
                  {statusCounts['Agendado']} Agendado
                </Badge>
                <Badge variant="outline" className={statusCounts['Vendido'] > 0 ? statusColors['Vendido'] : ''}>
                  {statusCounts['Vendido']} Vendido
                </Badge>
                <Badge variant="outline" className={statusCounts['Perdido'] > 0 ? statusColors['Perdido'] : ''}>
                  {statusCounts['Perdido']} Perdido
                </Badge>
                <Badge variant="outline" className={statusCounts['Curioso'] > 0 ? statusColors['Curioso'] : ''}>
                  {statusCounts['Curioso']} Curioso
                </Badge>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {leads.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              Você ainda não tem nenhum lead cadastrado
            </p>
            <p className="text-sm text-muted-foreground">
              Clique em "Novo Lead" para adicionar seu primeiro cliente
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[150px]">Nome</TableHead>
                    <TableHead className="min-w-[130px]">Telefone</TableHead>
                    <TableHead className="min-w-[120px]">Status</TableHead>
                    <TableHead className="min-w-[120px]">Origem</TableHead>
                    <TableHead className="min-w-[120px]">Criado em</TableHead>
                    <TableHead className="w-[150px] text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.map((lead) => {
                    const disabled = isLeadDisabled(lead.status);
                    return (
                      <TableRow key={lead.id} className={disabled ? 'opacity-60' : ''}>
                        <TableCell className="font-medium">
                          <div>
                            <div>{lead.nome}</div>
                            {(lead.cidade || lead.bairro || lead.tipo_imovel) && (
                              <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-1">
                                {lead.cidade && <span>📍 {lead.cidade}</span>}
                                {lead.bairro && <span>• {lead.bairro}</span>}
                                {lead.tipo_imovel && <span>• 🏠 {lead.tipo_imovel}</span>}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{lead.telefone}</TableCell>
                        <TableCell>
                          <Badge 
                            variant="outline" 
                            className={statusColors[lead.status as keyof typeof statusColors] || ''}
                          >
                            {lead.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {lead.origem && origemIcons[lead.origem]}
                            <span>{lead.origem || "-"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(lead.created_at), "dd/MM/yyyy", { locale: ptBR })}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleCallLead(lead.telefone)}
                              className="h-8 w-8"
                              disabled={disabled}
                              title={disabled ? "Lead finalizado" : "Ligar"}
                            >
                              <Phone className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenWhatsAppModal(lead)}
                              className="h-8 w-8 text-[#25D366] hover:text-[#25D366]"
                              disabled={disabled}
                              title={disabled ? "Lead finalizado" : "WhatsApp"}
                            >
                              <MessageCircle className="w-4 h-4" />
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
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
    </>
  );
};

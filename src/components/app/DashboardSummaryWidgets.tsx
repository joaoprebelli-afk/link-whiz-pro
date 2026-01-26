import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Phone, 
  MessageCircle, 
  Clock, 
  AlertTriangle, 
  Users, 
  Plus,
  Home as HomeIcon,
  TrendingUp,
  ChevronRight,
  Info
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format, formatDistanceToNow, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";

interface Lead {
  id: string;
  nome: string;
  telefone: string;
  status: string;
  created_at: string;
  origem: string | null;
  last_contact_at: string | null;
}

interface DashboardSummaryWidgetsProps {
  userId: string;
  onNavigateToLeads: () => void;
  onNavigateToImoveis: () => void;
  onAddLead: () => void;
  onAddImovel: () => void;
}

// Calculate weeks ago for chart
const getWeeksAgo = (date: Date, weeksAgo: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() - (weeksAgo * 7));
  return result;
};

export const DashboardSummaryWidgets = ({ 
  userId, 
  onNavigateToLeads, 
  onNavigateToImoveis,
  onAddLead,
  onAddImovel
}: DashboardSummaryWidgetsProps) => {
  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [allLeads, setAllLeads] = useState<Lead[]>([]);
  const [weeklyData, setWeeklyData] = useState<number[]>([0, 0, 0, 0]);
  const [staleLeadsCount, setStaleLeadsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, [userId]);

  const fetchData = async () => {
    try {
      // Fetch all leads
      const { data: leadsData, error } = await supabase
        .from('leads')
        .select('*')
        .eq('corretor_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const leads = (leadsData || []) as Lead[];
      setAllLeads(leads);
      setRecentLeads(leads.slice(0, 5));

      // Calculate weekly data (last 4 weeks)
      const now = new Date();
      const weekCounts = [0, 0, 0, 0];
      
      leads.forEach(lead => {
        const createdAt = new Date(lead.created_at);
        const diffDays = differenceInDays(now, createdAt);
        
        if (diffDays < 7) weekCounts[3]++;
        else if (diffDays < 14) weekCounts[2]++;
        else if (diffDays < 21) weekCounts[1]++;
        else if (diffDays < 28) weekCounts[0]++;
      });
      
      setWeeklyData(weekCounts);

      // Calculate stale leads (no contact in 7+ days, not sold/lost)
      const staleCount = leads.filter(lead => {
        if (lead.status === 'Vendido' || lead.status === 'Perdido') return false;
        
        const lastContact = lead.last_contact_at 
          ? new Date(lead.last_contact_at) 
          : new Date(lead.created_at);
        
        return differenceInDays(now, lastContact) >= 7;
      }).length;
      
      setStaleLeadsCount(staleCount);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate conversion rate
  const soldLeads = allLeads.filter(l => l.status === 'Vendido').length;
  const conversionRate = allLeads.length > 0 
    ? Math.round((soldLeads / allLeads.length) * 100) 
    : 0;

  // Get action icon based on lead origin/status
  const getLeadActionIcon = (lead: Lead) => {
    if (lead.origem?.toLowerCase().includes('whatsapp')) {
      return <MessageCircle className="w-4 h-4 text-green-500" />;
    }
    return <Phone className="w-4 h-4 text-blue-500" />;
  };

  // Get action text
  const getLeadActionText = (lead: Lead) => {
    if (lead.status === 'Novo') return 'novo lead';
    if (lead.origem?.toLowerCase().includes('whatsapp')) return 'via WhatsApp';
    return 'entrou em contato';
  };

  // Calculate max value for chart scaling
  const maxWeeklyValue = Math.max(...weeklyData, 1);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-5">
        <div className="md:col-span-3">
          <Card>
            <CardHeader className="pb-3">
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <Skeleton className="h-5 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Grid: Recent Activity + Performance */}
      <div className="grid gap-4 md:grid-cols-5">
        {/* Recent Activity Card - 60% width */}
        <Card className="md:col-span-3">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                Atividade Recente
              </CardTitle>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onNavigateToLeads}
                className="text-xs text-muted-foreground"
              >
                Ver todos
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentLeads.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">Nenhum lead ainda</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-3"
                  onClick={onAddLead}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Adicionar lead
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {recentLeads.map((lead) => (
                  <div 
                    key={lead.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={onNavigateToLeads}
                  >
                    {/* Avatar/Initial */}
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-primary">
                        {lead.nome.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">{lead.nome}</span>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                          {lead.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {getLeadActionIcon(lead)}
                        <span>{getLeadActionText(lead)}</span>
                        <span>•</span>
                        <span>
                          {formatDistanceToNow(new Date(lead.created_at), { 
                            addSuffix: true, 
                            locale: ptBR 
                          })}
                        </span>
                      </div>
                    </div>
                    
                    {/* Action buttons */}
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.location.href = `tel:${lead.telefone}`;
                        }}
                      >
                        <Phone className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-green-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          const phone = lead.telefone.replace(/\D/g, '');
                          window.open(`https://wa.me/${phone}`, '_blank');
                        }}
                      >
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Performance Card - 40% width */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Mini bar chart - last 4 weeks */}
            <div className="mb-4">
              <p className="text-xs text-muted-foreground mb-2">Leads por semana</p>
              <div className="flex items-end gap-2 h-16">
                {weeklyData.map((value, index) => {
                  const weekLabels = ['Há 3 sem', 'Há 2 sem', 'Sem pass.', 'Atual'];
                  return (
                    <div key={index} className="flex-1 flex flex-col items-center gap-1">
                      <div 
                        className="w-full bg-primary/80 rounded-t transition-all"
                        style={{ 
                          height: `${Math.max((value / maxWeeklyValue) * 100, 8)}%`,
                          minHeight: '4px'
                        }}
                      />
                      <span className="text-[10px] text-muted-foreground">
                        {weekLabels[index]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Conversion Rate */}
            <div className="pt-3 border-t">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm text-muted-foreground">Taxa de fechamento</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3.5 h-3.5 text-muted-foreground/70" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Porcentagem de leads que viraram vendas</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <span className="text-2xl font-bold text-primary">{conversionRate}%</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {soldLeads} venda{soldLeads !== 1 ? 's' : ''} em {allLeads.length} leads
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Card - Only show if there are stale leads */}
      {staleLeadsCount > 0 && (
        <Card className="border-yellow-500/30 bg-yellow-50/50 dark:bg-yellow-950/20">
          <CardContent className="py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                </div>
                <div>
                  <p className="font-medium text-sm">
                    {staleLeadsCount} {staleLeadsCount === 1 ? 'lead' : 'leads'} sem contato há 7+ dias
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Mantenha o follow-up para não perder oportunidades
                  </p>
                </div>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={onNavigateToLeads}
                className="flex-shrink-0 border-yellow-500/30 hover:bg-yellow-500/10"
              >
                Ver leads
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Action FABs */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-2 z-50">
        <Button
          size="lg"
          variant="outline"
          className="rounded-full h-12 w-12 shadow-lg bg-background"
          onClick={onAddImovel}
          title="Novo Imóvel"
        >
          <HomeIcon className="w-5 h-5" />
        </Button>
        <Button
          size="lg"
          className="rounded-full h-14 w-14 shadow-lg"
          onClick={onAddLead}
          title="Novo Lead"
        >
          <Plus className="w-6 h-6" />
        </Button>
      </div>
    </div>
  );
};

// Utility: Trigger confetti when lead is marked as sold
export const triggerSaleConfetti = () => {
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 }
  });
};

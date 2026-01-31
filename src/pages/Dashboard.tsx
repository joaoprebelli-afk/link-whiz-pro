import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft, MessageCircle, Eye, Download, FileDown, Users, UserCheck, UserX, ExternalLink, Star, CheckCircle, Diamond, Plus, Trophy, MapPin } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { ImovelListItem } from "@/components/app/ImovelListItem";
import { ReviewsManagerTab } from "@/components/app/ReviewsManagerTab";
import { BadgeUpgradeCard } from "@/components/app/BadgeUpgradeCard";
import { PlanUsageCard } from "@/components/app/PlanUsageCard";
import { toast } from "sonner";
import { startOfMonth } from "date-fns";

interface AnalyticsData {
  slug: string;
  page_views: number;
  whatsapp_clicks: number;
  vcard_downloads: number;
  badge_clicks: number;
  last_view_at: string | null;
}

interface ChartDataPoint {
  date: string;
  leads: number;
}

interface TopImovelData {
  id: string;
  titulo: string;
  bairro: string | null;
  cidade: string | null;
  leadCount: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsData[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState<string>("");
  const [userPlan, setUserPlan] = useState<string>("Gratuito");
  const [userBadge, setUserBadge] = useState<"destaque" | "verificado" | "vip" | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [totalLeads, setTotalLeads] = useState<number>(0);
  const [activeLeads, setActiveLeads] = useState<number>(0);
  const [closedLeads, setClosedLeads] = useState<number>(0);
  const [leadsStatusData, setLeadsStatusData] = useState<any[]>([]);
  const [imoveis, setImoveis] = useState<any[]>([]);
  const [userSlug, setUserSlug] = useState<string>("");
  const [leadsThisMonth, setLeadsThisMonth] = useState<number>(0);
  const [topImoveis, setTopImoveis] = useState<TopImovelData[]>([]);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
        return;
      }
      
      // Busca dados do perfil
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, plan, badge_type')
        .eq('id', session.user.id)
        .maybeSingle();
      
      if (profile) {
        setUserName(profile.full_name || session.user.email || "Usuário");
        setUserPlan(profile.plan || "Gratuito");
        setUserBadge(profile.badge_type || null);
      }

      // Buscar slug do usuário
      const { data: linkData } = await supabase
        .from('links')
        .select('slug')
        .eq('corretor_id', session.user.id)
        .eq('type', 'primary')
        .maybeSingle();
      
      if (linkData) {
        setUserSlug(linkData.slug);
      }

      // Buscar imóveis
      const { data: imoveisData } = await supabase
        .from('imoveis')
        .select('id, titulo, tipo, preco, bairro, cidade, fotos, quartos, banheiros, vagas, ativo')
        .eq('corretor_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(5);
      
      setImoveis(imoveisData || []);

      fetchAnalytics();
    };

    checkAuth();

    // Realtime subscription for analytics updates
    const channel = supabase
      .channel('realtime:analytics')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'analytics' }, () => {
        console.log('📊 Analytics atualizado em tempo real');
        fetchAnalytics();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [navigate]);

  const fetchAnalytics = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const userId = session.user.id;

      // Buscar analytics apenas dos links do corretor logado
      const { data: linksData, error: linksError } = await supabase
        .from('links')
        .select(`
          id,
          slug,
          analytics (
            total_page_views,
            whatsapp_clicks,
            vcard_downloads,
            badge_clicks,
            last_view_at
          )
        `)
        .eq('corretor_id', userId);

      if (linksError) throw linksError;

      const formattedData: AnalyticsData[] = (linksData || []).map((link: any) => ({
        slug: link.slug,
        page_views: link.analytics?.total_page_views || 0,
        whatsapp_clicks: link.analytics?.whatsapp_clicks || 0,
        vcard_downloads: link.analytics?.vcard_downloads || 0,
        badge_clicks: link.analytics?.badge_clicks || 0,
        last_view_at: link.analytics?.last_view_at || null,
      }));

      setAnalytics(formattedData);

      // Buscar TODOS os leads para cards de totais
      const { data: allLeadsData } = await supabase
        .from('leads')
        .select('status, budget, financiamento_aprovado, created_at, imovel_id')
        .eq('corretor_id', userId);

      // Buscar apenas LEADS PÚBLICOS (com imovel_id) para o gráfico de 7 dias
      // REGRA DE PRODUTO (Plano Corretor Autônomo):
      // O gráfico de evolução mostra apenas leads originados das páginas públicas
      // (/slug e /slug/imovel-slug), identificados por terem imovel_id preenchido.
      // Leads manuais (sem imovel_id) aparecem apenas nos totais dos cards.
      const today = new Date();
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      sevenDaysAgo.setHours(0, 0, 0, 0);
      
      const { data: publicLeadsData } = await supabase
        .from('leads')
        .select('created_at')
        .eq('corretor_id', userId)
        .not('imovel_id', 'is', null)
        .gte('created_at', sevenDaysAgo.toISOString());

      if (allLeadsData) {
        const total = allLeadsData.length;
        const active = allLeadsData.filter(l => l.status === 'Em contato').length;
        const closed = allLeadsData.filter(l => l.status === 'Vendido').length;
        const novo = allLeadsData.filter(l => l.status === 'Novo').length;
        const perdido = allLeadsData.filter(l => l.status === 'Perdido').length;
        const prospect = allLeadsData.filter(l => l.status === 'Prospect').length;
        const agendado = allLeadsData.filter(l => l.status === 'Agendado').length;

        setTotalLeads(total);
        setActiveLeads(active + prospect + agendado);
        setClosedLeads(closed);

        // Contar leads criados este mês
        const monthStart = startOfMonth(new Date());
        const thisMonthLeads = allLeadsData.filter(l => 
          new Date(l.created_at) >= monthStart
        ).length;
        setLeadsThisMonth(thisMonthLeads);

        // Dados para o gráfico de pizza (todos os leads)
        setLeadsStatusData([
          { name: 'Novo', value: novo, color: '#6b7280' },
          { name: 'Prospect', value: prospect, color: '#3b82f6' },
          { name: 'Em contato', value: active, color: '#eab308' },
          { name: 'Agendado', value: agendado, color: '#a855f7' },
          { name: 'Vendido', value: closed, color: '#22c55e' },
          { name: 'Perdido', value: perdido, color: '#ef4444' }
        ].filter(item => item.value > 0));
      }

      // Gerar dados do gráfico de 7 dias baseado APENAS em LEADS PÚBLICOS
      // NOTA: Visualizações e cliques permanecem como totais acumulados nos cards.
      // Quando houver tabela daily_events, poderemos adicionar séries extras aqui.
      const last7Days: ChartDataPoint[] = [];
      const publicLeads = publicLeadsData || [];
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        
        // Contar leads públicos criados nesse dia
        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);
        
        const leadsOnDay = publicLeads.filter(lead => {
          const leadDate = new Date(lead.created_at);
          return leadDate >= dayStart && leadDate <= dayEnd;
        }).length;
        
        last7Days.push({
          date: dateStr,
          leads: leadsOnDay,
        });
      }
      
      setChartData(last7Days);

      // Buscar TOP 5 imóveis por leads públicos
      // Agrupa leads por imovel_id e conta, depois busca detalhes dos imóveis
      const { data: leadsForRanking } = await supabase
        .from('leads')
        .select('imovel_id')
        .eq('corretor_id', userId)
        .not('imovel_id', 'is', null);

      if (leadsForRanking && leadsForRanking.length > 0) {
        // Agrupar por imovel_id e contar
        const countsByImovel: Record<string, number> = {};
        leadsForRanking.forEach(lead => {
          if (lead.imovel_id) {
            countsByImovel[lead.imovel_id] = (countsByImovel[lead.imovel_id] || 0) + 1;
          }
        });

        // Ordenar por contagem e pegar top 5
        const topIds = Object.entries(countsByImovel)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5);

        if (topIds.length > 0) {
          // Buscar detalhes dos imóveis
          const { data: imoveisDetails } = await supabase
            .from('imoveis')
            .select('id, titulo, bairro, cidade')
            .in('id', topIds.map(([id]) => id));

          if (imoveisDetails) {
            const topImoveisData: TopImovelData[] = topIds.map(([id, count]) => {
              const imovel = imoveisDetails.find(i => i.id === id);
              return {
                id,
                titulo: imovel?.titulo || 'Imóvel',
                bairro: imovel?.bairro || null,
                cidade: imovel?.cidade || null,
                leadCount: count
              };
            });
            setTopImoveis(topImoveisData);
          }
        } else {
          setTopImoveis([]);
        }
      } else {
        setTopImoveis([]);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ['Slug', 'Visualizações', 'Cliques WhatsApp', 'Downloads vCard', 'Última Visualização'];
    const rows = analytics.map(item => [
      item.slug,
      item.page_views,
      item.whatsapp_clicks,
      item.vcard_downloads,
      item.last_view_at ? new Date(item.last_view_at).toLocaleString('pt-BR') : 'Nunca'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio-imobizap-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalPageViews = analytics.reduce((sum, item) => sum + item.page_views, 0);
  const totalWhatsappClicks = analytics.reduce((sum, item) => sum + item.whatsapp_clicks, 0);
  const totalVcardDownloads = analytics.reduce((sum, item) => sum + item.vcard_downloads, 0);
  const totalBadgeClicks = analytics.reduce((sum, item) => sum + item.badge_clicks, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/app')}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{userName}</h1>
              <p className="text-sm text-muted-foreground capitalize">Plano {userPlan}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/dashboard-pro')}
              className="gap-2"
            >
              📊 Dashboard Pro
            </Button>
            <Button 
              variant="outline" 
              onClick={exportToCSV}
              className="gap-2"
            >
              <FileDown className="w-4 h-4" />
              Exportar Relatório (.csv)
            </Button>
          </div>
        </div>

        {/* Resumo - Welcome/Overview */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-6">📊 Resumo</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Welcome Card */}
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <h3 className="text-xl font-semibold">Bem-vindo, {userName}!</h3>
                  <p className="text-muted-foreground text-sm">
                    Acompanhe suas métricas abaixo.
                  </p>
                  <div className="flex gap-2 justify-center flex-wrap">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => navigate('/app')}
                      className="gap-2"
                    >
                      🏠 App
                    </Button>
                    {userSlug && (
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => window.open(`/${userSlug}`, '_blank')}
                        className="gap-2"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Perfil
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Plan Usage Card */}
            <PlanUsageCard 
              stats={{
                imoveisAtivos: imoveis.filter(i => i.ativo).length,
                leadsThisMonth: leadsThisMonth,
                featuredCount: imoveis.filter(i => i.is_featured).length,
              }}
              planType={userPlan}
            />

            {/* Badge Status Card */}
            <BadgeUpgradeCard currentPlan={userPlan} currentBadge={userBadge} />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-6">
          <Card className="shadow-sm rounded-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">⚡ Ações Rápidas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Button
                  size="lg"
                  className="h-auto flex-col gap-3 py-6 bg-primary hover:bg-primary/90 shadow-sm hover:shadow-md transition-all"
                  onClick={() => {
                    const element = document.querySelector('[data-leads-section]');
                    element?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <Plus className="w-6 h-6" />
                  <div className="text-center">
                    <div className="font-semibold">Novo Lead</div>
                    <div className="text-xs opacity-90">Cadastrar cliente</div>
                  </div>
                </Button>
                
                <Button
                  size="lg"
                  variant="outline"
                  className="h-auto flex-col gap-3 py-6 hover:bg-accent transition-all"
                  onClick={() => {
                    const element = document.querySelector('[data-reviews-section]');
                    element?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <MessageCircle className="w-6 h-6" />
                  <div className="text-center">
                    <div className="font-semibold">Gerar Link de Depoimento</div>
                    <div className="text-xs opacity-70">Solicitar avaliação</div>
                  </div>
                </Button>
                
                <Button
                  size="lg"
                  variant="outline"
                  className="h-auto flex-col gap-3 py-6 hover:bg-accent transition-all"
                  onClick={async () => {
                    const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1';
                    const shareUrl = `${baseUrl}/share-profile/${userSlug}`;
                    // Texto com link isolado na última linha para compatibilidade com WhatsApp iOS
                    const shareText = `Confira meu perfil profissional no ImobiZap 👇\n\n${shareUrl}`;
                    
                    if (navigator.share) {
                      try {
                        await navigator.share({
                          title: 'Meu Perfil ImobiZap',
                          text: shareText,
                        });
                        toast.success("Perfil compartilhado!");
                      } catch (err) {
                        if ((err as Error).name !== 'AbortError') {
                          navigator.clipboard.writeText(shareText);
                          toast.success("Texto copiado!");
                        }
                      }
                    } else {
                      navigator.clipboard.writeText(shareText);
                      toast.success("Texto copiado com sucesso!");
                    }
                  }}
                >
                  <ExternalLink className="w-6 h-6" />
                  <div className="text-center">
                    <div className="font-semibold">Compartilhar Perfil</div>
                    <div className="text-xs opacity-70">Divulgar seu link</div>
                  </div>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Aba Métricas - Gráficos Detalhados */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-6">📈 Métricas Detalhadas</h2>
          
          {/* Gráfico Evolução - Apenas leads públicos (com imovel_id) */}
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Leads públicos por dia</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    Leads gerados nas páginas públicas (últimos 7 dias)
                  </p>
                </div>
                <span className="text-xs text-muted-foreground bg-muted px-3 py-1 rounded-full">
                  🔄 Atualização em tempo real
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {chartData.length === 0 ? (
                <div className="h-[300px] w-full flex items-center justify-center">
                  <p className="text-muted-foreground text-sm text-center max-w-md">
                    Nenhum dado disponível ainda. Seu gráfico aparecerá aqui quando houver cliques reais no seu link.
                  </p>
                </div>
              ) : (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis 
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => [`${value} leads públicos`, '']}
                        labelFormatter={(label) => `Dia ${label}`}
                      />
                      <Legend />
                      <Bar 
                        dataKey="leads" 
                        name="Leads Públicos"
                        fill="#3b82f6" 
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              {/* Nota explicativa sobre os dados do gráfico */}
              <p className="text-xs text-muted-foreground mt-4 text-center">
                Nota: o gráfico acima mostra apenas leads públicos gerados pelas páginas da ImobiZap nos últimos 7 dias. 
                As métricas totais de visualizações e cliques WhatsApp aparecem nos cards de "Métricas Gerais".
              </p>
            </CardContent>
          </Card>

          {/* Cards de Métricas de Leads */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {/* Card Total de Leads */}
            <Card className="border-l-4 border-l-cyan-500">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Leads Cadastrados
                  </CardTitle>
                  <Users className="w-5 h-5 text-cyan-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-cyan-500 mb-2">
                  {totalLeads}
                </div>
                <p className="text-xs text-muted-foreground">
                  total de clientes no CRM
                </p>
              </CardContent>
            </Card>

            {/* Card Leads Ativos */}
            <Card className="border-l-4 border-l-yellow-500">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Ativos
                  </CardTitle>
                  <UserCheck className="w-5 h-5 text-yellow-500" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-yellow-500 mb-2">
                  {activeLeads}
                </div>
                <p className="text-xs text-muted-foreground">
                  leads em andamento
                </p>
              </CardContent>
            </Card>

            {/* Card Leads Fechados */}
            <Card className="border-l-4 border-l-blue-600">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Fechados
                  </CardTitle>
                  <UserX className="w-5 h-5 text-blue-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-blue-600 mb-2">
                  {closedLeads}
                </div>
                <p className="text-xs text-muted-foreground">
                  negócios concluídos
                </p>
              </CardContent>
            </Card>

            {/* Card Badge Clicks */}
            {userBadge && (
              <Card className="border-l-4 border-l-purple-500">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Cliques no Badge
                    </CardTitle>
                    {userBadge === 'vip' ? (
                      <Diamond className="w-5 h-5 text-purple-500" />
                    ) : userBadge === 'verificado' ? (
                      <CheckCircle className="w-5 h-5 text-purple-500" />
                    ) : (
                      <Star className="w-5 h-5 text-purple-500" />
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-purple-500 mb-2">
                    {totalBadgeClicks}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    interesse no seu selo
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Gráfico de Pizza - Status dos Leads */}
          {totalLeads > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Distribuição de Leads por Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={leadsStatusData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {leadsStatusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Top imóveis por leads públicos */}
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <CardTitle>Top imóveis por leads (página pública)</CardTitle>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Imóveis que mais geraram interesse de clientes
              </p>
            </CardHeader>
            <CardContent>
              {topImoveis.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">
                    Ainda não há leads públicos vinculados a imóveis.
                  </p>
                  <p className="text-xs mt-1">
                    Divulgue seus imóveis para começar a ver este ranking!
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {topImoveis.map((imovel, index) => (
                    <div 
                      key={imovel.id}
                      className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className={`
                        flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm
                        ${index === 0 ? 'bg-amber-500 text-white' : 
                          index === 1 ? 'bg-gray-400 text-white' : 
                          index === 2 ? 'bg-amber-700 text-white' : 
                          'bg-muted-foreground/20 text-muted-foreground'}
                      `}>
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{imovel.titulo}</p>
                        {(imovel.cidade || imovel.bairro) && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="w-3 h-3" />
                            <span className="truncate">
                              {[imovel.bairro, imovel.cidade].filter(Boolean).join(' – ')}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-bold text-primary">{imovel.leadCount}</span>
                        <span className="text-xs text-muted-foreground ml-1">
                          {imovel.leadCount === 1 ? 'lead' : 'leads'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Imóveis */}
        {imoveis.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>🏠 Meus Imóveis ({imoveis.length})</CardTitle>
                {userSlug && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(`/${userSlug}`, '_blank')}
                    className="gap-2"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Ver perfil público
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {imoveis.map((imovel) => (
                <ImovelListItem key={imovel.id} imovel={imovel} />
              ))}
            </CardContent>
          </Card>
        )}

        {/* Depoimentos */}
        {/* Testimonials Section */}
        <div className="mb-8" data-reviews-section>
          <h2 className="text-2xl font-bold mb-6">⭐ Depoimentos</h2>
          <ReviewsManagerTab />
        </div>

        {/* Tabela Detalhada */}
        <Card>
          <CardHeader>
            <CardTitle>Detalhes por Link</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nenhum dado disponível ainda. Crie um link e compartilhe para começar a ver as estatísticas!
              </p>
            ) : (
              <div className="space-y-4">
                {analytics.map((item) => (
                  <div 
                    key={item.slug}
                    className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="font-mono font-semibold text-primary">/{item.slug}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Última visualização: {item.last_view_at 
                            ? new Date(item.last_view_at).toLocaleString('pt-BR')
                            : 'Nunca'
                          }
                        </p>
                      </div>
                      <div className="flex gap-6 text-sm">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-blue-500">{item.page_views}</p>
                          <p className="text-xs text-muted-foreground">Views</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-500">{item.whatsapp_clicks}</p>
                          <p className="text-xs text-muted-foreground">WhatsApp</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-purple-500">{item.vcard_downloads}</p>
                          <p className="text-xs text-muted-foreground">vCards</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ArrowLeft, MessageCircle, Eye, Download, FileDown, ChevronDown, ChevronUp, Home, User as UserIcon, Calendar, Lock, Share2, Facebook, Instagram, Mail, Users, UserCheck, UserX } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface AnalyticsData {
  slug: string;
  page_views: number;
  whatsapp_clicks: number;
  vcard_downloads: number;
  last_view_at: string | null;
}

interface ChartDataPoint {
  date: string;
  visualizacoes: number;
  cliques: number;
}

const DashboardPro = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsData[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState<string>("");
  const [userPlan, setUserPlan] = useState<string>("gratuito");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [totalLeads, setTotalLeads] = useState<number>(0);
  const [activeLeads, setActiveLeads] = useState<number>(0);
  const [closedLeads, setClosedLeads] = useState<number>(0);
  const [leadsStatusData, setLeadsStatusData] = useState<any[]>([]);
  
  // Estados para seções colapsáveis
  const [metricsOpen, setMetricsOpen] = useState(true);
  const [socialOpen, setSocialOpen] = useState(true);
  const [chartOpen, setChartOpen] = useState(true);
  const [propertiesOpen, setPropertiesOpen] = useState(true);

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
        .select('full_name, plan, avatar_url')
        .eq('id', session.user.id)
        .maybeSingle();
      
      if (profile) {
        setUserName(profile.full_name || session.user.email || "Usuário");
        setUserPlan(profile.plan || "gratuito");
        setAvatarUrl(profile.avatar_url || null);
      }

      fetchAnalytics();
    };

    checkAuth();
  }, [navigate]);

  const fetchAnalytics = async () => {
    try {
      const { data: linksData, error: linksError } = await supabase
        .from('links')
        .select(`
          id,
          slug,
          analytics (
            page_views,
            whatsapp_clicks,
            vcard_downloads,
            last_view_at
          )
        `);

      if (linksError) throw linksError;

      const formattedData: AnalyticsData[] = linksData.map((link: any) => ({
        slug: link.slug,
        page_views: link.analytics?.page_views || 0,
        whatsapp_clicks: link.analytics?.whatsapp_clicks || 0,
        vcard_downloads: link.analytics?.vcard_downloads || 0,
        last_view_at: link.analytics?.last_view_at || null,
      }));

      setAnalytics(formattedData);

      // Gera dados mock para os últimos 7 dias
      const mockChartData: ChartDataPoint[] = [];
      const today = new Date();
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        
        mockChartData.push({
          date: dateStr,
          visualizacoes: Math.floor(Math.random() * (formattedData[0]?.page_views || 10)),
          cliques: Math.floor(Math.random() * (formattedData[0]?.whatsapp_clicks || 5)),
        });
      }
      
      setChartData(mockChartData);

      // Busca estatísticas de leads
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: leadsData } = await supabase
          .from('leads')
          .select('status')
          .eq('corretor_id', session.user.id);

        if (leadsData) {
          const total = leadsData.length;
          const active = leadsData.filter(l => l.status === 'Em andamento').length;
          const closed = leadsData.filter(l => l.status === 'Fechado').length;
          const novo = leadsData.filter(l => l.status === 'Novo').length;
          const perdido = leadsData.filter(l => l.status === 'Perdido').length;

          setTotalLeads(total);
          setActiveLeads(active);
          setClosedLeads(closed);

          // Dados para o gráfico de pizza
          setLeadsStatusData([
            { name: 'Novo', value: novo, color: '#22c55e' },
            { name: 'Em andamento', value: active, color: '#eab308' },
            { name: 'Fechado', value: closed, color: '#3b82f6' },
            { name: 'Perdido', value: perdido, color: '#ef4444' }
          ].filter(item => item.value > 0));
        }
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
    link.setAttribute('download', `relatorio-imobizap-pro-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalPageViews = analytics.reduce((sum, item) => sum + item.page_views, 0);
  const totalWhatsappClicks = analytics.reduce((sum, item) => sum + item.whatsapp_clicks, 0);
  const totalVcardDownloads = analytics.reduce((sum, item) => sum + item.vcard_downloads, 0);

  // Controle de acesso por plano
  const hasStarterAccess = ['starter', 'pro', 'master'].includes(userPlan.toLowerCase());
  const hasProAccess = ['pro', 'master'].includes(userPlan.toLowerCase());
  const hasMasterAccess = userPlan.toLowerCase() === 'master';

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
        {/* Header com foto, nome e plano */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/app')}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Avatar className="h-16 w-16 border-2 border-primary">
              {avatarUrl ? (
                <AvatarImage src={avatarUrl} alt={userName} />
              ) : (
                <AvatarFallback className="bg-primary/10">
                  <UserIcon className="h-8 w-8 text-primary" />
                </AvatarFallback>
              )}
            </Avatar>
            <div>
              <h1 className="text-3xl font-bold">{userName}</h1>
              <p className="text-sm text-muted-foreground capitalize">Plano {userPlan}</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={exportToCSV}
            className="gap-2"
          >
            <FileDown className="w-4 h-4" />
            Exportar Relatório (.csv)
          </Button>
        </div>

        {/* Tabs para Master */}
        {hasMasterAccess ? (
          <Tabs defaultValue="metrics" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="metrics">📊 Métricas</TabsTrigger>
              <TabsTrigger value="scheduling">📅 Agendamentos</TabsTrigger>
            </TabsList>
            
            <TabsContent value="metrics" className="mt-6">
              <MetricsContent 
                metricsOpen={metricsOpen}
                setMetricsOpen={setMetricsOpen}
                totalWhatsappClicks={totalWhatsappClicks}
                totalPageViews={totalPageViews}
                totalVcardDownloads={totalVcardDownloads}
                totalLeads={totalLeads}
                activeLeads={activeLeads}
                closedLeads={closedLeads}
                leadsStatusData={leadsStatusData}
                socialOpen={socialOpen}
                setSocialOpen={setSocialOpen}
                hasStarterAccess={hasStarterAccess}
                chartOpen={chartOpen}
                setChartOpen={setChartOpen}
                chartData={chartData}
                propertiesOpen={propertiesOpen}
                setPropertiesOpen={setPropertiesOpen}
                hasProAccess={hasProAccess}
                analytics={analytics}
                userPlan={userPlan}
              />
            </TabsContent>

            <TabsContent value="scheduling" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Agendamentos
                  </CardTitle>
                  <CardDescription>Gerencie seus agendamentos de visitas</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-4">
                      Funcionalidade de agendamentos em desenvolvimento
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Em breve você poderá gerenciar todos os seus agendamentos por aqui
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : (
          <MetricsContent 
            metricsOpen={metricsOpen}
            setMetricsOpen={setMetricsOpen}
            totalWhatsappClicks={totalWhatsappClicks}
            totalPageViews={totalPageViews}
            totalVcardDownloads={totalVcardDownloads}
            totalLeads={totalLeads}
            activeLeads={activeLeads}
            closedLeads={closedLeads}
            leadsStatusData={leadsStatusData}
            socialOpen={socialOpen}
            setSocialOpen={setSocialOpen}
            hasStarterAccess={hasStarterAccess}
            chartOpen={chartOpen}
            setChartOpen={setChartOpen}
            chartData={chartData}
            propertiesOpen={propertiesOpen}
            setPropertiesOpen={setPropertiesOpen}
            hasProAccess={hasProAccess}
            analytics={analytics}
            userPlan={userPlan}
          />
        )}
      </div>
    </div>
  );
};

// Componente de conteúdo das métricas (reutilizado)
interface MetricsContentProps {
  metricsOpen: boolean;
  setMetricsOpen: (open: boolean) => void;
  totalWhatsappClicks: number;
  totalPageViews: number;
  totalVcardDownloads: number;
  totalLeads: number;
  activeLeads: number;
  closedLeads: number;
  leadsStatusData: any[];
  socialOpen: boolean;
  setSocialOpen: (open: boolean) => void;
  hasStarterAccess: boolean;
  chartOpen: boolean;
  setChartOpen: (open: boolean) => void;
  chartData: ChartDataPoint[];
  propertiesOpen: boolean;
  setPropertiesOpen: (open: boolean) => void;
  hasProAccess: boolean;
  analytics: AnalyticsData[];
  userPlan: string;
}

const MetricsContent = ({
  metricsOpen,
  setMetricsOpen,
  totalWhatsappClicks,
  totalPageViews,
  totalVcardDownloads,
  totalLeads,
  activeLeads,
  closedLeads,
  leadsStatusData,
  socialOpen,
  setSocialOpen,
  hasStarterAccess,
  chartOpen,
  setChartOpen,
  chartData,
  propertiesOpen,
  setPropertiesOpen,
  hasProAccess,
  analytics,
  userPlan
}: MetricsContentProps) => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      {/* Seção de Métricas Principais - Colapsável */}
      <Collapsible open={metricsOpen} onOpenChange={setMetricsOpen}>
        <Card>
          <CardHeader>
            <CollapsibleTrigger className="flex items-center justify-between w-full hover:opacity-80 transition-opacity">
              <CardTitle>📊 Métricas Principais</CardTitle>
              {metricsOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              <h3 className="text-sm font-semibold mb-4 text-muted-foreground">📊 Métricas de Links</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                {/* Card WhatsApp */}
                <Card className="border-l-4 border-l-green-500">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Cliques no WhatsApp
                      </CardTitle>
                      <MessageCircle className="w-5 h-5 text-green-500" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-green-500 mb-2">
                      {totalWhatsappClicks}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      pessoas clicaram para falar com você
                    </p>
                  </CardContent>
                </Card>

                {/* Card Visualizações */}
                <Card className="border-l-4 border-l-blue-500">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Visualizações de Página
                      </CardTitle>
                      <Eye className="w-5 h-5 text-blue-500" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-blue-500 mb-2">
                      {totalPageViews}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      visitas no seu perfil
                    </p>
                  </CardContent>
                </Card>

                {/* Card Downloads vCard */}
                <Card className="border-l-4 border-l-purple-500">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Downloads vCard
                      </CardTitle>
                      <Download className="w-5 h-5 text-purple-500" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-purple-500 mb-2">
                      {totalVcardDownloads}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      salvaram seu contato
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Cards de Métricas de Leads */}
              <h3 className="text-sm font-semibold mb-4 text-muted-foreground mt-6">👥 Métricas de Leads</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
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
              </div>

              {/* Gráfico de Pizza - Status dos Leads */}
              {totalLeads > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Distribuição de Leads por Status</h3>
                  <div className="h-[300px] w-full border border-border rounded-lg p-4">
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
                </div>
              )}

              {/* Observação de Transparência */}
              <div className="px-4 py-3 bg-muted/30 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground flex items-start gap-2">
                  <span className="text-yellow-600 dark:text-yellow-500">⚠️</span>
                  <span>
                    <strong>Observação:</strong> pessoas direcionadas ao WhatsApp ≠ conversas iniciadas.
                    O cliente pode abrir o WhatsApp sem necessariamente enviar a mensagem automática.
                  </span>
                </p>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Seção Redes Sociais - Apenas Starter+ */}
      <Collapsible open={socialOpen} onOpenChange={setSocialOpen}>
        <Card>
          <CardHeader>
            <CollapsibleTrigger className="flex items-center justify-between w-full hover:opacity-80 transition-opacity">
              <div className="flex items-center gap-2">
                <CardTitle>🌐 Compartilhamento em Redes Sociais</CardTitle>
                {!hasStarterAccess && <Lock className="w-4 h-4 text-muted-foreground" />}
              </div>
              {socialOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              {hasStarterAccess ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Button variant="outline" className="gap-2 justify-start">
                    <Share2 className="w-4 h-4" />
                    Compartilhar Link
                  </Button>
                  <Button variant="outline" className="gap-2 justify-start">
                    <Facebook className="w-4 h-4 text-blue-600" />
                    Facebook
                  </Button>
                  <Button variant="outline" className="gap-2 justify-start">
                    <Instagram className="w-4 h-4 text-pink-600" />
                    Instagram
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Lock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">
                    Compartilhamento em redes sociais disponível apenas para planos Starter ou superior
                  </p>
                  <Button onClick={() => navigate('/planos')}>
                    Fazer Upgrade
                  </Button>
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Gráfico de Evolução - Colapsável */}
      <Collapsible open={chartOpen} onOpenChange={setChartOpen}>
        <Card>
          <CardHeader>
            <CollapsibleTrigger className="flex items-center justify-between w-full hover:opacity-80 transition-opacity">
              <CardTitle>📈 Evolução dos últimos 7 dias</CardTitle>
              {chartOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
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
                    />
                    <Legend />
                    <Bar 
                      dataKey="visualizacoes" 
                      name="Visualizações" 
                      fill="#3b82f6" 
                      radius={[8, 8, 0, 0]}
                    />
                    <Bar 
                      dataKey="cliques" 
                      name="Cliques WhatsApp" 
                      fill="#22c55e" 
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Tabela de Imóveis - Apenas Pro+ */}
      <Collapsible open={propertiesOpen} onOpenChange={setPropertiesOpen}>
        <Card>
          <CardHeader>
            <CollapsibleTrigger className="flex items-center justify-between w-full hover:opacity-80 transition-opacity">
              <div className="flex items-center gap-2">
                <CardTitle>🏠 Detalhes por Link / Imóvel</CardTitle>
                {!hasProAccess && <Lock className="w-4 h-4 text-muted-foreground" />}
              </div>
              {propertiesOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </CollapsibleTrigger>
            <CardDescription className="mt-2">
              {hasProAccess ? 'Métricas individuais de cada link' : 'Disponível apenas para planos Pro ou superior'}
            </CardDescription>
          </CardHeader>
          <CollapsibleContent>
            <CardContent>
              {hasProAccess ? (
                analytics.length === 0 ? (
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
                )
              ) : (
                <div className="text-center py-12">
                  <Home className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-2">
                    Tabela de imóveis com métricas individuais
                  </p>
                  <p className="text-sm text-muted-foreground mb-6">
                    Disponível apenas para planos Pro ou Master
                  </p>
                  <Button onClick={() => navigate('/planos')}>
                    Fazer Upgrade para Pro
                  </Button>
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
};

export default DashboardPro;
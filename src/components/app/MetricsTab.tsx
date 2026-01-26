import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Eye, MessageCircle, Users, Globe, HelpCircle, TrendingUp, Share2, Lightbulb } from "lucide-react";
import { MetricsKPISkeleton, ChartSkeleton, RankingSkeleton } from "./LoadingSkeletons";
import { MetricsEmptyState } from "./EmptyStates";
import { toast } from "sonner";
import { FeaturedPropertyMetrics } from "./FeaturedPropertyMetrics";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";

interface MetricsTabProps {
  userId: string;
  linkId?: string;
  profileSlug?: string;
}

interface ChartDataPoint {
  date: string;
  leads: number;
}

interface TopImovelData {
  imovelId: string;
  titulo: string;
  cidade: string | null;
  bairro: string | null;
  leadsCount: number;
}

export const MetricsTab = ({ userId, linkId, profileSlug }: MetricsTabProps) => {
  const [metrics, setMetrics] = useState({
    whatsappClicks: 0,
    pageViews: 0,
    totalLeads: 0,
    publicLeads: 0
  });
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [topImoveis, setTopImoveis] = useState<TopImovelData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      if (!linkId) {
        setLoading(false);
        return;
      }

      try {
        // Buscar métricas totais
        const { data } = await supabase
          .from('analytics')
          .select('whatsapp_clicks, total_page_views')
          .eq('link_id', linkId)
          .maybeSingle();

        // Buscar contagem total de leads
        const { count: leadsCount } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('corretor_id', userId);

        // Buscar contagem de leads públicos (com imovel_id)
        const { count: publicLeadsCount } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('corretor_id', userId)
          .not('imovel_id', 'is', null);

        if (data) {
          setMetrics({
            whatsappClicks: data.whatsapp_clicks || 0,
            pageViews: data.total_page_views || 0,
            totalLeads: leadsCount || 0,
            publicLeads: publicLeadsCount || 0
          });
        } else {
          setMetrics({
            whatsappClicks: 0,
            pageViews: 0,
            totalLeads: leadsCount || 0,
            publicLeads: publicLeadsCount || 0
          });
        }

        // Buscar leads dos últimos 7 dias para o gráfico
        const today = new Date();
        const sevenDaysAgo = startOfDay(subDays(today, 6));
        
        const { data: leadsData } = await supabase
          .from('leads')
          .select('created_at')
          .eq('corretor_id', userId)
          .gte('created_at', sevenDaysAgo.toISOString())
          .lte('created_at', endOfDay(today).toISOString());

        // Gerar dados dos últimos 7 dias - APENAS LEADS PÚBLICOS
        // Visualizações e cliques continuam como totais nos cards acima
        const last7Days: ChartDataPoint[] = [];
        
        for (let i = 6; i >= 0; i--) {
          const date = subDays(today, i);
          const dateStr = format(date, 'dd/MM', { locale: ptBR });
          const dayStart = startOfDay(date);
          const dayEnd = endOfDay(date);
          
          // Contar leads criados nesse dia
          const leadsOnDay = leadsData?.filter(lead => {
            const leadDate = new Date(lead.created_at);
            return leadDate >= dayStart && leadDate <= dayEnd;
          }).length || 0;
          
          last7Days.push({
            date: dateStr,
            leads: leadsOnDay
          });
        }
        
        setChartData(last7Days);

        // Buscar top imóveis por leads públicos (últimos 7 dias)
        const { data: publicLeadsForRanking } = await supabase
          .from('leads')
          .select('imovel_id')
          .eq('corretor_id', userId)
          .not('imovel_id', 'is', null)
          .gte('created_at', sevenDaysAgo.toISOString())
          .lte('created_at', endOfDay(today).toISOString());

        if (publicLeadsForRanking && publicLeadsForRanking.length > 0) {
          // Agrupar por imovel_id e contar
          const countsByImovel: Record<string, number> = {};
          publicLeadsForRanking.forEach(lead => {
            if (lead.imovel_id) {
              countsByImovel[lead.imovel_id] = (countsByImovel[lead.imovel_id] || 0) + 1;
            }
          });

          // Ordenar por contagem e pegar top 5
          const topIds = Object.entries(countsByImovel)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

          if (topIds.length > 0) {
            // Buscar dados dos imóveis
            const { data: imoveisData } = await supabase
              .from('imoveis')
              .select('id, titulo, cidade, bairro')
              .in('id', topIds.map(([id]) => id));

            if (imoveisData) {
              const ranking: TopImovelData[] = topIds.map(([imovelId, count]) => {
                const imovel = imoveisData.find(i => i.id === imovelId);
                return {
                  imovelId,
                  titulo: imovel?.titulo || 'Imóvel',
                  cidade: imovel?.cidade || null,
                  bairro: imovel?.bairro || null,
                  leadsCount: count
                };
              });
              setTopImoveis(ranking);
            }
          } else {
            setTopImoveis([]);
          }
        } else {
          setTopImoveis([]);
        }
      } catch (error) {
        console.error('Erro ao carregar métricas:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();

    // Realtime subscription
    const channel = supabase
      .channel('metrics-updates')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'analytics',
        filter: `link_id=eq.${linkId}`
      }, () => {
        fetchMetrics();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'leads',
        filter: `corretor_id=eq.${userId}`
      }, () => {
        fetchMetrics();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [linkId, userId]);

  const handleCopyLink = () => {
    if (profileSlug) {
      const url = `https://imobizap.app/${profileSlug}`;
      navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <MetricsKPISkeleton />
        <ChartSkeleton />
        <RankingSkeleton />
      </div>
    );
  }

  const hasAnyData = chartData.some(d => d.leads > 0);
  const hasAnyMetrics = metrics.pageViews > 0 || metrics.whatsappClicks > 0 || metrics.totalLeads > 0;

  // Empty state quando não há métricas
  if (!hasAnyMetrics && !hasAnyData) {
    return <MetricsEmptyState onCopyLink={profileSlug ? handleCopyLink : undefined} />;
  }

  return (
    <div className="space-y-6">
      {/* Seção do Imóvel Patrocinado - Nova funcionalidade ImobiZap Growth */}
      <FeaturedPropertyMetrics userId={userId} />

      {/* Metrics Section Header */}
      <div className="px-1">
        <h2 className="text-lg font-semibold">Métricas Gerais do Perfil</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Acompanhe o desempenho do seu perfil profissional. Os gráficos mostram os últimos 7 dias de leads públicos; os totais acumulam desde o início.
        </p>
      </div>

      {/* Cards de Métricas - 4 colunas (vCards removido) */}
      <TooltipProvider delayDuration={300}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <Card className="border-l-4 border-l-blue-500 cursor-help">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardDescription className="text-xs text-muted-foreground flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    Visualizações
                    <HelpCircle className="h-3 w-3 text-muted-foreground/50" />
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-3xl md:text-4xl font-bold text-blue-600">{metrics.pageViews}</p>
                  <p className="text-xs text-muted-foreground mt-1">Total desde o início</p>
                </CardContent>
              </Card>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-[200px]">
              <p className="text-xs">Vezes que seu perfil público foi acessado</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Card className="border-l-4 border-l-green-500 cursor-help">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardDescription className="text-xs text-muted-foreground flex items-center gap-1">
                    <MessageCircle className="h-3 w-3" />
                    Cliques WhatsApp
                    <HelpCircle className="h-3 w-3 text-muted-foreground/50" />
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-3xl md:text-4xl font-bold text-green-600">{metrics.whatsappClicks}</p>
                  <p className="text-xs text-muted-foreground mt-1">Total desde o início</p>
                </CardContent>
              </Card>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-[200px]">
              <p className="text-xs">Vezes que clicaram para falar com você</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Card className="border-l-4 border-l-cyan-500 cursor-help">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardDescription className="text-xs text-muted-foreground flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    Total de Leads
                    <HelpCircle className="h-3 w-3 text-muted-foreground/50" />
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-3xl md:text-4xl font-bold text-cyan-600">{metrics.totalLeads}</p>
                  <p className="text-xs text-muted-foreground mt-1">Públicos + manuais</p>
                </CardContent>
              </Card>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-[220px]">
              <p className="text-xs">Todos os seus leads (do site + adicionados manualmente)</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Card className="border-l-4 border-l-teal-500 cursor-help">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardDescription className="text-xs text-muted-foreground flex items-center gap-1">
                    <Globe className="h-3 w-3" />
                    Leads do Site
                    <HelpCircle className="h-3 w-3 text-muted-foreground/50" />
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-3xl md:text-4xl font-bold text-teal-600">{metrics.publicLeads}</p>
                  <p className="text-xs text-muted-foreground mt-1">Via páginas públicas</p>
                </CardContent>
              </Card>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-[200px]">
              <p className="text-xs">Leads gerados através das suas páginas públicas</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>

      {/* Gráfico de Evolução - Últimos 7 dias - APENAS LEADS PÚBLICOS */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            📈 Leads públicos por dia
          </CardTitle>
          <CardDescription>
            Leads gerados nas páginas públicas (últimos 7 dias)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasAnyData ? (
            <div className="h-[250px] flex items-center justify-center">
              <p className="text-sm text-muted-foreground text-center max-w-md">
                Sem leads públicos ainda. O gráfico aparecerá quando houver leads gerados nas suas páginas públicas.
              </p>
            </div>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    tickLine={false}
                  />
                  <YAxis 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <RechartsTooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                    formatter={(value: number) => [`${value} leads públicos`, '']}
                    labelFormatter={(label) => `Dia ${label}`}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar 
                    dataKey="leads" 
                    name="Leads Públicos" 
                    fill="#06b6d4" 
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Imóveis por Leads */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            Top imóveis por leads (últimos 7 dias)
          </CardTitle>
          <CardDescription>
            Ranking dos imóveis que mais geraram leads pelas páginas públicas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topImoveis.length === 0 ? (
            <div className="py-6 px-4 bg-muted/30 rounded-lg border border-border text-center">
              <p className="text-sm text-muted-foreground">
                Ainda nenhum imóvel recebeu leads pelas páginas públicas nos últimos 7 dias.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {topImoveis.map((imovel, index) => {
                const position = index + 1;
                const getMedalIcon = () => {
                  if (position === 1) return <Medal className="h-5 w-5 text-amber-500" />;
                  if (position === 2) return <Medal className="h-5 w-5 text-slate-400" />;
                  if (position === 3) return <Medal className="h-5 w-5 text-amber-700" />;
                  return <span className="w-5 h-5 flex items-center justify-center text-sm font-medium text-muted-foreground">#{position}</span>;
                };
                
                const location = [imovel.bairro, imovel.cidade].filter(Boolean).join(', ');
                
                return (
                  <div 
                    key={imovel.imovelId} 
                    className={`flex items-center gap-3 p-3 rounded-lg border ${
                      position <= 3 ? 'bg-muted/50 border-border' : 'bg-background border-border/50'
                    }`}
                  >
                    <div className="flex-shrink-0">
                      {getMedalIcon()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{imovel.titulo}</p>
                      {location && (
                        <p className="text-xs text-muted-foreground truncate">{location}</p>
                      )}
                    </div>
                    <Badge variant="secondary" className="flex-shrink-0 bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400">
                      {imovel.leadsCount} {imovel.leadsCount === 1 ? 'lead' : 'leads'}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Card de Dicas */}
      <Card className="border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50/50 to-background dark:from-amber-950/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            Dicas para aumentar suas métricas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-0.5">✅</span>
              <span>Compartilhe seu link em redes sociais e WhatsApp</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-0.5">✅</span>
              <span>Adicione seu link na bio do Instagram</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-0.5">✅</span>
              <span>Imprima QR codes para eventos e portas abertas</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-0.5">✅</span>
              <span>Use os imóveis patrocinados para destacar lançamentos</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 mt-0.5">🎯</span>
              <span><strong>Em breve:</strong> Lance campanhas pagas e acompanhe o ROI aqui</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      <div className="px-4 py-3 bg-muted/30 rounded-lg border border-border">
        <p className="text-xs text-muted-foreground">
          💡 <strong>Como ler as métricas:</strong> O gráfico acima mostra leads gerados nos últimos 7 dias.
          Os números nos cards representam totais acumulados desde o início do seu perfil.
        </p>
      </div>
    </div>
  );
};

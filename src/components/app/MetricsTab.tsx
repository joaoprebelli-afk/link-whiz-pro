import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface MetricsTabProps {
  userId: string;
  linkId?: string;
}

interface ChartDataPoint {
  date: string;
  visualizacoes: number;
  cliques: number;
  leads: number;
}

export const MetricsTab = ({ userId, linkId }: MetricsTabProps) => {
  const [metrics, setMetrics] = useState({
    whatsappClicks: 0,
    pageViews: 0,
    vcardDownloads: 0,
    totalLeads: 0
  });
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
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
          .select('whatsapp_clicks, total_page_views, vcard_downloads')
          .eq('link_id', linkId)
          .maybeSingle();

        // Buscar contagem total de leads
        const { count: leadsCount } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('corretor_id', userId);

        if (data) {
          setMetrics({
            whatsappClicks: data.whatsapp_clicks || 0,
            pageViews: data.total_page_views || 0,
            vcardDownloads: data.vcard_downloads || 0,
            totalLeads: leadsCount || 0
          });
        } else {
          setMetrics({
            whatsappClicks: 0,
            pageViews: 0,
            vcardDownloads: 0,
            totalLeads: leadsCount || 0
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

        // Gerar dados dos últimos 7 dias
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

          // Para visualizações e cliques, distribuir proporcionalmente se só temos totais
          // Como não temos histórico diário real, mostramos 0 para dias passados
          // e os totais apenas se for hoje (para indicar que são totais acumulados)
          const isToday = i === 0;
          
          last7Days.push({
            date: dateStr,
            visualizacoes: isToday ? (data?.total_page_views || 0) : 0,
            cliques: isToday ? (data?.whatsapp_clicks || 0) : 0,
            leads: leadsOnDay
          });
        }
        
        setChartData(last7Days);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-pulse text-muted-foreground">Carregando métricas...</div>
      </div>
    );
  }

  const hasAnyData = chartData.some(d => d.visualizacoes > 0 || d.cliques > 0 || d.leads > 0);

  return (
    <div className="space-y-6">
      {/* Cards de Métricas - Números maiores no mobile */}
      <div className="grid grid-cols-2 gap-3 md:gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-xs text-muted-foreground">Visualizações</CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-3xl md:text-4xl font-bold text-blue-600">{metrics.pageViews}</p>
            <p className="text-xs text-muted-foreground mt-1">Total acumulado</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-xs text-muted-foreground">Cliques WhatsApp</CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-3xl md:text-4xl font-bold text-green-600">{metrics.whatsappClicks}</p>
            <p className="text-xs text-muted-foreground mt-1">Contatos iniciados</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-xs text-muted-foreground">vCards</CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-3xl md:text-4xl font-bold text-purple-600">{metrics.vcardDownloads}</p>
            <p className="text-xs text-muted-foreground mt-1">Downloads</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-cyan-500">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-xs text-muted-foreground">Leads</CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-3xl md:text-4xl font-bold text-cyan-600">{metrics.totalLeads}</p>
            <p className="text-xs text-muted-foreground mt-1">Total cadastrados</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Evolução - Últimos 7 dias */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            📈 Evolução (Últimos 7 dias)
          </CardTitle>
          <CardDescription>
            Leads criados por dia • Visualizações e cliques são totais acumulados
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasAnyData ? (
            <div className="h-[250px] flex items-center justify-center">
              <p className="text-sm text-muted-foreground text-center max-w-md">
                Sem dados ainda. O gráfico aparecerá quando houver visualizações ou leads no seu perfil.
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
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar 
                    dataKey="leads" 
                    name="Leads" 
                    fill="#06b6d4" 
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar 
                    dataKey="visualizacoes" 
                    name="Visualizações" 
                    fill="#3b82f6" 
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar 
                    dataKey="cliques" 
                    name="Cliques WhatsApp" 
                    fill="#22c55e" 
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="px-4 py-3 bg-muted/30 rounded-lg border border-border">
        <p className="text-xs text-muted-foreground">
          💡 <strong>Nota:</strong> Direcionar ao WhatsApp não significa que a conversa foi iniciada.
          O gráfico mostra leads por dia (dados reais) e totais acumulados de visualizações/cliques.
        </p>
      </div>
    </div>
  );
};

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface MetricsTabProps {
  userId: string;
  linkId?: string;
}

interface ChartDataPoint {
  date: string;
  visualizacoes: number;
  cliques: number;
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
        // Buscar métricas atuais
        const { data } = await supabase
          .from('analytics')
          .select('whatsapp_clicks, total_page_views, vcard_downloads')
          .eq('link_id', linkId)
          .maybeSingle();

        // Buscar contagem de leads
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
        }

        // Gerar dados dos últimos 7 dias (mock por enquanto, pode ser expandido com histórico real)
        const last7Days: ChartDataPoint[] = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(date.getDate() - i);
          const dateStr = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
          
          // Se for hoje, usar dados reais, senão 0
          if (i === 0) {
            last7Days.push({
              date: dateStr,
              visualizacoes: data?.total_page_views || 0,
              cliques: data?.whatsapp_clicks || 0
            });
          } else {
            last7Days.push({
              date: dateStr,
              visualizacoes: 0,
              cliques: 0
            });
          }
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Visualizações</CardDescription>
            <CardTitle className="text-2xl">{metrics.pageViews}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Total de visitas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Cliques WhatsApp</CardDescription>
            <CardTitle className="text-2xl">{metrics.whatsappClicks}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Contatos iniciados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">vCards</CardDescription>
            <CardTitle className="text-2xl">{metrics.vcardDownloads}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Downloads</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Leads</CardDescription>
            <CardTitle className="text-2xl">{metrics.totalLeads}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Total cadastrados</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Evolução */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">📈 Evolução (Últimos 7 dias)</CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.every(d => d.visualizacoes === 0 && d.cliques === 0) ? (
            <div className="h-[250px] flex items-center justify-center">
              <p className="text-sm text-muted-foreground text-center max-w-md">
                Sem dados ainda. O gráfico aparecerá quando houver visualizações no seu link.
              </p>
            </div>
          ) : (
            <div className="h-[250px] w-full">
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
          )}
        </CardContent>
      </Card>

      <div className="px-4 py-3 bg-muted/30 rounded-lg border border-border">
        <p className="text-xs text-muted-foreground">
          💡 <strong>Nota:</strong> Direcionar ao WhatsApp não significa que a conversa foi iniciada.
          Isso apenas indica que o visitante clicou no botão e foi redirecionado.
        </p>
      </div>
    </div>
  );
};

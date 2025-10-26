import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, Eye, MessageCircle, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface AnalyticsWidgetProps {
  userId: string;
  linkId?: string;
}

export const AnalyticsWidget = ({ userId, linkId }: AnalyticsWidgetProps) => {
  const [stats, setStats] = useState({
    pageViews: 0,
    whatsappClicks: 0,
    leads: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        // Fetch analytics data
        if (linkId) {
          const { data: analyticsData } = await supabase
            .from('analytics')
            .select('total_page_views, whatsapp_clicks')
            .eq('link_id', linkId)
            .maybeSingle();

          if (analyticsData) {
            setStats(prev => ({
              ...prev,
              pageViews: analyticsData.total_page_views || 0,
              whatsappClicks: analyticsData.whatsapp_clicks || 0
            }));
          }
        }

        // Fetch leads count
        const { count: leadsCount } = await supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('corretor_id', userId);

        setStats(prev => ({
          ...prev,
          leads: leadsCount || 0
        }));

      } catch (error) {
        console.error('Erro ao carregar analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();

    // Setup realtime subscription for leads
    const channel = supabase
      .channel('analytics-widget')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'leads',
        filter: `corretor_id=eq.${userId}`
      }, () => {
        // Refetch on leads changes
        fetchAnalytics();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, linkId]);

  if (loading) {
    return (
      <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
        <CardContent className="py-4">
          <div className="flex items-center justify-center">
            <div className="animate-pulse text-sm text-muted-foreground">
              Carregando estatísticas...
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20 shadow-sm">
      <CardContent className="py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-foreground">Resumo esta semana</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-muted-foreground" />
              <span className="font-semibold">{stats.pageViews}</span>
              <span className="text-muted-foreground hidden sm:inline">visitas</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              <span className="font-semibold">{stats.whatsappClicks}</span>
              <span className="text-muted-foreground hidden sm:inline">cliques</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-500" />
              <span className="font-semibold">{stats.leads}</span>
              <span className="text-muted-foreground hidden sm:inline">leads</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

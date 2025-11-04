import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface RealTimeMetricsProps {
  linkId: string;
  userId: string;
}

interface Metrics {
  pageViews: number;
  whatsappClicks: number;
  vcardDownloads: number;
  totalLeads: number;
}

export const RealTimeMetrics = ({ linkId, userId }: RealTimeMetricsProps) => {
  const [metrics, setMetrics] = useState<Metrics>({
    pageViews: 0,
    whatsappClicks: 0,
    vcardDownloads: 0,
    totalLeads: 0
  });

  useEffect(() => {
    // Initial fetch
    fetchMetrics();

    // Set up realtime subscription for analytics
    const analyticsChannel = supabase
      .channel('analytics-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'analytics',
          filter: `link_id=eq.${linkId}`
        },
        () => {
          fetchMetrics();
        }
      )
      .subscribe();

    // Set up realtime subscription for leads
    const leadsChannel = supabase
      .channel('leads-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leads',
          filter: `corretor_id=eq.${userId}`
        },
        () => {
          fetchMetrics();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(analyticsChannel);
      supabase.removeChannel(leadsChannel);
    };
  }, [linkId, userId]);

  const fetchMetrics = async () => {
    // Fetch analytics
    const { data: analyticsData } = await supabase
      .from('analytics')
      .select('total_page_views, whatsapp_clicks, vcard_downloads')
      .eq('link_id', linkId)
      .maybeSingle();

    // Fetch leads count
    const { count: leadsCount } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('corretor_id', userId);

    setMetrics({
      pageViews: analyticsData?.total_page_views || 0,
      whatsappClicks: analyticsData?.whatsapp_clicks || 0,
      vcardDownloads: analyticsData?.vcard_downloads || 0,
      totalLeads: leadsCount || 0
    });
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
          <p className="text-xs text-muted-foreground">Downloads de contato</p>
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
  );
};

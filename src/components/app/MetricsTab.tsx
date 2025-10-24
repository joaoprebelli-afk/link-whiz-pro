import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface MetricsTabProps {
  userId: string;
  linkId?: string;
}

export const MetricsTab = ({ userId, linkId }: MetricsTabProps) => {
  const [metrics, setMetrics] = useState({
    whatsappClicks: 0,
    pageViews: 0,
    vcardDownloads: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      if (!linkId) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await supabase
          .from('analytics')
          .select('whatsapp_clicks, total_page_views, vcard_downloads')
          .eq('link_id', linkId)
          .maybeSingle();

        if (data) {
          setMetrics({
            whatsappClicks: data.whatsapp_clicks || 0,
            pageViews: data.total_page_views || 0,
            vcardDownloads: data.vcard_downloads || 0
          });
        }
      } catch (error) {
        console.error('Erro ao carregar métricas:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, [linkId]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Cliques WhatsApp</CardDescription>
            <CardTitle className="text-2xl">{metrics.whatsappClicks}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Últimos 7 dias</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Visualizações</CardDescription>
            <CardTitle className="text-2xl">{metrics.pageViews}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Últimos 7 dias</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">vCards baixados</CardDescription>
            <CardTitle className="text-2xl">{metrics.vcardDownloads}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Últimos 7 dias</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Taxa conversão</CardDescription>
            <CardTitle className="text-2xl">
              {metrics.pageViews > 0 
                ? `${Math.round((metrics.whatsappClicks / metrics.pageViews) * 100)}%`
                : '0%'
              }
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Cliques / Visualizações</p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 px-4 py-3 bg-muted/30 rounded-lg border border-border">
        <p className="text-xs text-muted-foreground">
          💡 <strong>Nota:</strong> Direcionar ao WhatsApp não significa que a conversa foi iniciada.
          Isso apenas indica que o visitante clicou no botão e foi redirecionado.
        </p>
      </div>
    </div>
  );
};

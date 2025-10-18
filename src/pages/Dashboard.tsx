import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft } from "lucide-react";

interface AnalyticsData {
  slug: string;
  page_views: number;
  whatsapp_clicks: number;
  vcard_downloads: number;
  last_view_at: string | null;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
        return;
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
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Nunca';
    return new Date(dateString).toLocaleString('pt-BR');
  };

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
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/app')}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-3xl font-bold">Dashboard de Métricas</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Estatísticas dos seus Links</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nenhum dado disponível ainda. Crie um link e compartilhe para começar a ver as estatísticas!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Slug</TableHead>
                      <TableHead className="text-center">Page Views</TableHead>
                      <TableHead className="text-center">Cliques WhatsApp</TableHead>
                      <TableHead className="text-center">Downloads vCard</TableHead>
                      <TableHead>Última Visualização</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analytics.map((item) => (
                      <TableRow key={item.slug}>
                        <TableCell className="font-medium">{item.slug}</TableCell>
                        <TableCell className="text-center">{item.page_views}</TableCell>
                        <TableCell className="text-center">{item.whatsapp_clicks}</TableCell>
                        <TableCell className="text-center">{item.vcard_downloads}</TableCell>
                        <TableCell>{formatDate(item.last_view_at)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Eye, MousePointer, MessageCircle, Users, TrendingUp, DollarSign, Target } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";

interface FeaturedPropertyMetricsProps {
  userId: string;
}

interface FeaturedImovel {
  id: string;
  titulo: string;
  bairro: string | null;
  cidade: string | null;
  preco: number;
  foto_capa: string | null;
  fotos: string[];
  featured_since: string | null;
}

interface FeaturedMetrics {
  id: string;
  views: number;
  ad_clicks: number;
  whatsapp_clicks: number;
  leads_public: number;
  ad_spend: number;
  source: string;
  campaign_start_date: string;
  campaign_end_date: string | null;
}

export const FeaturedPropertyMetrics = ({ userId }: FeaturedPropertyMetricsProps) => {
  const [featuredImovel, setFeaturedImovel] = useState<FeaturedImovel | null>(null);
  const [metrics, setMetrics] = useState<FeaturedMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedProperty();
  }, [userId]);

  const fetchFeaturedProperty = async () => {
    try {
      // Buscar imóvel patrocinado
      const { data: imovelData, error: imovelError } = await supabase
        .from('imoveis')
        .select('id, titulo, bairro, cidade, preco, foto_capa, fotos, featured_since')
        .eq('corretor_id', userId)
        .eq('is_featured', true)
        .maybeSingle();

      if (imovelError) throw imovelError;

      if (imovelData) {
        setFeaturedImovel(imovelData);

        // Buscar métricas do imóvel patrocinado
        const { data: metricsData, error: metricsError } = await supabase
          .from('featured_property_metrics')
          .select('*')
          .eq('corretor_id', userId)
          .eq('imovel_id', imovelData.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (metricsError && metricsError.code !== 'PGRST116') throw metricsError;

        setMetrics(metricsData);
      } else {
        setFeaturedImovel(null);
        setMetrics(null);
      }
    } catch (error) {
      console.error('Erro ao carregar imóvel patrocinado:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0
    }).format(price);
  };

  // Calcular CPL (Custo por Lead)
  const calculateCPL = () => {
    if (!metrics || metrics.leads_public === 0 || metrics.ad_spend === 0) return null;
    return metrics.ad_spend / metrics.leads_public;
  };

  // Calcular taxa de conversão (leads / views)
  const calculateConversionRate = () => {
    if (!metrics || metrics.views === 0) return 0;
    return (metrics.leads_public / metrics.views) * 100;
  };

  if (loading) {
    return (
      <Card className="border-2 border-amber-500/30 bg-gradient-to-br from-amber-50/50 to-background dark:from-amber-950/20">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
            <Skeleton className="h-6 w-48" />
          </div>
          <Skeleton className="h-4 w-64 mt-1" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Empty state - sem imóvel patrocinado
  if (!featuredImovel) {
    return (
      <Card className="border-2 border-dashed border-amber-500/40 bg-gradient-to-br from-amber-50/30 to-background dark:from-amber-950/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Star className="h-5 w-5 text-amber-500" />
            Imóvel Patrocinado ⭐
          </CardTitle>
          <CardDescription>
            Métricas exclusivas do seu imóvel em campanha
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="py-8 px-4 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <Star className="h-8 w-8 text-amber-500" />
            </div>
            <div>
              <p className="font-medium text-foreground">Nenhum imóvel patrocinado</p>
              <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                Marque um imóvel como patrocinado na aba "Imóveis" para acompanhar métricas exclusivas de campanha e ROI.
              </p>
            </div>
            <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
              ImobiZap Growth
            </Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  const cpl = calculateCPL();
  const conversionRate = calculateConversionRate();
  const coverImage = featuredImovel.foto_capa || featuredImovel.fotos?.[0];
  const location = [featuredImovel.bairro, featuredImovel.cidade].filter(Boolean).join(', ');

  return (
    <Card className="border-2 border-amber-500/30 bg-gradient-to-br from-amber-50/50 to-background dark:from-amber-950/20">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
            Imóvel Patrocinado ⭐
          </CardTitle>
          <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
            ImobiZap Growth
          </Badge>
        </div>
        <CardDescription>
          Métricas exclusivas do seu imóvel em campanha
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Card do Imóvel */}
        <div className="flex gap-4 p-4 rounded-lg bg-background border border-border">
          {coverImage && (
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-lg overflow-hidden flex-shrink-0">
              <img
                src={coverImage}
                alt={featuredImovel.titulo}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm md:text-base truncate">{featuredImovel.titulo}</h3>
            {location && (
              <p className="text-xs md:text-sm text-muted-foreground truncate">{location}</p>
            )}
            <p className="text-lg font-bold text-primary mt-1">{formatPrice(featuredImovel.preco)}</p>
            {featuredImovel.featured_since && (
              <div className="text-xs text-muted-foreground mt-2 space-y-0.5">
                <p>
                  Patrocinado desde {format(new Date(featuredImovel.featured_since), "dd/MM/yyyy", { locale: ptBR })}
                </p>
                <p>
                  Troca disponível em {format(new Date(new Date(featuredImovel.featured_since).getTime() + 7 * 24 * 60 * 60 * 1000), "dd/MM/yyyy", { locale: ptBR })}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Métricas do Patrocinado */}
        {metrics ? (
          <>
            {/* KPIs principais */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
                <div className="flex items-center gap-2 mb-1">
                  <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs text-blue-700 dark:text-blue-300">Visualizações</span>
                </div>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{metrics.views}</p>
              </div>

              <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800">
                <div className="flex items-center gap-2 mb-1">
                  <MousePointer className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  <span className="text-xs text-purple-700 dark:text-purple-300">Cliques Anúncio</span>
                </div>
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{metrics.ad_clicks}</p>
              </div>

              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-2 mb-1">
                  <MessageCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                  <span className="text-xs text-green-700 dark:text-green-300">WhatsApp</span>
                </div>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{metrics.whatsapp_clicks}</p>
              </div>

              <div className="p-3 rounded-lg bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  <span className="text-xs text-cyan-700 dark:text-cyan-300">Leads</span>
                </div>
                <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{metrics.leads_public}</p>
              </div>
            </div>

            {/* Funil Visual */}
            <div className="p-4 rounded-lg bg-muted/50 border border-border">
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                Funil de Conversão
              </h4>
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <div className="flex-1 min-w-[80px] text-center">
                  <div className="h-2 bg-blue-500 rounded-l-full" style={{ width: '100%' }} />
                  <p className="text-xs text-muted-foreground mt-1">Views</p>
                  <p className="text-sm font-semibold">{metrics.views}</p>
                </div>
                <div className="text-muted-foreground">→</div>
                <div className="flex-1 min-w-[80px] text-center">
                  <div className="h-2 bg-purple-500" style={{ width: metrics.views > 0 ? `${Math.max((metrics.ad_clicks / metrics.views) * 100, 5)}%` : '5%' }} />
                  <p className="text-xs text-muted-foreground mt-1">Cliques</p>
                  <p className="text-sm font-semibold">{metrics.ad_clicks}</p>
                </div>
                <div className="text-muted-foreground">→</div>
                <div className="flex-1 min-w-[80px] text-center">
                  <div className="h-2 bg-green-500" style={{ width: metrics.ad_clicks > 0 ? `${Math.max((metrics.whatsapp_clicks / metrics.ad_clicks) * 100, 5)}%` : '5%' }} />
                  <p className="text-xs text-muted-foreground mt-1">WhatsApp</p>
                  <p className="text-sm font-semibold">{metrics.whatsapp_clicks}</p>
                </div>
                <div className="text-muted-foreground">→</div>
                <div className="flex-1 min-w-[80px] text-center">
                  <div className="h-2 bg-cyan-500 rounded-r-full" style={{ width: metrics.whatsapp_clicks > 0 ? `${Math.max((metrics.leads_public / metrics.whatsapp_clicks) * 100, 5)}%` : '5%' }} />
                  <p className="text-xs text-muted-foreground mt-1">Leads</p>
                  <p className="text-sm font-semibold">{metrics.leads_public}</p>
                </div>
              </div>
            </div>

            {/* ROI e CPL (se houver ad_spend) */}
            {metrics.ad_spend > 0 && (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-sm font-medium text-amber-700 dark:text-amber-300">Investido</span>
                  </div>
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                    {formatPrice(metrics.ad_spend)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Fonte: {metrics.source === 'meta_ads' ? 'Meta Ads' : 'Orgânico'}
                  </p>
                </div>

                {cpl !== null && (
                  <div className="p-4 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      <span className="text-sm font-medium text-rose-700 dark:text-rose-300">CPL</span>
                    </div>
                    <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                      {formatPrice(cpl)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Custo por Lead
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Taxa de conversão */}
            <div className="p-3 rounded-lg bg-muted/30 border border-border">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Taxa de conversão (views → leads)</span>
                <Badge variant={conversionRate >= 2 ? "default" : "secondary"} className="font-mono">
                  {conversionRate.toFixed(1)}%
                </Badge>
              </div>
            </div>
          </>
        ) : (
          /* Estado quando não há métricas ainda */
          <div className="py-6 px-4 bg-muted/30 rounded-lg border border-border text-center">
            <p className="text-sm text-muted-foreground">
              📊 Métricas serão exibidas assim que houver interações com o imóvel patrocinado.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

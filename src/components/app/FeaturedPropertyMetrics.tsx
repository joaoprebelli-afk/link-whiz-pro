import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Eye, MessageCircle, Users, TrendingUp, DollarSign, Target, ChevronLeft, ChevronRight, HelpCircle } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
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
  featured_order: number | null;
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
  const [featuredImoveis, setFeaturedImoveis] = useState<FeaturedImovel[]>([]);
  const [metricsMap, setMetricsMap] = useState<Record<string, FeaturedMetrics>>({});
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    fetchFeaturedProperties();
  }, [userId]);

  const fetchFeaturedProperties = async () => {
    try {
      // Buscar até 2 imóveis patrocinados, ordenados por featured_order
      const { data: imoveisData, error: imoveisError } = await supabase
        .from('imoveis')
        .select('id, titulo, bairro, cidade, preco, foto_capa, fotos, featured_since, featured_order')
        .eq('corretor_id', userId)
        .eq('is_featured', true)
        .order('featured_order', { ascending: true, nullsFirst: false })
        .order('featured_since', { ascending: false })
        .limit(2);

      if (imoveisError) throw imoveisError;

      if (imoveisData && imoveisData.length > 0) {
        setFeaturedImoveis(imoveisData);

        // Buscar métricas para cada imóvel patrocinado
        const metricsPromises = imoveisData.map(async (imovel) => {
          const { data: metricsData } = await supabase
            .from('featured_property_metrics')
            .select('*')
            .eq('corretor_id', userId)
            .eq('imovel_id', imovel.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
          
          return { imovelId: imovel.id, metrics: metricsData };
        });

        const metricsResults = await Promise.all(metricsPromises);
        const newMetricsMap: Record<string, FeaturedMetrics> = {};
        metricsResults.forEach(({ imovelId, metrics }) => {
          if (metrics) {
            newMetricsMap[imovelId] = metrics;
          }
        });
        setMetricsMap(newMetricsMap);
      } else {
        setFeaturedImoveis([]);
        setMetricsMap({});
      }
    } catch (error) {
      console.error('Erro ao carregar imóveis patrocinados:', error);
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
  const calculateCPL = (metrics: FeaturedMetrics | null) => {
    if (!metrics || metrics.leads_public === 0 || metrics.ad_spend === 0) return null;
    return metrics.ad_spend / metrics.leads_public;
  };

  // Calcular taxa de conversão (leads / views)
  const calculateConversionRate = (metrics: FeaturedMetrics | null) => {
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
  if (featuredImoveis.length === 0) {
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

  const currentImovel = featuredImoveis[selectedIndex];
  const currentMetrics = metricsMap[currentImovel.id] || null;
  const cpl = calculateCPL(currentMetrics);
  const conversionRate = calculateConversionRate(currentMetrics);
  const coverImage = currentImovel.foto_capa || currentImovel.fotos?.[0];
  const location = [currentImovel.bairro, currentImovel.cidade].filter(Boolean).join(', ');

  return (
    <Card className="border-2 border-amber-500/30 bg-gradient-to-br from-amber-50/50 to-background dark:from-amber-950/20">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
            {featuredImoveis.length === 1 ? 'Imóvel Patrocinado ⭐' : 'Imóveis Patrocinados ⭐'}
          </CardTitle>
          <div className="flex items-center gap-2">
            {featuredImoveis.length > 1 && (
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setSelectedIndex(selectedIndex === 0 ? featuredImoveis.length - 1 : selectedIndex - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs text-muted-foreground px-2">
                  {selectedIndex + 1}/{featuredImoveis.length}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setSelectedIndex((selectedIndex + 1) % featuredImoveis.length)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
            <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
              ImobiZap Growth
            </Badge>
          </div>
        </div>
        <CardDescription>
          Métricas exclusivas dos seus imóveis em campanha
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Indicador de imóveis quando há 2 */}
        {featuredImoveis.length > 1 && (
          <div className="flex gap-2">
            {featuredImoveis.map((imovel, index) => (
              <button
                key={imovel.id}
                onClick={() => setSelectedIndex(index)}
                className={`flex-1 p-2 rounded-lg border-2 transition-all text-left ${
                  index === selectedIndex 
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30' 
                    : 'border-border hover:border-amber-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  {imovel.foto_capa || imovel.fotos?.[0] ? (
                    <img 
                      src={imovel.foto_capa || imovel.fotos[0]} 
                      alt={imovel.titulo}
                      className="w-10 h-10 rounded object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                      <Star className="w-4 h-4 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{imovel.titulo}</p>
                    <div className="flex items-center gap-1">
                      {imovel.featured_order === 1 && (
                        <Badge variant="default" className="bg-amber-500 text-[10px] h-4 px-1">Hero</Badge>
                      )}
                      <span className="text-[10px] text-muted-foreground">
                        {metricsMap[imovel.id]?.leads_public || 0} leads
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Card do Imóvel Selecionado */}
        <div className="flex gap-4 p-4 rounded-lg bg-background border border-border">
          {coverImage && (
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-lg overflow-hidden flex-shrink-0">
              <img
                src={coverImage}
                alt={currentImovel.titulo}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-sm md:text-base truncate">{currentImovel.titulo}</h3>
              {currentImovel.featured_order === 1 && (
                <Badge className="bg-amber-500 text-xs">★ Hero</Badge>
              )}
            </div>
            {location && (
              <p className="text-xs md:text-sm text-muted-foreground truncate">{location}</p>
            )}
            <p className="text-lg font-bold text-primary mt-1">{formatPrice(currentImovel.preco)}</p>
            {currentImovel.featured_since && (
              <p className="text-xs text-muted-foreground mt-2">
                Patrocinado desde {format(new Date(currentImovel.featured_since), "dd/MM/yyyy", { locale: ptBR })}
              </p>
            )}
          </div>
        </div>

        {/* Métricas do Patrocinado */}
        {currentMetrics ? (
          <TooltipProvider delayDuration={300}>
            {/* KPIs principais */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 cursor-help">
                    <div className="flex items-center gap-2 mb-1">
                      <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <span className="text-xs text-blue-700 dark:text-blue-300">Visualizações</span>
                      <HelpCircle className="h-3 w-3 text-blue-400 dark:text-blue-500" />
                    </div>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{currentMetrics.views}</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[200px]">
                  <p className="text-xs">Vezes que este imóvel foi visualizado</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 cursor-help relative">
                    <Badge className="absolute -top-2 -right-2 text-[10px] bg-amber-500 hover:bg-amber-500">Em breve</Badge>
                    <div className="flex items-center gap-2 mb-1">
                      <Target className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      <span className="text-xs text-purple-700 dark:text-purple-300">Tráfego Pago</span>
                      <HelpCircle className="h-3 w-3 text-purple-400 dark:text-purple-500" />
                    </div>
                    <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{currentMetrics.ad_clicks}</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[220px]">
                  <p className="text-xs">Cliques vindos de anúncios pagos (Facebook, Google Ads). Configure UTM parameters nas suas campanhas.</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 cursor-help">
                    <div className="flex items-center gap-2 mb-1">
                      <MessageCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                      <span className="text-xs text-green-700 dark:text-green-300">WhatsApp</span>
                      <HelpCircle className="h-3 w-3 text-green-400 dark:text-green-500" />
                    </div>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">{currentMetrics.whatsapp_clicks}</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[200px]">
                  <p className="text-xs">Vezes que clicaram 'Falar no WhatsApp'</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="p-3 rounded-lg bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 cursor-help">
                    <div className="flex items-center gap-2 mb-1">
                      <Users className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                      <span className="text-xs text-cyan-700 dark:text-cyan-300">Leads</span>
                      <HelpCircle className="h-3 w-3 text-cyan-400 dark:text-cyan-500" />
                    </div>
                    <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{currentMetrics.leads_public}</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[200px]">
                  <p className="text-xs">Leads gerados através deste imóvel</p>
                </TooltipContent>
              </Tooltip>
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
                  <p className="text-sm font-semibold">{currentMetrics.views}</p>
                </div>
                <div className="text-muted-foreground">→</div>
                <div className="flex-1 min-w-[80px] text-center">
                  <div className="h-2 bg-purple-500" style={{ width: currentMetrics.views > 0 ? `${Math.max((currentMetrics.ad_clicks / currentMetrics.views) * 100, 5)}%` : '5%' }} />
                  <p className="text-xs text-muted-foreground mt-1">Cliques</p>
                  <p className="text-sm font-semibold">{currentMetrics.ad_clicks}</p>
                </div>
                <div className="text-muted-foreground">→</div>
                <div className="flex-1 min-w-[80px] text-center">
                  <div className="h-2 bg-green-500" style={{ width: currentMetrics.ad_clicks > 0 ? `${Math.max((currentMetrics.whatsapp_clicks / currentMetrics.ad_clicks) * 100, 5)}%` : '5%' }} />
                  <p className="text-xs text-muted-foreground mt-1">WhatsApp</p>
                  <p className="text-sm font-semibold">{currentMetrics.whatsapp_clicks}</p>
                </div>
                <div className="text-muted-foreground">→</div>
                <div className="flex-1 min-w-[80px] text-center">
                  <div className="h-2 bg-cyan-500 rounded-r-full" style={{ width: currentMetrics.whatsapp_clicks > 0 ? `${Math.max((currentMetrics.leads_public / currentMetrics.whatsapp_clicks) * 100, 5)}%` : '5%' }} />
                  <p className="text-xs text-muted-foreground mt-1">Leads</p>
                  <p className="text-sm font-semibold">{currentMetrics.leads_public}</p>
                </div>
              </div>
            </div>

            {/* ROI e CPL (se houver ad_spend) */}
            {currentMetrics.ad_spend > 0 && (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-sm font-medium text-amber-700 dark:text-amber-300">Investido</span>
                  </div>
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                    {formatPrice(currentMetrics.ad_spend)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Fonte: {currentMetrics.source === 'meta_ads' ? 'Meta Ads' : 'Orgânico'}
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
                  {currentMetrics.views > 0 ? `${conversionRate.toFixed(1)}%` : 'Aguardando dados'}
                </Badge>
              </div>
            </div>
          </TooltipProvider>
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
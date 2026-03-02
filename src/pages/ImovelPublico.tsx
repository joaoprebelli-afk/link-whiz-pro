import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PublicLeadModal from "@/components/app/PublicLeadModal";
import { RealtorMiniBanner } from "@/components/app/RealtorMiniBanner";
import { PublicFooter } from "@/components/app/PublicFooter";
import { 
  MapPin, 
  Bed, 
  Bath, 
  Car, 
  Square, 
  MessageSquare, 
  Phone,
  ArrowLeft,
  Home,
  CheckCircle2,
  Building,
  Armchair,
  Camera,
  ExternalLink,
  Copy,
  MessageCircle
} from "lucide-react";
import { Helmet } from "react-helmet";
import { 
  trackPageView, 
  getUtmSource,
  trackFeaturedPropertyMetric,
  getTrafficSource
} from "@/lib/analyticsUtils";
import { 
  LeadIntent, 
  LeadSource, 
  PropertyContext,
  buildWhatsAppUrl 
} from "@/hooks/useLeadModal";
import { getStaticMapUrl, getGoogleMapsUrl } from "@/lib/googleMaps";

// Professional lightbox library
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import "yet-another-react-lightbox/plugins/thumbnails.css";

const ImovelPublico = () => {
  const { corretorSlug, imovelSlug } = useParams();
  const navigate = useNavigate();
  const [imovel, setImovel] = useState<any>(null);
  const [corretor, setCorretor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'not_found' | 'network_error' | null>(null);
  
  // Lead modal state
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadIntent, setLeadIntent] = useState<LeadIntent>('CONTACT');
  const [leadSource, setLeadSource] = useState<LeadSource>('PROPERTY_PAGE_INTEREST');
  const [leadPropertyContext, setLeadPropertyContext] = useState<PropertyContext | null>(null);
  const [whatsappUrlForModal, setWhatsappUrlForModal] = useState<string>('');
  
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  
  // Refs to prevent duplicate tracking
  const hasTrackedView = useRef(false);
  const hasTrackedFeaturedView = useRef(false);

  useEffect(() => {
    fetchImovelData();
  }, [corretorSlug, imovelSlug]);

  /**
   * Track page view for property page.
   * Uses the same link_slug (corretor slug) as the profile page,
   * so all views are aggregated in analytics.total_page_views for the corretor's link.
   */
  useEffect(() => {
    if (corretorSlug && !loading && !error && !hasTrackedView.current) {
      hasTrackedView.current = true;
      const utmSource = getUtmSource();
      trackPageView({
        link_slug: corretorSlug,
        link_alias: null,
        utm_source_param: utmSource
      }).catch(console.warn);
      
      // Track view for this specific property (all properties, not just featured)
      if (imovel?.id) {
        supabase.rpc('increment_imovel_views', { p_imovel_id: imovel.id }).then(() => {}).catch(console.warn);
      }
      console.log('[ImovelPublico] Page view tracked for slug:', corretorSlug);
    }
  }, [corretorSlug, loading, error, imovel?.id]);

  /**
   * Track featured property view separately.
   * Only increments if the property is currently featured (featured_since NOT NULL).
   * Uses session-based guard to prevent duplicate tracking on refresh.
   */
  useEffect(() => {
    if (imovel?.id && imovel?.featured_since && !hasTrackedFeaturedView.current) {
      // Session-based guard: check if we already tracked this property in this session
      const sessionKey = `featured_view_${imovel.id}`;
      const alreadyTracked = sessionStorage.getItem(sessionKey);
      
      if (!alreadyTracked) {
        hasTrackedFeaturedView.current = true;
        sessionStorage.setItem(sessionKey, Date.now().toString());
        
        const source = getTrafficSource();
        trackFeaturedPropertyMetric(imovel.id, 'view', source).catch(console.warn);
        console.log('[ImovelPublico] Featured property view tracked:', imovel.id, 'source:', source);
      }
    }
  }, [imovel?.id, imovel?.featured_since]);

  const fetchImovelData = async () => {
    if (!corretorSlug || !imovelSlug) {
      setError('not_found');
      setLoading(false);
      return;
    }

    try {
      console.log('[ImovelPublico] Buscando imóvel:', { corretorSlug, imovelSlug });

      // Usar RPC público para buscar corretor (mesmo método que Redirect.tsx)
      // Isso contorna o RLS que bloqueia queries diretas na tabela links
      const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_link_and_profile', {
        slug_text: corretorSlug,
        alias_text: null
      });

      if (rpcError) {
        console.error('[ImovelPublico] Erro ao buscar corretor via RPC:', rpcError);
        setError('network_error');
        setLoading(false);
        return;
      }

      if (!rpcData || rpcData.length === 0) {
        console.error('[ImovelPublico] Corretor não encontrado - slug não existe:', corretorSlug);
        setError('not_found');
        setLoading(false);
        return;
      }

      const linkInfo = rpcData[0];
      console.log('[ImovelPublico] Corretor encontrado via RPC:', linkInfo.full_name, 'profile_id:', linkInfo.profile_id);

      // Montar objeto do corretor a partir dos dados do RPC
      const profileData = {
        id: linkInfo.profile_id,
        full_name: linkInfo.full_name,
        avatar_url: linkInfo.avatar_url,
        cidade: linkInfo.cidade,
        plan: linkInfo.plan,
        creci: linkInfo.creci,
        gender: linkInfo.gender,
        areas_atuacao: linkInfo.areas_atuacao,
        segmentos: linkInfo.segmentos,
        bio_text: linkInfo.bio_text,
        redes: linkInfo.redes,
        profile_photo: linkInfo.profile_photo,
        banner_photo: linkInfo.banner_photo,
        headline: linkInfo.headline,
        verified: linkInfo.verified,
        response_time: linkInfo.response_time,
        video_url: linkInfo.video_url,
        badges: linkInfo.badges,
        whatsapp_number: linkInfo.whatsapp_number || linkInfo.phone_number,
        badge_type: linkInfo.badge_type
      };

      // Buscar imóvel pelo slug + corretor_id + ativo
      // A tabela imoveis tem RLS que permite visualização de imóveis ativos publicamente
      // Include featured_since to determine if property is sponsored
      const { data: imovelData, error: imovelError } = await supabase
        .from('imoveis')
        .select('id, titulo, tipo, preco, bairro, cidade, descricao, fotos, quartos, banheiros, metragem, andar, vagas, mobilia, transporte_proximo, is_featured, condominio, iptu, slug, foto_capa, status_construcao, condicao_geral, vista, entrega_prevista, caracteristicas_extras, featured_since, latitude, longitude, endereco_completo, status')
        .eq('corretor_id', linkInfo.profile_id)
        .eq('slug', imovelSlug)
        .eq('ativo', true)
        .maybeSingle();

      if (imovelError) {
        console.error('[ImovelPublico] Erro ao buscar imóvel:', {
          error: imovelError,
          code: imovelError.code,
          message: imovelError.message,
          details: imovelError.details,
          hint: imovelError.hint,
        });
        setError('network_error');
        setLoading(false);
        return;
      }

      if (!imovelData) {
        console.error('[ImovelPublico] Imóvel não encontrado na base:', {
          corretor_id: linkInfo.profile_id,
          slug: imovelSlug,
          corretorSlug,
        });
        setError('not_found');
        setLoading(false);
        return;
      }

      console.log('[ImovelPublico] Imóvel encontrado:', imovelData.titulo);

      setCorretor(profileData);
      setImovel(imovelData);
      setError(null);
    } catch (error) {
      console.error('[ImovelPublico] Erro inesperado ao buscar dados:', error);
      setError('network_error');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  /**
   * Open lead modal with proper intent, source and property context.
   * This is the unified handler for all CTAs on the property page.
   */
  const openLeadModal = (intent: LeadIntent, source: LeadSource) => {
    if (!corretor?.whatsapp_number || !imovel) return;
    
    const propertyContext: PropertyContext = {
      propertyId: imovel.id,
      propertySlug: imovel.slug || null,
      propertyTitle: imovel.titulo || null,
    };
    
    console.log('[LEAD_FLOW] open modal', source, intent, propertyContext.propertySlug || 'no-slug');
    
    // Build WhatsApp URL for WHATSAPP intent
    const propertyUrl = `https://imobizap.app/${corretorSlug}/${imovel.slug || imovel.id}`;
    const whatsappUrl = buildWhatsAppUrl({
      phone: corretor.whatsapp_number,
      propertyTitle: imovel.titulo,
      propertyBairro: imovel.bairro,
      propertyPreco: imovel.preco,
      propertyUrl,
    });
    
    // Track WhatsApp click for ALL properties
    if (intent === 'WHATSAPP' && imovel?.id) {
      supabase.rpc('increment_imovel_whatsapp', { p_imovel_id: imovel.id }).then(() => {}).catch(console.warn);
      // Also track featured metric if sponsored
      if (imovel?.featured_since) {
        const trafficSource = getTrafficSource();
        trackFeaturedPropertyMetric(imovel.id, 'whatsapp_click', trafficSource).catch(console.warn);
      }
    }
    
    setLeadIntent(intent);
    setLeadSource(source);
    setLeadPropertyContext(propertyContext);
    setWhatsappUrlForModal(whatsappUrl);
    setShowLeadModal(true);
  };

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setIsLightboxOpen(true);
  };

  const formatCaracteristica = (key: string): string => {
    return key
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Erro de rede/RLS/timeout
  if (error === 'network_error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <div className="text-center max-w-md">
          <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <Home className="h-8 w-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Erro ao carregar imóvel</h1>
          <p className="text-muted-foreground mb-6">
            Não foi possível carregar os dados do imóvel. Isso pode ser um problema temporário de conexão.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={() => window.location.reload()}>
              Tentar novamente
            </Button>
            <Button variant="outline" onClick={() => navigate(`/${corretorSlug}`)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Ver perfil do corretor
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Imóvel não encontrado na base
  if (error === 'not_found' || !imovel || !corretor) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <Home className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold text-foreground mb-2">Imóvel não encontrado</h1>
        <p className="text-muted-foreground mb-6">
          O imóvel que você procura não existe ou não está mais disponível.
        </p>
        <Button onClick={() => navigate(`/${corretorSlug}`)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Ver perfil do corretor
        </Button>
      </div>
    );
  }

  const fotos = [imovel.foto_capa, ...(imovel.fotos || [])].filter(Boolean);
  
  // OG Image: foto de capa do imóvel, ou fallback
  const ogImage = imovel.foto_capa || (fotos.length > 0 ? fotos[0] : 'https://imobizap.app/og-default-property.png');
  
  // Formatar preço em BRL
  const formattedPrice = imovel.preco 
    ? imovel.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
    : '';
  
  // Texto do tipo baseado em quartos
  let tipoTexto = '';
  if (imovel.tipo) {
    if (imovel.quartos === 0 || imovel.quartos === 1) {
      tipoTexto = 'Studio';
    } else if (imovel.quartos && imovel.quartos >= 2) {
      tipoTexto = `Apartamento de ${imovel.quartos} quartos`;
    } else {
      tipoTexto = imovel.tipo;
    }
  }
  
  // OG Title: "${titulo}! ${tipoTexto} a ${preço}, venha conferir!"
  let ogTitle = imovel.titulo;
  if (tipoTexto && formattedPrice) {
    ogTitle = `${imovel.titulo}! ${tipoTexto} a ${formattedPrice}, venha conferir!`;
  } else if (formattedPrice) {
    ogTitle = `${imovel.titulo} – ${formattedPrice}`;
  }
  
  // OG Description: "${tipo} em ${local} • X banheiros • Y vagas • Zm²"
  const locationText = [imovel.bairro, imovel.cidade].filter(Boolean).join(', ');
  const detalhes: string[] = [];
  if (imovel.banheiros) {
    detalhes.push(`${imovel.banheiros} ${imovel.banheiros === 1 ? 'banheiro' : 'banheiros'}`);
  }
  if (imovel.vagas) {
    detalhes.push(`${imovel.vagas} ${imovel.vagas === 1 ? 'vaga' : 'vagas'}`);
  }
  if (imovel.metragem) {
    detalhes.push(`${imovel.metragem}m²`);
  }
  
  const ogDescriptionParts = [
    tipoTexto && locationText ? `${tipoTexto} em ${locationText}` : (tipoTexto || locationText),
    detalhes.join(' • ')
  ].filter(Boolean);
  const ogDescription = ogDescriptionParts.join(' • ') || 'Imóvel disponível';
  
  const ogUrl = `https://imobizap.app/${corretorSlug}/${imovelSlug}`;
  
  const statusLabels: Record<string, string> = {
    disponivel: 'Disponível',
    vendido: 'Vendido',
    alugado: 'Alugado',
    reservado: 'Reservado'
  };

  return (
    <>
      <Helmet>
        <title>{ogTitle}</title>
        <meta name="description" content={ogDescription} />
        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content={ogUrl} />
        <meta property="og:title" content={ogTitle} />
        <meta property="og:description" content={ogDescription} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:site_name" content="ImobiZap" />
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={ogUrl} />
        <meta name="twitter:title" content={ogTitle} />
        <meta name="twitter:description" content={ogDescription} />
        <meta name="twitter:image" content={ogImage} />
      </Helmet>

      <div className="min-h-screen min-h-screen-ios bg-background pb-20 md:pb-0">
        {/* Header */}
        <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
          <div className="container max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate(`/${corretorSlug}`)}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>
            {/* Status badge - light pill style */}
            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
              {statusLabels[imovel.status] || imovel.status}
            </span>
          </div>
        </header>

        {/* Galeria de Fotos */}
        <div className="relative w-full bg-muted">
          <div className="container max-w-6xl mx-auto">
            {fotos.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-2">
                <div 
                  className="relative aspect-video md:aspect-square cursor-pointer overflow-hidden rounded-lg group"
                  onClick={() => openLightbox(0)}
                >
                  <img 
                    src={fotos[0]} 
                    alt={imovel.titulo}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {/* Badge contador de fotos */}
                  <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-sm font-medium flex items-center gap-1.5 shadow-lg">
                    <Camera className="w-4 h-4" />
                    1 / {fotos.length}
                  </div>
                </div>
                {fotos.length > 1 && (
                  <div className="grid grid-cols-2 gap-2">
                    {fotos.slice(1, 5).map((foto, index) => (
                      <div 
                        key={index}
                        className="relative aspect-square cursor-pointer overflow-hidden rounded-lg group"
                        onClick={() => openLightbox(index + 1)}
                      >
                        <img 
                          src={foto} 
                          alt={`${imovel.titulo} - ${index + 2}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {index === 3 && fotos.length > 5 && (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center cursor-pointer hover:bg-black/70 transition-colors">
                            <span className="text-white font-bold text-xl">+{fotos.length - 5} fotos</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-video flex items-center justify-center">
                <Home className="h-24 w-24 text-muted-foreground" />
              </div>
            )}
          </div>
        </div>

        {/* Mini-banner do corretor - logo abaixo das fotos */}
        <div className="container max-w-6xl mx-auto px-4 py-4">
          <RealtorMiniBanner
            avatarUrl={corretor.avatar_url}
            fullName={corretor.full_name}
            creci={corretor.creci}
            averageRating={null}
            reviewsCount={0}
            slug={corretorSlug || ''}
          />
        </div>

        {/* Conteúdo Principal - More whitespace */}
        <div className="container max-w-6xl mx-auto px-4 py-6 md:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 md:gap-12">
            {/* Coluna Principal */}
            <div className="lg:col-span-2 space-y-8">
              {/* Título e Preço - Premium typography */}
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <h1 className="text-3xl md:text-4xl font-playfair font-bold text-foreground leading-tight">{imovel.titulo}</h1>
                  {imovel.status === 'disponivel' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                      <CheckCircle2 className="h-3 w-3" />
                      Disponível
                    </span>
                  )}
                </div>
                <p className="text-4xl md:text-5xl font-bold text-foreground">
                  {formatPrice(imovel.preco)}
                </p>
                {imovel.cidade || imovel.bairro ? (
                  <div className="flex items-center text-muted-foreground gap-1.5">
                    <MapPin className="h-4 w-4" />
                    <span className="text-base">
                      {[imovel.bairro, imovel.cidade].filter(Boolean).join(', ')}
                    </span>
                  </div>
                ) : null}

                {/* Share buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1';
                      const shareUrl = `${baseUrl}/share-property/${imovelSlug}`;
                      const msg = `Confira este imóvel no ImobiZap 👇\n\n${shareUrl}`;
                      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
                    }}
                  >
                    <MessageCircle className="w-4 h-4 mr-1.5 text-green-600" />
                    Compartilhar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1';
                      const shareUrl = `${baseUrl}/share-property/${imovelSlug}`;
                      navigator.clipboard.writeText(shareUrl).then(() => toast.success('Link copiado!'));
                    }}
                  >
                    <Copy className="w-4 h-4 mr-1.5" />
                    Copiar Link
                  </Button>
                </div>
              </div>

              {/* Descrição - MOVIDA PARA CIMA, logo após preço/localização */}
              {imovel.descricao && (
                <div className="py-2">
                  <p className="text-lg text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {imovel.descricao}
                  </p>
                </div>
              )}

              {/* Características - Better spacing with clear labels */}
              <div className="flex flex-wrap gap-6 md:gap-8 py-6 border-y border-border">
                {/* Quartos - with clear label */}
                {imovel.quartos !== null && imovel.quartos !== undefined && (
                  <div className="flex items-center gap-2.5">
                    <Bed className="h-5 w-5 text-slate-400" />
                    <span className="text-foreground font-medium">
                      {imovel.quartos === 0 ? 'Studio' : `${imovel.quartos} ${imovel.quartos === 1 ? 'quarto' : 'quartos'}`}
                    </span>
                  </div>
                )}
                {imovel.banheiros && (
                  <div className="flex items-center gap-2.5">
                    <Bath className="h-5 w-5 text-slate-400" />
                    <span className="text-foreground font-medium">{imovel.banheiros} {imovel.banheiros === 1 ? 'banheiro' : 'banheiros'}</span>
                  </div>
                )}
                {imovel.vagas !== null && imovel.vagas !== undefined && (
                  <div className="flex items-center gap-2.5">
                    <Car className="h-5 w-5 text-slate-400" />
                    <span className="text-foreground font-medium">{imovel.vagas} {imovel.vagas === 1 ? 'vaga' : 'vagas'}</span>
                  </div>
                )}
                {imovel.metragem && (
                  <div className="flex items-center gap-2.5">
                    <Square className="h-5 w-5 text-slate-400" />
                    <span className="text-foreground font-medium">{imovel.metragem}m²</span>
                  </div>
                )}
                {/* Andar - with clear label */}
                {imovel.andar && (
                  <div className="flex items-center gap-2.5">
                    <Building className="h-5 w-5 text-slate-400" />
                    <span className="text-foreground font-medium">{imovel.andar}º andar</span>
                  </div>
                )}
                {/* Mobília - with clear label */}
                {imovel.mobilia && (
                  <div className="flex items-center gap-2.5">
                    <Armchair className="h-5 w-5 text-slate-400" />
                    <span className="text-foreground font-medium">Mobiliado: {imovel.mobilia}</span>
                  </div>
                )}
              </div>

              {/* Detalhes Adicionais */}
              {(imovel.status_construcao || imovel.condicao_geral || imovel.vista || imovel.entrega_prevista || (imovel.caracteristicas_extras && imovel.caracteristicas_extras.length > 0)) && (
                <div className="space-y-4">
                  {imovel.status_construcao && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Status da construção:</p>
                      <p className="text-foreground font-medium capitalize">{imovel.status_construcao.replace(/_/g, ' ')}</p>
                    </div>
                  )}
                  {imovel.condicao_geral && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Condição geral:</p>
                      <p className="text-foreground font-medium capitalize">{imovel.condicao_geral.replace(/_/g, ' ')}</p>
                    </div>
                  )}
                  {imovel.vista && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Vista:</p>
                      <p className="text-foreground font-medium">{imovel.vista}</p>
                    </div>
                  )}
                  {imovel.entrega_prevista && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Entrega prevista:</p>
                      <p className="text-foreground font-medium">{imovel.entrega_prevista}</p>
                    </div>
                  )}
                  {imovel.caracteristicas_extras && imovel.caracteristicas_extras.length > 0 && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-3">Características extras:</p>
                      <div className="flex flex-wrap gap-2">
                        {[...new Set(imovel.caracteristicas_extras)].map((caracteristica: string, index: number) => (
                          <span 
                            key={index}
                            className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-slate-50 text-slate-600 border border-slate-200"
                          >
                            {formatCaracteristica(caracteristica)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Valores Adicionais */}
              {(imovel.condominio || imovel.iptu) && (
                <div className="bg-muted/50 rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-3">Custos adicionais</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {imovel.condominio && (
                      <div>
                        <p className="text-sm text-muted-foreground">Condomínio</p>
                        <p className="font-medium text-foreground">{formatPrice(imovel.condominio)}</p>
                      </div>
                    )}
                    {imovel.iptu && (
                      <div>
                        <p className="text-sm text-muted-foreground">IPTU</p>
                        <p className="font-medium text-foreground">{formatPrice(imovel.iptu)}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Mapa de Localização */}
              {imovel.latitude && imovel.longitude && imovel.latitude !== 0 && imovel.longitude !== 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-foreground">Localização</h3>
                  <img
                    src={getStaticMapUrl(imovel.latitude, imovel.longitude)}
                    alt="Localização do imóvel"
                    className="w-full rounded-lg border border-border"
                    loading="lazy"
                  />
                  {imovel.endereco_completo ? (
                    <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 flex-shrink-0" />
                      {imovel.endereco_completo}
                    </p>
                  ) : (imovel.bairro || imovel.cidade) ? (
                    <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 flex-shrink-0" />
                      {[imovel.bairro, imovel.cidade].filter(Boolean).join(', ')}
                    </p>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => window.open(getGoogleMapsUrl(imovel.latitude, imovel.longitude), '_blank')}
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    📍 Abrir no Google Maps
                  </Button>
                </div>
              )}
            </div>

            {/* Sidebar - Card do Corretor */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-4">
                {/* Card do Corretor - Premium */}
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-card border border-border rounded-xl p-6 shadow-lg"
                >
                  <div className="flex items-center gap-4 mb-6">
                    {corretor.avatar_url ? (
                      <img 
                        src={corretor.avatar_url} 
                        alt={corretor.full_name}
                        className="w-16 h-16 rounded-full object-cover ring-2 ring-slate-100"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center ring-2 ring-slate-100">
                        <span className="text-2xl font-bold text-slate-600">
                          {corretor.full_name?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div>
                      <h3 className="font-playfair font-semibold text-foreground text-lg">{corretor.full_name}</h3>
                      {corretor.creci && (
                        <p className="text-sm text-muted-foreground">CRECI {corretor.creci}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {/* Primary CTA: WhatsApp */}
                    {corretor.whatsapp_number && (
                      <Button 
                        className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-semibold" 
                        size="lg"
                        onClick={() => openLeadModal('WHATSAPP', 'PROPERTY_PAGE_WHATSAPP')}
                      >
                        <MessageSquare className="mr-2 h-5 w-5" />
                        Chamar no WhatsApp
                      </Button>
                    )}
                    
                    {/* Secondary: Lead form */}
                    <Button 
                      variant="outline"
                      className="w-full h-11" 
                      size="lg"
                      onClick={() => openLeadModal('CONTACT', 'PROPERTY_PAGE_INTEREST')}
                    >
                      Tenho interesse
                    </Button>

                    <button 
                      className="w-full text-sm font-medium text-slate-500 hover:text-slate-700 py-2 transition-colors"
                      onClick={() => navigate(`/${corretorSlug}`)}
                    >
                      Ver perfil completo →
                    </button>
                  </div>
                </motion.div>

                {imovel.status && imovel.status !== 'disponivel' && statusLabels[imovel.status] && (
                  <div className="bg-muted rounded-lg p-4 text-center">
                    <p className="text-sm text-muted-foreground">
                      Este imóvel está <strong>{statusLabels[imovel.status].toLowerCase()}</strong>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Legal Footer */}
          <div className="container max-w-6xl mx-auto px-4 pb-24 md:pb-8">
            <PublicFooter 
              realtorName={corretor.full_name}
              creci={corretor.creci}
              cidade={corretor.cidade}
              onContactClick={() => openLeadModal('CONTACT', 'PROPERTY_PAGE_INTEREST')}
            />
          </div>
        </div>

        {/* Sticky CTA Bar - Mobile Only */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-slate-200 px-4 py-3 z-50 safe-bottom">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-shrink-0">
              <p className="text-xs text-slate-500">Preço</p>
              <p className="text-lg font-bold text-slate-900">{formatPrice(imovel.preco)}</p>
            </div>
            <Button 
              className="flex-1 h-12 bg-green-600 hover:bg-green-700 text-white font-semibold max-w-[200px]"
              onClick={() => openLeadModal('WHATSAPP', 'STICKY_WHATSAPP')}
            >
              <MessageSquare className="mr-2 h-5 w-5" />
              WhatsApp
            </Button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <PublicLeadModal 
        isOpen={showLeadModal}
        onClose={() => setShowLeadModal(false)}
        corretorId={corretor?.id}
        corretorName={corretor?.full_name}
        corretorSlug={corretorSlug}
        imovelId={imovel?.id}
        intent={leadIntent}
        source={leadSource}
        propertyContext={leadPropertyContext}
        redirectToWhatsApp={leadIntent === 'WHATSAPP'}
        whatsappUrl={whatsappUrlForModal}
      />

      {/* Professional Lightbox - Airbnb/Zillow style */}
      <Lightbox
        open={isLightboxOpen}
        close={() => setIsLightboxOpen(false)}
        slides={fotos.map(url => ({ src: url }))}
        index={lightboxIndex}
        plugins={[Zoom, Fullscreen, Thumbnails]}
        thumbnails={{
          position: "bottom",
          width: 80,
          height: 60,
          border: 2,
          borderRadius: 4,
          padding: 0,
          gap: 8,
          showToggle: false,
        }}
        render={{
          buttonPrev: () => {
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
              return null;
            }
            return undefined;
          },
          buttonNext: () => {
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
              return null;
            }
            return undefined;
          },
        }}
        zoom={{
          maxZoomPixelRatio: 3,
          zoomInMultiplier: 2,
          doubleTapDelay: 300,
          doubleClickDelay: 300,
          doubleClickMaxStops: 2,
          keyboardMoveDistance: 50,
          wheelZoomDistanceFactor: 100,
          pinchZoomDistanceFactor: 100,
          scrollToZoom: true
        }}
        carousel={{
          finite: false,
          preload: 2
        }}
        controller={{
          closeOnBackdropClick: true
        }}
        styles={{
          container: { backgroundColor: "rgba(0, 0, 0, 0.95)" },
          button: { 
            filter: "drop-shadow(0 0 8px rgba(0,0,0,0.4))",
            color: "white" 
          },
          navigationPrev: {
            left: "1rem",
            background: "rgba(255, 255, 255, 0.15)",
            backdropFilter: "blur(10px)",
            borderRadius: "50%"
          },
          navigationNext: {
            right: "1rem",
            background: "rgba(255, 255, 255, 0.15)",
            backdropFilter: "blur(10px)",
            borderRadius: "50%"
          },
          thumbnailsContainer: {
            backgroundColor: "rgba(0, 0, 0, 0.8)",
            padding: "12px 0"
          },
          thumbnail: {
            border: "2px solid transparent",
            opacity: 0.6,
            transition: "opacity 0.2s, border-color 0.2s"
          },
          thumbnailsTrack: {
            padding: "0 16px"
          }
        }}
      />
    </>
  );
};

export default ImovelPublico;

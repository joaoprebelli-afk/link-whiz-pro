import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { MotionWrapper } from "@/components/app/MotionWrapper";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BioSection } from "@/components/app/BioSection";
import { OtherPropertiesGrid } from "@/components/app/OtherPropertiesGrid";
import { ImovelPatrocinado } from "@/components/app/ImovelPatrocinado";
import { ReviewsSection } from "@/components/app/ReviewsSection";
import { ReviewsPublicSection } from "@/components/app/ReviewsPublicSection";
import { VideoModal } from "@/components/app/VideoModal";
import { ProfilePremiumBadges } from "@/components/app/ProfilePremiumBadges";
import { QuickLeadModal } from "@/components/app/QuickLeadModal";
import { PublicProfileSkeleton } from "@/components/app/LoadingSkeletons";
import { ProfileNotFoundState, ProfileNoPropertiesState } from "@/components/app/EmptyStates";
import { PublicFooter } from "@/components/app/PublicFooter";
import { TruncatedBio } from "@/components/app/TruncatedBio";
import { CareSeal } from "@/components/app/CareSeal";
import { ProfileTour } from "@/components/app/ProfileTour";
import { buildWhatsAppUrl, LeadIntent, LeadSource, PropertyContext } from "@/hooks/useLeadModal";

import { MessageSquare, Download, CheckCircle2, Video, Eye, Instagram, Facebook, Linkedin, Globe, Music, Star } from "lucide-react";
import { Helmet } from "react-helmet";
import { HeroCTA } from "@/components/app/HeroCTA";
import { LeadWizardModal } from "@/components/app/LeadWizardModal";
import { NotFoundCTA } from "@/components/app/NotFoundCTA";
import { PropertyInterestModal, InterestAction } from "@/components/app/PropertyInterestModal";
import { 
  trackPageView, 
  trackWhatsAppClick, 
  trackVCardDownload, 
  getUtmSource, 
  openExternalLink 
} from "@/lib/analyticsUtils";
import { getTermosGenero } from "@/lib/genderUtils";

const Redirect = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [linkData, setLinkData] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [imoveis, setImoveis] = useState<any[]>([]);
  const [imoveisPatrocinados, setImoveisPatrocinados] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [reviewsAverage, setReviewsAverage] = useState<number | null>(null);
  const [reviewsCount, setReviewsCount] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [showPublicLeadModal, setShowPublicLeadModal] = useState(false);
  const [leadModalIntent, setLeadModalIntent] = useState<LeadIntent>('CONTACT');
  const [leadModalSource, setLeadModalSource] = useState<LeadSource>('PROFILE_CONTACT');
  const [leadModalPropertyContext, setLeadModalPropertyContext] = useState<PropertyContext | null>(null);
  const [whatsappUrlForModal, setWhatsappUrlForModal] = useState<string>('');
  const [showProfileTour, setShowProfileTour] = useState(() => {
    if (localStorage.getItem('show_profile_tour') === 'true') {
      localStorage.removeItem('show_profile_tour');
      return true;
    }
    return false;
  });
  const [showWizardModal, setShowWizardModal] = useState(false);
  const [showInterestModal, setShowInterestModal] = useState(false);
  const [interestPropertyTitle, setInterestPropertyTitle] = useState('');
  // Slug from router params (alias not used here)
  const currentSlug = slug || null;
  const currentAlias = null;

  // Capture UTM source from URL query parameters
  const utmSource = getUtmSource();

  useEffect(() => {
    fetchLinkData();

    // Realtime subscription for properties updates
    const channel = supabase
      .channel('realtime:properties')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'imoveis' }, () => {
        console.log('🏡 Imóveis atualizados em tempo real');
        fetchLinkData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentSlug, currentAlias]);

  const fetchLinkData = async () => {
    if (!currentSlug) {
      setLoading(false);
      return;
    }

    try {
        // Call public RPC to get link + profile in one call
        const { data, error } = await supabase.rpc('get_public_link_and_profile', {
          slug_text: currentSlug,
          alias_text: currentAlias
        });

        if (error) {
          console.error('Error fetching link:', error);
          setLoading(false);
          return;
        }

        if (!data || data.length === 0) {
          setLoading(false);
          return;
        }

        const linkInfo = data[0];

        // If vanity, redirect (301)
        if (linkInfo.type === 'vanity' && linkInfo.target_path) {
          window.location.href = linkInfo.target_path;
          return;
        }

        // Set link data
        setLinkData({
          phone_number: linkInfo.phone_number,
          message: linkInfo.message,
          vcard_url: linkInfo.vcard_url,
          type: linkInfo.type,
          slug: linkInfo.slug
        });

        // Set profile data with new fields including profile_id and gender
        setProfile({
          id: linkInfo.profile_id,
          full_name: linkInfo.full_name,
          avatar_url: linkInfo.avatar_url,
          cidade: linkInfo.cidade,
          plan: linkInfo.plan,
          creci: linkInfo.creci,
          gender: linkInfo.gender || null,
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
          whatsapp_number: linkInfo.whatsapp_number,
          badge_type: linkInfo.badge_type
        });

        // Increment page views with UTM tracking (non-blocking, cross-browser compatible)
        trackPageView({ 
          link_slug: currentSlug,
          link_alias: currentAlias,
          utm_source_param: utmSource
        }).catch(console.warn);

        // Use profile_id directly from RPC result
        if (linkInfo.profile_id) {
          const userId = linkInfo.profile_id;
          
          // Fetch all active properties (featured first, ordered by featured_order then featured_since)
          const { data: imoveisData } = await supabase
            .from('imoveis')
            .select('id, titulo, tipo, preco, bairro, cidade, descricao, fotos, quartos, banheiros, metragem, andar, vagas, mobilia, transporte_proximo, is_featured, condominio, iptu, slug, foto_capa, featured_order')
            .eq('corretor_id', userId)
            .eq('ativo', true)
            .order('is_featured', { ascending: false })
            .order('featured_order', { ascending: true, nullsFirst: false })
            .order('featured_since', { ascending: false, nullsFirst: false })
            .order('created_at', { ascending: false });

          // Separate featured (up to 2) from other properties, sorted by featured_order (1 = hero, 2 = secondary)
          const featured = (imoveisData || [])
            .filter((i: any) => i.is_featured)
            .sort((a: any, b: any) => {
              // Sort by featured_order: 1 first, then 2, then nulls
              if (a.featured_order && b.featured_order) return a.featured_order - b.featured_order;
              if (a.featured_order) return -1;
              if (b.featured_order) return 1;
              return 0;
            })
            .slice(0, 2);
          const others = (imoveisData || []).filter((i: any) => !i.is_featured);
          
          setImoveisPatrocinados(featured);
          setImoveis(others);

          // Fetch reviews (approved only)
          const { data: reviewsData } = await supabase
            .from('feedbacks')
            .select('id, reviewer_name, reviewer_photo, rating, comment, created_at')
            .eq('corretor_id', userId)
            .eq('approved', true)
            .order('created_at', { ascending: false })
            .limit(10);

          setReviews(reviewsData || []);

          // Fetch analytics for page views
          const { data: analyticsData } = await supabase
            .from('analytics')
            .select('total_page_views, total_whatsapp_clicks')
            .eq('profile_id', userId)
            .maybeSingle();

          setAnalytics(analyticsData);
        }

        // Fetch reviews average and count for banner
        if (linkInfo.profile_id) {
          // Usando view pública que oculta dados sensíveis (email/phone)
          const { data: reviewsData } = await supabase
            .from('public_reviews')
            .select('rating')
            .eq('corretor_id', linkInfo.profile_id);

          if (reviewsData && reviewsData.length > 0) {
            const avg = reviewsData.reduce((acc, r) => acc + r.rating, 0) / reviewsData.length;
            setReviewsAverage(avg);
            setReviewsCount(reviewsData.length);
          }
        }
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Helper to open lead modal with proper config
  const openLeadModal = (config: {
    intent: LeadIntent;
    source: LeadSource;
    propertyContext?: PropertyContext | null;
  }) => {
    console.log('[LEAD_FLOW] open modal', config.source, config.intent, config.propertyContext?.propertySlug || 'no-property');
    
    setLeadModalIntent(config.intent);
    setLeadModalSource(config.source);
    setLeadModalPropertyContext(config.propertyContext || null);
    
    // Build WhatsApp URL if intent is WHATSAPP
    if (config.intent === 'WHATSAPP' && whatsappNumber) {
      const url = buildWhatsAppUrl({
        phone: whatsappNumber,
        message: linkData?.message || undefined,
      });
      setWhatsappUrlForModal(url);
    } else {
      setWhatsappUrlForModal('');
    }
    
    setShowPublicLeadModal(true);
  };

  const handleWhatsAppClick = () => {
    if (!whatsappNumber) return;
    openLeadModal({
      intent: 'WHATSAPP',
      source: 'PROFILE_WHATSAPP',
    });
  };

  const handleLeadModalOpen = () => {
    openLeadModal({
      intent: 'CONTACT',
      source: 'PROFILE_CONTACT',
    });
  };

  const handleDownloadVCard = async () => {
    if (!linkData?.vcard_url) return;

    // Track and open with cross-browser compatible method
    await openExternalLink(linkData.vcard_url, async () => {
      await trackVCardDownload({ 
        link_slug: currentSlug || '',
        link_alias: currentAlias,
        utm_source_param: utmSource
      });
    });
  };

  const scrollToReviews = () => {
    const el = document.getElementById('reviews');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToProperties = () => {
    const el = document.getElementById('outros-imoveis');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return <PublicProfileSkeleton />;
  }

  if (!linkData) {
    return <ProfileNotFoundState onGoHome={() => navigate('/')} />;
  }

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const profilePhoto = profile?.profile_photo || profile?.avatar_url;
  const whatsappNumber = profile?.whatsapp_number || linkData?.phone_number;
  const planNormalized = profile?.plan ? profile.plan.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() : null;

  return (
    <>
      <Helmet>
        <title>{profile?.full_name ? `${profile.full_name} | Corretor de Imóveis` : 'Corretor de Imóveis | ImobiZap'}</title>
        <meta name="description" content={profile?.bio_text?.substring(0, 160) || `Fale com ${profile?.full_name || 'corretor'} e encontre o imóvel ideal pelo WhatsApp.`} />
        {/* Open Graph / Facebook */}
        <meta property="og:type" content="profile" />
        <meta property="og:url" content={`https://imobizap.app/${currentSlug}`} />
        <meta property="og:title" content={`${profile?.full_name || 'Corretor'} | Corretor de Imóveis`} />
        <meta property="og:description" content={profile?.bio_text?.substring(0, 160) || `Fale com ${profile?.full_name || 'corretor'} e encontre o imóvel ideal pelo WhatsApp.`} />
        <meta property="og:image" content={profilePhoto || 'https://imobizap.app/og-default-profile.png'} />
        <meta property="og:site_name" content="ImobiZap" />
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={`https://imobizap.app/${currentSlug}`} />
        <meta name="twitter:title" content={`${profile?.full_name || 'Corretor'} | Corretor de Imóveis`} />
        <meta name="twitter:description" content={profile?.bio_text?.substring(0, 160) || `Fale com ${profile?.full_name || 'corretor'} e encontre o imóvel ideal pelo WhatsApp.`} />
        <meta name="twitter:image" content={profilePhoto || 'https://imobizap.app/og-default-profile.png'} />
      </Helmet>

      <motion.div 
        className="min-h-screen min-h-screen-ios bg-gradient-to-b from-slate-50 to-white safe-bottom"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <div className="max-w-4xl mx-auto">
          {/* HERO - First Featured Property or Realtor Fallback */}
          <div className="relative">
            {/* Hero Background - First featured property image or gradient */}
            <div className="relative w-full h-[260px] md:h-[340px] overflow-hidden">
              {imoveisPatrocinados.length > 0 && (imoveisPatrocinados[0]?.foto_capa || imoveisPatrocinados[0]?.fotos?.[0]) ? (
                <>
                  {/* Featured Property Hero */}
                  <img 
                    src={imoveisPatrocinados[0].foto_capa || imoveisPatrocinados[0].fotos[0]} 
                    alt={imoveisPatrocinados[0].titulo || 'Imóvel em Destaque'} 
                    className="w-full h-full object-cover"
                  />
                  {/* Dark overlay for readability */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/45 to-black/20" />
                  
                  {/* Featured Property Content */}
                  <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-8">
                    
                    {/* Badge for multiple featured */}
                    {imoveisPatrocinados.length === 2 && (
                      <div className="mb-3">
                        <Badge className="bg-yellow-500/90 text-yellow-950 border-0 font-medium">
                          ⭐ 2 Imóveis em Destaque
                        </Badge>
                      </div>
                    )}
                    
                    {/* Property Name */}
                    <h1 className="text-2xl md:text-4xl font-playfair font-bold text-white tracking-tight mb-2 drop-shadow-lg">
                      {imoveisPatrocinados[0].titulo}
                    </h1>
                    
                    {/* Location */}
                    {(imoveisPatrocinados[0].bairro || imoveisPatrocinados[0].cidade) && (
                      <p className="text-white/90 text-sm md:text-base font-poppins mb-4 md:mb-5 drop-shadow">
                        📍 {[imoveisPatrocinados[0].bairro, imoveisPatrocinados[0].cidade].filter(Boolean).join(', ')}
                      </p>
                    )}
                    
                    {/* CTAs */}
                    <div className="flex flex-wrap gap-3">
                      <Button
                        onClick={() => {
                          if (imoveisPatrocinados[0]?.slug && currentSlug) {
                            navigate(`/${currentSlug}/${imoveisPatrocinados[0].slug}`);
                          }
                        }}
                        className="h-11 md:h-12 px-5 md:px-6 text-sm md:text-base font-poppins font-semibold rounded-xl shadow-lg transition-all hover:scale-[1.02]"
                      >
                        Ver detalhes
                      </Button>
                      {whatsappNumber && (
                        <Button
                          onClick={handleWhatsAppClick}
                          variant="outline"
                          className="h-11 md:h-12 px-5 md:px-6 text-sm md:text-base font-poppins font-semibold rounded-xl bg-white/10 backdrop-blur-sm border-white/30 text-white hover:bg-white/20 hover:text-white shadow-lg transition-all"
                        >
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Falar no WhatsApp
                        </Button>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Fallback: Gradient with realtor name */}
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-600">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    {/* Subtle pattern overlay */}
                    <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.4"%3E%3Cpath d="M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />
                  </div>
                  
                  {/* Realtor name centered in fallback hero */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <h1 className="text-3xl md:text-5xl font-playfair font-bold text-white tracking-tight text-center px-4 drop-shadow-lg">
                      {profile?.full_name || 'Corretor(a)'}
                    </h1>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Main Content */}
          <div className="px-4 md:px-6 space-y-6 pb-20 md:pb-12">
            
            {/* Realtor Block - Below Hero */}
            <div className="pt-6 md:pt-8">
              <div className="bg-white rounded-2xl shadow-md p-5 md:p-6 border border-gray-100">
                <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
                  {/* Profile Photo */}
                  <motion.div 
                    className="relative flex-shrink-0"
                    initial={{ scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 120, damping: 12, delay: 0.1 }}
                  >
                    <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-4 border-slate-100 bg-slate-100 flex items-center justify-center shadow-lg">
                      {profilePhoto ? (
                        <img 
                          src={profilePhoto} 
                          alt={profile?.full_name || 'Perfil'} 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const parent = e.currentTarget.parentElement;
                            if (parent) {
                              parent.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-12 h-12 text-slate-400"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
                            }
                          }}
                        />
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-slate-400">
                          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                          <circle cx="12" cy="7" r="4"/>
                        </svg>
                      )}
                    </div>
                    {profile?.verified && (
                      <div className="absolute -bottom-1 -right-1 bg-primary rounded-full p-1.5 shadow-lg">
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </motion.div>

                  {/* Info */}
                  <div className="flex-1 text-center sm:text-left space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <h2 className="text-xl md:text-2xl font-playfair font-bold text-slate-900">
                        {profile?.full_name || 'Corretor(a)'}
                      </h2>
                      
                      {/* Compact Reviews Badge */}
                      {reviewsAverage !== null && reviewsCount > 0 && (
                        <button 
                          onClick={scrollToReviews}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 text-sm font-medium rounded-full transition-colors cursor-pointer mx-auto sm:mx-0"
                        >
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          <span>{reviewsAverage.toFixed(1)}</span>
                          <span className="text-amber-600">•</span>
                          <span>{reviewsCount} {reviewsCount === 1 ? 'avaliação' : 'avaliações'}</span>
                        </button>
                       )}
                    </div>
                    
                    {/* Stats line - active properties + response time */}
                    {(() => {
                      const activeCount = imoveisPatrocinados.length + imoveis.length;
                      return activeCount > 0 ? (
                        <div className="flex items-center justify-center sm:justify-start gap-2 text-sm text-slate-500">
                          <span>🏠 {activeCount} {activeCount === 1 ? 'imóvel' : 'imóveis'}</span>
                          <span>•</span>
                          <span>⚡ Responde rapidamente</span>
                        </div>
                      ) : null;
                    })()}
                    
                    {profile?.headline && (
                      <p className="text-sm md:text-base text-slate-600 font-poppins max-w-lg">
                        {profile.headline}
                      </p>
                    )}
                    
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-sm text-slate-500">
                      {profile?.cidade && (
                        <span className="flex items-center gap-1">
                          📍 {profile.cidade}
                        </span>
                      )}
                      {profile?.creci && (
                        <span className="flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
                          CRECI {profile.creci}
                        </span>
                      )}
            </div>

            {/* Hero CTA - Find your ideal property */}
            <MotionWrapper delay={0.05}>
              <HeroCTA
                corretorName={profile?.full_name || 'Corretor'}
                cidade={profile?.cidade}
                segmentos={profile?.segmentos}
                onFindProperty={() => setShowWizardModal(true)}
                onWhatsApp={handleWhatsAppClick}
                propertiesCount={imoveisPatrocinados.length + imoveis.length}
              />
            </MotionWrapper>
                  </div>
                </div>
              </div>
            </div>

            {/* Premium Badges - Lighter style */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.3, ease: "easeOut" }}
              className="flex justify-center"
            >
              <ProfilePremiumBadges
                plan={profile?.plan}
                creci={null}
                reviewsCount={0}
                reviewsAverage={0}
                gender={profile?.gender}
              />
            </motion.div>

            {/* Custom Badges - Light pill style */}
            {profile?.badges && profile.badges.length > 0 && (
              <div className="flex flex-wrap gap-2 justify-center items-center">
                {profile.badges.map((badge: string, idx: number) => (
                  <Badge key={idx} variant="outline" className="px-3 py-1.5 font-poppins text-sm bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100">
                    {badge}
                  </Badge>
                ))}
              </div>
            )}

            {/* Analytics - Page Views */}
            {analytics?.total_page_views > 0 && (
              <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
                <Eye className="w-4 h-4" />
                <span>{analytics.total_page_views} visualizações de perfil</span>
              </div>
            )}

            {/* Action Buttons */}
            <motion.div 
              className="space-y-2 md:space-y-3 max-w-md mx-auto"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.4, ease: "easeOut" }}
            >
              {whatsappNumber && !isLightboxOpen && (
                <motion.div
                  animate={{ scale: [1, 1.03, 1] }}
                  transition={{ repeat: Infinity, repeatDelay: 7, duration: 1 }}
                >
                  <Button
                    onClick={handleWhatsAppClick}
                    className="w-full h-11 md:h-14 text-base md:text-lg font-poppins font-semibold rounded-xl shadow-md transition-all hover:scale-[1.02] hover:shadow-xl"
                  >
                    <MessageSquare className="w-4 h-4 md:w-6 md:h-6 mr-2" />
                    📲 Falar no WhatsApp
                  </Button>
                </motion.div>
              )}
              {whatsappNumber && isLightboxOpen && (
                <Button
                  onClick={handleWhatsAppClick}
                  className="w-full h-11 md:h-14 text-base md:text-lg font-poppins font-semibold rounded-xl shadow-md transition-all hover:scale-[1.02] hover:shadow-xl"
                >
                  <MessageSquare className="w-4 h-4 md:w-6 md:h-6 mr-2" />
                  📲 Falar no WhatsApp
                </Button>
              )}

              {/* Removed redundant "Quero ser contactado" button - WhatsApp is the primary CTA */}

              <div className="grid grid-cols-2 gap-2 md:gap-3">
                {linkData?.vcard_url && (
                  <Button
                    onClick={handleDownloadVCard}
                    variant="outline"
                    className="h-10 md:h-12 text-xs md:text-sm border-2 border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl shadow-sm transition-all"
                  >
                    <Download className="w-4 h-4 md:w-5 md:h-5 mr-1 md:mr-2" />
                    <span className="hidden sm:inline">Salvar Contato</span>
                    <span className="sm:hidden">Contato</span>
                  </Button>
                )}

                {profile?.video_url && (
                  <Button
                    onClick={() => setShowVideoModal(true)}
                    variant="outline"
                    className="h-10 md:h-12 text-xs md:text-sm border-2 border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl shadow-sm transition-all"
                  >
                    <Video className="w-4 h-4 md:w-5 md:h-5 mr-1 md:mr-2" />
                    <span className="hidden sm:inline">📸 Vídeo</span>
                    <span className="sm:hidden">📸</span>
                  </Button>
                )}
              </div>
            </motion.div>

            {/* Seção "Sobre o Corretor" - Gender aware */}
            {profile && (
              <MotionWrapper delay={0.1}>
                <div className="bg-white rounded-2xl shadow-md p-5 md:p-8 border border-gray-100 hover:shadow-lg transition-shadow">
                <h2 className="text-2xl font-playfair font-semibold text-slate-900 mb-6 flex items-center gap-2">
                  🧭 Sobre {getTermosGenero(profile.gender).artigoDemonstrativo} {getTermosGenero(profile.gender).profissaoCapitalizado}
                </h2>
                
                <div className="space-y-5">
                  {/* Location & Areas com badges */}
                  <div className="pb-5 border-b border-gray-100">
                    {profile.cidade && (
                      <div className="mb-4">
                        <h3 className="text-sm font-semibold text-slate-900 mb-2">📍 Localização</h3>
                        <span className="inline-block bg-primary/10 text-primary text-xs font-medium px-3 py-1 rounded-full">
                          {profile.cidade}
                        </span>
                      </div>
                    )}
                    {profile.areas_atuacao && profile.areas_atuacao.length > 0 && (
                      <div className="mb-4">
                        <h3 className="text-sm font-semibold text-slate-900 mb-2">🏘️ Áreas de Atuação</h3>
                        <div className="flex flex-wrap gap-2">
                          {profile.areas_atuacao.map((area: string, idx: number) => (
                            <span key={idx} className="inline-block bg-primary/10 text-primary text-xs font-medium px-3 py-1 rounded-full">
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {profile.segmentos && profile.segmentos.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 mb-2">🎯 Especialidades</h3>
                        <div className="flex flex-wrap gap-2">
                          {profile.segmentos.map((seg: string, idx: number) => (
                            <span key={idx} className="inline-block bg-blue-50 text-blue-700 text-xs font-medium px-3 py-1 rounded-full">
                              {seg}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Info */}
                  {(profile.creci || profile.response_time) && (
                    <div className="grid grid-cols-2 gap-4 pb-5 border-b border-gray-100">
                      {profile.creci && (
                        <div>
                          <p className="text-xs text-slate-500 uppercase tracking-wide font-semibold">CRECI</p>
                          <p className="text-sm font-semibold text-slate-900">{profile.creci}</p>
                        </div>
                      )}
                      {profile.response_time && (
                        <div>
                          <p className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Tempo de Resposta</p>
                          <p className="text-sm font-semibold text-slate-900">{profile.response_time}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Bio Text - Truncated on mobile with "Ler mais" */}
                  {profile.bio_text && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-3">📝 Sobre mim</h3>
                      <TruncatedBio text={profile.bio_text} maxLines={3} />
                    </div>
                  )}

                  {/* Redes Sociais */}
                  {profile.redes && Object.keys(profile.redes).length > 0 && (
                    <div className="pt-4 border-t border-gray-100">
                      <BioSection
                        creci={null}
                        areas_atuacao={null}
                        segmentos={null}
                        bio_text={null}
                        redes={profile.redes}
                      />
                    </div>
                  )}
                </div>
              </div>
              </MotionWrapper>
            )}

            {/* Seção "Imóveis em Destaque" ou Empty State */}
            {imoveisPatrocinados.length > 0 ? (
              <MotionWrapper delay={0.15}>
                <div className="space-y-4">
                  {/* Dynamic title based on count */}
                  <h2 className="text-xl md:text-2xl font-playfair font-bold text-slate-900 px-1">
                    {imoveisPatrocinados.length === 1 ? 'Imóvel em Destaque ⭐' : 'Imóveis em Destaque ⭐'}
                  </h2>
                  
                  {/* Grid: 1 column for 1 property, 2 columns for 2 properties on desktop */}
                  <div className={`grid gap-4 md:gap-6 items-stretch ${imoveisPatrocinados.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-1'}`}>
                    {imoveisPatrocinados.map((imovel) => (
                      <div key={imovel.id} className="flex">
                        <ImovelPatrocinado
                          imovel={imovel}
                          corretorPhone={whatsappNumber}
                          corretorId={profile.id}
                          corretorName={profile?.full_name}
                          slug={currentSlug}
                          alias={currentAlias}
                          utmSource={utmSource}
                          onLightboxChange={setIsLightboxOpen}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </MotionWrapper>
            ) : (
              <MotionWrapper delay={0.15}>
                <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                  <ProfileNoPropertiesState />
                </div>
              </MotionWrapper>
            )}

            {/* Seção "Outros Imóveis" - Grid layout instead of carousel */}
            {imoveis.length > 0 && (
              <MotionWrapper delay={0.2}>
                <div id="outros-imoveis" className="bg-white rounded-2xl shadow-sm p-4 md:p-8 hover:shadow-lg transition-shadow scroll-mt-24">
                  <OtherPropertiesGrid
                    imoveis={imoveis}
                    corretorPhone={whatsappNumber}
                    corretorId={profile?.id || ''}
                    corretorName={profile?.full_name}
                    slug={currentSlug}
                    alias={currentAlias}
                    utmSource={utmSource}
                    onLightboxChange={setIsLightboxOpen}
                  />
                </div>
              </MotionWrapper>
            )}

            {/* CTA Alternativo - "Não encontrou?" */}
            <MotionWrapper delay={0.22}>
              <NotFoundCTA
                corretorName={profile?.full_name || 'Corretor'}
                onSearchClick={() => setShowWizardModal(true)}
                onWhatsAppClick={handleWhatsAppClick}
              />
            </MotionWrapper>

            {/* Seção "Avaliações de Clientes" */}
            {profile?.show_reviews !== false && (
              <MotionWrapper delay={0.25}>
                <ReviewsPublicSection slug={currentSlug} />
              </MotionWrapper>
            )}

            {/* Care Seal - only for paying plans */}
            {planNormalized === 'autonomo' && (
              <CareSeal className="mt-8" />
            )}

            {/* Legal Footer */}
            <PublicFooter 
              realtorName={profile?.full_name}
              creci={profile?.creci}
              cidade={profile?.cidade}
              onContactClick={handleLeadModalOpen}
            />
          </div>
        </div>

        {/* Video Modal */}
        {profile?.video_url && (
          <VideoModal
            isOpen={showVideoModal}
            onClose={() => setShowVideoModal(false)}
            videoUrl={profile.video_url}
            realtorName={profile.full_name || 'Corretor(a)'}
          />
        )}

        {/* Public Lead Modal */}
        <PublicLeadModal
          isOpen={showPublicLeadModal}
          onClose={() => setShowPublicLeadModal(false)}
          corretorId={profile?.id || ''}
          corretorName={profile?.full_name || 'o corretor'}
          corretorSlug={currentSlug || undefined}
          intent={leadModalIntent}
          source={leadModalSource}
          propertyContext={leadModalPropertyContext}
          redirectToWhatsApp={leadModalIntent === 'WHATSAPP'}
          whatsappUrl={whatsappUrlForModal}
        />

        {showProfileTour && (
          <ProfileTour
            realtorName={profile?.full_name || 'Corretor'}
            hasProperties={imoveisPatrocinados.length > 0 || imoveis.length > 0}
            onDismiss={() => setShowProfileTour(false)}
          />
        )}

        {/* Lead Wizard Modal */}
        <LeadWizardModal
          isOpen={showWizardModal}
          onClose={() => setShowWizardModal(false)}
          corretorId={profile?.id || ''}
          corretorName={profile?.full_name || 'o corretor'}
          corretorSlug={currentSlug || undefined}
          corretorCity={profile?.cidade}
          source="PROFILE_CONTACT"
        />

        {/* Property Interest Modal */}
        <PropertyInterestModal
          isOpen={showInterestModal}
          onClose={() => setShowInterestModal(false)}
          propertyTitle={interestPropertyTitle}
          onSelectAction={(action) => {
            if (action === 'whatsapp') {
              handleWhatsAppClick();
            } else if (action === 'visit' || action === 'financing' || action === 'similar') {
              // Open lead modal with specific interest
              openLeadModal({
                intent: 'CONTACT',
                source: 'PROFILE_CONTACT',
              });
            }
          }}
        />

      </motion.div>
    </>
  );
};

export default Redirect;

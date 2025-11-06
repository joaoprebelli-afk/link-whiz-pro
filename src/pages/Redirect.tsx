import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BioSection } from "@/components/app/BioSection";
import { ImoveisPublicos } from "@/components/app/ImoveisPublicos";
import { ImovelPatrocinado } from "@/components/app/ImovelPatrocinado";
import { ReviewsSection } from "@/components/app/ReviewsSection";
import { ReviewsPublicSection } from "@/components/app/ReviewsPublicSection";
import { VideoModal } from "@/components/app/VideoModal";
import { ProfileBadge } from "@/components/app/ProfileBadge";
import { MessageSquare, Download, CheckCircle2, Video, Eye, Instagram, Facebook, Linkedin, Globe, Music, Star } from "lucide-react";
import { Helmet } from "react-helmet";

const Redirect = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [linkData, setLinkData] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [imoveis, setImoveis] = useState<any[]>([]);
  const [imovelPatrocinado, setImovelPatrocinado] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [reviewsAverage, setReviewsAverage] = useState<number | null>(null);
  const [reviewsCount, setReviewsCount] = useState(0);

  // Slug from router params (alias not used here)
  const currentSlug = slug || null;
  const currentAlias = null;

  // Capture UTM source from URL query parameters
  const urlParams = new URLSearchParams(window.location.search);
  const utmSource = urlParams.get('utm_source');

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

        // Set profile data with new fields including profile_id
        setProfile({
          id: linkInfo.profile_id,
          full_name: linkInfo.full_name,
          avatar_url: linkInfo.avatar_url,
          cidade: linkInfo.cidade,
          plan: linkInfo.plan,
          creci: linkInfo.creci,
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

        // Increment page views with UTM tracking
        await supabase.rpc('increment_page_views', { 
          link_slug: currentSlug,
          link_alias: currentAlias,
          utm_source_param: utmSource
        });

        // Use profile_id directly from RPC result
        if (linkInfo.profile_id) {
          const userId = linkInfo.profile_id;
          
          // Fetch all active properties (featured first)
          const { data: imoveisData } = await supabase
            .from('imoveis')
            .select('id, titulo, tipo, preco, bairro, cidade, descricao, fotos, quartos, banheiros, metragem, andar, vagas, mobilia, transporte_proximo, is_featured, condominio, iptu')
            .eq('corretor_id', userId)
            .eq('ativo', true)
            .order('is_featured', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(5);

          setImoveis(imoveisData || []);
          
          // Set primeiro imóvel como patrocinado se houver algum
          if (imoveisData && imoveisData.length > 0) {
            setImovelPatrocinado(imoveisData[0]);
          }

          // Fetch reviews (approved only)
          const { data: reviewsData } = await supabase
            .from('feedbacks')
            .select('id, reviewer_name, reviewer_photo, rating, comment, created_at')
            .eq('user_id', userId)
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
          const { data: reviewsData } = await supabase
            .from('reviews')
            .select('rating')
            .eq('corretor_id', linkInfo.profile_id)
            .eq('approved', true);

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

  const handleWhatsAppClick = async () => {
    if (!whatsappNumber) return;

    const cleanPhone = whatsappNumber.replace(/\D/g, '');
    let whatsappUrl = `https://wa.me/${cleanPhone}`;
    
    if (linkData?.message) {
      whatsappUrl += `?text=${encodeURIComponent(linkData.message)}`;
    }

    // Track analytics BEFORE redirect with UTM tracking
    await supabase.rpc('increment_whatsapp_clicks', { 
      link_slug: currentSlug || '',
      link_alias: currentAlias,
      utm_source_param: utmSource
    });

    // Wait 200ms to ensure tracking is recorded
    await new Promise(resolve => setTimeout(resolve, 200));

    // Detect iOS for better compatibility
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    
    // Open after tracking
    if (isIOS) {
      try {
        window.location.href = whatsappUrl;
      } catch {
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } else {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDownloadVCard = async () => {
    if (!linkData?.vcard_url) return;

    // Track analytics BEFORE redirect with UTM tracking
    await supabase.rpc('increment_vcard_downloads', { 
      link_slug: currentSlug || '',
      link_alias: currentAlias,
      utm_source_param: utmSource
    });

    // Wait 200ms to ensure tracking is recorded
    await new Promise(resolve => setTimeout(resolve, 200));

    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    
    // Open after tracking
    if (isIOS) {
      window.open(linkData.vcard_url, '_blank', 'noopener,noreferrer');
    } else {
      window.open(linkData.vcard_url, '_blank', 'noopener,noreferrer');
    }
  };

  const scrollToReviews = () => {
    const el = document.getElementById('reviews');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-pulse text-gray-600">Carregando...</div>
      </div>
    );
  }

  if (!linkData) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold text-gray-900">Link não encontrado</h1>
          <p className="text-gray-600">Este link não existe ou foi removido.</p>
          <Button onClick={() => navigate('/')} variant="outline">
            Voltar à página inicial
          </Button>
        </div>
      </div>
    );
  }

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const profilePhoto = profile?.profile_photo || profile?.avatar_url;
  const whatsappNumber = profile?.whatsapp_number || linkData?.phone_number;
  const planNormalized = profile?.plan ? profile.plan.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() : null;
  const effectiveBadgeType = profile?.badge_type || (planNormalized === 'autonomo' ? 'destaque' : null);

  return (
    <>
      <Helmet>
        <title>{profile?.full_name ? `${profile.full_name} - Corretor(a) de Imóveis` : 'Corretor(a) de Imóveis'}</title>
        <meta name="description" content={profile?.headline || profile?.bio_text?.substring(0, 160) || `Perfil de ${profile?.full_name || 'corretor'} de imóveis em ${profile?.cidade || ''}`} />
        <meta property="og:title" content={`${profile?.full_name || 'Corretor(a)'} - ImobiZap`} />
        <meta property="og:description" content={profile?.headline || profile?.bio_text?.substring(0, 160)} />
        {profile?.banner_photo && <meta property="og:image" content={profile.banner_photo} />}
        <meta property="og:type" content="profile" />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-4xl mx-auto">
          {/* Header com Banner e Profile Photo */}
          <div className="relative">
            {/* Banner Photo */}
            {profile?.banner_photo ? (
              <div className="relative w-full h-48 md:h-64 overflow-hidden">
                <img 
                  src={profile.banner_photo} 
                  alt="Banner" 
                  className="w-full h-full object-cover"
                />
                {/* Badge - Sempre visível em todos os dispositivos */}
                {effectiveBadgeType && (
                  <div className="absolute top-2 left-2 sm:top-3 sm:left-3 md:top-4 md:left-4 z-30">
                    <ProfileBadge
                      badgeType={effectiveBadgeType}
                      slug={currentSlug}
                      alias={currentAlias}
                      utmSource={utmSource}
                      clickable={true}
                    />
                  </div>
                )}
                {reviewsAverage !== null && reviewsCount > 0 && (
                  <div className="absolute inset-0 z-20">
                    <div className="absolute top-2 right-2 sm:top-3 sm:right-3 md:static md:flex md:items-end md:justify-center md:h-full md:pb-6">
                      <div className="text-right md:text-center space-y-1 text-white drop-shadow-lg">
                        <div className="flex items-center justify-end md:justify-center gap-2">
                          <span className="text-3xl md:text-4xl font-bold">{reviewsAverage.toFixed(1)}</span>
                          <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-5 h-5 md:w-6 md:h-6 ${
                                  i < Math.round(reviewsAverage)
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "fill-white/30 text-white/30"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs md:text-sm">Baseado em {reviewsCount} {reviewsCount === 1 ? 'avaliação' : 'avaliações'}</p>
                        <div className="pt-1">
                          <Button onClick={scrollToReviews} size="sm" variant="secondary" className="bg-black/30 hover:bg-black/40 text-white border-white/30 h-8 md:h-9 text-xs md:text-sm px-3 md:px-4">
                            Ver reviews
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative w-full h-48 md:h-64 bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-lg flex items-end justify-center pb-6">
                {/* Badge - Banner Verde Padrão */}
                {effectiveBadgeType && (
                  <div className="absolute top-2 left-2 sm:top-3 sm:left-3 md:top-4 md:left-4 z-30 drop-shadow-2xl">
                    <ProfileBadge
                      badgeType={effectiveBadgeType}
                      slug={currentSlug}
                      alias={currentAlias}
                      utmSource={utmSource}
                      clickable={true}
                    />
                  </div>
                )}
                
                {reviewsAverage !== null && reviewsCount > 0 && (
                  <div className="absolute inset-0 z-20">
                    <div className="absolute top-2 right-2 sm:top-3 sm:right-3 md:static md:flex md:items-end md:justify-center md:h-full md:pb-6">
                      <div className="text-right md:text-center space-y-1 text-white drop-shadow-lg">
                        <div className="flex items-center justify-end md:justify-center gap-2">
                          <span className="text-3xl md:text-4xl font-bold drop-shadow-lg">
                            {reviewsAverage.toFixed(1)}
                          </span>
                          <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-5 h-5 md:w-6 md:h-6 drop-shadow-lg ${
                                  i < Math.round(reviewsAverage)
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "fill-white/30 text-white/30"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs md:text-sm drop-shadow-lg">
                          Baseado em {reviewsCount} {reviewsCount === 1 ? 'avaliação' : 'avaliações'}
                        </p>
                        <div className="pt-1">
                          <Button onClick={scrollToReviews} size="sm" variant="secondary" className="bg-white/15 hover:bg-white/25 text-white border-white/30 h-8 md:h-9 text-xs md:text-sm px-3 md:px-4">
                            Ver reviews
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Profile Photo Overlay */}
            <div className="absolute -bottom-16 left-1/2 transform -translate-x-1/2">
              <div className="relative">
                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white bg-slate-100 flex items-center justify-center shadow-xl">
                  {profilePhoto ? (
                    <img 
                      src={profilePhoto} 
                      alt={profile?.full_name || 'Perfil'} 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // Fallback to default silhouette
                        e.currentTarget.style.display = 'none';
                        const parent = e.currentTarget.parentElement;
                        if (parent) {
                          parent.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-16 h-16 text-slate-400"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
                        }
                      }}
                    />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-16 h-16 text-slate-400">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                  )}
                </div>
                {profile?.verified && (
                  <div className="absolute -bottom-1 -right-1 bg-emerald-500 rounded-full p-1.5 shadow-lg">
                    <CheckCircle2 className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="px-4 md:px-6 space-y-6 pb-12">
            {/* Name, Headline, Badges */}
            <div className="pt-24 md:pt-20 text-center space-y-4">
              <div className="space-y-2">
                <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
                  {profile?.full_name || 'Corretor(a)'}
                </h1>
                {profile?.headline && (
                  <p className="text-lg text-slate-600 font-medium max-w-2xl mx-auto">
                    {profile.headline}
                  </p>
                )}
                {profile?.cidade && (
                  <p className="text-base text-slate-500 flex items-center justify-center gap-1">
                    📍 {profile.cidade}
                  </p>
                )}
              </div>

              {/* Custom Badges */}
              {profile?.badges && profile.badges.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center items-center">
                  {profile.badges.map((badge: string, idx: number) => (
                    <Badge key={idx} variant="secondary" className="px-3 py-1">
                      {badge}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Analytics - Page Views */}
              {analytics?.total_page_views > 0 && (
                <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Eye className="w-4 h-4" />
                  <span>{analytics.total_page_views} visualizações de perfil</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 md:space-y-3 max-w-md mx-auto">
              {whatsappNumber && (
                <Button
                  onClick={handleWhatsAppClick}
                  className="w-full h-11 md:h-14 text-base md:text-lg bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md transition-all hover:scale-[1.02]"
                >
                  <MessageSquare className="w-4 h-4 md:w-6 md:h-6 mr-2" />
                  📲 Falar no WhatsApp
                </Button>
              )}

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
            </div>

            {/* Seção "Sobre o Corretor" */}
            {profile && (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                  🧭 Sobre o Corretor
                </h2>
                
                <div className="space-y-4">
                  {/* Quick Info */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pb-4 border-b border-slate-200">
                    {profile.creci && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide">CRECI</p>
                        <p className="text-sm font-semibold text-slate-900">{profile.creci}</p>
                      </div>
                    )}
                    {profile.response_time && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide">Tempo de Resposta</p>
                        <p className="text-sm font-semibold text-slate-900">{profile.response_time}</p>
                      </div>
                    )}
                    {profile.cidade && (
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide">Localização</p>
                        <p className="text-sm font-semibold text-slate-900">{profile.cidade}</p>
                      </div>
                    )}
                  </div>

                  <BioSection
                    creci={profile.creci}
                    areas_atuacao={profile.areas_atuacao}
                    segmentos={profile.segmentos}
                    bio_text={profile.bio_text}
                    redes={profile.redes}
                  />
                </div>
              </div>
            )}

            {/* Seção "Imóvel em Destaque" (primeiro) */}
            {imovelPatrocinado && (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <ImovelPatrocinado
                  imovel={imovelPatrocinado}
                  corretorPhone={whatsappNumber}
                  slug={currentSlug}
                  alias={currentAlias}
                  utmSource={utmSource}
                />
              </div>
            )}

            {/* Seção "Outros Imóveis" */}
            {imoveis.length > 1 && (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <ImoveisPublicos
                  imoveis={imoveis.slice(1)}
                  corretorPhone={whatsappNumber}
                  slug={currentSlug}
                  alias={currentAlias}
                  utmSource={utmSource}
                />
              </div>
            )}

            {/* Seção "Avaliações de Clientes" com fundo verde */}
            {profile?.show_reviews !== false && (
              <ReviewsPublicSection slug={currentSlug} />
            )}

            {/* Footer */}
            <p className="text-center text-sm text-slate-500 pt-4">
              Contato criado via <span className="font-semibold text-emerald-600">ImobiZap</span> 💚
            </p>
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
      </div>
    </>
  );
};

export default Redirect;

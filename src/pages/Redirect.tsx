import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BioSection } from "@/components/app/BioSection";
import { ImoveisPublicos } from "@/components/app/ImoveisPublicos";
import { ImovelPatrocinado } from "@/components/app/ImovelPatrocinado";
import { MessageSquare, Download } from "lucide-react";

const Redirect = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [linkData, setLinkData] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [imoveis, setImoveis] = useState<any[]>([]);
  const [imovelPatrocinado, setImovelPatrocinado] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Parse slug and alias from URL
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const currentSlug = pathParts[0];
  const currentAlias = pathParts[1] || null;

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

        // Set profile data
        setProfile({
          full_name: linkInfo.full_name,
          avatar_url: linkInfo.avatar_url,
          cidade: linkInfo.cidade,
          plan: linkInfo.plan,
          creci: linkInfo.creci,
          areas_atuacao: linkInfo.areas_atuacao,
          segmentos: linkInfo.segmentos,
          bio_text: linkInfo.bio_text,
          redes: linkInfo.redes
        });

        // Increment page views with UTM tracking
        await supabase.rpc('increment_page_views', { 
          link_slug: currentSlug,
          link_alias: currentAlias,
          utm_source_param: utmSource
        });

        // Get user_id from link for properties
        const { data: linkUserData } = await supabase
          .from('links')
          .select('user_id')
          .eq('slug', currentSlug)
          .maybeSingle();

        if (linkUserData) {
          // Fetch imóvel patrocinado (1 imóvel) for Starter plan (temporarily Free during beta)
          const planLower = linkInfo.plan?.toLowerCase() || '';
          const canShowPatrocinado = ['starter', 'pro', 'master', 'free', 'gratuito'].includes(planLower);
          
          if (canShowPatrocinado) {
            const { data: patrocinado } = await supabase
              .from('imoveis')
              .select('id, titulo, tipo, preco, bairro, cidade, descricao, fotos, quartos, banheiros, metragem, andar, vagas, mobilia, walk_score, transporte_proximo')
              .eq('corretor_id', linkUserData.user_id)
              .eq('ativo', true)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            setImovelPatrocinado(patrocinado);
          }

          // Fetch additional imoveis if Pro or Master plan
          if (['pro', 'master'].includes(planLower)) {
            const { data: imoveisData } = await supabase
              .from('imoveis')
              .select('id, titulo, tipo, preco, bairro, cidade, fotos')
              .eq('corretor_id', linkUserData.user_id)
              .eq('ativo', true)
              .order('created_at', { ascending: false })
              .limit(5);

            setImoveis(imoveisData || []);
          }
        }
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppClick = async () => {
    if (!linkData?.phone_number) return;

    const cleanPhone = linkData.phone_number.replace(/\D/g, '');
    let whatsappUrl = `https://wa.me/${cleanPhone}`;
    
    if (linkData.message) {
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

  return (
    <div className="min-h-screen bg-white text-gray-900 p-4 py-8">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Cabeçalho do Corretor */}
        <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6">
          {/* Avatar */}
          <div className="flex justify-center">
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-[#00ff7f] bg-gray-100 flex items-center justify-center shadow-xl">
              {profile?.avatar_url ? (
                <img 
                  src={profile.avatar_url} 
                  alt={profile.full_name || 'Perfil'} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl text-gray-700 font-semibold">
                  {initials}
                </span>
              )}
            </div>
          </div>

          {/* Name and Title */}
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">
              {profile?.full_name || 'Corretor(a)'}
            </h1>
            <p className="text-lg text-gray-600 font-medium">Corretor(a) de Imóveis</p>
            {profile?.cidade && (
              <p className="text-base text-gray-500 flex items-center justify-center gap-1">
                📍 {profile.cidade}
              </p>
            )}
            {currentAlias && (
              <p className="text-sm text-[#00ff7f] font-semibold">
                #{currentAlias}
              </p>
            )}
          </div>

          {/* Buttons */}
          <div className="space-y-3">
            {linkData.phone_number && (
              <Button
                onClick={handleWhatsAppClick}
                size="lg"
                className="w-full h-14 text-lg bg-[#25D366] hover:bg-[#20BA5A] text-white rounded-xl shadow-md transition-all hover:scale-105"
              >
                <MessageSquare className="w-6 h-6 mr-2" />
                💬 Falar no WhatsApp
              </Button>
            )}

            {linkData.vcard_url && (
              <Button
                onClick={handleDownloadVCard}
                size="lg"
                variant="outline"
                className="w-full h-14 text-lg border-2 border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl shadow-sm transition-all"
              >
                <Download className="w-5 h-5 mr-2" />
                💾 Salvar Contato
              </Button>
            )}
          </div>

          {/* Métricas de vCard Downloads */}
          {linkData.vcard_url && (
            <div className="mt-4 text-center">
              <p className="text-xs text-gray-500">
                💼 Pessoas que salvaram este contato na agenda
              </p>
            </div>
          )}
        </div>

        {/* Seção "Sobre o Corretor" */}
        {profile && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              🧑‍💼 Sobre o Corretor
            </h2>
            <BioSection
              creci={profile.creci}
              areas_atuacao={profile.areas_atuacao}
              segmentos={profile.segmentos}
              bio_text={profile.bio_text}
              redes={profile.redes}
            />
          </div>
        )}

        {/* Seção "Imóvel Patrocinado" - Starter plan (temporariamente Free) */}
        {profile?.plan && ['starter', 'pro', 'master', 'free', 'gratuito'].includes(profile.plan.toLowerCase()) && (
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8 w-full">
            <ImovelPatrocinado
              imovel={imovelPatrocinado}
              corretorPhone={linkData.phone_number}
              slug={currentSlug}
              alias={currentAlias}
              utmSource={utmSource}
            />
          </div>
        )}

        {/* Seção "Imóveis em Destaque" - Pro e Master */}
        {profile?.plan && ['pro', 'master'].includes(profile.plan.toLowerCase()) && imoveis.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <ImoveisPublicos
              imoveis={imoveis}
              corretorPhone={linkData.phone_number}
              slug={currentSlug}
              alias={currentAlias}
              utmSource={utmSource}
            />
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-sm text-gray-500 pt-4">
          Contato criado via ImobiZap 💚
        </p>
      </div>
    </div>
  );
};

export default Redirect;

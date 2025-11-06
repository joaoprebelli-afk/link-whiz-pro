import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare, MapPin, Home, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Imovel {
  id: string;
  titulo: string;
  tipo: string;
  preco: number;
  bairro: string | null;
  cidade: string | null;
  fotos: string[];
  is_featured?: boolean;
}

interface ImoveisPublicosProps {
  imoveis: Imovel[];
  corretorPhone: string;
  slug: string;
  alias?: string | null;
  utmSource?: string | null;
}

export const ImoveisPublicos = ({ imoveis, corretorPhone, slug, alias, utmSource }: ImoveisPublicosProps) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  const handleWhatsAppClick = (imovel: Imovel) => {
    const cleanPhone = corretorPhone.replace(/\D/g, '');
    const mensagem = `Olá! Estou interessado no imóvel "${imovel.titulo}"${imovel.bairro ? ` em ${imovel.bairro}` : ''}.`;
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(mensagem)}`;
    
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    
    if (isIOS) {
      try {
        window.location.href = whatsappUrl;
      } catch {
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } else {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }

    // Track analytics
    supabase.rpc('increment_whatsapp_clicks', { 
      link_slug: slug,
      link_alias: alias,
      utm_source_param: utmSource
    });
  };

  // Sort: featured first, then by creation
  const sortedImoveis = [...imoveis].sort((a, b) => {
    if (a.is_featured && !b.is_featured) return -1;
    if (!a.is_featured && b.is_featured) return 1;
    return 0;
  });

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
          🏘️ Outros Imóveis
        </h2>
        <p className="text-base text-gray-600">
          {sortedImoveis.length > 0 
            ? 'Confira mais oportunidades disponíveis' 
            : 'Nenhum outro imóvel ativo no momento'}
        </p>
      </div>

      {sortedImoveis.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Home className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <p className="text-lg">Este corretor ainda não cadastrou imóveis.</p>
          <p className="text-sm mt-2">Entre em contato pelo WhatsApp para mais informações!</p>
        </div>
      )}

      {sortedImoveis.length > 0 && (
        <div className="grid grid-cols-1 gap-4">
          {sortedImoveis.map((imovel) => {
            const fotoCapa = imovel.fotos && imovel.fotos.length > 0 ? imovel.fotos[0] : null;
            const galeriaFotos = imovel.fotos && imovel.fotos.length > 1 ? imovel.fotos.slice(1, 5) : [];
            
            return (
          <Card key={imovel.id} className="overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 relative bg-white border-0">
            {imovel.is_featured && (
              <div className="absolute top-4 right-4 bg-yellow-400 text-white text-xs px-3 py-1.5 rounded-full z-10 font-semibold flex items-center gap-1 shadow-md">
                <Star className="w-3 h-3 fill-white" />
                EM DESTAQUE
              </div>
            )}
            <CardContent className="p-0">
              <div className="flex flex-col">
                {/* Foto Capa Grande */}
                <div className="w-full h-64 bg-gray-100 relative overflow-hidden group">
                  {fotoCapa ? (
                    <img
                      src={fotoCapa}
                      alt={imovel.titulo}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 rounded-t-xl"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Home className="w-16 h-16 text-gray-400" />
                    </div>
                  )}
                  {/* Tag de destaque */}
                  <div className="absolute top-2 left-2 bg-yellow-400 text-xs text-white font-semibold px-2 py-1 rounded-full shadow-md">
                    Destaque
                  </div>
                </div>

                {/* Galeria Miniatura com Scroll */}
                {galeriaFotos.length > 0 && (
                  <div className="overflow-x-auto bg-gray-50 p-2">
                    <div className="flex gap-2" style={{ minWidth: 'max-content' }}>
                      {galeriaFotos.map((foto, idx) => (
                        <div key={idx} className="flex-shrink-0 w-24 h-24 bg-gray-100 rounded overflow-hidden border border-gray-300">
                          <img
                            src={foto}
                            alt={`Foto ${idx + 2}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Informações */}
                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg line-clamp-2">
                      {imovel.titulo}
                    </h3>
                    {(imovel.bairro || imovel.cidade) && (
                      <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" />
                        {[imovel.bairro, imovel.cidade].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">{imovel.tipo}</p>
                        <p className="text-3xl font-bold text-green-600">
                          {formatPrice(imovel.preco)}
                        </p>
                      </div>
                    </div>

                    <Button
                      onClick={() => handleWhatsAppClick(imovel)}
                      className="bg-[#00b37e] hover:bg-[#008a67] text-white w-full h-11 md:h-14 text-sm md:text-lg transition-all shadow-md hover:shadow-lg"
                    >
                      <MessageSquare className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                      <span className="hidden sm:inline">📲 Tenho interesse - WhatsApp</span>
                      <span className="sm:hidden">📲 Tenho interesse</span>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
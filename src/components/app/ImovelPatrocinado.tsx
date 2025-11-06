import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare, MapPin, Home, Bed, Bath, Maximize2, Building2, Car, Armchair, TrendingUp, Train } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

interface Imovel {
  id: string;
  titulo: string;
  tipo: string;
  preco: number;
  bairro: string | null;
  cidade: string | null;
  descricao: string | null;
  fotos: string[];
  quartos?: number | null;
  banheiros?: number | null;
  metragem?: number | null;
  andar?: string | null;
  vagas?: number | null;
  mobilia?: string | null;
  walk_score?: number | null;
  transporte_proximo?: string | null;
}

interface ImovelPatrocinadoProps {
  imovel: Imovel | null;
  corretorPhone: string;
  slug: string;
  alias?: string | null;
  utmSource?: string | null;
}

export const ImovelPatrocinado = ({ imovel, corretorPhone, slug, alias, utmSource }: ImovelPatrocinadoProps) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  const handleWhatsAppClick = async () => {
    if (!imovel) return;
    
    const cleanPhone = corretorPhone.replace(/\D/g, '');
    const mensagem = `Olá, vi o imóvel "${imovel.titulo}" no seu perfil do ImobiZap!`;
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(mensagem)}`;
    
    // Track analytics BEFORE redirect
    await supabase.rpc('increment_whatsapp_clicks', { 
      link_slug: slug,
      link_alias: alias,
      utm_source_param: utmSource
    });

    // Wait 200ms to ensure tracking is recorded
    await new Promise(resolve => setTimeout(resolve, 200));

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

  if (!imovel) {
    return (
      <div className="space-y-4 w-full">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
            ⭐ Imóvel em Destaque
          </h2>
          <p className="text-sm sm:text-base text-gray-600">
            Nenhum imóvel em destaque no momento
          </p>
        </div>
        <div className="text-center py-8 text-gray-500">
          <Home className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 text-gray-300" />
          <p className="text-xs sm:text-sm">Entre em contato pelo WhatsApp para conhecer as oportunidades disponíveis!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full">
      <div className="text-center">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
          ⭐ Imóvel em Destaque
        </h2>
        <p className="text-sm sm:text-base text-gray-600">
          Oportunidade em destaque
        </p>
      </div>

      <Card className="w-full overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 border-2 border-[#FFD700] bg-white rounded-2xl">
        <div className="absolute top-4 left-4 z-10">
          <span className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-3 py-1 rounded-full text-xs font-bold shadow-md">
            ⭐ DESTAQUE
          </span>
        </div>
        
        <CardContent className="p-0">
          <div className="flex flex-col w-full">
            {/* Carrossel de fotos */}
            <div className="w-full h-56 sm:h-80 bg-gray-100 flex-shrink-0 relative overflow-hidden group">
              {imovel.fotos && imovel.fotos.length > 0 ? (
                <Carousel className="w-full h-full">
                  <CarouselContent>
                    {imovel.fotos.map((foto, index) => (
                      <CarouselItem key={index}>
                        <img
                          src={foto}
                          alt={`${imovel.titulo} - Foto ${index + 1}`}
                          className="w-full h-56 sm:h-80 object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  {imovel.fotos.length > 1 && (
                    <>
                      <CarouselPrevious className="left-2" />
                      <CarouselNext className="right-2" />
                    </>
                  )}
                </Carousel>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Home className="w-16 h-16 text-gray-400" />
                </div>
              )}
            </div>

            {/* Informações */}
            <div className="p-4 sm:p-6 space-y-4 bg-white w-full">
              <div>
                <p className="text-xs text-[#00ff7f] font-bold uppercase tracking-wider mb-1">
                  {imovel.tipo}
                </p>
                <h3 className="font-bold text-gray-900 text-lg sm:text-xl line-clamp-2">
                  {imovel.titulo}
                </h3>
                {(imovel.bairro || imovel.cidade) && (
                  <p className="text-xs sm:text-sm text-gray-600 flex items-center gap-1 mt-2">
                    <MapPin className="w-3 h-3 sm:w-4 sm:h-4" />
                    {[imovel.bairro, imovel.cidade].filter(Boolean).join(', ')}
                  </p>
                )}
              </div>

              {imovel.descricao && (
                <p className="text-xs sm:text-sm text-gray-600 line-clamp-2">
                  {imovel.descricao}
                </p>
              )}

              {/* Seção técnica */}
              {(imovel.quartos || imovel.banheiros || imovel.metragem || imovel.andar || imovel.vagas || imovel.mobilia) && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-3 border-t border-b">
                  {imovel.quartos && (
                    <div className="flex items-center gap-2">
                      <Bed className="w-4 h-4 text-[#00ff7f]" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.quartos} quartos</span>
                    </div>
                  )}
                  {imovel.banheiros && (
                    <div className="flex items-center gap-2">
                      <Bath className="w-4 h-4 text-[#00ff7f]" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.banheiros} banheiros</span>
                    </div>
                  )}
                  {imovel.metragem && (
                    <div className="flex items-center gap-2">
                      <Maximize2 className="w-4 h-4 text-[#00ff7f]" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.metragem} m²</span>
                    </div>
                  )}
                  {imovel.andar && (
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#00ff7f]" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.andar}</span>
                    </div>
                  )}
                  {imovel.vagas !== null && imovel.vagas !== undefined && (
                    <div className="flex items-center gap-2">
                      <Car className="w-4 h-4 text-[#00ff7f]" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.vagas} vaga{imovel.vagas !== 1 ? 's' : ''}</span>
                    </div>
                  )}
                  {imovel.mobilia && (
                    <div className="flex items-center gap-2">
                      <Armchair className="w-4 h-4 text-[#00ff7f]" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.mobilia}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Indicadores de qualidade (opcional) */}
              {(imovel.walk_score || imovel.transporte_proximo) && (
                <div className="space-y-2 bg-gray-50 p-3 rounded-lg">
                  {imovel.walk_score && (
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#00ff7f]" />
                      <span className="text-xs sm:text-sm text-gray-700">Walk Score: {imovel.walk_score}/100</span>
                    </div>
                  )}
                  {imovel.transporte_proximo && (
                    <div className="flex items-center gap-2">
                      <Train className="w-4 h-4 text-[#00ff7f]" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.transporte_proximo}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Preço e botão */}
              <div className="space-y-3 pt-2">
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-[#00ff7f]">
                    {formatPrice(imovel.preco)}
                  </p>
                </div>

                <Button
                  onClick={handleWhatsAppClick}
                  className="w-full bg-[#00b37e] hover:bg-[#008a67] text-white h-11 md:h-12 text-sm md:text-base rounded-xl shadow-md transition-all hover:shadow-lg duration-300"
                >
                  <MessageSquare className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                  <span className="hidden sm:inline">💬 Falar sobre este imóvel</span>
                  <span className="sm:hidden">💬 Falar sobre</span>
                </Button>

                <p className="text-xs text-center text-gray-500">
                  Imóvel em destaque — atualizado automaticamente pelo painel ImobiZap
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

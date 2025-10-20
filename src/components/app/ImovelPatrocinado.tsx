import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare, MapPin, Home } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Imovel {
  id: string;
  titulo: string;
  tipo: string;
  preco: number;
  bairro: string | null;
  cidade: string | null;
  descricao: string | null;
  fotos: string[];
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

  const handleWhatsAppClick = () => {
    if (!imovel) return;
    
    const cleanPhone = corretorPhone.replace(/\D/g, '');
    const mensagem = `Olá, vi o imóvel "${imovel.titulo}" no seu perfil do ImobiZap!`;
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

  if (!imovel) {
    return (
      <div className="space-y-4 w-full">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
            ⭐ Imóvel Patrocinado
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
          ⭐ Imóvel Patrocinado
        </h2>
        <p className="text-sm sm:text-base text-gray-600">
          Oportunidade em destaque
        </p>
      </div>

      <Card className="w-full overflow-hidden hover:shadow-2xl transition-all border-2 border-[#00ff7f]">
        <div className="absolute top-4 left-4 z-10">
          <span className="bg-[#00ff7f] text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
            ⭐ DESTAQUE
          </span>
        </div>
        
        <CardContent className="p-0">
          <div className="flex flex-col w-full">
            {/* Foto principal */}
            <div className="w-full h-48 sm:h-64 bg-gray-100 flex-shrink-0 relative">
              {imovel.fotos && imovel.fotos.length > 0 ? (
                <img
                  src={imovel.fotos[0]}
                  alt={imovel.titulo}
                  className="w-full h-full object-cover"
                />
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

              <div className="flex flex-col gap-3 pt-2 border-t w-full">
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-[#00ff7f]">
                    {formatPrice(imovel.preco)}
                  </p>
                </div>

                <Button
                  onClick={handleWhatsAppClick}
                  className="w-full bg-[#25D366] hover:bg-[#20BA5A] text-white h-12 text-sm sm:text-base rounded-xl shadow-md transition-all hover:scale-105"
                >
                  <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                  💬 Falar sobre este imóvel
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

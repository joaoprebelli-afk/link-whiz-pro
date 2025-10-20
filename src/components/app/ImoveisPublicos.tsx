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
  fotos: string[];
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

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
          🏘️ Imóveis em Destaque
        </h2>
        <p className="text-base text-gray-600">
          {imoveis.length > 0 
            ? 'Confira as melhores oportunidades disponíveis' 
            : 'Nenhum imóvel ativo cadastrado ainda'}
        </p>
      </div>

      {imoveis.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Home className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <p className="text-lg">Este corretor ainda não cadastrou imóveis.</p>
          <p className="text-sm mt-2">Entre em contato pelo WhatsApp para mais informações!</p>
        </div>
      )}

      {imoveis.length > 0 && (
        <div className="grid grid-cols-1 gap-4">
          {imoveis.map((imovel) => (
          <Card key={imovel.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            <CardContent className="p-0">
              <div className="flex flex-col sm:flex-row">
                {/* Foto */}
                <div className="sm:w-40 h-40 sm:h-auto bg-gray-100 flex-shrink-0">
                  {imovel.fotos && imovel.fotos.length > 0 ? (
                    <img
                      src={imovel.fotos[0]}
                      alt={imovel.titulo}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Home className="w-12 h-12 text-gray-400" />
                    </div>
                  )}
                </div>

                {/* Informações */}
                <div className="flex-1 p-4 space-y-3">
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

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p className="text-xs text-gray-500 uppercase">{imovel.tipo}</p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatPrice(imovel.preco)}
                      </p>
                    </div>

                    <Button
                      onClick={() => handleWhatsAppClick(imovel)}
                      className="bg-[#25D366] hover:bg-[#20BA5A] text-white w-full sm:w-auto"
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Ver no WhatsApp
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          ))}
        </div>
      )}
    </div>
  );
};

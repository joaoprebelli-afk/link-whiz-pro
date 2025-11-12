import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare, MapPin, Home, Star, Camera } from "lucide-react";
import { trackWhatsAppClick, getUtmSource, openExternalLink } from "@/lib/analyticsUtils";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { ImageGalleryLightbox } from "./ImageGalleryLightbox";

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
  onLightboxChange?: (isOpen: boolean) => void;
}

export const ImoveisPublicos = ({ imoveis, corretorPhone, slug, alias, utmSource, onLightboxChange }: ImoveisPublicosProps) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedImovel, setSelectedImovel] = useState<Imovel | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  const openLightbox = (imovel: Imovel, imageIndex: number = 0) => {
    setSelectedImovel(imovel);
    setSelectedImageIndex(imageIndex);
    setLightboxOpen(true);
    onLightboxChange?.(true);
  };

  const handleWhatsAppClick = async (imovel: Imovel) => {
    const cleanPhone = corretorPhone.replace(/\D/g, '');
    const mensagem = `Olá! Estou interessado no imóvel "${imovel.titulo}"${imovel.bairro ? ` em ${imovel.bairro}` : ''}.`;
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(mensagem)}`;
    
    // Track and open with cross-browser compatible method
    await openExternalLink(whatsappUrl, async () => {
      await trackWhatsAppClick({ 
        link_slug: slug,
        link_alias: alias,
        utm_source_param: utmSource
      });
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
        <h2 className="text-2xl font-playfair font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
          🏘️ Outros Imóveis
        </h2>
        <p className="text-base font-poppins text-gray-600">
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
                {/* Carrossel de fotos */}
                <div className="w-full bg-gray-100 relative overflow-hidden group mb-3 cursor-pointer">
                  {imovel.fotos && imovel.fotos.length > 0 ? (
                    <>
                      <Carousel className="w-full" onClick={() => openLightbox(imovel, 0)}>
                        <CarouselContent>
                          {imovel.fotos.map((foto, index) => (
                            <CarouselItem key={index}>
                              <div className="w-full relative" style={{ aspectRatio: '16/9' }}>
                                <img
                                  src={foto}
                                  alt={`${imovel.titulo} - Foto ${index + 1}`}
                                  className="w-full h-full object-contain bg-gray-900 rounded-t-xl transition-transform duration-300 group-hover:scale-105"
                                  loading="lazy"
                                />
                                {/* Overlay de ver mais */}
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-300 flex items-center justify-center">
                                  <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 px-4 py-2 rounded-full">
                                    <p className="text-sm font-semibold text-gray-900">🔍 Ver fotos</p>
                                  </div>
                                </div>
                              </div>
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
                      
                      {/* Botão "Ver todas as fotos" */}
                      {imovel.fotos.length > 1 && (
                        <button
                          onClick={() => openLightbox(imovel, 0)}
                          className="absolute bottom-4 right-4 bg-white/95 hover:bg-white text-gray-900 px-3 py-1.5 rounded-full text-xs font-semibold shadow-md flex items-center gap-1.5 transition-all z-10"
                        >
                          <Camera className="w-3 h-3" />
                          Ver todas ({imovel.fotos.length})
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="w-full flex items-center justify-center" style={{ aspectRatio: '16/9' }}>
                      <Home className="w-16 h-16 text-gray-400" />
                    </div>
                  )}
                </div>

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
                        <p className="text-3xl font-bold text-primary">
                          {formatPrice(imovel.preco)}
                        </p>
                      </div>
                    </div>

                    <Button
                      onClick={() => handleWhatsAppClick(imovel)}
                      className="w-full h-11 md:h-14 text-sm md:text-lg"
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

      {/* Lightbox de galeria */}
      {selectedImovel && (
        <ImageGalleryLightbox
          images={selectedImovel.fotos}
          isOpen={lightboxOpen}
          onClose={() => {
            setLightboxOpen(false);
            onLightboxChange?.(false);
          }}
          initialIndex={selectedImageIndex}
          imovelData={{
            titulo: selectedImovel.titulo,
            tipo: selectedImovel.tipo,
            preco: formatPrice(selectedImovel.preco),
            localizacao: [selectedImovel.bairro, selectedImovel.cidade].filter(Boolean).join(', '),
            onWhatsAppClick: () => handleWhatsAppClick(selectedImovel),
          }}
        />
      )}
    </div>
  );
};
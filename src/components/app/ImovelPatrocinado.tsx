import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MessageSquare, MapPin, Home, Bed, Bath, Maximize2, Building2, Car, Armchair, TrendingUp, Train, Camera } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { ImageGalleryLightbox } from "./ImageGalleryLightbox";
import PublicLeadModal from "./PublicLeadModal";

interface Imovel {
  id: string;
  titulo: string;
  tipo: string;
  preco: number;
  bairro: string | null;
  cidade: string | null;
  descricao: string | null;
  foto_capa?: string | null;
  fotos: string[];
  slug?: string | null;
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
  corretorId: string;
  corretorName?: string;
  slug: string;
  alias?: string | null;
  utmSource?: string | null;
  onLightboxChange?: (isOpen: boolean) => void;
}

export const ImovelPatrocinado = ({ imovel, corretorPhone, corretorId, corretorName, slug, alias, utmSource, onLightboxChange }: ImovelPatrocinadoProps) => {
  const navigate = useNavigate();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadModalRedirectMode, setLeadModalRedirectMode] = useState(false);
  const [whatsappUrlForModal, setWhatsappUrlForModal] = useState<string>('');

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  const openLightbox = (imageIndex: number = 0) => {
    setSelectedImageIndex(imageIndex);
    setLightboxOpen(true);
    onLightboxChange?.(true);
  };

  const handleCardClick = () => {
    if (imovel?.slug) {
      navigate(`/${slug}/${imovel.slug}`);
    }
  };

  const handleLeadModalOpen = (e: React.MouseEvent, isWhatsAppRedirect: boolean = false) => {
    e.stopPropagation();
    if (isWhatsAppRedirect && imovel) {
      const cleanPhone = corretorPhone.replace(/\D/g, '');
      const imovelUrl = `https://imobizap.app/${slug}/${imovel.slug || imovel.id}`;
      const mensagem = `Olá! Vi o imóvel "${imovel.titulo}"${imovel.bairro ? ` em ${imovel.bairro}` : ''} por ${formatPrice(imovel.preco)} e gostaria de mais informações.\n\n${imovelUrl}`;
      const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(mensagem)}`;
      setWhatsappUrlForModal(whatsappUrl);
      setLeadModalRedirectMode(true);
    } else {
      setLeadModalRedirectMode(false);
      setWhatsappUrlForModal('');
    }
    setShowLeadModal(true);
  };

  const allImages = imovel?.foto_capa 
    ? [imovel.foto_capa, ...(imovel.fotos || [])]
    : (imovel?.fotos || []);

  if (!imovel) {
    return (
      <div className="space-y-4 w-full">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-playfair font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
            Imóvel em Destaque
          </h2>
          <p className="text-sm sm:text-base font-poppins text-gray-600">
            Nenhum imóvel em destaque no momento
          </p>
        </div>
        <div className="text-center py-8 text-gray-500">
          <Home className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 text-gray-300" />
          <p className="text-xs sm:text-sm font-poppins">Entre em contato pelo WhatsApp para conhecer as oportunidades disponíveis!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full">
      <div className="text-center">
        <h2 className="text-xl sm:text-2xl font-playfair font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
          Imóvel em Destaque
        </h2>
        <p className="text-sm sm:text-base font-poppins text-gray-600">
          Oportunidade em destaque
        </p>
      </div>

      <Card 
        className="w-full overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 border-2 border-[#FFD700] bg-white rounded-2xl cursor-pointer"
        onClick={handleCardClick}
        style={{ 
          WebkitTapHighlightColor: 'transparent',
          touchAction: 'manipulation'
        }}
      >
        <CardContent className="p-0">
          <div className="flex flex-col w-full">
            {/* Carrossel de fotos */}
            <div className="w-full bg-gray-100 flex-shrink-0 relative overflow-hidden group mb-3 cursor-pointer">
              {imovel.fotos && imovel.fotos.length > 0 ? (
                <>
                  <Carousel className="w-full" onClick={() => openLightbox(0)}>
                    <CarouselContent>
                      {imovel.fotos.map((foto, index) => (
                        <CarouselItem key={index}>
                          <div className="w-full relative" style={{ aspectRatio: '16/9' }}>
                            <img
                              src={foto}
                              alt={`${imovel.titulo} - Foto ${index + 1}`}
                              className="w-full h-full object-contain bg-gray-900 transition-transform duration-300 group-hover:scale-105"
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
                      onClick={() => openLightbox(0)}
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
            <div className="p-4 sm:p-6 space-y-4 bg-white w-full">
              <div>
                <p className="text-xs text-primary font-bold uppercase tracking-wider mb-1">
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
                      <Bed className="w-4 h-4 text-primary" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.quartos} quartos</span>
                    </div>
                  )}
                  {imovel.banheiros && (
                    <div className="flex items-center gap-2">
                      <Bath className="w-4 h-4 text-primary" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.banheiros} banheiros</span>
                    </div>
                  )}
                  {imovel.metragem && (
                    <div className="flex items-center gap-2">
                      <Maximize2 className="w-4 h-4 text-primary" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.metragem} m²</span>
                    </div>
                  )}
                  {imovel.andar && (
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-primary" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.andar}</span>
                    </div>
                  )}
                  {imovel.vagas !== null && imovel.vagas !== undefined && (
                    <div className="flex items-center gap-2">
                      <Car className="w-4 h-4 text-primary" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.vagas} vaga{imovel.vagas !== 1 ? 's' : ''}</span>
                    </div>
                  )}
                  {imovel.mobilia && (
                    <div className="flex items-center gap-2">
                      <Armchair className="w-4 h-4 text-primary" />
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
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <span className="text-xs sm:text-sm text-gray-700">Walk Score: {imovel.walk_score}/100</span>
                    </div>
                  )}
                  {imovel.transporte_proximo && (
                    <div className="flex items-center gap-2">
                      <Train className="w-4 h-4 text-primary" />
                      <span className="text-xs sm:text-sm text-gray-700">{imovel.transporte_proximo}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Preço e botões */}
              <div className="space-y-3 pt-2">
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-primary">
                    {formatPrice(imovel.preco)}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    onClick={(e) => handleLeadModalOpen(e, false)}
                    className="w-full h-11 md:h-12 text-sm md:text-base rounded-xl shadow-md hover:shadow-lg"
                  >
                    <MessageSquare className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                    Tenho interesse
                  </Button>
                  <Button
                    variant="outline"
                    onClick={(e) => handleLeadModalOpen(e, true)}
                    className="w-full h-10 md:h-11 text-sm font-medium border-green-500 text-green-600 hover:bg-green-50 hover:text-green-700 rounded-xl"
                  >
                    📲 WhatsApp
                  </Button>
                </div>

                 <p className="text-xs text-center text-gray-500">
                   Imóvel selecionado — atualizado automaticamente pelo painel ImobiZap
                 </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lightbox de galeria */}
      {imovel && (
        <ImageGalleryLightbox
          images={allImages}
          open={lightboxOpen}
          onClose={() => {
            setLightboxOpen(false);
            onLightboxChange?.(false);
          }}
          initialIndex={selectedImageIndex}
          imovelData={{
            titulo: imovel.titulo,
            tipo: imovel.tipo,
            preco: formatPrice(imovel.preco),
            localizacao: [imovel.bairro, imovel.cidade].filter(Boolean).join(', '),
            onWhatsAppClick: () => {
              // Open modal in redirect mode from lightbox
              const cleanPhone = corretorPhone.replace(/\D/g, '');
              const imovelUrl = `https://imobizap.app/${slug}/${imovel.slug || imovel.id}`;
              const mensagem = `Olá! Vi o imóvel "${imovel.titulo}"${imovel.bairro ? ` em ${imovel.bairro}` : ''} por ${formatPrice(imovel.preco)} e gostaria de mais informações.\n\n${imovelUrl}`;
              const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(mensagem)}`;
              setWhatsappUrlForModal(whatsappUrl);
              setLeadModalRedirectMode(true);
              setShowLeadModal(true);
            },
          }}
        />
      )}

      {/* Modal de Lead */}
      <PublicLeadModal
        isOpen={showLeadModal}
        onClose={() => setShowLeadModal(false)}
        corretorId={corretorId}
        corretorName={corretorName || ""}
        imovelId={imovel.id}
        redirectToWhatsApp={leadModalRedirectMode}
        whatsappUrl={whatsappUrlForModal}
      />
    </div>
  );
};

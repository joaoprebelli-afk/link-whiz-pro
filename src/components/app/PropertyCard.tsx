import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare, MapPin, Home, Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import PublicLeadModal from "./PublicLeadModal";
import { 
  LeadIntent, 
  LeadSource, 
  PropertyContext,
  buildWhatsAppUrl 
} from "@/hooks/useLeadModal";

interface PropertyCardProps {
  imovel: {
    id: string;
    titulo: string;
    tipo: string;
    preco: number;
    bairro: string | null;
    cidade: string | null;
    fotos: string[];
    foto_capa?: string | null;
    is_featured?: boolean;
    slug?: string;
  };
  corretorId: string;
  corretorPhone: string;
  corretorSlug: string;
  corretorName?: string;
  onImageClick: (imageIndex: number) => void;
  isInView?: boolean;
  alias?: string | null;
  utmSource?: string | null;
}

export const PropertyCard = ({ 
  imovel, 
  corretorId,
  corretorPhone,
  corretorSlug,
  corretorName,
  onImageClick,
  isInView = true,
  alias,
  utmSource
}: PropertyCardProps) => {
  const navigate = useNavigate();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Lead modal state
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadIntent, setLeadIntent] = useState<LeadIntent>('CONTACT');
  const [leadSource, setLeadSource] = useState<LeadSource>('OTHER_PROPERTY_INTEREST');
  const [leadPropertyContext, setLeadPropertyContext] = useState<PropertyContext | null>(null);
  const [whatsappUrlForModal, setWhatsappUrlForModal] = useState<string>('');
  
  const imageRef = useRef<HTMLImageElement>(null);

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
   * This is the unified handler for all CTAs on property cards (Outros Imóveis).
   */
  const openLeadModal = (e: React.MouseEvent, intent: LeadIntent, source: LeadSource) => {
    e.stopPropagation();
    
    const propertyContext: PropertyContext = {
      propertyId: imovel.id,
      propertySlug: imovel.slug || null,
      propertyTitle: imovel.titulo || null,
    };
    
    console.log('[LEAD_FLOW] open modal', source, intent, propertyContext.propertySlug || 'no-slug');
    
    // Build WhatsApp URL for WHATSAPP intent
    const propertyUrl = `https://imobizap.app/${corretorSlug}/${imovel.slug || imovel.id}`;
    const whatsappUrl = buildWhatsAppUrl({
      phone: corretorPhone,
      propertyTitle: imovel.titulo,
      propertyBairro: imovel.bairro,
      propertyPreco: imovel.preco,
      propertyUrl,
    });
    
    setLeadIntent(intent);
    setLeadSource(source);
    setLeadPropertyContext(propertyContext);
    setWhatsappUrlForModal(whatsappUrl);
    setShowLeadModal(true);
  };

  // Reset image loaded state when image changes
  useEffect(() => {
    setIsImageLoaded(false);
  }, [currentImageIndex]);

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allFotos = [imovel.foto_capa, ...(imovel.fotos || [])].filter(Boolean);
    setCurrentImageIndex((prev) => 
      prev === 0 ? allFotos.length - 1 : prev - 1
    );
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    const allFotos = [imovel.foto_capa, ...(imovel.fotos || [])].filter(Boolean);
    setCurrentImageIndex((prev) => 
      prev === allFotos.length - 1 ? 0 : prev + 1
    );
  };

  const handleCardClick = () => {
    if (!isDragging) {
      // Se tiver slugs, navega para a página do imóvel
      if (corretorSlug && imovel.slug) {
        navigate(`/${corretorSlug}/${imovel.slug}`);
      } else {
        // Comportamento antigo: abre lightbox
        onImageClick(currentImageIndex);
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    setDragStart({ x: e.clientX, y: e.clientY });
    setIsDragging(false);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const deltaX = Math.abs(e.clientX - dragStart.x);
    const deltaY = Math.abs(e.clientY - dragStart.y);
    if (deltaX > 6 || deltaY > 6) {
      setIsDragging(true);
    }
  };

  // Preparar array de fotos: foto_capa + fotos[]
  const allFotos = [imovel.foto_capa, ...(imovel.fotos || [])].filter(Boolean) as string[];
  const currentImage = allFotos[currentImageIndex] || imovel.fotos?.[0];

  return (
    <motion.div
      className="h-full"
      whileHover={{ scale: 1.02, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)" }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <Card 
        className={cn(
          "overflow-hidden shadow-md border-0 bg-white transition-all duration-300 h-full flex flex-col cursor-pointer",
          "active:opacity-96 md:active:opacity-100",
          isDragging && "opacity-70"
        )}
        onClick={handleCardClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
      >

      <CardContent className="p-0 flex-1 flex flex-col">
        {/* Image Section with Lazy Loading */}
        <div 
          className="relative bg-gray-900 group overflow-hidden pointer-events-none"
          style={{ aspectRatio: '4/3' }}
        >
          {imovel.fotos && imovel.fotos.length > 0 ? (
            <>
              {/* Image with fade-in animation */}
              <div className="relative w-full h-full">
                {!isImageLoaded && (
                  <div className="absolute inset-0 bg-gray-200 animate-pulse flex items-center justify-center">
                    <Home className="w-12 h-12 text-gray-400" />
                  </div>
                )}
                <img
                  ref={imageRef}
                  src={isInView ? currentImage : undefined}
                  alt={`${imovel.titulo} - Foto ${currentImageIndex + 1}`}
                  className={cn(
                    "w-full h-full object-cover transition-all duration-500",
                    "group-hover:scale-110",
                    isImageLoaded ? "opacity-100" : "opacity-0"
                  )}
                  loading="lazy"
                  onLoad={() => setIsImageLoaded(true)}
                />
              </div>

              {/* Navigation arrows */}
              {imovel.fotos.length > 1 && (
                <>
                  <button
                    onClick={handlePrevImage}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 w-10 h-10 md:w-8 md:h-8 rounded-full flex items-center justify-center shadow-lg opacity-0 md:group-hover:opacity-100 transition-opacity z-10 pointer-events-auto"
                  >
                    ←
                  </button>
                  <button
                    onClick={handleNextImage}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 w-10 h-10 md:w-8 md:h-8 rounded-full flex items-center justify-center shadow-lg opacity-0 md:group-hover:opacity-100 transition-opacity z-10 pointer-events-auto"
                  >
                    →
                  </button>
                </>
              )}

              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300" />

              {/* "Ver mais fotos" badge */}
              {imovel.fotos.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onImageClick(0);
                  }}
                  className="absolute bottom-3 right-3 bg-white/95 hover:bg-white text-gray-900 px-4 py-2 md:px-3 md:py-1.5 rounded-full text-xs font-semibold shadow-lg flex items-center gap-1.5 transition-all z-10 opacity-0 md:group-hover:opacity-100 pointer-events-auto"
                >
                  <Camera className="w-3.5 h-3.5 md:w-3 md:h-3" />
                  Ver mais fotos ({imovel.fotos.length})
                </button>
              )}

              {/* Pagination dots */}
              {imovel.fotos.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10 pointer-events-auto">
                  {imovel.fotos.map((_, index) => (
                    <button
                      key={index}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentImageIndex(index);
                      }}
                      className={cn(
                        "w-2 h-2 md:w-1.5 md:h-1.5 rounded-full transition-all duration-300",
                        index === currentImageIndex 
                          ? "bg-white w-5 md:w-4" 
                          : "bg-white/60 hover:bg-white/80"
                      )}
                      aria-label={`Ver foto ${index + 1}`}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Home className="w-16 h-16 text-gray-400" />
            </div>
          )}
        </div>

        {/* Property Info - Premium spacing */}
        <div className="p-5 md:p-6 space-y-4 flex-1 flex flex-col">
          <div className="flex-1 space-y-2">
            {/* Light pill badge for property type */}
            <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              {imovel.tipo}
            </span>
            <h3 className="font-playfair font-bold text-slate-900 text-lg md:text-xl line-clamp-2 leading-tight">
              {imovel.titulo}
            </h3>
            {(imovel.bairro || imovel.cidade) && (
              <p className="text-sm text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />
                <span className="line-clamp-1">
                  {[imovel.bairro, imovel.cidade].filter(Boolean).join(', ')}
                </span>
              </p>
            )}
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-100">
            {/* Price - prominent */}
            <p className="text-2xl md:text-3xl font-bold text-slate-900">
              {formatPrice(imovel.preco)}
            </p>

            <div className="flex flex-col gap-2">
              <Button
                onClick={(e) => openLeadModal(e, 'WHATSAPP', 'OTHER_PROPERTY_WHATSAPP')}
                className="w-full h-12 md:h-14 text-sm md:text-base font-semibold bg-green-600 hover:bg-green-700 text-white transition-all hover:scale-[1.01] shadow-sm whitespace-nowrap px-3 md:px-4"
              >
                <MessageSquare className="w-4 h-4 md:w-5 md:h-5 mr-1.5 md:mr-2 flex-shrink-0" />
                Tenho interesse
              </Button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (corretorSlug && imovel.slug) {
                    navigate(`/${corretorSlug}/${imovel.slug}`);
                  } else {
                    onImageClick(currentImageIndex);
                  }
                }}
                className="w-full text-sm font-medium text-slate-500 hover:text-slate-700 py-2 transition-colors"
              >
                Ver detalhes →
              </button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    {/* Modal de Lead */}
    <PublicLeadModal
      isOpen={showLeadModal}
      onClose={() => setShowLeadModal(false)}
      corretorId={corretorId}
      corretorName={corretorName || ""}
      corretorSlug={corretorSlug}
      imovelId={imovel.id}
      intent={leadIntent}
      source={leadSource}
      propertyContext={leadPropertyContext}
      redirectToWhatsApp={leadIntent === 'WHATSAPP'}
      whatsappUrl={whatsappUrlForModal}
    />
    </motion.div>
  );
};

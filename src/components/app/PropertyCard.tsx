import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageSquare, MapPin, Home, Camera, Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface PropertyCardProps {
  imovel: {
    id: string;
    titulo: string;
    tipo: string;
    preco: number;
    bairro: string | null;
    cidade: string | null;
    fotos: string[];
    is_featured?: boolean;
  };
  onWhatsAppClick: () => void;
  onImageClick: (imageIndex: number) => void;
  isInView?: boolean;
}

export const PropertyCard = ({ 
  imovel, 
  onWhatsAppClick, 
  onImageClick,
  isInView = true 
}: PropertyCardProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  // Reset image loaded state when image changes
  useEffect(() => {
    setIsImageLoaded(false);
  }, [currentImageIndex]);

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => 
      prev === 0 ? imovel.fotos.length - 1 : prev - 1
    );
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => 
      prev === imovel.fotos.length - 1 ? 0 : prev + 1
    );
  };

  const currentImage = imovel.fotos[currentImageIndex];

  return (
    <motion.div
      whileHover={{ scale: 1.02, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)" }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <Card 
        className={cn(
          "overflow-hidden shadow-md border-0 bg-white transition-all duration-300 h-full flex flex-col",
          isDragging && "opacity-70"
        )}
      >
      {imovel.is_featured && (
        <div className="absolute top-3 right-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-white text-xs px-3 py-1.5 rounded-full z-10 font-semibold flex items-center gap-1 shadow-lg animate-fade-in">
          <Star className="w-3 h-3 fill-white" />
          DESTAQUE
        </div>
      )}

      <CardContent className="p-0 flex-1 flex flex-col">
        {/* Image Section with Lazy Loading */}
        <div 
          className="relative bg-gray-900 cursor-pointer group overflow-hidden"
          style={{ aspectRatio: '4/3' }}
          onClick={() => onImageClick(currentImageIndex)}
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
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 w-8 h-8 rounded-full flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    ←
                  </button>
                  <button
                    onClick={handleNextImage}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 w-8 h-8 rounded-full flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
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
                  className="absolute bottom-3 right-3 bg-white/95 hover:bg-white text-gray-900 px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg flex items-center gap-1.5 transition-all z-10 opacity-0 group-hover:opacity-100"
                >
                  <Camera className="w-3 h-3" />
                  Ver mais fotos ({imovel.fotos.length})
                </button>
              )}

              {/* Pagination dots */}
              {imovel.fotos.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                  {imovel.fotos.map((_, index) => (
                    <button
                      key={index}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentImageIndex(index);
                      }}
                      className={cn(
                        "w-1.5 h-1.5 rounded-full transition-all duration-300",
                        index === currentImageIndex 
                          ? "bg-white w-4" 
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

        {/* Property Info */}
        <div className="p-4 md:p-5 space-y-3 flex-1 flex flex-col">
          <div className="flex-1">
            <h3 className="font-bold text-gray-900 text-base md:text-lg line-clamp-2 mb-1 min-h-[3rem]">
              {imovel.titulo}
            </h3>
            {(imovel.bairro || imovel.cidade) && (
              <p className="text-xs md:text-sm text-gray-600 flex items-center gap-1">
                <MapPin className="w-3 h-3 flex-shrink-0" />
                <span className="line-clamp-1">
                  {[imovel.bairro, imovel.cidade].filter(Boolean).join(', ')}
                </span>
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
                {imovel.tipo}
              </p>
              <p className="text-2xl md:text-3xl font-bold text-primary">
                {formatPrice(imovel.preco)}
              </p>
            </div>

            <Button
              onClick={onWhatsAppClick}
              className="w-full h-10 md:h-12 text-sm md:text-base font-semibold transition-all hover:scale-[1.02]"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              📲 Tenho interesse
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
    </motion.div>
  );
};

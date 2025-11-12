import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, ChevronLeft, ChevronRight, MessageSquare, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageGalleryLightboxProps {
  images: string[];
  isOpen: boolean;
  onClose: () => void;
  initialIndex?: number;
  imovelData?: {
    titulo: string;
    tipo: string;
    preco: string;
    localizacao?: string;
    onWhatsAppClick?: () => void;
  };
}

export const ImageGalleryLightbox = ({
  images,
  isOpen,
  onClose,
  initialIndex = 0,
  imovelData,
}: ImageGalleryLightboxProps) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [lastDistance, setLastDistance] = useState(0);
  const imageRef = useRef<HTMLDivElement>(null);

  // Reset zoom when changing photos
  useEffect(() => {
    setScale(1);
  }, [currentIndex]);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") goToPrevious();
    if (e.key === "ArrowRight") goToNext();
    if (e.key === "Escape") onClose();
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale((prev) => Math.min(Math.max(1, prev + delta), 3));
  };

  // Touch pinch zoom
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const distance = Math.hypot(
        e.touches[0].pageX - e.touches[1].pageX,
        e.touches[0].pageY - e.touches[1].pageY
      );
      setLastDistance(distance);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const distance = Math.hypot(
        e.touches[0].pageX - e.touches[1].pageX,
        e.touches[0].pageY - e.touches[1].pageY
      );
      
      if (lastDistance > 0) {
        const delta = (distance - lastDistance) * 0.01;
        setScale((prev) => Math.min(Math.max(1, prev + delta), 3));
      }
      setLastDistance(distance);
    }
  };

  const handleTouchEnd = () => {
    setLastDistance(0);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-full h-full w-full p-0 bg-black/95 border-0"
        onKeyDown={handleKeyDown}
      >
        <div className="relative w-full h-full flex flex-col">
          {/* Header com botão fechar */}
          <div className="absolute top-0 left-0 right-0 z-50 flex justify-between items-center p-4 bg-gradient-to-b from-black/60 to-transparent">
            <div className="text-white text-sm">
              {currentIndex + 1} / {images.length}
            </div>
            <Button
              onClick={onClose}
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20 rounded-full"
            >
              <X className="w-6 h-6" />
            </Button>
          </div>

          {/* Imagem principal */}
          <div 
            ref={imageRef}
            className="flex-1 flex items-center justify-center relative overflow-hidden touch-pan-y"
            onWheel={handleWheel}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <img
              src={images[currentIndex]}
              alt={`Foto ${currentIndex + 1}`}
              className="max-w-full max-h-[70vh] w-auto h-auto object-contain select-none transition-transform duration-200 ease-out"
              draggable={false}
              style={{ transform: `scale(${scale})` }}
            />

            {/* Botões de navegação */}
            {images.length > 1 && (
              <>
                <Button
                  onClick={goToPrevious}
                  variant="ghost"
                  size="icon"
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-12 h-12"
                >
                  <ChevronLeft className="w-6 h-6" />
                </Button>
                <Button
                  onClick={goToNext}
                  variant="ghost"
                  size="icon"
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full w-12 h-12"
                >
                  <ChevronRight className="w-6 h-6" />
                </Button>
              </>
            )}
          </div>

          {/* Miniaturas */}
          {images.length > 1 && (
            <div className="w-full bg-black/80 p-4 overflow-x-auto">
              <div className="flex gap-2 justify-center">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={cn(
                      "flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all",
                      currentIndex === idx
                        ? "border-primary scale-110"
                        : "border-white/30 opacity-60 hover:opacity-100"
                    )}
                  >
                    <img
                      src={img}
                      alt={`Miniatura ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Footer com informações do imóvel */}
          {imovelData && (
            <div className="w-full bg-black/90 p-4 space-y-3">
              <div>
                <p className="text-xs text-primary font-bold uppercase tracking-wider">
                  {imovelData.tipo}
                </p>
                <h3 className="text-white font-bold text-lg line-clamp-1">
                  {imovelData.titulo}
                </h3>
                {imovelData.localizacao && (
                  <p className="text-white/70 text-sm flex items-center gap-1 mt-1">
                    <MapPin className="w-3 h-3" />
                    {imovelData.localizacao}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4">
                <p className="text-2xl font-bold text-primary">
                  {imovelData.preco}
                </p>
                {imovelData.onWhatsAppClick && (
                  <Button
                    onClick={() => {
                      onClose();
                      imovelData.onWhatsAppClick?.();
                    }}
                    className="flex-shrink-0"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Tenho interesse
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

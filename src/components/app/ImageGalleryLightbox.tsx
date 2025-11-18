import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, ChevronLeft, ChevronRight, MessageSquare, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { usePinchZoomPan } from "@/hooks/usePinchZoomPan";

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
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    // Check if user has seen the hint before
    const hasSeenHint = sessionStorage.getItem('hasSeenGalleryHint');
    
    if (!hasSeenHint && isOpen) {
      setShowHint(true);
      sessionStorage.setItem('hasSeenGalleryHint', 'true');
      
      const timer = setTimeout(() => {
        setShowHint(false);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };
  const {
    imageRef,
    containerRef,
    scaleSpring,
    xSpring,
    ySpring,
    resetZoom,
    handleDoubleTap
  } = usePinchZoomPan({ 
    isActive: isOpen,
    onReset: () => {},
    onSwipeLeft: goToNext,
    onSwipeRight: goToPrevious,
    onSwipeDown: onClose
  });

  // Reset zoom when changing photos
  useEffect(() => {
    resetZoom();
  }, [currentIndex]);

  useEffect(() => {
    if (isOpen) {
      // Prevent background scrolling
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
      resetZoom();
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isOpen, resetZoom]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") goToPrevious();
    if (e.key === "ArrowRight") goToNext();
    if (e.key === "Escape") onClose();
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

          {/* Hint de gestos (mobile-first) */}
          {showHint && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-24 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-6 py-3 rounded-full text-sm z-50 max-w-[90%] text-center"
            >
              👆 Deslize, aperte 2x ou use pinça para zoom
            </motion.div>
          )}

          {/* Imagem principal */}
          <div 
            ref={containerRef}
            className="flex-1 flex items-center justify-center relative overflow-hidden touch-none"
            onTouchStart={handleDoubleTap}
            onClick={handleDoubleTap}
          >
            <motion.img
              ref={imageRef}
              src={images[currentIndex]}
              alt={`Foto ${currentIndex + 1}`}
              className="max-w-full max-h-[70vh] w-auto h-auto object-contain select-none"
              draggable={false}
              style={{ 
                scale: scaleSpring,
                x: xSpring, 
                y: ySpring,
              }}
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

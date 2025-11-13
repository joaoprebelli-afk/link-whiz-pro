import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, ChevronLeft, ChevronRight, MessageSquare, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePinch, useWheel, useDrag } from "@use-gesture/react";
import { motion, useMotionValue, useSpring } from "framer-motion";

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
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Motion values for smooth, GPU-accelerated transforms
  const scale = useMotionValue(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Spring animation for smooth reset
  const springConfig = { damping: 30, stiffness: 300 };
  const scaleSpring = useSpring(scale, springConfig);
  const xSpring = useSpring(x, springConfig);
  const ySpring = useSpring(y, springConfig);

  // Reset zoom and position when changing photos or closing
  useEffect(() => {
    scale.set(1);
    x.set(0);
    y.set(0);
  }, [currentIndex]);

  useEffect(() => {
    if (isOpen) {
      // Prevent background scrolling
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
      // Reset on close
      scale.set(1);
      x.set(0);
      y.set(0);
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isOpen]);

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

  // Calculate boundaries to prevent image from going out of view
  const getBoundaries = (currentScale: number) => {
    if (!imageRef.current || !containerRef.current) return { minX: 0, maxX: 0, minY: 0, maxY: 0 };

    const imageRect = imageRef.current.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();

    const scaledWidth = imageRect.width * currentScale;
    const scaledHeight = imageRect.height * currentScale;

    const maxX = Math.max(0, (scaledWidth - containerRect.width) / 2);
    const maxY = Math.max(0, (scaledHeight - containerRect.height) / 2);

    return { minX: -maxX, maxX, minY: -maxY, maxY };
  };

  // Constrain position within boundaries
  const constrainPosition = (currentX: number, currentY: number, currentScale: number) => {
    const { minX, maxX, minY, maxY } = getBoundaries(currentScale);
    return {
      x: Math.max(minX, Math.min(maxX, currentX)),
      y: Math.max(minY, Math.min(maxY, currentY))
    };
  };

  // Pinch gesture with focal point zoom
  usePinch(
    ({ offset: [s], origin, memo, first }) => {
      if (first) {
        // Store initial values
        const initialScale = scale.get();
        const initialX = x.get();
        const initialY = y.get();
        return { initialScale, initialX, initialY, initialOrigin: origin };
      }

      const newScale = Math.max(1, Math.min(4, s));
      
      // Calculate focal point relative to container
      if (memo && containerRef.current) {
        const containerRect = containerRef.current.getBoundingClientRect();
        const focalX = origin[0] - containerRect.left - containerRect.width / 2;
        const focalY = origin[1] - containerRect.top - containerRect.height / 2;

        // Apply zoom with focal point
        const scaleDiff = newScale / memo.initialScale;
        const newX = memo.initialX - (focalX * (scaleDiff - 1));
        const newY = memo.initialY - (focalY * (scaleDiff - 1));

        // Apply boundaries
        const constrained = constrainPosition(newX, newY, newScale);
        
        x.set(constrained.x);
        y.set(constrained.y);
        scale.set(newScale);
      }

      return memo;
    },
    {
      target: containerRef,
      scaleBounds: { min: 1, max: 4 },
      rubberband: true,
      onPointerUp: () => {
        // Smooth reset if zoomed out below 1
        const currentScale = scale.get();
        if (currentScale < 1) {
          scale.set(1);
          x.set(0);
          y.set(0);
        } else {
          // Ensure position is within bounds
          const constrained = constrainPosition(x.get(), y.get(), currentScale);
          x.set(constrained.x);
          y.set(constrained.y);
        }
      }
    }
  );

  // Drag gesture for panning when zoomed
  useDrag(
    ({ offset: [ox, oy], pinching, cancel }) => {
      if (pinching) return cancel();
      
      const currentScale = scale.get();
      
      // Only allow dragging if zoomed in
      if (currentScale > 1) {
        const constrained = constrainPosition(ox, oy, currentScale);
        x.set(constrained.x);
        y.set(constrained.y);
      }
    },
    {
      target: containerRef,
      from: () => [x.get(), y.get()],
      bounds: () => {
        const currentScale = scale.get();
        if (currentScale <= 1) return { left: 0, right: 0, top: 0, bottom: 0 };
        const { minX, maxX, minY, maxY } = getBoundaries(currentScale);
        return { left: minX, right: maxX, top: minY, bottom: maxY };
      }
    }
  );

  // Mouse wheel zoom
  useWheel(
    ({ delta: [, dy], event }) => {
      event.preventDefault();
      const currentScale = scale.get();
      const delta = dy > 0 ? -0.15 : 0.15;
      const newScale = Math.max(1, Math.min(4, currentScale + delta));
      
      if (newScale === 1) {
        x.set(0);
        y.set(0);
      } else {
        const constrained = constrainPosition(x.get(), y.get(), newScale);
        x.set(constrained.x);
        y.set(constrained.y);
      }
      
      scale.set(newScale);
    },
    {
      target: containerRef,
    }
  );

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
            ref={containerRef}
            className="flex-1 flex items-center justify-center relative overflow-hidden touch-none"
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

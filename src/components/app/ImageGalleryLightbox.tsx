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
  const springConfig = { damping: 25, stiffness: 200 };
  const scaleSpring = useSpring(scale, springConfig);
  const xSpring = useSpring(x, springConfig);
  const ySpring = useSpring(y, springConfig);

  // Reset zoom and position when changing photos or closing
  useEffect(() => {
    scale.set(1);
    x.set(0);
    y.set(0);
  }, [currentIndex, scale, x, y]);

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
  }, [isOpen, scale, x, y]);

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

    const containerRect = containerRef.current.getBoundingClientRect();
    const imageRect = imageRef.current.getBoundingClientRect();
    
    // Get the natural size of the image at scale 1
    const baseWidth = imageRect.width / scale.get();
    const baseHeight = imageRect.height / scale.get();
    
    // Calculate the scaled dimensions
    const scaledWidth = baseWidth * currentScale;
    const scaledHeight = baseHeight * currentScale;

    // Calculate how much we can move in each direction
    const maxX = Math.max(0, (scaledWidth - containerRect.width) / 2);
    const maxY = Math.max(0, (scaledHeight - containerRect.height) / 2);

    return { minX: -maxX, maxX, minY: -maxY, maxY };
  };

  // Constrain position within boundaries
  const constrainPosition = (currentX: number, currentY: number, currentScale: number) => {
    if (currentScale <= 1) {
      return { x: 0, y: 0 }; // Center image when at scale 1
    }
    const { minX, maxX, minY, maxY } = getBoundaries(currentScale);
    return {
      x: Math.max(minX, Math.min(maxX, currentX)),
      y: Math.max(minY, Math.min(maxY, currentY))
    };
  };

  // Pinch gesture with focal point zoom
  usePinch(
    ({ origin: [ox, oy], first, offset: [s], memo }) => {
      if (first) {
        const initialScale = scale.get();
        const initialX = x.get();
        const initialY = y.get();
        return { initialScale, initialX, initialY, initialOriginX: ox, initialOriginY: oy };
      }

      if (!memo || !containerRef.current) return memo;

      // Clamp scale between 1 and 3
      const newScale = Math.max(1, Math.min(3, s));
      
      // Get container position
      const containerRect = containerRef.current.getBoundingClientRect();
      
      // Calculate focal point relative to container center
      const focalX = ox - containerRect.left - containerRect.width / 2;
      const focalY = oy - containerRect.top - containerRect.height / 2;

      // Calculate how much we're zooming
      const scaleDelta = newScale / memo.initialScale;
      
      // Calculate new position to zoom toward focal point
      // Formula: newPos = focalPoint + (oldPos - focalPoint) * scaleDelta
      const newX = focalX + (memo.initialX - focalX) * scaleDelta;
      const newY = focalY + (memo.initialY - focalY) * scaleDelta;

      // Apply boundaries
      const constrained = constrainPosition(newX, newY, newScale);
      
      x.set(constrained.x);
      y.set(constrained.y);
      scale.set(newScale);

      return memo;
    },
    {
      target: containerRef,
      scaleBounds: { min: 1, max: 3 },
      rubberband: true,
      eventOptions: { passive: false }
    }
  );

  // Drag gesture for panning when zoomed
  useDrag(
    ({ pinching, cancel, offset: [ox, oy], movement: [mx, my] }) => {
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
      eventOptions: { passive: false }
    }
  );

  // Mouse wheel zoom with focal point
  useWheel(
    ({ delta: [, dy], event }) => {
      if (!containerRef.current) return;
      
      event.preventDefault();
      
      const currentScale = scale.get();
      const currentX = x.get();
      const currentY = y.get();
      
      // Calculate new scale (0.01 sensitivity)
      const newScale = Math.max(1, Math.min(3, currentScale - dy * 0.005));
      
      if (newScale === 1) {
        // Reset to center when zooming out to 1
        x.set(0);
        y.set(0);
        scale.set(1);
      } else {
        // Get mouse position relative to container
        const containerRect = containerRef.current.getBoundingClientRect();
        const mouseEvent = event as WheelEvent;
        const mouseX = mouseEvent.clientX - containerRect.left - containerRect.width / 2;
        const mouseY = mouseEvent.clientY - containerRect.top - containerRect.height / 2;
        
        // Calculate zoom toward mouse position
        const scaleDelta = newScale / currentScale;
        const newX = mouseX + (currentX - mouseX) * scaleDelta;
        const newY = mouseY + (currentY - mouseY) * scaleDelta;
        
        // Apply boundaries
        const constrained = constrainPosition(newX, newY, newScale);
        
        x.set(constrained.x);
        y.set(constrained.y);
        scale.set(newScale);
      }
    },
    {
      target: containerRef,
      eventOptions: { passive: false }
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

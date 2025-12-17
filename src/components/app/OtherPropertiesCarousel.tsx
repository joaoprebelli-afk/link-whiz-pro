import { useState, useCallback, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { PropertyCard } from "./PropertyCard";
import { ImageGalleryLightbox } from "./ImageGalleryLightbox";
import { Home } from "lucide-react";
import { cn } from "@/lib/utils";

interface Imovel {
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
}

interface OtherPropertiesCarouselProps {
  imoveis: Imovel[];
  corretorPhone: string;
  corretorId: string;
  corretorName?: string;
  slug: string;
  alias?: string | null;
  utmSource?: string | null;
  onLightboxChange?: (isOpen: boolean) => void;
}

export const OtherPropertiesCarousel = ({
  imoveis,
  corretorPhone,
  corretorId,
  corretorName,
  slug,
  alias,
  utmSource,
  onLightboxChange,
}: OtherPropertiesCarouselProps) => {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    dragFree: false,
    loop: false,
    skipSnaps: false,
    breakpoints: {
      '(min-width: 768px)': { 
        slidesToScroll: 2,
      },
      '(min-width: 1024px)': { 
        slidesToScroll: 3,
      },
    },
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedImovel, setSelectedImovel] = useState<Imovel | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [slidesInView, setSlidesInView] = useState<number[]>([]);

  // Track which slides are in view for lazy loading
  useEffect(() => {
    if (!emblaApi) return;

    const updateSlidesInView = () => {
      setSlidesInView(emblaApi.slidesInView());
    };

    emblaApi.on("slidesInView", updateSlidesInView);
    updateSlidesInView();

    return () => {
      emblaApi.off("slidesInView", updateSlidesInView);
    };
  }, [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);

    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollTo = useCallback(
    (index: number) => emblaApi && emblaApi.scrollTo(index),
    [emblaApi]
  );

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

  // Sort: featured first, then by creation
  const sortedImoveis = [...imoveis].sort((a, b) => {
    if (a.is_featured && !b.is_featured) return -1;
    if (!a.is_featured && b.is_featured) return 1;
    return 0;
  });

  if (sortedImoveis.length === 0) {
    return (
      <div className="space-y-8 animate-fade-in">
        <div className="text-center">
          <h2 className="text-2xl md:text-3xl font-playfair font-bold text-slate-900 mb-3">
            Outros Imóveis
          </h2>
          <p className="text-base font-poppins text-slate-500">
            Nenhum outro imóvel ativo no momento
          </p>
        </div>
        <div className="text-center py-12 text-slate-400">
          <Home className="w-16 h-16 mx-auto mb-4 text-slate-200" />
          <p className="text-lg text-slate-500">Este corretor ainda não cadastrou imóveis.</p>
          <p className="text-sm mt-2 text-slate-400">Entre em contato pelo WhatsApp para mais informações!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header - Premium typography */}
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-playfair font-bold text-slate-900 mb-3">
          Outros Imóveis
        </h2>
        <p className="text-base font-poppins text-slate-500">
          Confira mais oportunidades disponíveis
        </p>
      </div>

      {/* Carousel - Show partial next card for scroll indication */}
      <div className="relative -mx-4 px-4">
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex gap-4 md:gap-6">
            {sortedImoveis.map((imovel, index) => (
              <div
                key={imovel.id}
                className="flex-[0_0_85%] min-w-0 md:flex-[0_0_calc(50%-12px)] lg:flex-[0_0_calc(33.333%-16px)]"
              >
                <PropertyCard
                  imovel={imovel}
                  corretorId={corretorId}
                  corretorPhone={corretorPhone}
                  corretorSlug={slug}
                  corretorName={corretorName}
                  onImageClick={(imageIndex) => openLightbox(imovel, imageIndex)}
                  isInView={slidesInView.includes(index)}
                  alias={alias}
                  utmSource={utmSource}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Navigation Dots */}
        {scrollSnaps.length > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            {scrollSnaps.map((_, index) => (
              <button
                key={index}
                onClick={() => scrollTo(index)}
                className={cn(
                  "w-2 h-2 rounded-full transition-all duration-300",
                  index === selectedIndex
                    ? "bg-primary w-8"
                    : "bg-gray-300 hover:bg-gray-400"
                )}
                aria-label={`Ir para grupo ${index + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {selectedImovel && (
        <ImageGalleryLightbox
          images={[selectedImovel.foto_capa, ...(selectedImovel.fotos || [])].filter(Boolean) as string[]}
          open={lightboxOpen}
          onClose={() => {
            setLightboxOpen(false);
            onLightboxChange?.(false);
          }}
          initialIndex={selectedImageIndex}
          imovelData={{
            titulo: selectedImovel.titulo,
            tipo: selectedImovel.tipo,
            preco: formatPrice(selectedImovel.preco),
            localizacao: [selectedImovel.bairro, selectedImovel.cidade]
              .filter(Boolean)
              .join(', '),
          }}
        />
      )}
    </div>
  );
};

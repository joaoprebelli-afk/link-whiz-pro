import { useState, useCallback, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { PropertyCard } from "./PropertyCard";
import { ImageGalleryLightbox } from "./ImageGalleryLightbox";
import { trackWhatsAppClick, openExternalLink } from "@/lib/analyticsUtils";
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
  slug: string;
  alias?: string | null;
  utmSource?: string | null;
  onLightboxChange?: (isOpen: boolean) => void;
}

export const OtherPropertiesCarousel = ({
  imoveis,
  corretorPhone,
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

  const handleWhatsAppClick = async (imovel: Imovel) => {
    const cleanPhone = corretorPhone.replace(/\D/g, '');
    const mensagem = `Olá! Estou interessado no imóvel "${imovel.titulo}"${
      imovel.bairro ? ` em ${imovel.bairro}` : ''
    }.`;
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      mensagem
    )}`;

    await openExternalLink(whatsappUrl, async () => {
      await trackWhatsAppClick({
        link_slug: slug,
        link_alias: alias,
        utm_source_param: utmSource,
      });
    });
  };

  // Sort: featured first, then by creation
  const sortedImoveis = [...imoveis].sort((a, b) => {
    if (a.is_featured && !b.is_featured) return -1;
    if (!a.is_featured && b.is_featured) return 1;
    return 0;
  });

  if (sortedImoveis.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="text-center">
          <h2 className="text-2xl md:text-3xl font-playfair font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
            🏘️ Outros Imóveis
          </h2>
          <p className="text-sm md:text-base font-poppins text-gray-600">
            Nenhum outro imóvel ativo no momento
          </p>
        </div>
        <div className="text-center py-12 text-gray-500">
          <Home className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <p className="text-lg">Este corretor ainda não cadastrou imóveis.</p>
          <p className="text-sm mt-2">Entre em contato pelo WhatsApp para mais informações!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-playfair font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
          🏘️ Outros Imóveis
        </h2>
        <p className="text-sm md:text-base font-poppins text-gray-600">
          Confira mais oportunidades disponíveis
        </p>
      </div>

      {/* Carousel */}
      <div className="relative">
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex gap-4 md:gap-6">
            {sortedImoveis.map((imovel, index) => (
              <div
                key={imovel.id}
                className="flex-[0_0_100%] min-w-0 md:flex-[0_0_calc(50%-12px)] lg:flex-[0_0_calc(33.333%-16px)]"
              >
                <PropertyCard
                  imovel={imovel}
                  onWhatsAppClick={() => handleWhatsAppClick(imovel)}
                  onImageClick={(imageIndex) => openLightbox(imovel, imageIndex)}
                  isInView={slidesInView.includes(index)}
                  corretorSlug={slug}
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
            localizacao: [selectedImovel.bairro, selectedImovel.cidade]
              .filter(Boolean)
              .join(', '),
            onWhatsAppClick: () => handleWhatsAppClick(selectedImovel),
          }}
        />
      )}
    </div>
  );
};

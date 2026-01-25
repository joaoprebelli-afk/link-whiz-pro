import { useState } from "react";
import { PropertyCard } from "./PropertyCard";
import { ImageGalleryLightbox } from "./ImageGalleryLightbox";
import { Button } from "@/components/ui/button";
import { Home, ChevronDown, ChevronUp } from "lucide-react";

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

interface OtherPropertiesGridProps {
  imoveis: Imovel[];
  corretorPhone: string;
  corretorId: string;
  corretorName?: string;
  slug: string;
  alias?: string | null;
  utmSource?: string | null;
  onLightboxChange?: (isOpen: boolean) => void;
}

const INITIAL_VISIBLE_COUNT = 4;

export const OtherPropertiesGrid = ({
  imoveis,
  corretorPhone,
  corretorId,
  corretorName,
  slug,
  alias,
  utmSource,
  onLightboxChange,
}: OtherPropertiesGridProps) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedImovel, setSelectedImovel] = useState<Imovel | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);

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

  // Sort: featured first
  const sortedImoveis = [...imoveis].sort((a, b) => {
    if (a.is_featured && !b.is_featured) return -1;
    if (!a.is_featured && b.is_featured) return 1;
    return 0;
  });

  // Decide how many to show
  const visibleImoveis = showAll 
    ? sortedImoveis 
    : sortedImoveis.slice(0, INITIAL_VISIBLE_COUNT);

  const hasMore = sortedImoveis.length > INITIAL_VISIBLE_COUNT;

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
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-playfair font-bold text-slate-900 mb-3">
          Outros Imóveis
        </h2>
        <p className="text-base font-poppins text-slate-500">
          Confira mais oportunidades disponíveis
        </p>
      </div>

      {/* Grid Layout: 2 columns on mobile, 2-3 on larger screens */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
        {visibleImoveis.map((imovel) => (
          <PropertyCard
            key={imovel.id}
            imovel={imovel}
            corretorId={corretorId}
            corretorPhone={corretorPhone}
            corretorSlug={slug}
            corretorName={corretorName}
            onImageClick={(imageIndex) => openLightbox(imovel, imageIndex)}
            isInView={true}
            alias={alias}
            utmSource={utmSource}
          />
        ))}
      </div>

      {/* "Ver todos" / "Ver menos" button */}
      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={() => setShowAll(!showAll)}
            className="h-11 px-6 text-sm font-medium rounded-xl border-slate-300 text-slate-600 hover:bg-slate-50"
          >
            {showAll ? (
              <>
                <ChevronUp className="w-4 h-4 mr-2" />
                Ver menos
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 mr-2" />
                Ver todos os {sortedImoveis.length} imóveis
              </>
            )}
          </Button>
        </div>
      )}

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

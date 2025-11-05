import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Bed, Bath, Car, Home } from "lucide-react";

interface ImovelListItemProps {
  imovel: {
    id: string;
    titulo: string;
    tipo: string;
    preco: number;
    bairro: string | null;
    cidade: string | null;
    fotos: string[];
    quartos?: number | null;
    banheiros?: number | null;
    vagas?: number | null;
    ativo: boolean;
  };
}

export const ImovelListItem = ({ imovel }: ImovelListItemProps) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  const fotoCapa = imovel.fotos && imovel.fotos.length > 0 ? imovel.fotos[0] : null;

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Foto */}
          <div className="sm:w-48 h-32 sm:h-auto bg-muted flex-shrink-0 relative">
            {fotoCapa ? (
              <img
                src={fotoCapa}
                alt={imovel.titulo}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Home className="w-12 h-12 text-muted-foreground" />
              </div>
            )}
            {!imovel.ativo && (
              <div className="absolute top-2 right-2">
                <Badge variant="secondary" className="bg-muted text-muted-foreground">
                  Inativo
                </Badge>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 p-4 space-y-3">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-base line-clamp-2">{imovel.titulo}</h3>
                <Badge variant="outline" className="text-xs shrink-0">{imovel.tipo}</Badge>
              </div>
              {(imovel.bairro || imovel.cidade) && (
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                  <MapPin className="w-3 h-3" />
                  {[imovel.bairro, imovel.cidade].filter(Boolean).join(', ')}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xl font-bold text-primary">
                {formatPrice(imovel.preco)}
              </p>

              {/* Características */}
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                {imovel.quartos && (
                  <div className="flex items-center gap-1">
                    <Bed className="w-4 h-4" />
                    <span>{imovel.quartos}</span>
                  </div>
                )}
                {imovel.banheiros && (
                  <div className="flex items-center gap-1">
                    <Bath className="w-4 h-4" />
                    <span>{imovel.banheiros}</span>
                  </div>
                )}
                {imovel.vagas && (
                  <div className="flex items-center gap-1">
                    <Car className="w-4 h-4" />
                    <span>{imovel.vagas}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

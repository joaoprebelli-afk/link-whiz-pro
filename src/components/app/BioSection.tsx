import { Badge } from "@/components/ui/badge";
import { ExternalLink, Instagram, Linkedin, Facebook } from "lucide-react";

interface BioSectionProps {
  creci?: string;
  areas_atuacao?: string[];
  segmentos?: string[];
  bio_text?: string;
  redes?: {
    instagram?: string;
    linkedin?: string;
    facebook?: string;
    website?: string;
  };
}

export const BioSection = ({ creci, areas_atuacao, segmentos, bio_text, redes }: BioSectionProps) => {
  return (
    <div className="space-y-6 w-full max-w-md">
      {/* CRECI Badge */}
      {creci && (
        <div className="flex justify-center">
          <Badge variant="outline" className="border-primary text-primary px-4 py-2">
            CRECI: {creci}
          </Badge>
        </div>
      )}

      {/* Áreas de Atuação */}
      {areas_atuacao && areas_atuacao.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Áreas de Atuação
          </h3>
          <div className="flex flex-wrap gap-2">
            {areas_atuacao.map((area, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                {area}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Segmentos */}
      {segmentos && segmentos.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Especialidades
          </h3>
          <div className="flex flex-wrap gap-2">
            {segmentos.map((seg, idx) => (
              <Badge key={idx} variant="default" className="text-xs bg-primary/10 text-primary border-primary/20">
                {seg}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Sobre Mim */}
      {bio_text && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Sobre Mim
          </h3>
          <p className="text-sm leading-relaxed text-foreground/90">
            {bio_text}
          </p>
        </div>
      )}

      {/* Redes Sociais */}
      {redes && Object.keys(redes).length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Redes Sociais
          </h3>
          <div className="flex gap-3">
            {redes.instagram && (
              <a
                href={redes.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-colors"
              >
                <Instagram className="w-5 h-5 text-primary" />
              </a>
            )}
            {redes.linkedin && (
              <a
                href={redes.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-colors"
              >
                <Linkedin className="w-5 h-5 text-primary" />
              </a>
            )}
            {redes.facebook && (
              <a
                href={redes.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-colors"
              >
                <Facebook className="w-5 h-5 text-primary" />
              </a>
            )}
            {redes.website && (
              <a
                href={redes.website}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-colors"
              >
                <ExternalLink className="w-5 h-5 text-primary" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

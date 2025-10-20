import { Badge } from "@/components/ui/badge";
import { Globe, Instagram, Linkedin, Facebook } from "lucide-react";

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
      {redes && Object.values(redes).some(url => url) && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Conecte-se
          </h3>
          <div className="flex gap-3">
            {redes.instagram && (
              <a
                href={redes.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 hover:opacity-80 flex items-center justify-center transition-all shadow-md"
                title="Instagram"
              >
                <Instagram className="w-6 h-6 text-white" />
              </a>
            )}
            {redes.linkedin && (
              <a
                href={redes.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-full bg-[#0A66C2] hover:opacity-80 flex items-center justify-center transition-all shadow-md"
                title="LinkedIn"
              >
                <Linkedin className="w-6 h-6 text-white" />
              </a>
            )}
            {redes.facebook && (
              <a
                href={redes.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-full bg-[#1877F2] hover:opacity-80 flex items-center justify-center transition-all shadow-md"
                title="Facebook"
              >
                <Facebook className="w-6 h-6 text-white" />
              </a>
            )}
            {redes.website && (
              <a
                href={redes.website}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-full bg-primary hover:opacity-80 flex items-center justify-center transition-all shadow-md"
                title="Website"
              >
                <Globe className="w-6 h-6 text-primary-foreground" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

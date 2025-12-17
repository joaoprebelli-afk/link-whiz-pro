import { Badge } from "@/components/ui/badge";
import { Globe, Instagram, Linkedin, Facebook, Youtube } from "lucide-react";
import { normalizeSocialUrl } from "@/lib/socialUtils";
import { Music2 } from "lucide-react";

interface BioSectionProps {
  creci?: string;
  areas_atuacao?: string[];
  segmentos?: string[];
  bio_text?: string;
  redes?: {
    instagram?: string;
    website?: string;
    linkedin?: string;
    facebook?: string;
    tiktok?: string;
    youtube?: string;
  };
}

export const BioSection = ({ creci, areas_atuacao, segmentos, bio_text, redes }: BioSectionProps) => {
  // Normalize social links to ensure they have proper protocols
  const normalizedRedes = redes ? {
    instagram: redes.instagram ? normalizeSocialUrl('instagram', redes.instagram) : '',
    website: redes.website ? normalizeSocialUrl('website', redes.website) : '',
    linkedin: redes.linkedin ? normalizeSocialUrl('linkedin', redes.linkedin) : '',
    facebook: redes.facebook ? normalizeSocialUrl('facebook', redes.facebook) : '',
    tiktok: redes.tiktok ? normalizeSocialUrl('tiktok', redes.tiktok) : '',
    youtube: redes.youtube ? normalizeSocialUrl('youtube', redes.youtube) : ''
  } : null;

  return (
    <div className="space-y-8 w-full">
      {/* CRECI Badge - Light pill style */}
      {creci && (
        <div className="flex justify-start">
          <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-slate-100 text-slate-700 border border-slate-200">
            CRECI: {creci}
          </span>
        </div>
      )}

      {/* Áreas de Atuação - Light pills */}
      {areas_atuacao && areas_atuacao.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
            📍 Áreas de Atuação
          </h3>
          <div className="flex flex-wrap gap-2">
            {areas_atuacao.map((area, idx) => (
              <span key={idx} className="inline-flex items-center px-3.5 py-1.5 rounded-full text-sm font-medium bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors">
                {area}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Segmentos - Light pills */}
      {segmentos && segmentos.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
            ⭐ Especialidades
          </h3>
          <div className="flex flex-wrap gap-2">
            {segmentos.map((seg, idx) => (
              <span key={idx} className="inline-flex items-center px-3.5 py-1.5 rounded-full text-sm font-medium bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors">
                {seg}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Sobre Mim - Premium typography */}
      {bio_text && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
            💬 Sobre Mim
          </h3>
          <p className="text-base leading-relaxed text-slate-600 bg-slate-50/50 p-5 rounded-2xl border border-slate-100">
            {bio_text}
          </p>
        </div>
      )}

      {/* Redes Sociais */}
      {normalizedRedes && Object.values(normalizedRedes).some(url => url) && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
            🌐 Conecte-se
          </h3>
          <div className="flex flex-wrap gap-3">
            {normalizedRedes.instagram && (
              <a
                href={normalizedRedes.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 hover:scale-110 flex items-center justify-center transition-all shadow-lg"
                title="Instagram"
              >
                <Instagram className="w-7 h-7 text-white" />
              </a>
            )}
            {normalizedRedes.facebook && (
              <a
                href={normalizedRedes.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="w-14 h-14 rounded-full bg-[#1877F2] hover:scale-110 flex items-center justify-center transition-all shadow-lg"
                title="Facebook"
              >
                <Facebook className="w-7 h-7 text-white" />
              </a>
            )}
            {normalizedRedes.linkedin && (
              <a
                href={normalizedRedes.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="w-14 h-14 rounded-full bg-[#0A66C2] hover:scale-110 flex items-center justify-center transition-all shadow-lg"
                title="LinkedIn"
              >
                <Linkedin className="w-7 h-7 text-white" />
              </a>
            )}
            {normalizedRedes.tiktok && (
              <a
                href={normalizedRedes.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="w-14 h-14 rounded-full bg-black hover:scale-110 flex items-center justify-center transition-all shadow-lg"
                title="TikTok"
              >
                <Music2 className="w-7 h-7 text-white" />
              </a>
            )}
            {normalizedRedes.youtube && (
              <a
                href={normalizedRedes.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="w-14 h-14 rounded-full bg-[#FF0000] hover:scale-110 flex items-center justify-center transition-all shadow-lg"
                title="YouTube"
              >
                <Youtube className="w-7 h-7 text-white" />
              </a>
            )}
            {normalizedRedes.website && (
              <a
                href={normalizedRedes.website}
                target="_blank"
                rel="noopener noreferrer"
                className="w-14 h-14 rounded-full bg-gray-700 hover:scale-110 flex items-center justify-center transition-all shadow-lg"
                title="Website"
              >
                <Globe className="w-7 h-7 text-white" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

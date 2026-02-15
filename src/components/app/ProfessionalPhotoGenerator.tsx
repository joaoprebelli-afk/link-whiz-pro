import { useState, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Upload, Sparkles, Download, RefreshCw, CheckCircle2, Camera } from "lucide-react";
import { toast } from "sonner";

interface ProfessionalPhotoGeneratorProps {
  userId: string;
  gender: "M" | "F" | null;
  onPhotoGenerated: (imageUrl: string) => void;
}

export const ProfessionalPhotoGenerator = ({ userId, gender, onPhotoGenerated }: ProfessionalPhotoGeneratorProps) => {
  const [selfiePreview, setSelfiePreview] = useState<string>("");
  const [selfieBase64, setSelfieBase64] = useState<string>("");
  const [selfieMimeType, setSelfieMimeType] = useState<string>("");
  const [generatedUrl, setGeneratedUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [remainingUses, setRemainingUses] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelfieSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Imagem muito grande. Máximo 5MB.");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Formato não suportado. Use JPEG, PNG ou WebP.");
      return;
    }

    setSelfieMimeType(file.type);
    setGeneratedUrl("");

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setSelfiePreview(dataUrl);
      // Extract base64 without the prefix
      const base64 = dataUrl.split(",")[1];
      setSelfieBase64(base64);
    };
    reader.readAsDataURL(file);

    // Reset input so same file can be re-selected
    e.target.value = "";
  };

  const handleGenerate = async () => {
    if (!selfieBase64) {
      toast.error("Selecione uma selfie primeiro.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-professional-photo", {
        body: { image: selfieBase64, mimeType: selfieMimeType, gender },
      });

      if (error) {
        // Try to parse the error body
        const errorBody = typeof error === "object" && "message" in error ? error.message : String(error);
        toast.error(errorBody || "Erro ao gerar foto.");
        return;
      }

      if (data?.error) {
        toast.error(data.error);
        return;
      }

      if (data?.success && data?.imageUrl) {
        setGeneratedUrl(data.imageUrl);
        toast.success(data.message || "Foto gerada!");
        // Update remaining uses
        fetchRemainingUses();
      }
    } catch (err: any) {
      console.error("Generate photo error:", err);
      toast.error("Erro ao gerar foto profissional. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const fetchRemainingUses = async () => {
    try {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from("ai_photo_generations" as any)
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", twentyFourHoursAgo);
      setRemainingUses(Math.max(0, 3 - (count ?? 0)));
    } catch {
      // Silently fail
    }
  };

  // Fetch remaining on mount
  useEffect(() => {
    fetchRemainingUses();
  }, []);

  const handleDownload = () => {
    if (!generatedUrl) return;
    const link = document.createElement("a");
    link.href = generatedUrl;
    link.download = "foto-profissional.jpg";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUseAsProfile = () => {
    if (generatedUrl) {
      onPhotoGenerated(generatedUrl);
      toast.success("Foto aplicada ao seu perfil!");
    }
  };

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="p-4 space-y-4">
        <div>
          <h4 className="font-medium text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            Foto Profissional com IA
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            Não tem foto profissional? Tire uma selfie e a IA transforma em foto de corretor
          </p>
        </div>

        {/* Selfie upload */}
        {!selfiePreview && (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelfieSelect}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="w-4 h-4" />
              Enviar selfie
            </Button>
          </div>
        )}

        {/* Before / After */}
        {selfiePreview && (
          <div className="space-y-3">
            <div className={`grid gap-3 ${generatedUrl ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
              {/* Selfie (Before) */}
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">
                  {generatedUrl ? "Antes (selfie)" : "Sua selfie"}
                </p>
                <img
                  src={selfiePreview}
                  alt="Selfie original"
                  className="w-32 h-32 sm:w-40 sm:h-40 rounded-lg object-cover mx-auto border"
                />
              </div>

              {/* Generated (After) */}
              {generatedUrl && (
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-1">Depois (profissional)</p>
                  <img
                    src={generatedUrl}
                    alt="Foto profissional gerada por IA"
                    className="w-32 h-32 sm:w-40 sm:h-40 rounded-lg object-cover mx-auto border-2 border-primary"
                  />
                </div>
              )}
            </div>

            {/* Loading state */}
            {loading && (
              <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span>Gerando sua foto profissional... isso pode levar até 30 segundos</span>
              </div>
            )}

            {/* Action buttons */}
            {!loading && !generatedUrl && (
              <Button
                type="button"
                onClick={handleGenerate}
                className="w-full gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Gerar Foto Profissional
              </Button>
            )}

            {!loading && generatedUrl && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Button type="button" onClick={handleUseAsProfile} className="gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Usar como foto
                </Button>
                <Button type="button" variant="outline" onClick={handleGenerate} className="gap-2">
                  <RefreshCw className="w-4 h-4" />
                  Gerar novamente
                </Button>
                <Button type="button" variant="outline" onClick={handleDownload} className="gap-2">
                  <Download className="w-4 h-4" />
                  Baixar foto
                </Button>
              </div>
            )}

            {/* Change selfie */}
            {!loading && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full text-xs"
                onClick={() => {
                  setSelfiePreview("");
                  setSelfieBase64("");
                  setGeneratedUrl("");
                  fileInputRef.current?.click();
                }}
              >
                <Upload className="w-3 h-3 mr-1" />
                Trocar selfie
              </Button>
            )}
          </div>
        )}

        {/* Remaining uses */}
        {remainingUses !== null && (
          <p className="text-xs text-muted-foreground text-center">
            Você tem <span className="font-semibold text-foreground">{remainingUses}</span> geração{remainingUses !== 1 ? "ões" : ""} restante{remainingUses !== 1 ? "s" : ""} hoje
          </p>
        )}
      </CardContent>
    </Card>
  );
};

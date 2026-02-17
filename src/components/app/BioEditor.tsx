import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, HelpCircle, Upload, X, Instagram, Linkedin, Facebook, Sparkles } from "lucide-react";
import { ProfessionalPhotoGenerator } from "@/components/app/ProfessionalPhotoGenerator";
import { useNavigate } from "react-router-dom";
import { normalizeSocialLinks } from "@/lib/socialUtils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast as sonnerToast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface BioEditorProps {
  userId: string;
  userPlan: string;
}

const ESTADOS_BRASILEIROS = [
  { value: "AC", label: "Acre (AC)" },
  { value: "AL", label: "Alagoas (AL)" },
  { value: "AP", label: "Amapá (AP)" },
  { value: "AM", label: "Amazonas (AM)" },
  { value: "BA", label: "Bahia (BA)" },
  { value: "CE", label: "Ceará (CE)" },
  { value: "DF", label: "Distrito Federal (DF)" },
  { value: "ES", label: "Espírito Santo (ES)" },
  { value: "GO", label: "Goiás (GO)" },
  { value: "MA", label: "Maranhão (MA)" },
  { value: "MT", label: "Mato Grosso (MT)" },
  { value: "MS", label: "Mato Grosso do Sul (MS)" },
  { value: "MG", label: "Minas Gerais (MG)" },
  { value: "PA", label: "Pará (PA)" },
  { value: "PB", label: "Paraíba (PB)" },
  { value: "PR", label: "Paraná (PR)" },
  { value: "PE", label: "Pernambuco (PE)" },
  { value: "PI", label: "Piauí (PI)" },
  { value: "RJ", label: "Rio de Janeiro (RJ)" },
  { value: "RN", label: "Rio Grande do Norte (RN)" },
  { value: "RS", label: "Rio Grande do Sul (RS)" },
  { value: "RO", label: "Rondônia (RO)" },
  { value: "RR", label: "Roraima (RR)" },
  { value: "SC", label: "Santa Catarina (SC)" },
  { value: "SP", label: "São Paulo (SP)" },
  { value: "SE", label: "Sergipe (SE)" },
  { value: "TO", label: "Tocantins (TO)" }
];

const AREAS_OPCOES = [
  "Zona Sul",
  "Zona Norte",
  "Zona Leste",
  "Zona Oeste",
  "Centro"
];

const SEGMENTOS_OPCOES = [
  "Minha Casa Minha Vida",
  "Alto Padrão",
  "Lançamentos",
  "Locação",
  "Comerciais"
];

export const BioEditor = ({ userId, userPlan }: BioEditorProps) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    full_name: "",
    creci: "",
    gender: null as "M" | "F" | null,
    cidade: "",
    estado: "",
    bio_text: "",
    areas_atuacao: [] as string[],
    segmentos: [] as string[],
    redes: {
      instagram: "",
      website: "",
      linkedin: "",
      facebook: "",
      tiktok: ""
    }
  });

  const [refiningBio, setRefiningBio] = useState(false);
  const [bioVersions, setBioVersions] = useState<{ profissional: string; humana: string; storytelling?: string | null } | null>(null);
  const [showBioVersions, setShowBioVersions] = useState(false);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [currentPhoto, setCurrentPhoto] = useState<string>("");

  const [outroArea, setOutroArea] = useState("");
  const [outroSegmento, setOutroSegmento] = useState("");
  const [showOutroArea, setShowOutroArea] = useState(false);
  const [showOutroSegmento, setShowOutroSegmento] = useState(false);

  // BETA: All features temporarily unlocked
  const isBetaMode = true;
  const isPlanFree = !isBetaMode && (userPlan === 'free' || userPlan === 'gratuito');

  useEffect(() => {
    loadBioData();
  }, [userId]);

  const loadBioData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, creci, gender, cidade, bio_text, areas_atuacao, segmentos, redes, profile_photo')
        .eq('id', userId)
        .single();

      if (error) throw error;

      if (data) {
        const redesData = data.redes as any;
        // Parse cidade e estado se vier no formato "Cidade - UF"
        let cidade = data.cidade || "";
        let estado = "";
        if (cidade.includes(" - ")) {
          const parts = cidade.split(" - ");
          cidade = parts[0];
          estado = parts[1];
        }

        setFormData({
          full_name: data.full_name || "",
          creci: data.creci || "",
          gender: (data.gender as "M" | "F" | null) || null,
          cidade: cidade,
          estado: estado,
          bio_text: data.bio_text || "",
          areas_atuacao: data.areas_atuacao || [],
          segmentos: data.segmentos || [],
          redes: redesData && typeof redesData === 'object' ? {
            instagram: redesData.instagram || "",
            website: redesData.website || "",
            linkedin: redesData.linkedin || "",
            facebook: redesData.facebook || "",
            tiktok: redesData.tiktok || ""
          } : { instagram: "", website: "", linkedin: "", facebook: "", tiktok: "" }
        });

        setCurrentPhoto(data.profile_photo || "");
        setPhotoPreview(data.profile_photo || "");

        // Check if there are custom areas or segmentos
        const hasCustomArea = data.areas_atuacao?.some((a: string) => !AREAS_OPCOES.includes(a));
        const hasCustomSegmento = data.segmentos?.some((s: string) => !SEGMENTOS_OPCOES.includes(s));
        
        if (hasCustomArea) {
          setShowOutroArea(true);
          setOutroArea(data.areas_atuacao?.find((a: string) => !AREAS_OPCOES.includes(a)) || "");
        }
        if (hasCustomSegmento) {
          setShowOutroSegmento(true);
          setOutroSegmento(data.segmentos?.find((s: string) => !SEGMENTOS_OPCOES.includes(s)) || "");
        }
      }
    } catch (error) {
      console.error('Error loading bio:', error);
      toast({
        title: "Erro ao carregar bio",
        description: "Não foi possível carregar seus dados.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

// Convert HEIC/HEIF to JPEG on-the-fly (iOS Safari compatibility)
const convertHeicIfNeeded = async (file: File): Promise<File> => {
  const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
  if (!isHeic) return file;
  try {
    const mod: any = await import('heic2any');
    const heic2any = mod?.default || mod;
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
    const blob: Blob = Array.isArray(converted) ? converted[0] : converted;
    const newName = file.name.replace(/\.(heic|heif)$/i, '.jpg');
    return new File([blob], newName, { type: 'image/jpeg' });
  } catch (e) {
    console.warn('HEIC conversion failed, using original file', e);
    return file;
  }
};

const resizeImage = (file: File): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas context not available'));
            return;
          }

          // Resize to 500x500
          canvas.width = 500;
          canvas.height = 500;

          // Draw image centered and cropped
          const size = Math.min(img.width, img.height);
          const x = (img.width - size) / 2;
          const y = (img.height - size) / 2;
          ctx.drawImage(img, x, y, size, size, 0, 0, 500, 500);

          // Use toDataURL instead of toBlob for better iOS/Safari compatibility
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          
          // Convert data URL to blob
          const byteString = atob(dataUrl.split(',')[1]);
          const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
          }
          const blob = new Blob([ab], { type: mimeString });
          resolve(blob);
        } catch (error) {
          reject(error);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      sonnerToast.error("Foto muito grande! Máximo 10MB");
      input.value = "";
      return;
    }

    try {
      const ensured = await convertHeicIfNeeded(file);

      let previewUrl = "";
      try {
        const resizedBlob = await resizeImage(ensured);
        const resizedFile = new File(
          [resizedBlob],
          ensured.name.replace(/\.(heic|heif)$/i, ".jpg"),
          { type: "image/jpeg" }
        );
        setPhotoFile(resizedFile);
        previewUrl = URL.createObjectURL(resizedFile);
      } catch (resizeErr) {
        console.warn("Falha ao redimensionar, usando arquivo original:", resizeErr);
        setPhotoFile(ensured);
        previewUrl = URL.createObjectURL(ensured);
      }

      setPhotoPreview(previewUrl);
      // Libera o objeto depois de algum tempo para evitar memory leaks
      setTimeout(() => URL.revokeObjectURL(previewUrl), 15000);
    } catch (error) {
      console.error("Erro ao processar imagem:", error);
      sonnerToast.error("Erro ao processar imagem. Tente outra foto.");
    } finally {
      // Permitir selecionar a mesma foto novamente
      input.value = "";
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(currentPhoto);
  };

  const handleSave = async () => {
    if (isPlanFree) {
      toast({
        title: "Recurso bloqueado",
        description: "A bio profissional está disponível no plano Corretor Autônomo.",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    let photoUrl = currentPhoto;

    try {
      // Upload new photo if provided
      if (photoFile) {
        sonnerToast.loading("⏳ Enviando foto...", { id: "photo-upload" });
        
        const timestamp = Date.now();
        const filePath = `${userId}/avatar-${timestamp}.jpg`;

        let uploadBlob: Blob = photoFile;
        let contentType = photoFile.type || 'image/jpeg';

        // Tenta redimensionar; se falhar, envia o arquivo como está
        try {
          uploadBlob = await resizeImage(photoFile);
          contentType = 'image/jpeg';
        } catch (resizeErr) {
          console.warn("Redimensionamento falhou, enviando arquivo original:", resizeErr);
        }

        console.log('Uploading avatar to:', filePath, 'Type:', contentType, 'Size:', uploadBlob.size);

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, uploadBlob, {
            contentType,
            upsert: true,
            cacheControl: '3600'
          });

        if (uploadError) {
          console.error("Upload error details:", uploadError);
          sonnerToast.error(`❌ Erro ao enviar imagem: ${uploadError.message}`, { id: "photo-upload" });
          setSaving(false);
          return; // Para aqui se o upload falhar
        }

        console.log('Avatar upload successful');

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);
        
        photoUrl = publicUrl;
        console.log('Avatar public URL:', publicUrl);
        sonnerToast.success("✅ Foto atualizada com sucesso!", { id: "photo-upload" });
      }
      // Normalizar URLs de redes sociais antes de salvar
      const normalizedRedes = normalizeSocialLinks(formData.redes);
      
      // Build areas_atuacao array with custom value if exists (mantém os selecionados + adiciona o customizado)
      let finalAreas = [...formData.areas_atuacao];
      if (showOutroArea && outroArea.trim()) {
        // Remove any existing custom values (não-opcões) e adiciona o novo
        finalAreas = finalAreas.filter(a => AREAS_OPCOES.includes(a));
        if (!finalAreas.includes(outroArea.trim())) {
          finalAreas.push(outroArea.trim().substring(0, 15));
        }
      }

      // Build segmentos array with custom value if exists (mantém os selecionados + adiciona o customizado)
      let finalSegmentos = [...formData.segmentos];
      if (showOutroSegmento && outroSegmento.trim()) {
        // Remove any existing custom values (não-opcões) e adiciona o novo
        finalSegmentos = finalSegmentos.filter(s => SEGMENTOS_OPCOES.includes(s));
        if (!finalSegmentos.includes(outroSegmento.trim())) {
          finalSegmentos.push(outroSegmento.trim().substring(0, 15));
        }
      }

      // Combine cidade and estado
      const cidadeCompleta = formData.estado 
        ? `${formData.cidade} - ${formData.estado}` 
        : formData.cidade;
      
      const updateData: any = {
        full_name: formData.full_name.trim(),
        creci: formData.creci,
        gender: formData.gender,
        cidade: cidadeCompleta,
        bio_text: formData.bio_text,
        areas_atuacao: finalAreas,
        segmentos: finalSegmentos,
        redes: normalizedRedes
      };

      if (photoUrl && photoUrl !== currentPhoto) {
        updateData.profile_photo = photoUrl;
        updateData.avatar_url = photoUrl;
      }

      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', userId);

      if (error) throw error;

      // Atualizar estados locais
      setFormData(prev => ({ ...prev, redes: normalizedRedes }));
      setCurrentPhoto(photoUrl);
      setPhotoFile(null);

      sonnerToast.success("Perfil atualizado com sucesso!");

      // Toast adicional para recursos premium no Beta
      if (userPlan === 'free' || userPlan === 'gratuito') {
        setTimeout(() => {
          sonnerToast.success("Plano Beta grátis", {
            duration: 4000,
            style: {
              background: 'rgba(0, 0, 0, 0.9)',
              color: 'hsl(var(--primary))',
              border: '1px solid hsl(var(--primary))'
            }
          });
        }, 500);
      }

      // Close modal after save
      setTimeout(() => {
        window.location.reload(); // Reload to update all data
      }, 1000);
    } catch (error) {
      console.error('Error saving bio:', error);
      sonnerToast.error("❌ Erro ao salvar perfil. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const toggleArea = (area: string) => {
    setFormData(prev => ({
      ...prev,
      areas_atuacao: prev.areas_atuacao.includes(area)
        ? prev.areas_atuacao.filter(a => a !== area)
        : [...prev.areas_atuacao, area]
    }));
  };

  const toggleSegmento = (segmento: string) => {
    setFormData(prev => ({
      ...prev,
      segmentos: prev.segmentos.includes(segmento)
        ? prev.segmentos.filter(s => s !== segmento)
        : [...prev.segmentos, segmento]
    }));
  };

  const handleRefineBio = async () => {
    if (!formData.bio_text.trim()) {
      sonnerToast.error("Escreva uma bio primeiro para melhorar");
      return;
    }

    setRefiningBio(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        sonnerToast.error("Você precisa estar logado para usar a IA.");
        setRefiningBio(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke('refine-bio', {
        body: { 
          bioText: formData.bio_text,
          cidade: formData.cidade 
        }
      });

      if (error) throw error;

      if (data?.profissional && data?.humana) {
        setBioVersions({
          profissional: data.profissional,
          humana: data.humana,
          storytelling: data.storytelling || null
        });
        setShowBioVersions(true);
        sonnerToast.success(data.storytelling ? "✨ Três versões geradas com IA!" : "✨ Duas versões geradas com IA!");
      }
    } catch (error: any) {
      console.error("Erro ao refinar bio:", error);
      sonnerToast.error(error.message || "Erro ao refinar bio");
    } finally {
      setRefiningBio(false);
    }
  };

  const useBioVersion = (version: 'profissional' | 'humana' | 'storytelling' | 'original') => {
    if (version === 'original') {
      setShowBioVersions(false);
      setBioVersions(null);
      return;
    }
    
    if (bioVersions && bioVersions[version]) {
      setFormData(prev => ({ ...prev, bio_text: bioVersions[version] as string }));
      setShowBioVersions(false);
      setBioVersions(null);
      sonnerToast.success(`Versão ${version} aplicada!`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header da Bio */}
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Monte sua Bio Profissional</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Estas informações serão exibidas no seu perfil público. Quanto mais completo, mais credibilidade você transmite.
          </p>
        </div>

        {/* Informações Básicas */}
        <Card className="shadow-sm rounded-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-semibold">Informações Básicas</CardTitle>
              <Tooltip>
                <TooltipTrigger>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">Atualize seu nome e foto profissional</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Nome Completo */}
            <div>
              <Label htmlFor="full_name" className="text-sm">Nome Completo</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                disabled={isPlanFree}
                placeholder="João Silva Imóveis"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Este nome será exibido no seu perfil público
              </p>
            </div>

            {/* Foto Profissional */}
            <div>
              <Label className="text-sm">Foto Profissional</Label>
              <div className="mt-2 flex items-center gap-4">
                {photoPreview ? (
                  <div className="relative">
<img 
                      src={photoPreview} 
                      alt="Foto profissional do corretor (preview)"
                      className="w-20 h-20 rounded-full object-cover border-2 border-primary"
                      loading="lazy"
                    />
                    {photoFile && (
                      <button
                        type="button"
                        onClick={removePhoto}
                        className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-full bg-muted border-2 border-dashed border-primary/30 flex items-center justify-center">
                    <Upload className="w-6 h-6 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1">
                  <Input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                    onChange={handlePhotoChange}
                    disabled={isPlanFree}
                    className="hidden"
                    id="photo-upload-bio"
                  />
                  <Label 
                    htmlFor="photo-upload-bio"
                    className={`cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${isPlanFree ? 'pointer-events-none opacity-50' : ''} border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3`}
                  >
                    {photoFile ? "Trocar foto" : currentPhoto ? "Alterar foto" : "Adicionar foto"}
                  </Label>
                  <p className="text-xs text-muted-foreground mt-2">
                    Esta foto será exibida no seu perfil público
                  </p>
                </div>
              </div>

              {/* Separator */}
              {/* AI Photo Generator - temporarily hidden, will be reactivated with better AI model */}
              {/* <div className="flex items-center gap-3 my-4">
                <div className="flex-1 border-t" />
                <span className="text-sm text-muted-foreground">ou</span>
                <div className="flex-1 border-t" />
              </div>
              <ProfessionalPhotoGenerator
                userId={userId}
                gender={formData.gender}
                onPhotoGenerated={(imageUrl) => {
                  setPhotoPreview(imageUrl);
                  setPhotoFile(null);
                  setCurrentPhoto(imageUrl);
                }}
              /> */}
            </div>

            <div>
              <Label htmlFor="creci" className="text-sm">CRECI</Label>
              <Input
                id="creci"
                value={formData.creci}
                onChange={(e) => setFormData(prev => ({ ...prev, creci: e.target.value }))}
                disabled={isPlanFree}
                placeholder="Ex: 12345-F/SP"
                className="mt-1"
              />
            </div>

            {/* Gender Selector */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Label className="text-sm font-bold" style={{ fontSize: '15px' }}>Gênero</Label>
                <Tooltip>
                  <TooltipTrigger>
                    <HelpCircle className="w-4 h-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs max-w-xs">
                      Usamos essa informação apenas para ajustar automaticamente palavras como 'corretor' ou 'corretora' no seu perfil público.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="gender-m"
                    name="gender"
                    value="M"
                    checked={formData.gender === "M"}
                    onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value as "M" }))}
                    disabled={isPlanFree}
                    className="w-4 h-4 text-primary border-border focus:ring-2 focus:ring-primary"
                  />
                  <label htmlFor="gender-m" className="text-sm cursor-pointer">
                    Masculino
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="gender-f"
                    name="gender"
                    value="F"
                    checked={formData.gender === "F"}
                    onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value as "F" }))}
                    disabled={isPlanFree}
                    className="w-4 h-4 text-primary border-border focus:ring-2 focus:ring-primary"
                  />
                  <label htmlFor="gender-f" className="text-sm cursor-pointer">
                    Feminino
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="gender-null"
                    name="gender"
                    value=""
                    checked={formData.gender === null}
                    onChange={() => setFormData(prev => ({ ...prev, gender: null }))}
                    disabled={isPlanFree}
                    className="w-4 h-4 text-primary border-border focus:ring-2 focus:ring-primary"
                  />
                  <label htmlFor="gender-null" className="text-sm cursor-pointer">
                    Prefiro não informar
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cidade" className="text-sm">Cidade</Label>
                <Input
                  id="cidade"
                  value={formData.cidade}
                  onChange={(e) => setFormData(prev => ({ ...prev, cidade: e.target.value }))}
                  disabled={isPlanFree}
                  placeholder="Ex: São Paulo - SP"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="estado" className="text-sm">Estado</Label>
                <Select
                  value={formData.estado}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, estado: value }))}
                  disabled={isPlanFree}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 bg-background">
                    {ESTADOS_BRASILEIROS.map((estado) => (
                      <SelectItem key={estado.value} value={estado.value}>
                        {estado.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Áreas de Atuação */}
        <Card className="shadow-sm rounded-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-semibold">Áreas de Atuação</CardTitle>
              <Tooltip>
                <TooltipTrigger>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">Selecione as regiões onde você atua</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {AREAS_OPCOES.map((area) => (
                <div key={area} className="flex items-center space-x-2">
                  <Checkbox
                    id={`area-${area}`}
                    checked={formData.areas_atuacao.includes(area)}
                    onCheckedChange={() => toggleArea(area)}
                    disabled={isPlanFree}
                  />
                  <label
                    htmlFor={`area-${area}`}
                    className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {area}
                  </label>
                </div>
              ))}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="area-outro"
                  checked={showOutroArea}
                  onCheckedChange={(checked) => {
                    setShowOutroArea(!!checked);
                    if (!checked) {
                      setOutroArea("");
                      setFormData(prev => ({
                        ...prev,
                        areas_atuacao: prev.areas_atuacao.filter(a => AREAS_OPCOES.includes(a))
                      }));
                    }
                  }}
                  disabled={isPlanFree}
                />
                <label
                  htmlFor="area-outro"
                  className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  Outro
                </label>
              </div>
            </div>
            {showOutroArea && (
              <Input
                value={outroArea}
                onChange={(e) => setOutroArea(e.target.value.substring(0, 15))}
                disabled={isPlanFree}
                placeholder="Digite (máx. 15 caracteres)"
                maxLength={15}
                className="mt-2"
              />
            )}
          </CardContent>
        </Card>

        {/* Especialidades / Segmentos */}
        <Card className="shadow-sm rounded-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-semibold">Especialidades / Segmentos</CardTitle>
              <Tooltip>
                <TooltipTrigger>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">Indique seus segmentos de atuação no mercado imobiliário</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-3">
              {SEGMENTOS_OPCOES.map((segmento) => (
                <div key={segmento} className="flex items-center space-x-2">
                  <Checkbox
                    id={`seg-${segmento}`}
                    checked={formData.segmentos.includes(segmento)}
                    onCheckedChange={() => toggleSegmento(segmento)}
                    disabled={isPlanFree}
                  />
                  <label
                    htmlFor={`seg-${segmento}`}
                    className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {segmento}
                  </label>
                </div>
              ))}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="seg-outro"
                  checked={showOutroSegmento}
                  onCheckedChange={(checked) => {
                    setShowOutroSegmento(!!checked);
                    if (!checked) {
                      setOutroSegmento("");
                      setFormData(prev => ({
                        ...prev,
                        segmentos: prev.segmentos.filter(s => SEGMENTOS_OPCOES.includes(s))
                      }));
                    }
                  }}
                  disabled={isPlanFree}
                />
                <label
                  htmlFor="seg-outro"
                  className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  Outro
                </label>
              </div>
            </div>
            {showOutroSegmento && (
              <Input
                value={outroSegmento}
                onChange={(e) => setOutroSegmento(e.target.value.substring(0, 15))}
                disabled={isPlanFree}
                placeholder="Digite (máx. 15 caracteres)"
                maxLength={15}
                className="mt-2"
              />
            )}
          </CardContent>
        </Card>

        {/* Sobre Mim */}
        <Card className="shadow-sm rounded-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg font-semibold">Sobre Mim</CardTitle>
                <Tooltip>
                  <TooltipTrigger>
                    <HelpCircle className="w-4 h-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs max-w-xs">Compartilhe sua experiência e o que te motiva como corretor</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRefineBio}
                disabled={isPlanFree || refiningBio || !formData.bio_text.trim()}
                className="gap-2"
              >
                {refiningBio ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Refinando...
                  </>
                ) : (
                  <>
                    ✨ Melhorar com IA
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Textarea
              value={formData.bio_text}
              onChange={(e) => setFormData(prev => ({ ...prev, bio_text: e.target.value }))}
              disabled={isPlanFree}
              placeholder="Conte brevemente sua experiência e o que te motiva como corretor(a)."
              rows={5}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground mt-2">
              💡 Escreva sua bio e clique em "Melhorar com IA" para deixá-la mais profissional
            </p>
          </CardContent>
        </Card>

        {/* Dialog de Versões da Bio */}
        <Dialog open={showBioVersions} onOpenChange={setShowBioVersions}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Escolha sua versão preferida
              </DialogTitle>
              <DialogDescription>
                A IA gerou {bioVersions?.storytelling ? 'três' : 'duas'} versões da sua bio. Escolha a que mais combina com você ou mantenha a original.
              </DialogDescription>
            </DialogHeader>

            <div className={`grid gap-4 mt-4 ${bioVersions?.storytelling ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
              {/* Versão Profissional */}
              <Card className="border-2 hover:border-primary/50 transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    💼 Profissional
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Tom confiante e formal, destaca autoridade
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed min-h-[150px]">
                    {bioVersions?.profissional}
                  </div>
                  <Button 
                    onClick={() => useBioVersion('profissional')}
                    className="w-full"
                  >
                    Usar esta versão
                  </Button>
                </CardContent>
              </Card>

              {/* Versão Humana */}
              <Card className="border-2 hover:border-primary/50 transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    🤝 Humana
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Tom empático e natural, mostra acolhimento
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed min-h-[150px]">
                    {bioVersions?.humana}
                  </div>
                  <Button 
                    onClick={() => useBioVersion('humana')}
                    className="w-full"
                  >
                    Usar esta versão
                  </Button>
                </CardContent>
              </Card>

              {/* Versão Storytelling */}
              {bioVersions?.storytelling && (
                <Card className="border-2 hover:border-primary/50 transition-colors">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      ✨ Storytelling
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Narrativa envolvente, conta sua história
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed min-h-[150px]">
                      {bioVersions.storytelling}
                    </div>
                    <Button 
                      onClick={() => useBioVersion('storytelling')}
                      className="w-full"
                    >
                      Usar esta versão
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="flex justify-center mt-4">
              <Button 
                variant="ghost" 
                onClick={() => useBioVersion('original')}
              >
                Manter minha versão original
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Redes Sociais */}
        <Card className="shadow-sm rounded-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-semibold">Redes Sociais (opcional)</CardTitle>
              <Tooltip>
                <TooltipTrigger>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">Adicione seus perfis nas redes sociais para facilitar o contato</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="instagram" className="text-sm flex items-center gap-1">
                <Instagram className="w-3 h-3" /> Instagram
              </Label>
              <Input
                id="instagram"
                value={formData.redes.instagram}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  redes: { ...prev.redes, instagram: e.target.value }
                }))}
                disabled={isPlanFree}
                placeholder="@usuario ou instagram.com/usuario"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                ✅ Pode usar apenas o username (ex: @seunome)
              </p>
            </div>

            <div>
              <Label htmlFor="linkedin" className="text-sm flex items-center gap-1">
                <Linkedin className="w-3 h-3" /> LinkedIn
              </Label>
              <Input
                id="linkedin"
                value={formData.redes.linkedin}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  redes: { ...prev.redes, linkedin: e.target.value }
                }))}
                disabled={isPlanFree}
                placeholder="Cole o link completo do seu perfil"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                📋 Copie e cole o link completo do LinkedIn (ex: linkedin.com/in/seunome)
              </p>
            </div>

            <div>
              <Label htmlFor="facebook" className="text-sm flex items-center gap-1">
                <Facebook className="w-3 h-3" /> Facebook
              </Label>
              <Input
                id="facebook"
                value={formData.redes.facebook}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  redes: { ...prev.redes, facebook: e.target.value }
                }))}
                disabled={isPlanFree}
                placeholder="Cole o link completo do seu perfil"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                📋 Copie e cole o link completo do Facebook
              </p>
            </div>

            <div>
              <Label htmlFor="tiktok" className="text-sm">TikTok</Label>
              <Input
                id="tiktok"
                value={formData.redes.tiktok}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  redes: { ...prev.redes, tiktok: e.target.value }
                }))}
                disabled={isPlanFree}
                placeholder="Cole o link completo do seu perfil"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                📋 Copie e cole o link completo do TikTok
              </p>
            </div>

            <div>
              <Label htmlFor="website" className="text-sm">Website</Label>
              <Input
                id="website"
                value={formData.redes.website}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  redes: { ...prev.redes, website: e.target.value }
                }))}
                disabled={isPlanFree}
                placeholder="seusite.com.br"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Digite o endereço do seu site (sem https://)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Botão Salvar */}
        <Button 
          onClick={handleSave} 
          disabled={saving || isPlanFree}
          className="w-full bg-emerald-600 hover:bg-emerald-700"
          size="lg"
        >
          {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          💾 Salvar e atualizar meu perfil público
        </Button>
      </div>
    </TooltipProvider>
  );
};

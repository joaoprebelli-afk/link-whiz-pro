import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Upload, X, CheckCircle2, XCircle, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Zod validation schema
const linkFormSchema = z.object({
  full_name: z.string().min(3, "Nome deve ter no mínimo 3 caracteres").max(100, "Nome muito longo"),
  slug: z.string()
    .min(3, "Link muito curto")
    .max(50, "Link muito longo")
    .regex(/^[a-z0-9-_.]+$/, "Use apenas letras minúsculas, números, hífen, ponto e sublinhado"),
  whatsapp_number: z.string()
    .regex(/^\+\d{1,4}\d{10,11}$/, "WhatsApp deve estar no formato +DDIDDDNNNNNNNNN"),
  profissao: z.string().min(3, "Profissão deve ter no mínimo 3 caracteres").max(100, "Profissão muito longa"),
  email_profissional: z.string().email("Email inválido").optional().or(z.literal("")),
  message: z.string().max(500, "Mensagem muito longa").optional()
});

interface FirstLinkFormProps {
  userId: string;
  userEmail: string;
  userName?: string;
  onSuccess: () => void;
}

export const FirstLinkForm = ({ userId, userEmail, userName, onSuccess }: FirstLinkFormProps) => {
  const [loading, setLoading] = useState(false);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugExists, setSlugExists] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [showOtherProfession, setShowOtherProfession] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState(false);
  const [formData, setFormData] = useState({
    full_name: userName || "",
    slug: "",
    country_code: "+55",
    whatsapp_number: "",
    email: userEmail,
    profissao: "",
    outra_profissao: "",
    gender: null as "M" | "F" | null,
    message: "Olá! Estou interessado em saber mais sobre seus imóveis."
  });

  const countryOptions = [
    { code: "+55", country: "Brasil", flag: "🇧🇷" },
    { code: "+1", country: "EUA", flag: "🇺🇸" },
    { code: "+351", country: "Portugal", flag: "🇵🇹" },
  ];

  // Function to normalize slug
  const normalizeSlug = (text: string): string => {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Remove acentos
      .replace(/\s+/g, "-") // Substitui espaços por hífen
      .replace(/[^a-z0-9\-_.]/g, "") // Remove caracteres inválidos, mantém - _ .
      .replace(/-+/g, "-") // Remove hífens duplicados
      .trim();
  };

  // Auto-generate slug from full_name
  useEffect(() => {
    if (formData.full_name && !formData.slug) {
      const generatedSlug = normalizeSlug(formData.full_name);
      setFormData(prev => ({ ...prev, slug: generatedSlug }));
    }
  }, [formData.full_name]);

  // Check if slug exists with debounce
  useEffect(() => {
    const checkSlug = async () => {
      if (formData.slug.length < 3) {
        setSlugExists(false);
        return;
      }

      setCheckingSlug(true);
      try {
        const { data } = await supabase
          .from('links')
          .select('slug')
          .eq('slug', formData.slug)
          .maybeSingle();
        
        setSlugExists(!!data);
      } catch (error) {
        // Error checking slug
      } finally {
        setCheckingSlug(false);
      }
    };

    const timeoutId = setTimeout(checkSlug, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.slug]);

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
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Foto muito grande! Máximo 10MB");
        return;
      }

      try {
        setPhotoUploadError(false);
        // iOS/Safari: convert HEIC/HEIF before resizing
        const ensuredJpeg = await convertHeicIfNeeded(file);
        // Resize image before preview
        const resizedBlob = await resizeImage(ensuredJpeg);
        const resizedFile = new File([resizedBlob], ensuredJpeg.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg' });
        
        setPhotoFile(resizedFile);
        
        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoPreview(reader.result as string);
        };
        reader.readAsDataURL(resizedFile);
      } catch (error) {
        toast.error("Erro ao processar imagem. Tente outra foto.");
        setPhotoUploadError(true);
      }
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Prepare data for validation
    const finalProfissao = formData.profissao === 'Outro' 
      ? formData.outra_profissao 
      : formData.profissao;

    const fullNumber = `${formData.country_code}${formData.whatsapp_number.replace(/\D/g, '')}`;

    const validationData = {
      full_name: formData.full_name.trim(),
      slug: formData.slug.trim(),
      whatsapp_number: fullNumber,
      profissao: finalProfissao?.trim() || "",
      email_profissional: formData.email?.trim() || "",
      message: formData.message?.trim() || ""
    };

    // Zod validation
    try {
      linkFormSchema.parse(validationData);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.issues[0].message);
        return;
      }
    }

    if (slugExists) {
      toast.error("⚠️ Esse link já está em uso. Escolha outro.");
      return;
    }

    setLoading(true);

    try {
      let photoUrl = "";

      // Upload photo if provided
      if (photoFile) {
        toast.loading("⏳ Enviando foto...", { id: "photo-upload" });
        
        let uploadBlob: Blob;
        let contentType = 'image/jpeg';
        try {
          // Tenta redimensionar antes do upload (melhor para Safari/iOS)
          uploadBlob = await resizeImage(photoFile);
          contentType = 'image/jpeg';
        } catch (resizeErr) {
          console.warn('Resize failed, using original file for upload:', resizeErr);
          uploadBlob = photoFile;
          contentType = photoFile.type || 'image/jpeg';
        }

        const fileExt = 'jpg';
        const fileName = `${userId}/${Date.now()}.${fileExt}`;

        // Primeiro upload (pode ser blob redimensionado ou arquivo original)
        let { data: uploadData, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, uploadBlob, {
            contentType,
            upsert: true
          });

        // Fallback: se deu erro ao subir o redimensionado, tenta o arquivo original
        if (uploadError && uploadBlob !== photoFile) {
          console.warn('Upload resized blob failed, retrying with original file');
          ({ data: uploadData, error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(fileName, photoFile, {
              contentType: photoFile.type || 'image/jpeg',
              upsert: true
            }));
        }

        if (uploadError) {
          console.error('Upload error:', uploadError);
          toast.error(`❌ Erro ao enviar imagem. Tente novamente.`, { id: "photo-upload" });
          setLoading(false);
          return; // Para aqui se o upload falhar
        }

        if (uploadData) {
          const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(uploadData.path);
          photoUrl = publicUrl;
          toast.success("✅ Foto atualizada com sucesso!", { id: "photo-upload" });
        }
      }

      // Normalize slug
      const normalizedSlug = formData.slug
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9\-_.]/g, "")
        .trim();

      // Call edge function to create link
      console.log('Calling create-link-v2 with data:', {
        slug: normalizedSlug,
        whatsapp_number: fullNumber,
        full_name: formData.full_name,
        profissao: finalProfissao,
        has_photo: !!photoUrl
      });

      const { data: linkData, error: linkError } = await supabase.functions.invoke("create-link-v2", {
        body: {
          slug: normalizedSlug,
          whatsapp_number: fullNumber,
          message: formData.message,
          email_profissional: formData.email,
          email: formData.email,
          type: "primary",
          full_name: formData.full_name,
          profissao: finalProfissao,
          photo_url: photoUrl,
          gender: formData.gender
        },
      });

      if (linkError) {
        console.error('Edge function error:', linkError);
        if (linkError.message?.includes("slug_exists")) {
          toast.error("Este link já está em uso. Tente outro.");
        } else {
          toast.error(`Erro: ${linkError.message || "Erro ao criar link"}`);
        }
        setLoading(false);
        return;
      }
      
      if (!linkData || !linkData.success) {
        console.error('Invalid response from edge function:', linkData);
        toast.error("Erro ao criar link. Resposta inválida do servidor.");
        setLoading(false);
        return;
      }

      console.log('Link created successfully:', linkData);
      toast.success("✅ Link criado com sucesso! Redirecionando...");
      
      // Wait a moment for the database to update
      await new Promise(resolve => setTimeout(resolve, 500));
      
      onSuccess();
    } catch (err: any) {
      console.error('Unexpected error:', err);
      toast.error(`Erro inesperado: ${err.message || "Tente novamente"}`);
    } finally {
      setLoading(false);
    }
  };

  const slugAvailable = !slugExists && formData.slug.length >= 3;

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle>Crie seu Link Profissional</CardTitle>
          <CardDescription>
            Preencha os dados abaixo para criar seu perfil no ImobiZap
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nome Completo */}
            <div className="space-y-2">
              <Label htmlFor="full_name">Nome Completo *</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                placeholder="João da Silva"
                required
              />
            </div>

          {/* Link Personalizado */}
          <div className="space-y-2">
            <Label htmlFor="slug">Seu Link Personalizado *</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">imobizap.app/</span>
              <Input
                id="slug"
                value={formData.slug}
                onChange={(e) => {
                  const normalized = normalizeSlug(e.target.value);
                  setFormData({ ...formData, slug: normalized });
                }}
                placeholder="joao-silva-imoveis"
                required
              />
              {checkingSlug && <Loader2 className="h-4 w-4 animate-spin" />}
              {!checkingSlug && formData.slug.length >= 3 && (
                slugAvailable ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )
              )}
            </div>
            
            {/* Preview do link formatado */}
            {formData.slug && (
              <div className="rounded-md bg-muted/50 p-3 border border-border">
                <p className="text-xs text-muted-foreground mb-1">Preview do seu link:</p>
                <p className="text-sm font-mono font-medium text-foreground">
                  imobizap.app/{formData.slug}
                </p>
              </div>
            )}
            
            {formData.slug.length >= 3 && (
              <p className={`text-sm ${slugAvailable ? 'text-green-600' : 'text-red-600'}`}>
                {slugAvailable ? '✓ Link disponível!' : '✗ Link já está em uso'}
              </p>
            )}
            
            <p className="text-xs text-muted-foreground">
              Permitido: letras, números, hífen (-), ponto (.) e sublinhado (_). Espaços e acentos serão removidos automaticamente.
            </p>
          </div>

          {/* Foto Profissional */}
          <div className="space-y-2">
            <Label>Foto Profissional</Label>
            <div className="flex items-center gap-4">
              {photoPreview ? (
                <div className="relative">
                  <img src={photoPreview} alt="Preview" className="h-20 w-20 rounded-full object-cover" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                    onClick={removePhoto}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                </div>
              )}
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                  onChange={handlePhotoChange}
                  className="flex-1"
                />
            </div>
            <p className="text-xs text-muted-foreground">
              Recomendado: foto quadrada, máximo 10MB
            </p>
          </div>

          {/* Gênero */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label className="text-sm">Gênero</Label>
              <Tooltip>
                <TooltipTrigger>
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">
                    Usado para ajustar automaticamente palavras como 'corretor' ou 'corretora' no seu perfil.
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
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value as "M" })}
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
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value as "F" })}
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
                  onChange={() => setFormData({ ...formData, gender: null })}
                  className="w-4 h-4 text-primary border-border focus:ring-2 focus:ring-primary"
                />
                <label htmlFor="gender-null" className="text-sm cursor-pointer">
                  Prefiro não informar
                </label>
              </div>
            </div>
          </div>

          {/* WhatsApp */}
          <div className="space-y-2">
            <Label htmlFor="whatsapp">WhatsApp *</Label>
            <div className="flex gap-2">
              <Select
                value={formData.country_code}
                onValueChange={(value) => setFormData({ ...formData, country_code: value })}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {countryOptions.map((option) => (
                    <SelectItem key={option.code} value={option.code}>
                      <span className="flex items-center gap-2">
                        <span className="text-lg">{option.flag}</span>
                        <span>{option.code}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="whatsapp"
                value={formData.whatsapp_number}
                onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                placeholder="11999999999"
                className="flex-1"
                required
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Formato: DDD + número (sem espaços ou caracteres especiais)
            </p>
          </div>

          {/* Profissão */}
          <div className="space-y-2">
            <Label htmlFor="profissao">Profissão *</Label>
            <Select
              value={formData.profissao}
              onValueChange={(value) => {
                setFormData({ ...formData, profissao: value });
                setShowOtherProfession(value === "Outro");
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione sua profissão" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Corretor de Imóveis">Corretor de Imóveis</SelectItem>
                <SelectItem value="Imobiliária">Imobiliária</SelectItem>
                <SelectItem value="Construtora">Construtora</SelectItem>
                <SelectItem value="Outro">Outro</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {showOtherProfession && (
            <div className="space-y-2">
              <Label htmlFor="outra_profissao">Especifique sua profissão *</Label>
              <Input
                id="outra_profissao"
                value={formData.outra_profissao}
                onChange={(e) => setFormData({ ...formData, outra_profissao: e.target.value })}
                placeholder="Digite sua profissão"
                required
              />
            </div>
          )}

          {/* Email (opcional) */}
          <div className="space-y-2">
            <Label htmlFor="email">Email Profissional (opcional)</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="seu@email.com"
            />
          </div>

          {/* Mensagem WhatsApp */}
          <div className="space-y-2">
            <Label htmlFor="message">Mensagem Padrão do WhatsApp</Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Mensagem que aparecerá ao clicar no botão WhatsApp"
              rows={3}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={loading || !slugAvailable || !formData.full_name || !formData.whatsapp_number || !formData.profissao || (formData.profissao === 'Outro' && !formData.outra_profissao)}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Criando...
              </>
            ) : (
              'Criar Meu Link Profissional'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
    </TooltipProvider>
  );
};

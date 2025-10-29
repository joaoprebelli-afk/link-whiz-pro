import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";

interface FirstLinkFormProps {
  userId: string;
  userEmail: string;
  onSuccess: () => void;
}

export const FirstLinkForm = ({ userId, userEmail, onSuccess }: FirstLinkFormProps) => {
  const [loading, setLoading] = useState(false);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugExists, setSlugExists] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [formData, setFormData] = useState({
    full_name: "",
    slug: "",
    country_code: "+55",
    whatsapp_number: "",
    email: userEmail,
    message: "Olá! Estou interessado em saber mais sobre seus imóveis."
  });

  // Auto-generate slug from full_name
  useEffect(() => {
    if (formData.full_name) {
      const generatedSlug = formData.full_name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
      
      setFormData(prev => ({ ...prev, slug: generatedSlug }));
    }
  }, [formData.full_name]);

  // Check if slug exists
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
        console.error("Error checking slug:", error);
      } finally {
        setCheckingSlug(false);
      }
    };

    const timeoutId = setTimeout(checkSlug, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.slug]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Foto muito grande! Máximo 5MB");
        return;
      }
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.full_name.trim()) {
      toast.error("Por favor, informe seu nome completo");
      return;
    }
    
    if (!formData.slug.trim()) {
      toast.error("Por favor, informe seu slug (identificador único)");
      return;
    }

    if (slugExists) {
      toast.error("⚠️ Este link já está em uso. Escolha outro.");
      return;
    }
    
    if (!formData.whatsapp_number.trim()) {
      toast.error("Por favor, informe seu WhatsApp");
      return;
    }

    setLoading(true);

    try {
      let photoUrl = "";

      // Upload photo if provided
      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop();
        const fileName = `${userId}-${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, photoFile);

        if (uploadError) {
          console.error("Error uploading photo:", uploadError);
          toast.error("Erro ao fazer upload da foto");
        } else {
          const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(filePath);
          photoUrl = publicUrl;
        }
      }

      // Normalize WhatsApp number
      const fullNumber = `${formData.country_code}${formData.whatsapp_number.replace(/\D/g, '')}`;
      
      console.log("🔄 Payload enviado:", {
        slug: formData.slug,
        fullNumber,
        message: formData.message,
        email: formData.email,
        user_id: userId,
        photo_url: photoUrl
      });

      // Call edge function to create link
      const { data: linkData, error: linkError } = await supabase.functions.invoke("create-link-v2", {
        body: {
          slug: formData.slug,
          whatsapp_number: fullNumber,
          message: formData.message,
          email: formData.email,
          type: "primary",
          user_id: userId
        }
      });

      console.log("📡 Resposta Supabase:", { linkData, linkError });

      if (linkError) {
        throw new Error(linkError.message || "Erro ao criar link");
      }

      // Update profile with the name from form and photo
      const updateData: any = {
        full_name: formData.full_name.trim(),
        email: formData.email,
        whatsapp_number: fullNumber
      };

      if (photoUrl) {
        updateData.profile_photo = photoUrl;
        updateData.avatar_url = photoUrl;
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', userId);

      if (profileError) {
        console.error("Error updating profile:", profileError);
        // Don't throw - link was created successfully
      }

      toast.success(`✅ Link criado com sucesso! Seu perfil está pronto para receber clientes.`);
      onSuccess();
    } catch (error: any) {
      console.error("Error creating link:", error);
      toast.error(error.message || "Erro ao criar seu link profissional");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-2xl w-full mx-auto bg-card border-border shadow-lg">
      <CardHeader>
        <CardTitle className="text-foreground">🏡 Crie seu Link Profissional</CardTitle>
        <CardDescription>
          Configure seu perfil profissional ImobiZap em poucos passos
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nome Completo */}
          <div>
            <Label htmlFor="full_name" className="text-foreground">Nome Completo *</Label>
            <Input
              id="full_name"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              placeholder="João Silva Imóveis"
              required
              className="mt-1.5 bg-input border-primary/20 focus:border-primary text-foreground"
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Este nome será exibido no seu perfil público
            </p>
          </div>

          {/* Preview do Link */}
          <div className="p-3 bg-muted/30 rounded-lg border border-border">
            <p className="text-xs text-muted-foreground mb-1">📎 Seu link será:</p>
            <p className="text-sm font-medium text-foreground break-all">
              imobizap.app/{formData.slug || "seu-link"}
            </p>
            {checkingSlug && (
              <p className="text-xs text-muted-foreground mt-1">
                ⏳ Verificando disponibilidade...
              </p>
            )}
            {slugExists && formData.slug && (
              <p className="text-xs text-destructive mt-1">
                ⚠️ Este link já está em uso
              </p>
            )}
            {!slugExists && formData.slug && formData.slug.length >= 3 && !checkingSlug && (
              <p className="text-xs text-primary mt-1">
                ✅ Link disponível!
              </p>
            )}
          </div>

          {/* Foto Profissional */}
          <div>
            <Label className="text-foreground">📸 Foto Profissional (opcional)</Label>
            <div className="mt-2 flex items-center gap-4">
              {photoPreview ? (
                <div className="relative">
                  <img 
                    src={photoPreview} 
                    alt="Preview" 
                    className="w-20 h-20 rounded-full object-cover border-2 border-primary"
                  />
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-20 h-20 rounded-full bg-muted border-2 border-dashed border-primary/30 flex items-center justify-center">
                  <Upload className="w-6 h-6 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                  id="photo-upload"
                />
                <Label 
                  htmlFor="photo-upload"
                  className="cursor-pointer inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  {photoPreview ? "Trocar foto" : "Escolher foto"}
                </Label>
                <p className="text-xs text-muted-foreground mt-2">
                  Esta foto será exibida no seu perfil público e no QR Code
                </p>
              </div>
            </div>
          </div>

          <div>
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
                  <SelectItem value="+55">🇧🇷 +55</SelectItem>
                  <SelectItem value="+1">🇺🇸 +1</SelectItem>
                  <SelectItem value="+351">🇵🇹 +351</SelectItem>
                  <SelectItem value="+34">🇪🇸 +34</SelectItem>
                </SelectContent>
              </Select>
              <Input
                id="whatsapp"
                value={formData.whatsapp_number}
                onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                placeholder="11999999999"
                required
                className="flex-1"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Apenas números, sem espaços ou caracteres especiais
            </p>
          </div>

          {/* Email Profissional */}
          <div>
            <Label htmlFor="email" className="text-foreground">Email Profissional (opcional)</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="atendimento@seuimovel.com.br"
              className="mt-1.5 bg-input border-primary/20 focus:border-primary text-foreground"
            />
            <p className="text-xs text-muted-foreground mt-1.5 flex items-start gap-1">
              <span>💡</span>
              <span>Se você não informar um e-mail profissional, usaremos automaticamente o e-mail da sua conta Google.</span>
            </p>
          </div>

          {/* Mensagem Padrão */}
          <div>
            <Label htmlFor="message" className="text-foreground">Mensagem Padrão de WhatsApp (opcional)</Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => {
                const value = e.target.value.slice(0, 120);
                setFormData({ ...formData, message: value });
              }}
              placeholder="Olá! Estou interessado em seus imóveis"
              rows={3}
              maxLength={120}
              className="mt-1.5 bg-input border-primary/20 focus:border-primary text-foreground resize-none"
            />
            <div className="flex justify-between items-center mt-1">
              <p className="text-xs text-muted-foreground">
                💬 Mensagem que aparecerá automaticamente quando um cliente clicar no seu link
              </p>
              <span className="text-xs text-muted-foreground">
                {formData.message.length}/120
              </span>
            </div>
          </div>

          <Button 
            type="submit" 
            disabled={loading || slugExists || checkingSlug} 
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-[var(--shadow-glow)]" 
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Criando seu link...
              </>
            ) : (
              <>
                🚀 Criar Meu Link Profissional
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

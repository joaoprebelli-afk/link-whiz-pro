import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface FirstLinkFormProps {
  userId: string;
  userEmail: string;
  onSuccess: () => void;
}

export const FirstLinkForm = ({ userId, userEmail, onSuccess }: FirstLinkFormProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    slug: "",
    country_code: "+55",
    whatsapp_number: "",
    email: userEmail,
    message: "Olá! Estou interessado em saber mais sobre seus imóveis."
  });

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
    
    if (!formData.whatsapp_number.trim()) {
      toast.error("Por favor, informe seu WhatsApp");
      return;
    }

    setLoading(true);

    try {
      // Normalize WhatsApp number
      const fullNumber = `${formData.country_code}${formData.whatsapp_number.replace(/\D/g, '')}`;
      
      console.log("🔄 Payload enviado:", {
        slug: formData.slug,
        fullNumber,
        message: formData.message,
        email: formData.email,
        user_id: userId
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

      console.log("📡 Erro Supabase:", linkError);

      if (linkError) {
        throw new Error(linkError.message || "Erro ao criar link");
      }

      // Update profile with the name from form (overriding OAuth name)
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name.trim(),
          email: formData.email,
          whatsapp_number: fullNumber
        })
        .eq('id', userId);

      if (profileError) {
        console.error("Error updating profile:", profileError);
        // Don't throw - link was created successfully
      }

      toast.success(`✅ Link criado! Nome salvo: ${formData.full_name}`);
      onSuccess();
    } catch (error: any) {
      console.error("Error creating link:", error);
      toast.error(error.message || "Erro ao criar seu link profissional");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-2xl w-full mx-auto">
      <CardHeader>
        <CardTitle>🏡 Crie seu Link Profissional</CardTitle>
        <CardDescription>
          Configure seu perfil profissional ImobiZap em poucos passos
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="full_name">Nome Completo *</Label>
            <Input
              id="full_name"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              placeholder="João Marcos Corretor"
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              Este nome será exibido no seu perfil público
            </p>
          </div>

          <div>
            <Label htmlFor="slug">Seu Link Personalizado *</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">imobizap.app/</span>
              <Input
                id="slug"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                placeholder="joao-corretor"
                required
                className="flex-1"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Use apenas letras, números e hífen
            </p>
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

          <div>
            <Label htmlFor="email">Email Profissional</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="contato@exemplo.com"
            />
          </div>

          <div>
            <Label htmlFor="message">Mensagem Padrão</Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Mensagem que aparecerá pré-preenchida quando clicarem no WhatsApp"
              rows={3}
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full" size="lg">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Criando seu link...
              </>
            ) : (
              "Criar Meu Link Profissional"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

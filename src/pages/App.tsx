import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, Download, Loader2, Pencil, Check, X, Upload, User as UserIcon, Share2, ChevronDown, ChevronUp, Eye, Edit } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { QRCodeCanvas } from "qrcode.react";
import { BioEditor } from "@/components/app/BioEditor";
import { ImoveisManager } from "@/components/app/ImoveisManager";
import { OnboardingChecklist } from "@/components/app/OnboardingChecklist";
import { LeadsManagerTab } from "@/components/app/LeadsManagerTab";
import { MetricsTab } from "@/components/app/MetricsTab";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import BetaFeedbackButton from "@/components/app/BetaFeedbackButton";

const linkSchema = z.object({
  slug: z.string()
    .min(1, "O slug não pode estar vazio")
    .min(3, "Mínimo 3 caracteres")
    .max(30, "Máximo 30 caracteres")
    .regex(/^[a-z0-9._-]+$/, "Use apenas letras minúsculas, números, pontos, underscores e hífens"),
  whatsapp: z.string()
    .min(1, "O telefone não pode estar vazio")
    .regex(/^\+\d{10,15}$/, "Formato inválido. Deve começar com + seguido de 10 a 15 dígitos"),
  message: z.string().optional(),
  email_profissional: z.string().email("E-mail inválido").optional().or(z.literal(""))
});

interface Link {
  id: string;
  slug: string;
  whatsapp_number: string;
  message: string | null;
  is_primary: boolean;
  click_count: number;
}

interface Analytics {
  whatsapp_clicks: number;
}

const AppPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [primaryLink, setPrimaryLink] = useState<Link | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditingMessage, setIsEditingMessage] = useState(false);
  const [editedMessage, setEditedMessage] = useState("");
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [aliases, setAliases] = useState<string[]>([]);
  const [whatsappClicks, setWhatsappClicks] = useState<number>(0);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState<string>("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  
  // Onboarding checklist states
  const [hasBioCompleted, setHasBioCompleted] = useState(false);
  const [hasImoveis, setHasImoveis] = useState(false);
  const [hasTestedWebhook, setHasTestedWebhook] = useState(false);
  const [primarySlug, setPrimarySlug] = useState<string | null>(null);
  
  // Bio collapsed state
  const [isBioCollapsed, setIsBioCollapsed] = useState(false);

  // Preview mode detection
  const isPreviewMode = window.location.hostname.includes('lovable.app') || import.meta.env.DEV;
  const viewMode = searchParams.get('view'); // 'new_user' or 'dashboard'

  useEffect(() => {
    // Verifica autenticação
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      // Em preview mode, não redireciona para login
      if (!session && !isPreviewMode) {
        navigate("/login");
        return;
      }

      // Em preview mode com view parameter, cria dados mock
      if (isPreviewMode && viewMode) {
        const mockUser = {
          id: 'preview-user-id',
          email: 'preview@imobizap.app',
          user_metadata: {
            full_name: 'Usuário Preview'
          }
        } as any;

        setUser(mockUser);

        if (viewMode === 'dashboard') {
          // Mock de link primário para preview do dashboard
          const mockLink: Link = {
            id: 'preview-link-id',
            slug: 'meu-link-exemplo',
            whatsapp_number: '+5511999999999',
            message: 'Olá! Vi seu anúncio e gostaria de saber mais informações.',
            is_primary: true,
            click_count: 42
          };
          setPrimaryLink(mockLink);
          setPrimarySlug(mockLink.slug);
        } else {
          // view=new_user ou default: não tem link primário
          setPrimaryLink(null);
          setPrimarySlug(null);
        }
        
        setLoading(false);
        return;
      }

      // Fluxo normal de autenticação
      if (session) {
        setUser(session.user);

        // Busca o plano do usuário, avatar e dados de bio
        const { data: profile } = await supabase
          .from('profiles')
          .select('plan, avatar_url, creci, cidade, bio_text, areas_atuacao, segmentos, redes, full_name')
          .eq('id', session.user.id)
          .maybeSingle();
        
        setUserPlan(profile?.plan || null);
        setAvatarUrl(profile?.avatar_url || null);
        setFullName(profile?.full_name || session.user.email || "");

        // Check if bio is completed (at least one field filled)
        const bioCompleted = !!(
          profile?.creci || 
          profile?.cidade || 
          profile?.bio_text || 
          (profile?.areas_atuacao && profile.areas_atuacao.length > 0) ||
          (profile?.segmentos && profile.segmentos.length > 0) ||
          (profile?.redes && Object.values(profile.redes).some(v => v))
        );
        setHasBioCompleted(bioCompleted);

        // Check if user has imoveis
        const { data: imoveisData, count: imoveisCount } = await supabase
          .from('imoveis')
          .select('id', { count: 'exact', head: true })
          .eq('corretor_id', session.user.id);
        
        setHasImoveis((imoveisCount || 0) > 0);

        // Check if user has tested webhook (has at least one lead)
        const { data: leadsData, count: leadsCount } = await supabase
          .from('leads')
          .select('id', { count: 'exact', head: true })
          .eq('corretor_id', session.user.id);
        
        setHasTestedWebhook((leadsCount || 0) > 0);

        // Busca link primário
        const { data: links } = await supabase
          .from('links')
          .select('*')
          .eq('user_id', session.user.id)
          .eq('is_primary', true)
          .maybeSingle();

        setPrimaryLink(links);
        setPrimarySlug(links?.slug || null);

        // Busca métricas de WhatsApp da tabela analytics
        if (links) {
          const { data: analyticsData } = await supabase
            .from('analytics')
            .select('whatsapp_clicks')
            .eq('link_id', links.id)
            .maybeSingle();
          
          setWhatsappClicks(analyticsData?.whatsapp_clicks || 0);
        }
      }
      
      setLoading(false);
    };

    checkAuth();

    // Listener para mudanças de autenticação (desabilitado em preview mode)
    if (!isPreviewMode) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session) {
          navigate("/login");
        } else {
          setUser(session.user);
        }
      });

      return () => subscription.unsubscribe();
    }
  }, [navigate, isPreviewMode, viewMode]);

  // Realtime subscription for click updates
  useEffect(() => {
    if (!primaryLink) return;

    const channel = supabase
      .channel('link-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'links',
          filter: `id=eq.${primaryLink.id}`
        },
        (payload) => {
          const updatedLink = payload.new as Link;
          setPrimaryLink(updatedLink);
          setPrimarySlug(updatedLink.slug);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [primaryLink?.id]);

  const [formData, setFormData] = useState({
    slug: "",
    whatsapp: "",
    message: "",
    email_profissional: ""
  });

  const [errors, setErrors] = useState<{
    slug?: string;
    whatsapp?: string;
    message?: string;
    email_profissional?: string;
  }>({});

  const [submitting, setSubmitting] = useState(false);
  const [countryCode, setCountryCode] = useState("+55");
  const [normalizedSlug, setNormalizedSlug] = useState("");
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);

  // Função para normalizar o slug
  const normalizeSlug = (text: string): string => {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Remove acentos
      .replace(/[^a-z0-9._\s-]/g, "") // Permite letras minúsculas, números, pontos, underscores, hífens e espaços
      .replace(/\s+/g, "-") // Substitui espaços por hífens
      .replace(/-+/g, "-") // Remove hífens duplicados
      .replace(/^-|-$/g, ""); // Remove hífens do início/fim
  };

  // Valida número de WhatsApp baseado no país
  const validatePhone = (phone: string, country: string): boolean => {
    const digitsOnly = phone.replace(/\D/g, "");
    if (country === "+55") {
      // Brasil: 10-11 dígitos (DDD + número)
      return digitsOnly.length >= 10 && digitsOnly.length <= 11;
    } else if (country === "+1") {
      // EUA: 10 dígitos
      return digitsOnly.length === 10;
    }
    return digitsOnly.length >= 10;
  };

  // Atualiza o slug normalizado quando o usuário digita
  useEffect(() => {
    if (formData.slug) {
      const normalized = normalizeSlug(formData.slug);
      setNormalizedSlug(normalized);
      
      // Verifica se o slug está disponível (debounce)
      const timer = setTimeout(async () => {
        if (normalized.length >= 3) {
          const { data } = await supabase
            .from("links")
            .select("slug")
            .eq("slug", normalized)
            .maybeSingle();
          
          setSlugAvailable(data === null);
        } else {
          setSlugAvailable(null);
        }
      }, 500);
      
      return () => clearTimeout(timer);
    } else {
      setNormalizedSlug("");
      setSlugAvailable(null);
    }
  }, [formData.slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Força scroll para o topo (fix mobile)
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Proteção contra múltiplos cliques
    if (submitting) {
      return;
    }

    // Validação: user.id deve existir
    if (!user?.id) {
      toast.error("Aguarde alguns segundos até a conta ser carregada...");
      return;
    }

    // Validações amigáveis
    if (!formData.slug.trim()) {
      toast.error("📝 Digite o nome do seu link");
      setErrors({ slug: "Por favor, digite o nome do seu link" });
      return;
    }

    if (!formData.whatsapp.trim()) {
      toast.error("📱 Digite seu número de WhatsApp");
      setErrors({ whatsapp: "Por favor, digite seu número de WhatsApp" });
      return;
    }

    if (normalizedSlug.length < 3) {
      toast.error("📏 Link muito curto — use pelo menos 3 caracteres (ex: joao-silva)");
      setErrors({ slug: "Use pelo menos 3 caracteres no seu link" });
      return;
    }

    if (slugAvailable === false) {
      toast.error("⚠️ Este link já está em uso. Tente outro nome, como seu sobrenome ou cidade.");
      return;
    }

    if (!validatePhone(formData.whatsapp, countryCode)) {
      const example = countryCode === "+55" ? "11999999999" : "4159999999";
      toast.error(`📱 Verifique seu número — digite apenas números com DDD. Exemplo: ${example}`);
      setErrors({ whatsapp: `Digite apenas números com DDD. Exemplo: ${example}` });
      return;
    }

    setSubmitting(true);

    try {
      // Prepara o número com código do país
      const fullPhone = `${countryCode}${formData.whatsapp.replace(/\D/g, "")}`;

      // Cria link primário direto no banco
      const { data: newLink, error: insertError } = await supabase
        .from('links')
        .insert({
          slug: normalizedSlug,
          whatsapp_number: fullPhone,
          message: formData.message || null,
          email_profissional: formData.email_profissional || null,
          user_id: user.id,
          type: 'primary',
          is_primary: true
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Cria registro de analytics automaticamente
      await supabase.from('analytics').insert({
        link_id: newLink.id,
        total_page_views: 0,
        whatsapp_clicks: 0,
        vcard_downloads: 0
      });

      const createdLink = `imobizap.app/${normalizedSlug}`;
      
      setPrimaryLink(newLink);
      setPrimarySlug(newLink.slug);
      
      toast.success(
        <div className="flex flex-col gap-1">
          <p className="font-semibold">🎉 Link criado com sucesso!</p>
          <a 
            href={`https://${createdLink}`} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-sm underline"
          >
            {createdLink}
          </a>
        </div>,
        { duration: 5000 }
      );
    } catch (error: any) {
      console.error("Erro ao criar link:", error);
      
      if (error.code === '23505') {
        toast.error("⚠️ Este link já está em uso. Tente outro nome.");
        setErrors({ slug: "Este link já está em uso" });
      } else {
        toast.error("❌ Erro ao criar link. Por favor, tente novamente em instantes.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyLink = () => {
    if (primaryLink) {
      navigator.clipboard.writeText(`https://imobizap.app/${primaryLink.slug}`);
      toast.success("✅ Link copiado!");
    }
  };

  const handleShareLink = async () => {
    if (!primaryLink) return;
    
    const shareData = {
      title: 'Meu Link ImobiZap',
      text: 'Confira meu perfil profissional no ImobiZap',
      url: `https://imobizap.app/${primaryLink.slug}`
    };

    // Check if Web Share API is supported
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        toast.success("✅ Link compartilhado com sucesso!");
      } catch (error: any) {
        // User cancelled or error occurred
        if (error.name !== 'AbortError') {
          // Fallback to copy
          handleCopyLink();
        }
      }
    } else {
      // Fallback to copy on desktop
      handleCopyLink();
    }
  };

  const qrRef = useRef<HTMLDivElement>(null);

  const handleDownloadQR = () => {
    if (!primaryLink || !qrRef.current) return;
    
    const canvas = qrRef.current.querySelector('canvas');
    if (!canvas) return;

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `qrcode-${primaryLink.slug}.png`;
    link.href = url;
    link.click();
    
    toast.success("QR Code baixado!");
  };

  const fetchAliasesFromDB = async () => {
    if (!user || !primaryLink) return;
    
    const { data: aliasData } = await supabase
      .from('links')
      .select('alias')
      .eq('user_id', user.id)
      .eq('type', 'alias');
    
    if (aliasData) {
      setAliases(aliasData.map(a => a.alias).filter(Boolean));
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      navigate("/login");
      toast.success("Logout realizado com sucesso!");
    } catch (error) {
      toast.error("Erro ao fazer logout");
    }
  };

  const handleEditMessage = () => {
    setEditedMessage(primaryLink?.message || "");
    setIsEditingMessage(true);
  };

  const handleCancelEdit = () => {
    setIsEditingMessage(false);
    setEditedMessage("");
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione uma imagem válida');
      return;
    }

    // Validar tamanho (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB');
      return;
    }

    // Criar preview local antes do upload
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    setUploadingAvatar(true);

    try {
      // Upload para storage/avatars/{user_id}/{filename}
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Obter URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      // Atualizar profiles.avatar_url
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      setAvatarUrl(publicUrl);
      setAvatarPreview(null); // Limpa preview local
      toast.success('✅ Foto profissional atualizada com sucesso!');
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      toast.error('Erro ao enviar a foto. Tente novamente.');
      setAvatarPreview(null); // Limpa preview em caso de erro
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveMessage = async () => {
    if (!primaryLink) return;

    try {
      const { error } = await supabase
        .from('links')
        .update({ message: editedMessage || null })
        .eq('id', primaryLink.id);

      if (error) throw error;

      setPrimaryLink({ ...primaryLink, message: editedMessage || null });
      setIsEditingMessage(false);
      toast.success("Mensagem atualizada com sucesso!");
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar mensagem");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!primaryLink) {
    return (
      <div className="min-h-screen bg-background">
        <Header 
          isLoggedIn={true} 
          userName={user?.user_metadata?.full_name || user?.email || "Usuário"}
          userPhoto={user?.user_metadata?.avatar_url}
          onLogout={handleLogout}
        />

        {/* Banner Beta - Starter temporariamente liberado */}
        <div className="bg-green-50 dark:bg-green-950/20 border-b border-green-200 dark:border-green-800 py-3 mt-16">
          <div className="container mx-auto px-4">
            <p className="text-xs sm:text-sm text-center text-green-800 dark:text-green-200">
              💡 Você está testando o ImobiZap Corretor Autônomo gratuitamente por tempo limitado.
            </p>
          </div>
        </div>
        
        <div className="max-w-6xl mx-auto px-4 md:px-6 pt-24 pb-12">
          {/* Seção do Plano */}
          <Card className="mb-6 bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20 shadow-sm rounded-xl">
            <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4">
              <div>
                <p className="text-sm text-muted-foreground">Plano atual</p>
                <p className="text-xl font-bold capitalize">
                  {userPlan || "Gratuito"}
                </p>
              </div>
              <Button asChild variant="default">
                <a href="/planos">Atualizar plano</a>
              </Button>
            </CardContent>
          </Card>
          
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-3">Crie seu Link Profissional</h1>
              <p className="text-base text-slate-600 dark:text-slate-400">
                Configure seu perfil profissional em menos de 1 minuto
              </p>
            </div>

            <Card className="shadow-md rounded-xl">
              <CardHeader>
                <CardTitle>Configuração do Link</CardTitle>
                <CardDescription>
                  Este será seu link principal, sempre gratuito
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <Label htmlFor="slug">Nome do seu link profissional *</Label>
                    <div className="flex mt-2">
                      <span className="inline-flex items-center px-4 bg-muted border border-r-0 border-input rounded-l-lg text-muted-foreground text-sm">
                        imobizap.app/
                      </span>
                      <Input
                        id="slug"
                        placeholder="Exemplo: joao-silva , joao.corretor"
                        value={formData.slug}
                        onChange={(e) => setFormData({...formData, slug: e.target.value})}
                        className={`rounded-l-none ${slugAvailable === false ? "border-red-500" : slugAvailable === true ? "border-green-500" : ""}`}
                      />
                    </div>
                    {normalizedSlug && (
                      <div className="mt-2 p-2 rounded-lg bg-muted/50">
                        <p className={`text-sm font-medium ${slugAvailable === false ? "text-red-600" : "text-blue-600"}`}>
                          {slugAvailable === false ? "⚠️" : "✓"} Seu link será: <span className="font-bold">imobizap.app/{normalizedSlug}</span>
                        </p>
                        {slugAvailable === false && (
                          <p className="text-red-600 text-xs mt-1">
                            Este link já está em uso, tente outro nome.
                          </p>
                        )}
                      </div>
                    )}
                    {errors.slug && (
                      <p className="text-xs text-destructive mt-2">{errors.slug}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      💡 Use letras minúsculas, números, pontos, underscores e hífens (ex: joao.prebelli ou joao_corretor)
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="whatsapp">Número do WhatsApp *</Label>
                    <div className="flex gap-2 mt-2">
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="w-32 px-3 py-2 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="+55">🇧🇷 +55 Brasil</option>
                        <option value="+1">🇺🇸 +1 EUA</option>
                      </select>
                      <Input
                        id="whatsapp"
                        type="tel"
                        placeholder={countryCode === "+55" ? "11999999999" : "4159999999"}
                        value={formData.whatsapp}
                        onChange={(e) => setFormData({...formData, whatsapp: e.target.value.replace(/\D/g, "")})}
                        className="flex-1"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      📱 Digite apenas números com DDD. Exemplo: {countryCode === "+55" ? "11999999999 (Brasil)" : "4159999999 (EUA)"}
                    </p>
                    {formData.whatsapp && !validatePhone(formData.whatsapp, countryCode) && (
                      <p className="text-xs text-red-600 mt-1">
                        ⚠️ Verifique seu número — não inclua espaços ou símbolos
                      </p>
                    )}
                    {errors.whatsapp && (
                      <p className="text-xs text-destructive mt-1">{errors.whatsapp}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="message">
                      Mensagem padrão do WhatsApp (opcional)
                    </Label>
                    <Textarea
                      id="message"
                      placeholder="Olá! Gostaria de mais informações..."
                      value={formData.message}
                      onChange={(e) => setFormData({...formData, message: e.target.value})}
                      className="mt-2"
                      rows={3}
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      💬 Esta mensagem aparecerá automaticamente quando alguém clicar no seu link
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="email_profissional">
                      E-mail profissional (opcional)
                      <span className="text-xs text-muted-foreground ml-2">
                        💡 Se deixar em branco, usaremos o e-mail do Google automaticamente
                      </span>
                    </Label>
                    <Input
                      id="email_profissional"
                      type="email"
                      placeholder="ex: atendimento@seuimovel.com.br"
                      value={formData.email_profissional}
                      onChange={(e) => setFormData({...formData, email_profissional: e.target.value})}
                      className="mt-2"
                    />
                    {errors.email_profissional && (
                      <p className="text-xs text-destructive mt-2">{errors.email_profissional}</p>
                    )}
                  </div>

                  {/* Campo de Upload de Foto */}
                  <div>
                    <Label htmlFor="avatar">
                      Foto profissional (opcional)
                    </Label>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="relative">
                        <Avatar className="h-20 w-20 ring-2 ring-border">
                          {avatarPreview || avatarUrl ? (
                            <AvatarImage 
                              src={avatarPreview || avatarUrl || ''} 
                              alt="Foto profissional"
                              className="object-cover"
                            />
                          ) : (
                            <AvatarFallback className="bg-muted">
                              <UserIcon className="h-10 w-10 text-muted-foreground" />
                            </AvatarFallback>
                          )}
                        </Avatar>
                        {uploadingAvatar && (
                          <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-full">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                          id="avatar-upload"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingAvatar}
                          className="w-full sm:w-auto"
                        >
                          {uploadingAvatar ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Enviando...
                            </>
                          ) : (
                            <>
                              <Upload className="mr-2 h-4 w-4" />
                              {avatarUrl || avatarPreview ? 'Trocar foto' : 'Escolher foto'}
                            </>
                          )}
                        </Button>
                        <p className="text-xs text-muted-foreground mt-2">
                          {avatarPreview && !uploadingAvatar ? (
                            <span className="text-green-600 dark:text-green-400">✓ Preview da foto — clique em "Criar meu link" para salvar</span>
                          ) : avatarUrl ? (
                            '✅ Foto enviada com sucesso!'
                          ) : (
                            'Sua foto aparecerá no seu cartão de contato e perfil público.'
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    variant="hero" 
                    size="lg" 
                    className="w-full transition-all"
                    disabled={submitting || uploadingAvatar || slugAvailable === false || (formData.whatsapp && !validatePhone(formData.whatsapp, countryCode))}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ✨ Criando seu link...
                      </>
                    ) : (
                      <>
                        🚀 Criar meu link profissional
                      </>
                    )}
                  </Button>
                  
                  {primaryLink && (
                    <div className="mt-4 p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                      <p className="text-sm text-green-800 dark:text-green-200 font-medium mb-2">
                        ✅ Link criado com sucesso!
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`/r/${primaryLink.slug}`, '_blank')}
                        className="w-full"
                      >
                        Testar meu link
                      </Button>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Estado quando já possui link primário
  return (
    <div className="min-h-screen bg-background">
      <Header 
        isLoggedIn={true} 
        userName={user?.user_metadata?.full_name || user?.email || "Usuário"}
        userPhoto={user?.user_metadata?.avatar_url}
        onLogout={handleLogout}
      />
      
      {/* Compact Header with Plan */}
      <div className="sticky top-16 z-40 bg-background border-b shadow-sm">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="text-xs">
                Plano atual: {userPlan === 'gratuito' || !userPlan ? 'Gratuito' : userPlan}
              </Badge>
              <Badge variant="outline" className="text-xs bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800">
                🎉 Fundador Beta
              </Badge>
            </div>
            <Button variant="ghost" size="sm" disabled className="text-xs">
              Fazer upgrade
            </Button>
          </div>
        </div>
      </div>
        
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 space-y-6 pt-8">
        {/* Onboarding Checklist */}
        <OnboardingChecklist
          hasBioCompleted={hasBioCompleted}
          hasImoveis={hasImoveis}
          hasTestedWebhook={hasTestedWebhook}
          primarySlug={primarySlug}
        />

        {/* Seus Links Section */}
        <Card className="shadow-sm rounded-xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold">Seus Links</CardTitle>
            <CardDescription className="text-sm">Compartilhe seu perfil profissional</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex-1 bg-muted/30 p-3 rounded-lg font-mono text-sm break-all">
                imobizap.app/{primaryLink.slug}
              </div>
              <Button variant="default" size="sm" onClick={handleShareLink}>
                <Share2 className="w-4 h-4 mr-2" />
                Compartilhar
              </Button>
            </div>

            <div className="flex items-center gap-4">
              <div ref={qrRef} className="bg-background p-2 rounded-lg border">
                <QRCodeCanvas 
                  value={`https://imobizap.app/${primaryLink.slug}`}
                  size={80}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <div className="flex-1">
                <Button variant="outline" size="sm" onClick={handleDownloadQR} className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Baixar QR
                </Button>
                <p className="text-xs text-muted-foreground mt-2">
                  {whatsappClicks} {whatsappClicks === 1 ? 'clique' : 'cliques'} no WhatsApp
                </p>
              </div>
            </div>

            <div className="text-xs text-muted-foreground px-3 py-2 bg-muted/20 rounded-lg">
              📱 Leads automáticos via ZAPI: Em breve nos planos pagos
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Leads | Métricas | Imóveis */}
        <Tabs defaultValue="leads" className="mb-6">
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="leads">Leads</TabsTrigger>
            <TabsTrigger value="metrics">Métricas</TabsTrigger>
            <TabsTrigger value="imoveis" id="imoveis-tab">Imóveis</TabsTrigger>
          </TabsList>

          <TabsContent value="leads" className="mt-0">
            {user && <LeadsManagerTab userId={user.id} />}
          </TabsContent>

          <TabsContent value="metrics" className="mt-0">
            {user && <MetricsTab userId={user.id} linkId={primaryLink.id} />}
          </TabsContent>

          <TabsContent value="imoveis" className="mt-0">
            {user && <ImoveisManager userId={user.id} userPlan={userPlan || 'gratuito'} />}
          </TabsContent>
        </Tabs>

        {/* Bio Section */}
        <div id="bio-section" className="mb-6">
          {user && (
            <Card>
              {hasBioCompleted && isBioCollapsed ? (
                // Collapsed Success State
                <CardContent className="py-6">
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                      <Check className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold mb-1">🎉 Parabéns! Você concluiu sua bio profissional.</h3>
                      <p className="text-sm text-muted-foreground">Seu perfil está completo e atrativo para seus clientes.</p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setIsBioCollapsed(false)}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Editar Bio
                      </Button>
                      <Button 
                        variant="default" 
                        size="sm"
                        onClick={() => window.open(`/${primaryLink.slug}`, '_blank')}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        Ver meu perfil público
                      </Button>
                    </div>
                  </div>
                </CardContent>
              ) : (
                // Expanded Edit State
                <>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Minha Bio</CardTitle>
                        <CardDescription>Configure sua bio profissional completa</CardDescription>
                      </div>
                      {hasBioCompleted && (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setIsBioCollapsed(true)}
                        >
                          <ChevronUp className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-4">
                      <Label htmlFor="avatar-config">Foto profissional</Label>
                      <div className="flex items-center gap-4 mt-3">
                        <div className="relative">
                          <Avatar className="h-20 w-20 ring-2 ring-border">
                            {avatarPreview || avatarUrl ? (
                              <AvatarImage 
                                src={avatarPreview || avatarUrl || ''} 
                                alt="Foto profissional"
                                className="object-cover"
                              />
                            ) : (
                              <AvatarFallback className="bg-muted">
                                <UserIcon className="h-10 w-10 text-muted-foreground" />
                              </AvatarFallback>
                            )}
                          </Avatar>
                          {uploadingAvatar && (
                            <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-full">
                              <Loader2 className="h-6 w-6 animate-spin text-primary" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarUpload}
                            className="hidden"
                            id="avatar-config"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadingAvatar}
                            className="w-full"
                          >
                            {uploadingAvatar ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Enviando...
                              </>
                            ) : (
                              <>
                                <Upload className="mr-2 h-4 w-4" />
                                {avatarUrl || avatarPreview ? 'Trocar foto' : 'Adicionar foto'}
                              </>
                            )}
                          </Button>
                          <p className="text-xs text-muted-foreground mt-2">
                            {avatarPreview && !uploadingAvatar ? (
                             <span className="text-green-600 dark:text-green-400">✓ Preparando upload...</span>
                            ) : avatarUrl ? (
                              '✅ Foto profissional atualizada com sucesso!'
                            ) : (
                              'Máximo 5MB. Formatos: JPG, PNG, WEBP'
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                    <BioEditor userId={user.id} userPlan={userPlan || 'free'} />
                  </CardContent>
                </>
              )}
            </Card>
          )}
        </div>

        {/* Feedback Button - Footer */}
        {user && (
          <div className="mt-8 flex justify-center">
            <BetaFeedbackButton
              userId={user.id}
              userName={fullName}
              userEmail={user.email || ""}
              userPlan={userPlan || "gratuito"}
            />
          </div>
        )}
      </main>
    </div>
  );
};

export default AppPage;

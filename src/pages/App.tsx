import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Copy, Download, Plus, Loader2, Pencil, Check, X, BarChart3, Upload, User as UserIcon } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { QRCodeCanvas } from "qrcode.react";
import { AliasManager } from "@/components/app/AliasManager";
import { VanityManager } from "@/components/app/VanityManager";
import { BioEditor } from "@/components/app/BioEditor";
import { LeadsManager } from "@/components/app/LeadsManager";
import { WebhookTester } from "@/components/app/WebhookTester";
import { ImoveisManager } from "@/components/app/ImoveisManager";
import { OnboardingChecklist } from "@/components/app/OnboardingChecklist";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { BetaFounderBanner } from "@/components/app/BetaFounderBanner";
import { PaidFeaturesCard } from "@/components/app/PaidFeaturesCard";
import { ProPlanCard } from "@/components/app/ProPlanCard";
import BetaFeedbackButton from "@/components/app/BetaFeedbackButton";

const linkSchema = z.object({
  slug: z.string()
    .min(1, "O slug não pode estar vazio")
    .min(3, "Mínimo 3 caracteres")
    .max(50, "Máximo 50 caracteres")
    .regex(/^[a-z0-9-]+$/, "Use apenas letras minúsculas, números e hífens"),
  whatsapp: z.string()
    .min(1, "O telefone não pode estar vazio")
    .regex(/^\+\d{10,15}$/, "Formato inválido. Deve começar com + seguido de 10 a 15 dígitos"),
  message: z.string().optional(),
  email_profissional: z.string().email("E-mail inválido").optional().or(z.literal(""))
});

interface Link {
  id: string;
  slug: string;
  phone_number: string;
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
  
  // Onboarding checklist states
  const [hasBioCompleted, setHasBioCompleted] = useState(false);
  const [hasImoveis, setHasImoveis] = useState(false);
  const [hasTestedWebhook, setHasTestedWebhook] = useState(false);
  const [primarySlug, setPrimarySlug] = useState<string | null>(null);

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
            phone_number: '+5511999999999',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Força scroll para o topo (fix mobile)
    window.scrollTo(0, 0);

    // Proteção contra múltiplos cliques
    if (submitting) {
      console.log("⚠️ Já está criando o link...");
      return;
    }

    // Validação: user.id deve existir
    if (!user?.id) {
      toast.error("Aguarde alguns segundos até a conta ser carregada...");
      console.log("❌ User ID não disponível:", user);
      return;
    }

    // Validação: slug não pode estar vazio
    if (!formData.slug.trim()) {
      toast.error("Escolha um nome para seu link profissional.");
      setErrors({ ...errors, slug: "O slug não pode estar vazio" });
      return;
    }

    // Debug log
    console.log("✅ Criando link com dados:", { 
      userId: user.id, 
      slug: formData.slug,
      whatsapp: formData.whatsapp,
      email: formData.email_profissional 
    });

    // Validação client-side com Zod
    try {
      linkSchema.parse(formData);
      setErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: any = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0]] = err.message;
          }
        });
        setErrors(fieldErrors);
        console.log("❌ Erros de validação:", fieldErrors);
        return;
      }
    }

    setSubmitting(true);

    try {
      // Call Edge Function instead of direct insert
      const { data, error } = await supabase.functions.invoke('create-primary-link', {
        body: {
          slug: formData.slug,
          phone_number: formData.whatsapp,
          message: formData.message || null,
          email_profissional: formData.email_profissional || null
        }
      });

      if (error) {
        throw new Error(error.message || "Erro ao criar link");
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setPrimaryLink(data.data);
      setPrimarySlug(data.data.slug);
      toast.success("✅ Seu link foi criado com sucesso!");
      console.log("✅ Link criado:", data.data);
    } catch (error: any) {
      console.error("❌ Erro ao criar link:", error);
      toast.error(error.message || "Erro ao criar link. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyLink = () => {
    if (primaryLink) {
      navigator.clipboard.writeText(`https://imobizap.app/${primaryLink.slug}`);
      toast.success("Link copiado!");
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
      toast.success('Foto profissional atualizada com sucesso!');
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      toast.error('Erro ao enviar a foto. Tente novamente.');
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
              💡 Você está testando o ImobiZap Starter gratuitamente por tempo limitado.
            </p>
          </div>
        </div>
        
        <div className="container mx-auto px-4 pt-8 pb-12">
          {/* Seção do Plano */}
          <Card className="mb-6 bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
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
          
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl md:text-4xl font-bold mb-3">Crie seu Link Grátis</h1>
              <p className="text-sm md:text-base text-muted-foreground">
                Configure seu primeiro link em menos de 1 minuto
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Configuração do Link</CardTitle>
                <CardDescription>
                  Este será seu link principal, sempre gratuito
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <Label htmlFor="slug">Seu Link Personalizado</Label>
                    <div className="flex mt-2">
                      <span className="inline-flex items-center px-4 bg-muted border border-r-0 border-input rounded-l-lg text-muted-foreground">
                        imobizap.app/
                      </span>
                      <Input
                        id="slug"
                        placeholder="seu-nome"
                        value={formData.slug}
                        onChange={(e) => setFormData({...formData, slug: e.target.value})}
                        className="rounded-l-none"
                      />
                    </div>
                    {errors.slug ? (
                      <p className="text-xs text-destructive mt-2">{errors.slug}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground mt-2">
                        Use apenas letras minúsculas, números e hífens
                      </p>
                    )}
                    <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                      <p className="text-xs text-amber-800 dark:text-amber-200">
                        ⚠️ <strong>Atenção:</strong> O nome do seu link principal (/seu-nome) é permanente. Escolha com cuidado! A opção de criar novos links para campanhas estará disponível em breve nos nossos planos pagos.
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="whatsapp">Número do WhatsApp</Label>
                    <Input
                      id="whatsapp"
                      type="tel"
                      placeholder="+55 (11) 99999-9999"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({...formData, whatsapp: e.target.value})}
                      className="mt-2"
                    />
                    {errors.whatsapp ? (
                      <p className="text-xs text-destructive mt-2">{errors.whatsapp}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground mt-2">
                        Importante: Inclua o código do país (ex: +55 para Brasil, +1 para EUA).
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="message">
                      Mensagem que o cliente verá no WhatsApp (opcional) 💬
                    </Label>
                    <Textarea
                      id="message"
                      placeholder="Exemplo: Olá! Tenho interesse neste imóvel. Pode me enviar mais informações?"
                      value={formData.message}
                      onChange={(e) => setFormData({...formData, message: e.target.value})}
                      className="mt-2"
                      rows={4}
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      💡 Essa mensagem aparece automaticamente no WhatsApp do cliente, pronta para ele enviar pra você.
                      Não é uma mensagem que você envia — é o texto que o cliente vê quando abre o chat.
                    </p>
                    {formData.message && (
                      <div className="mt-2 p-3 bg-muted/50 rounded-lg border border-border">
                        <p className="text-xs font-medium text-muted-foreground mb-1">🟢 Preview:</p>
                        <p className="text-sm italic">Cliente: "{formData.message}"</p>
                      </div>
                    )}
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
                      <Avatar className="h-20 w-20">
                        {avatarUrl ? (
                          <AvatarImage src={avatarUrl} alt="Foto profissional" />
                        ) : (
                          <AvatarFallback className="bg-muted">
                            <UserIcon className="h-10 w-10 text-muted-foreground" />
                          </AvatarFallback>
                        )}
                      </Avatar>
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
                              Escolher foto
                            </>
                          )}
                        </Button>
                        <p className="text-xs text-muted-foreground mt-2">
                          Sua foto aparecerá no seu cartão de contato e nas métricas.
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    variant="hero" 
                    size="lg" 
                    className="w-full"
                    disabled={submitting || uploadingAvatar}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Criando seu link...
                      </>
                    ) : (
                      "Criar Meu Link Grátis"
                    )}
                  </Button>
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
        {/* Banner Beta - Starter temporariamente liberado */}
        <div className="bg-green-50 dark:bg-green-950/20 border-b border-green-200 dark:border-green-800 py-3">
          <div className="container mx-auto px-4">
            <p className="text-xs sm:text-sm text-center text-green-800 dark:text-green-200">
              💡 Você está testando o ImobiZap Starter gratuitamente por tempo limitado.
            </p>
          </div>
        </div>
        
        <div className="container mx-auto px-4 pt-8 pb-12">
        {/* Seção do Plano */}
        <Card className="mb-6 bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm text-muted-foreground">Plano atual</p>
              <p className="text-xl font-bold capitalize">
                {userPlan || "Gratuito"}
              </p>
            </div>
            <Button disabled variant="secondary" className="opacity-50 cursor-not-allowed">
              Em breve
            </Button>
          </CardContent>
        </Card>

        {/* Onboarding Checklist */}
        <div className="mb-6">
          <OnboardingChecklist 
            hasBioCompleted={hasBioCompleted}
            hasImoveis={hasImoveis}
            hasTestedWebhook={hasTestedWebhook}
            primarySlug={primarySlug}
          />
        </div>

        {/* 1️⃣ Banner Founder Beta */}
        <BetaFounderBanner />

        {/* 2️⃣ Recursos pagos liberados */}
        <PaidFeaturesCard />

        {/* 3️⃣ Teste funcional de automação de leads */}
        {user && (
          <div className="mb-8">
            <WebhookTester userPlan={userPlan || 'free'} userId={user.id} />
          </div>
        )}

        {/* 4️⃣ Card informativo "Pro em breve" */}
        <ProPlanCard />

        {/* Botão de Feedback Beta */}
        {user && (
          <div className="mb-8 flex justify-center">
            <BetaFeedbackButton
              userId={user.id}
              userName={fullName}
              userEmail={user.email || ""}
              userPlan={userPlan || "gratuito"}
            />
          </div>
        )}

        {/* 5️⃣ Seções "Meus Links" e métricas */}
        <h1 className="text-3xl md:text-4xl font-bold mb-6 md:mb-8">Meus Links</h1>

        {/* Link Principal */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Seu Link Principal</CardTitle>
            <CardDescription>Link gratuito e permanente</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Contador de Cliques */}
            <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-4 md:p-6 rounded-lg border-2 border-primary/20">
              <div className="text-center">
                <p className="text-xs md:text-sm text-muted-foreground mb-2">Total de Cliques</p>
                <p className="text-4xl md:text-5xl font-bold text-primary mb-1">
                  {whatsappClicks}
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  {whatsappClicks === 1 ? 'Pessoa redirecionada' : 'Pessoas redirecionadas'} para seu WhatsApp
                </p>
                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => navigate('/dashboard')}
                    className="gap-2"
                  >
                    <BarChart3 className="w-4 h-4" />
                    Ver Métricas
                  </Button>
              <Button disabled variant="secondary" size="sm" className="gap-2 opacity-50 cursor-not-allowed">
                <BarChart3 className="w-4 h-4" />
                Em breve
              </Button>
              </div>
            </div>

            {/* Aviso sobre painel de leads */}
            <div className="mt-4 px-4 py-3 bg-muted/30 rounded-lg border border-border">
              <p className="text-xs text-muted-foreground text-center">
                📊 O painel de leads automáticos será ativado em breve nos planos Starter e Pro.
              </p>
            </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
              <div className="flex-1 bg-background p-3 md:p-4 rounded-lg border border-border font-mono text-primary text-sm md:text-base break-all">
                imobizap.app/{primaryLink.slug}
              </div>
              <Button variant="outline" size="icon" onClick={handleCopyLink} className="sm:shrink-0">
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            <div>
              <Label className="mb-2 block">Mensagem Inicial</Label>
              {isEditingMessage ? (
                <div className="space-y-3">
                  <Textarea
                    value={editedMessage}
                    onChange={(e) => setEditedMessage(e.target.value)}
                    placeholder="Olá! Vi seu anúncio e gostaria de saber mais..."
                    rows={4}
                  />
                  <div className="flex gap-2">
                    <Button variant="hero" size="sm" onClick={handleSaveMessage}>
                      <Check className="w-4 h-4 mr-2" />
                      Salvar
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                      <X className="w-4 h-4 mr-2" />
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="bg-background p-4 rounded-lg border border-border min-h-[100px]">
                    <p className="text-sm text-muted-foreground">
                      {primaryLink.message || "Nenhuma mensagem configurada"}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleEditMessage}>
                    <Pencil className="w-4 h-4 mr-2" />
                    Editar
                  </Button>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
              <div ref={qrRef} className="bg-background p-3 md:p-4 rounded-lg border border-border">
                <QRCodeCanvas 
                  value={`https://imobizap.app/${primaryLink.slug}`}
                  size={128}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h3 className="font-semibold mb-2 text-sm md:text-base">QR Code</h3>
                <p className="text-xs md:text-sm text-muted-foreground mb-4">
                  Use em placas, panfletos e materiais impressos
                </p>
                <Button variant="outline" onClick={handleDownloadQR} className="w-full sm:w-auto">
                  <Download className="w-4 h-4 mr-2" />
                  Baixar QR Code
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Configuração de Perfil */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Configuração de Perfil</CardTitle>
            <CardDescription>Personalize suas informações profissionais</CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <Label htmlFor="avatar-config">
                Foto profissional (opcional)
              </Label>
              <div className="flex items-center gap-4 mt-3">
                <Avatar className="h-24 w-24 border-2 border-border">
                  {avatarUrl ? (
                    <AvatarImage src={avatarUrl} alt="Foto profissional" />
                  ) : (
                    <AvatarFallback className="bg-muted">
                      <UserIcon className="h-12 w-12 text-muted-foreground" />
                    </AvatarFallback>
                  )}
                </Avatar>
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
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="w-full sm:w-auto mb-2"
                  >
                    {uploadingAvatar ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        {avatarUrl ? 'Alterar foto' : 'Adicionar foto'}
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Sua foto aparecerá no seu cartão de contato e nas métricas.
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    ✨ Disponível em todos os planos, inclusive Free.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Minha Bio */}
        {user && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Minha Bio</CardTitle>
              <CardDescription>Configure sua bio profissional completa</CardDescription>
            </CardHeader>
            <CardContent>
              <BioEditor userId={user.id} userPlan={userPlan || 'free'} />
            </CardContent>
          </Card>
        )}

        {/* 💬 Gerenciador de Leads */}
        {user && (
          <div className="mb-8">
            <LeadsManager userId={user.id} />
          </div>
        )}

        {/* 🏠 Gerenciador de Imóveis */}
        {user && (
          <div className="mb-8">
            <ImoveisManager userId={user.id} userPlan={userPlan || 'gratuito'} />
          </div>
        )}

        {/* 📊 Gerenciador de Aliases */}
        {user && primaryLink && (
          <div className="mb-8">
            <AliasManager 
              userId={user.id}
              userPlan={userPlan || 'free'}
              primarySlug={primaryLink.slug}
              onAliasesChange={fetchAliasesFromDB}
            />
          </div>
        )}

        {/* Gerenciador de Vanity Links */}
        {user && primaryLink && (
          <div className="mb-8">
            <VanityManager 
              userId={user.id}
              userPlan={userPlan || 'free'}
              primarySlug={primaryLink.slug}
              aliases={aliases}
            />
          </div>
        )}

        {/* Links de Campanha */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg md:text-xl">Links de Campanha</CardTitle>
            <CardDescription className="text-xs md:text-sm">
              Crie links específicos para diferentes campanhas e rastreie resultados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 md:py-12 px-4">
              <p className="text-sm md:text-base text-muted-foreground mb-4 md:mb-6">
                Você ainda não possui links de campanha
              </p>
              <Button disabled variant="secondary" size="lg" className="w-full sm:w-auto text-sm md:text-base opacity-50 cursor-not-allowed">
                <Plus className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                <span className="hidden sm:inline">Em breve</span>
                <span className="sm:hidden">Em breve</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AppPage;

import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LogOut, Eye, Edit, ChevronDown, ChevronUp, Star, Upload, Home, TrendingUp, Users, Award, Copy, Download, Share2, QrCode, Pencil, X, CheckCircle } from "lucide-react";
import { BioEditor } from "@/components/app/BioEditor";
import { ImoveisManager } from "@/components/app/ImoveisManager";
import { LeadsManagerTab } from "@/components/app/LeadsManagerTab";
import { MetricsTab } from "@/components/app/MetricsTab";
import { RealTimeMetrics } from "@/components/app/RealTimeMetrics";
import { QRCodeDownload } from "@/components/app/QRCodeDownload";
import { ReviewsManagerTab } from "@/components/app/ReviewsManagerTab";
import { ClientPhotosManager } from "@/components/app/ClientPhotosManager";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { OnboardingWizard } from "@/components/app/OnboardingWizard";
import { WhatsAppEditModal } from "@/components/app/WhatsAppEditModal";
import { DashboardSummaryWidgets } from "@/components/app/DashboardSummaryWidgets";

interface Profile {
  full_name: string | null;
  avatar_url: string | null;
  plan: string | null;
  creci: string | null;
  cidade: string | null;
  bio_text: string | null;
  areas_atuacao: string[] | null;
  segmentos: string[] | null;
  redes: any;
  profile_completion_dismissed_at: string | null;
}

interface Link {
  id: string;
  slug: string;
  whatsapp_number: string;
}

const AppPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Map pathname to tab value
  const getTabFromPath = () => {
    const path = location.pathname;
    if (path === '/app/leads') return 'leads';
    if (path === '/app/metricas') return 'metricas';
    if (path === '/app/imoveis') return 'imoveis';
    if (path === '/app/destaques') return 'destaques';
    return 'resumo';
  };

  const handleTabChange = (value: string) => {
    if (value === 'resumo') {
      navigate('/app');
    } else {
      navigate(`/app/${value}`);
    }
  };
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [primaryLink, setPrimaryLink] = useState<Link | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBioCollapsed, setIsBioCollapsed] = useState(false);
  const [bioDialogOpen, setBioDialogOpen] = useState(false);
  const [profileProgress, setProfileProgress] = useState(0);
  const [showQrCode, setShowQrCode] = useState(false);
  const [hasImovel, setHasImovel] = useState(false);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);

  // Inicializar push notifications
  usePushNotifications(user?.id);

  // Preview mode detection
  const isPreviewMode = window.location.hostname.includes('lovable.app') || import.meta.env.DEV;
  const viewMode = searchParams.get('view');

  useEffect(() => {
    console.log("🔄 App.tsx: useEffect triggered, checking auth...");
    checkAuth();
  }, [navigate, isPreviewMode, viewMode]);

  // Recalculate progress when returning to app (to catch new imoveis)
  useEffect(() => {
    const recalculateProgress = async () => {
      if (profile && user?.id) {
        const progress = await calculateProgress(profile);
        setProfileProgress(progress);
      }
    };

    // Add event listener for focus
    window.addEventListener('focus', recalculateProgress);
    
    return () => {
      window.removeEventListener('focus', recalculateProgress);
    };
  }, [profile, user?.id]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session && !isPreviewMode) {
      console.log("❌ No session found, redirecting to login");
      navigate("/login");
      return;
    }
    
    console.log("✅ Session found:", session?.user?.id);

    if (isPreviewMode && viewMode) {
      // Mock data for preview
      const mockUser = {
        id: 'preview-user-id',
        email: 'preview@imobizap.app',
        user_metadata: { full_name: 'Usuário Preview' }
      } as any;

      setUser(mockUser);
      setProfile({
        full_name: 'João Silva',
        avatar_url: null,
        plan: 'gratuito',
        creci: '12345-F/SP',
        cidade: 'São Paulo - SP',
        bio_text: 'Corretor de imóveis com 10 anos de experiência',
        areas_atuacao: ['Zona Sul', 'Centro'],
        segmentos: ['Alto Padrão', 'Lançamentos'],
        redes: null,
        profile_completion_dismissed_at: null
      });

      if (viewMode === 'dashboard') {
        setPrimaryLink({
          id: 'preview-link-id',
          slug: 'joao-silva',
          whatsapp_number: '+5511999999999'
        });
      }
      
      setLoading(false);
      return;
    }

    if (session) {
      setUser(session.user);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
      
      setProfile(profileData);

      // Calculate profile progress (async now)
      const progress = await calculateProgress(profileData);
      setProfileProgress(progress);

      const { data: linkData } = await supabase
        .from('links')
        .select('*')
        .eq('corretor_id', session.user.id)
        .eq('is_primary', true)
        .maybeSingle();

      console.log("🔗 Primary link found:", linkData?.slug || 'none');
      setPrimaryLink(linkData);
      
      // If we just created a link and it's not showing up, try one more time
      if (!linkData) {
        console.log("⚠️ No link found, retrying in 500ms...");
        await new Promise(resolve => setTimeout(resolve, 500));
        const { data: retryLinkData } = await supabase
          .from('links')
          .select('*')
          .eq('corretor_id', session.user.id)
          .eq('is_primary', true)
          .maybeSingle();
        
        console.log("🔗 Retry result:", retryLinkData?.slug || 'still none');
        setPrimaryLink(retryLinkData);
      }
    }
    
    setLoading(false);
  };

  const calculateProgress = async (profile: Profile | null) => {
    if (!profile) return 0;
    
    // Check if user has at least 1 property
    const { data: imoveis } = await supabase
      .from('imoveis')
      .select('id')
      .eq('corretor_id', user?.id || '')
      .limit(1);
    
    const hasImovelCheck = imoveis && imoveis.length > 0;
    setHasImovel(hasImovelCheck);
    
    let completed = 0;
    const fields = [
      profile.full_name,
      profile.creci,
      profile.cidade,
      profile.bio_text,
      profile.areas_atuacao && profile.areas_atuacao.length > 0,
      profile.segmentos && profile.segmentos.length > 0,
      hasImovelCheck
    ];

    completed = fields.filter(Boolean).length;
    return Math.round((completed / fields.length) * 100);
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

  const getPlanBadgeInfo = (plan: string | null) => {
    switch (plan) {
      case 'autonomo':
        return { label: 'Beta - R$49/mês após teste', variant: 'default' as const };
      case 'profissional':
        return { label: 'Beta - R$49/mês após teste', variant: 'default' as const };
      case 'premium':
        return { label: 'Beta - R$49/mês após teste', variant: 'default' as const };
      default:
        return { label: 'Beta - R$49/mês após teste', variant: 'secondary' as const };
    }
  };

  const handleCopyLink = () => {
    const shareUrl = `https://oymyrhmrimaeqizowbcy.supabase.co/functions/v1/share-profile/${primaryLink?.slug || ''}`;
    navigator.clipboard.writeText(shareUrl);
    toast.success("Link copiado para a área de transferência!");
  };

  const handleShareLink = async () => {
    const shareUrl = `https://oymyrhmrimaeqizowbcy.supabase.co/functions/v1/share-profile/${primaryLink?.slug || ''}`;
    // Texto com link isolado na última linha para compatibilidade com WhatsApp iOS
    const shareText = `Confira meu perfil profissional no ImobiZap 👇\n\n${shareUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Perfil de ${profile?.full_name || 'ImobiZap'}`,
          text: shareText,
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    } else {
      handleCopyLink();
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!primaryLink) {
    console.log("⚠️ No primary link found, showing OnboardingWizard");
    return (
      <OnboardingWizard 
        userId={user?.id || ''} 
        userEmail={user?.email || ''} 
        userName={user?.user_metadata?.full_name || user?.user_metadata?.name || ''}
        onComplete={() => {
          console.log("✅ Onboarding completed, reloading auth...");
          checkAuth();
        }}
      />
    );
  }

  console.log("✅ App.tsx: Rendering main app with primary link:", primaryLink.slug);
  const planBadge = getPlanBadgeInfo(profile?.plan);
  const publicUrl = `https://imobizap.app/${primaryLink?.slug || ''}`;

  return (
    <div className="min-h-screen min-h-screen-ios bg-background pb-safe-area-inset-bottom">
      {/* Header fixo - with iOS safe area support */}
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60 safe-top">
        <div className="container mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <span className="text-primary-foreground font-bold text-xs sm:text-sm">IZ</span>
              </div>
              <span className="font-bold text-base sm:text-lg hidden sm:inline">ImobiZap</span>
            </div>
            <div className="hidden lg:flex items-center gap-2">
              <Avatar className="w-8 h-8 flex-shrink-0">
                <AvatarImage src={profile?.avatar_url || ''} />
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  {profile?.full_name?.[0] || user?.email?.[0] || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden xl:block">
                <p className="text-sm font-medium truncate max-w-[150px]">{profile?.full_name || user?.email}</p>
                <p className="text-xs text-muted-foreground truncate max-w-[150px]">{profile?.cidade || ''}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            <Badge variant={planBadge.variant} className="text-xs hidden sm:inline-flex">{planBadge.label}</Badge>
            <Button variant="ghost" size="sm" onClick={() => window.open(publicUrl, '_blank')} title="Ver meu perfil público" className="px-2 sm:px-3">
              <Eye className="w-4 h-4" />
              <span className="hidden md:inline ml-2">Ver Perfil</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setBioDialogOpen(true)} className="px-2 sm:px-3">
              <Edit className="w-4 h-4" />
              <span className="hidden md:inline ml-2">Editar</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="px-2 sm:px-3">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Container principal */}
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Card de progresso - só mostra se perfil incompleto OU acabou de completar (não dismissado) */}
        {(profileProgress < 100 || !profile?.profile_completion_dismissed_at) && (
          <Card className="mb-6 border-primary/20 shadow-lg">
            <CardHeader className={profileProgress === 100 ? "" : "cursor-pointer"} onClick={() => profileProgress < 100 && setIsBioCollapsed(!isBioCollapsed)}>
              <div className="flex items-center justify-between">
                <div className="space-y-1 flex-1">
                  {profileProgress === 100 ? (
                    // Profile 100% complete - show success banner with close button
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0" />
                      <div>
                        <CardTitle className="text-xl">✅ Perfil Completo!</CardTitle>
                        <CardDescription>
                          Seu perfil está pronto para receber clientes
                        </CardDescription>
                      </div>
                    </div>
                  ) : (
                    // Profile incomplete - show progress
                    <>
                      <CardTitle className="text-xl flex items-center gap-2">
                        🎯 Complete seu Perfil
                      </CardTitle>
                      <CardDescription>
                        {profileProgress}% concluído — preencha todos os campos para se destacar
                      </CardDescription>
                    </>
                  )}
                </div>
                {profileProgress === 100 ? (
                  // Close button for completed profile
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="flex-shrink-0 text-muted-foreground hover:text-foreground"
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!user?.id) return;
                      
                      // Mark as dismissed to never show again
                      const { error } = await supabase
                        .from('profiles')
                        .update({ profile_completion_dismissed_at: new Date().toISOString() })
                        .eq('id', user.id);
                      
                      if (!error && profile) {
                        setProfile({ ...profile, profile_completion_dismissed_at: new Date().toISOString() });
                        toast.success("Banner fechado permanentemente!");
                      }
                    }}
                  >
                    <X className="w-5 h-5" />
                  </Button>
                ) : (
                  <Button variant="ghost" size="icon">
                    {isBioCollapsed ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                  </Button>
                )}
              </div>
            </CardHeader>
            {profileProgress < 100 && !isBioCollapsed && (
              <CardContent>
                <Progress value={profileProgress} className="h-2 mb-4" />
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <div className={profile?.full_name ? 'text-primary' : 'text-muted-foreground'}>
                    {profile?.full_name ? '✅' : '⭕'} Nome completo
                  </div>
                  <div className={profile?.creci ? 'text-primary' : 'text-muted-foreground'}>
                    {profile?.creci ? '✅' : '⭕'} CRECI
                  </div>
                  <div className={profile?.cidade ? 'text-primary' : 'text-muted-foreground'}>
                    {profile?.cidade ? '✅' : '⭕'} Cidade
                  </div>
                  <div className={profile?.bio_text ? 'text-primary' : 'text-muted-foreground'}>
                    {profile?.bio_text ? '✅' : '⭕'} Biografia
                  </div>
                  <div className={profile?.areas_atuacao && profile.areas_atuacao.length > 0 ? 'text-primary' : 'text-muted-foreground'}>
                    {profile?.areas_atuacao && profile.areas_atuacao.length > 0 ? '✅' : '⭕'} Áreas de atuação
                  </div>
                  <div className={profile?.segmentos && profile.segmentos.length > 0 ? 'text-primary' : 'text-muted-foreground'}>
                    {profile?.segmentos && profile.segmentos.length > 0 ? '✅' : '⭕'} Especialidades
                  </div>
                  <div className={hasImovel ? 'text-primary' : 'text-muted-foreground'}>
                    {hasImovel ? '✅' : '⭕'} Pelo menos 1 imóvel
                  </div>
                </div>
                <Button 
                  onClick={() => setBioDialogOpen(true)} 
                  className="w-full mt-4"
                  variant="outline"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Editar Perfil
                </Button>
              </CardContent>
            )}
          </Card>
        )}

        {/* Sistema de Tabs */}
        <Tabs value={getTabFromPath()} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-muted h-auto p-1">
            <TabsTrigger value="resumo" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 py-2 px-1 sm:px-3 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Home className="w-4 h-4 flex-shrink-0" />
              <span className="hidden xs:inline sm:inline">Resumo</span>
            </TabsTrigger>
            <TabsTrigger value="leads" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 py-2 px-1 sm:px-3 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Users className="w-4 h-4 flex-shrink-0" />
              <span className="hidden xs:inline sm:inline">Leads</span>
            </TabsTrigger>
            <TabsTrigger value="metricas" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 py-2 px-1 sm:px-3 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <TrendingUp className="w-4 h-4 flex-shrink-0" />
              <span className="hidden xs:inline sm:inline">Métricas</span>
            </TabsTrigger>
            <TabsTrigger value="imoveis" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 py-2 px-1 sm:px-3 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Home className="w-4 h-4 flex-shrink-0" />
              <span className="hidden xs:inline sm:inline">Imóveis</span>
            </TabsTrigger>
            <TabsTrigger value="destaques" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 py-2 px-1 sm:px-3 text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Award className="w-4 h-4 flex-shrink-0" />
              <span className="hidden xs:inline sm:inline">Destaques</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="resumo" className="space-y-4">
            {/* Card do Painel de Controle */}
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🎛️ Painel de Controle
                </CardTitle>
                <CardDescription>Seu link profissional e principais ações</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 bg-muted/30 rounded-lg border border-border">
                  <p className="text-xs text-muted-foreground mb-1">Seu link público:</p>
                  <a 
                    href={publicUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-primary hover:underline break-all"
                  >
                    {publicUrl}
                  </a>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleCopyLink}
                    className="w-full"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copiar
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setShowQrCode(!showQrCode)}
                    className="w-full"
                  >
                    <QrCode className="w-4 h-4 mr-2" />
                    {showQrCode ? 'Ocultar QR' : 'Ver QR Code'}
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleShareLink}
                    className="w-full"
                  >
                    <Share2 className="w-4 h-4 mr-2" />
                    Compartilhar
                  </Button>
                </div>

                {showQrCode && (
                  <QRCodeDownload 
                    slug={primaryLink?.slug || ''} 
                    fullName={profile?.full_name || undefined}
                  />
                )}
              </CardContent>
            </Card>
            
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription className="text-xs">Plano Atual</CardDescription>
                  <CardTitle className="text-lg">{planBadge.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Beta — recursos liberados gratuitamente</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs">WhatsApp Profissional</CardDescription>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setWhatsAppModalOpen(true)}
                      className="h-6 px-2 text-xs"
                    >
                      <Pencil className="w-3 h-3 mr-1" />
                      <span className="hidden sm:inline">Editar</span>
                    </Button>
                  </div>
                  <CardTitle className="text-lg">{primaryLink.whatsapp_number}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Número de contato principal</p>
                </CardContent>
              </Card>
            </div>

            {/* Dashboard Summary Widgets */}
            {user && (
              <DashboardSummaryWidgets
                userId={user.id}
                onNavigateToLeads={() => handleTabChange('leads')}
                onNavigateToImoveis={() => handleTabChange('imoveis')}
                onAddLead={() => handleTabChange('leads')}
                onAddImovel={() => handleTabChange('imoveis')}
              />
            )}

          </TabsContent>

          <TabsContent value="leads" data-leads-section>
            {user && <LeadsManagerTab userId={user.id} profileSlug={primaryLink?.slug} />}
          </TabsContent>

          <TabsContent value="metricas">
            <Card>
              <CardHeader>
                <CardTitle>📊 Métricas Detalhadas</CardTitle>
                <CardDescription>Acompanhe o desempenho do seu perfil profissional</CardDescription>
              </CardHeader>
              <CardContent>
                <MetricsTab userId={user?.id || ''} linkId={primaryLink.id} profileSlug={primaryLink?.slug} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="imoveis">
            {user && <ImoveisManager userId={user.id} userPlan={profile?.plan || 'gratuito'} />}
          </TabsContent>

          <TabsContent value="destaques" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>⭐ Depoimentos de Clientes</CardTitle>
                <CardDescription>Mostre a opinião de quem já fechou negócio com você</CardDescription>
              </CardHeader>
              <CardContent>
                <ReviewsManagerTab />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>📸 Fotos com Clientes</CardTitle>
                <CardDescription>Destaque momentos especiais (até 3 fotos)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-muted-foreground">
                  <Upload className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="mb-4">Nenhuma foto cadastrada ainda</p>
                  <Button variant="outline" disabled>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload de Fotos (Em breve)
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialog de edição de bio */}
      <Dialog open={bioDialogOpen} onOpenChange={setBioDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Perfil Profissional</DialogTitle>
          </DialogHeader>
          {user && <BioEditor userId={user.id} userPlan={profile?.plan || 'gratuito'} />}
        </DialogContent>
      </Dialog>

      {/* Modal de edição do WhatsApp */}
      {user && (
        <WhatsAppEditModal
          isOpen={whatsAppModalOpen}
          onClose={() => setWhatsAppModalOpen(false)}
          userId={user.id}
          currentNumber={primaryLink?.whatsapp_number || ''}
          onSuccess={(newNumber) => {
            setPrimaryLink(prev => prev ? { ...prev, whatsapp_number: newNumber } : null);
          }}
        />
      )}

      {/* Footer */}
      <footer className="border-t mt-12 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>ImobiZap © 2025 — Todos os direitos reservados.</p>
          <div className="flex justify-center gap-4 mt-2">
            <a href="#" className="hover:text-primary transition-colors">Termos</a>
            <a href="#" className="hover:text-primary transition-colors">Política de Privacidade</a>
            <a href="/care" className="hover:text-primary transition-colors">💚 ImobiZap apoia causas sociais</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AppPage;

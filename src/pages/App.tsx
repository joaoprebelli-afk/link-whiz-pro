import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LogOut, Eye, Edit, ChevronDown, ChevronUp, Star, Upload, Home, TrendingUp, Users, Award, Copy, Download, Share2, QrCode } from "lucide-react";
import { BioEditor } from "@/components/app/BioEditor";
import { ImoveisManager } from "@/components/app/ImoveisManager";
import { LeadsManager } from "@/components/app/LeadsManager";
import { MetricsTab } from "@/components/app/MetricsTab";
import { RealTimeMetrics } from "@/components/app/RealTimeMetrics";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FirstLinkForm } from "@/components/app/FirstLinkForm";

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
}

interface Link {
  id: string;
  slug: string;
  whatsapp_number: string;
}

const AppPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [primaryLink, setPrimaryLink] = useState<Link | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBioCollapsed, setIsBioCollapsed] = useState(false);
  const [bioDialogOpen, setBioDialogOpen] = useState(false);
  const [profileProgress, setProfileProgress] = useState(0);
  const [showQrCode, setShowQrCode] = useState(false);

  // Preview mode detection
  const isPreviewMode = window.location.hostname.includes('lovable.app') || import.meta.env.DEV;
  const viewMode = searchParams.get('view');

  useEffect(() => {
    checkAuth();
  }, [navigate, isPreviewMode, viewMode]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session && !isPreviewMode) {
      navigate("/login");
      return;
    }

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
        redes: null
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
        .eq('user_id', session.user.id)
        .eq('is_primary', true)
        .maybeSingle();

      setPrimaryLink(linkData);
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
    
    const hasImovel = imoveis && imoveis.length > 0;
    
    let completed = 0;
    const fields = [
      profile.full_name,
      profile.creci,
      profile.cidade,
      profile.bio_text,
      profile.areas_atuacao && profile.areas_atuacao.length > 0,
      profile.segmentos && profile.segmentos.length > 0,
      hasImovel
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
    const publicUrl = `https://imobizap.app/${primaryLink?.slug || ''}`;
    navigator.clipboard.writeText(publicUrl);
    toast.success("Link copiado para a área de transferência!");
  };

  const handleShareLink = async () => {
    const publicUrl = `https://imobizap.app/${primaryLink?.slug || ''}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Perfil de ${profile?.full_name || 'ImobiZap'}`,
          text: 'Confira meu perfil profissional no ImobiZap',
          url: publicUrl
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    } else {
      handleCopyLink();
    }
  };

  const handleDownloadQR = () => {
    const canvas = document.getElementById('qr-code-canvas') as HTMLCanvasElement;
    if (canvas) {
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `qr-code-${primaryLink?.slug}.png`;
      link.href = url;
      link.click();
      toast.success("QR Code baixado com sucesso!");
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
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <FirstLinkForm 
          userId={user?.id || ''} 
          userEmail={user?.email || ''} 
          userName={user?.user_metadata?.full_name || user?.user_metadata?.name || ''}
          onSuccess={checkAuth}
        />
      </div>
    );
  }

  const planBadge = getPlanBadgeInfo(profile?.plan);
  const publicUrl = `https://imobizap.app/${primaryLink?.slug || ''}`;

  return (
    <div className="min-h-screen bg-background">
      {/* Header fixo */}
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">IZ</span>
              </div>
              <span className="font-bold text-lg hidden sm:inline">ImobiZap</span>
            </div>
            <div className="hidden md:flex items-center gap-2">
              <Avatar className="w-8 h-8">
                <AvatarImage src={profile?.avatar_url || ''} />
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                  {profile?.full_name?.[0] || user?.email?.[0] || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden lg:block">
                <p className="text-sm font-medium">{profile?.full_name || user?.email}</p>
                <p className="text-xs text-muted-foreground">{profile?.cidade || ''}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={planBadge.variant}>{planBadge.label}</Badge>
            <Button variant="ghost" size="sm" onClick={() => window.open(publicUrl, '_blank')} title="Ver meu perfil público">
              <Eye className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Ver Perfil Público</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setBioDialogOpen(true)}>
              <Edit className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Editar Bio</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Container principal */}
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Card de progresso */}
        <Card className="mb-6 border-primary/20 shadow-lg">
          <CardHeader className="cursor-pointer" onClick={() => setIsBioCollapsed(!isBioCollapsed)}>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-xl flex items-center gap-2">
                  {profileProgress === 100 ? '✅' : '🎯'} 
                  {profileProgress === 100 ? 'Perfil Completo!' : 'Complete seu Perfil'}
                </CardTitle>
                <CardDescription>
                  {profileProgress === 100 
                    ? 'Seu perfil está pronto para receber clientes'
                    : `${profileProgress}% concluído — preencha todos os campos para se destacar`
                  }
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon">
                {isBioCollapsed ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
              </Button>
            </div>
          </CardHeader>
          {!isBioCollapsed && (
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
                <div className="text-muted-foreground">
                  ⭕ Pelo menos 1 imóvel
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

        {/* Sistema de Tabs */}
        <Tabs defaultValue="resumo" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-muted">
            <TabsTrigger value="resumo" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Home className="w-4 h-4 mr-2" />
              Resumo
            </TabsTrigger>
            <TabsTrigger value="leads" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Users className="w-4 h-4 mr-2" />
              Leads
            </TabsTrigger>
            <TabsTrigger value="metricas" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <TrendingUp className="w-4 h-4 mr-2" />
              Métricas
            </TabsTrigger>
            <TabsTrigger value="imoveis" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Home className="w-4 h-4 mr-2" />
              Imóveis
            </TabsTrigger>
            <TabsTrigger value="destaques" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Award className="w-4 h-4 mr-2" />
              Destaques
            </TabsTrigger>
          </TabsList>

          <TabsContent value="resumo" className="space-y-4">
            {/* Card do Link Profissional com botões */}
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🔗 Seu Link Profissional
                </CardTitle>
                <CardDescription>Compartilhe seu perfil com clientes</CardDescription>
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
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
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
                    QR Code
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleDownloadQR}
                    className="w-full"
                    disabled={!showQrCode}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Baixar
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
                  <div className="flex flex-col items-center gap-4 p-4 bg-white rounded-lg">
                    <div id="qr-code-wrapper">
                      <canvas id="qr-code-canvas" style={{ display: 'none' }} />
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(publicUrl)}`}
                        alt="QR Code"
                        className="w-48 h-48"
                        onLoad={(e) => {
                          const canvas = document.getElementById('qr-code-canvas') as HTMLCanvasElement;
                          const ctx = canvas.getContext('2d');
                          if (ctx) {
                            canvas.width = 200;
                            canvas.height = 200;
                            ctx.drawImage(e.target as HTMLImageElement, 0, 0);
                          }
                        }}
                      />
                    </div>
                    <p className="text-xs text-center text-muted-foreground">
                      Escaneie este QR Code para acessar seu perfil
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription className="text-xs">WhatsApp</CardDescription>
                  <CardTitle className="text-lg">{primaryLink.whatsapp_number}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Número de contato principal</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardDescription className="text-xs">Plano Atual</CardDescription>
                  <CardTitle className="text-lg">{planBadge.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Beta — recursos liberados gratuitamente</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>📈 Métricas em Tempo Real</CardTitle>
                <CardDescription>Atualização automática das suas estatísticas</CardDescription>
              </CardHeader>
              <CardContent>
                <RealTimeMetrics userId={user?.id || ''} linkId={primaryLink.id} />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Visão Geral</CardTitle>
                <CardDescription>Resumo das suas métricas e atividades</CardDescription>
              </CardHeader>
              <CardContent>
                <MetricsTab userId={user?.id || ''} linkId={primaryLink.id} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="leads">
            {user && <LeadsManager userId={user.id} />}
          </TabsContent>

          <TabsContent value="metricas">
            <Card>
              <CardHeader>
                <CardTitle>📊 Métricas Detalhadas</CardTitle>
                <CardDescription>Acompanhe o desempenho do seu perfil profissional</CardDescription>
              </CardHeader>
              <CardContent>
                <MetricsTab userId={user?.id || ''} linkId={primaryLink.id} />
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
                <div className="text-center py-12 text-muted-foreground">
                  <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="mb-4">Você ainda não tem depoimentos cadastrados</p>
                  <Button variant="outline" disabled>
                    <Star className="w-4 h-4 mr-2" />
                    Adicionar Depoimento (Em breve)
                  </Button>
                </div>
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

      {/* Footer */}
      <footer className="border-t mt-12 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>ImobiZap © 2025 — Todos os direitos reservados.</p>
          <div className="flex justify-center gap-4 mt-2">
            <a href="#" className="hover:text-primary transition-colors">Termos</a>
            <a href="#" className="hover:text-primary transition-colors">Política de Privacidade</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AppPage;

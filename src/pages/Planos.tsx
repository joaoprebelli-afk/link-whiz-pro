import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle, XCircle, Zap, Bot, ChartBar, Building2, MessageSquare, ArrowLeft } from "lucide-react";
import { CareBanner } from "@/components/app/CareBanner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";

interface PlanFeature {
  name: string;
  free: string | boolean;
  starter: string | boolean;
  pro: string | boolean;
  master: string | boolean;
}

const Planos = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [userEmail, setUserEmail] = useState("");
  const [user, setUser] = useState<any>(null);
  const [userPlan, setUserPlan] = useState<string>("free");
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const isBetaPromo = searchParams.get("promo") === "beta30";

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setUserEmail(session?.user?.email ?? "");
      // Durante o Beta, todos estão no plano free testando recursos do Starter
      setUserPlan("free");
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setUserEmail(session?.user?.email ?? "");
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const features: PlanFeature[] = [
    { name: "Link profissional e QR code", free: true, starter: true, pro: true, master: true },
    { name: "Página pública com vCard", free: true, starter: true, pro: true, master: true },
    { name: "Botões: Salvar Contato e WhatsApp", free: true, starter: true, pro: true, master: true },
    { name: "Alterar foto de perfil", free: true, starter: true, pro: true, master: true },
    { name: "Métricas de 7 dias", free: true, starter: true, pro: true, master: true },
    { name: "Bio profissional completa", free: false, starter: true, pro: true, master: true },
    { name: "Cadastro de imóveis", free: false, starter: true, pro: true, master: true },
    { name: "Imóveis ativos", free: "—", starter: "5", pro: "10", master: "30" },
    { name: "Imóveis patrocinados", free: "—", starter: "1", pro: "5", master: "10" },
    { name: "Leads manuais", free: "50", starter: "250", pro: "Ilimitado", master: "Ilimitado" },
    { name: "Botões personalizados", free: false, starter: true, pro: true, master: true },
    { name: "Redes sociais", free: false, starter: true, pro: true, master: true },
    { name: "Métricas detalhadas (30 dias)", free: false, starter: false, pro: true, master: true },
    { name: "Leads automáticos via ZAPI", free: false, starter: false, pro: true, master: true },
    { name: "Chatbot básico", free: false, starter: false, pro: true, master: true },
    { name: "Exportação de leads (CSV)", free: false, starter: false, pro: true, master: true },
    { name: "Prioridade em suporte", free: false, starter: true, pro: true, master: true },
    { name: "Chatbot com IA Agentic", free: false, starter: false, pro: false, master: true },
    { name: "Relatórios automáticos", free: false, starter: false, pro: false, master: true },
    { name: "Integração Meta Ads", free: false, starter: false, pro: false, master: true },
    { name: "Consultor dedicado", free: false, starter: false, pro: false, master: true },
  ];

  const renderFeatureValue = (value: string | boolean) => {
    if (typeof value === "boolean") {
      return value ? (
        <CheckCircle className="w-5 h-5 text-primary" />
      ) : (
        <XCircle className="w-5 h-5 text-muted-foreground/30" />
      );
    }
    return <span className="text-sm font-medium">{value}</span>;
  };

  const plans = [
    {
      id: "free",
      name: "Gratuito",
      price: 0,
      period: "sempre",
      description: "Link profissional com contador de cliques, vCard e botões de contato. Até 50 leads manuais.",
      badge: null,
      highlight: false,
      icon: Zap,
      cta: "current",
      tooltip: "Você está usando o plano gratuito.",
      ctaAction: null,
    },
    {
      id: "starter",
      name: "Corretor Autônomo",
      price: 49,
      period: "mês",
      description: "Bio completa, até 5 imóveis (1 patrocinado), 250 leads manuais e métricas de 7 dias.",
      badge: "🧪 Modo Beta ativo",
      highlight: false,
      icon: Building2,
      cta: "beta",
      tooltip: null,
      ctaAction: null,
    },
    {
      id: "pro",
      name: "Corretor Profissional",
      price: 99,
      period: "mês",
      description: "Leads automáticos via ZAPI, chatbot básico, 10 imóveis (5 patrocinados) e exportação CSV.",
      badge: "🔥 Mais Popular",
      highlight: true,
      icon: ChartBar,
      cta: "Em breve",
      tooltip: "O plano Corretor Profissional será liberado junto à integração com Z-API.",
      ctaAction: null,
    },
    {
      id: "master",
      name: "Corretor Premium",
      price: 199,
      period: "mês",
      description: "IA Agentic, 30 imóveis (10 patrocinados), relatórios automáticos e consultor dedicado.",
      badge: "🧠 IA Avançada",
      highlight: false,
      icon: Bot,
      cta: "Em breve",
      tooltip: "O plano Corretor Premium será lançado após a fase de IA avançada do ImobiZap.",
      ctaAction: null,
    },
  ];

  return (
    <div className="min-h-screen min-h-screen-ios bg-background safe-bottom">
      <Header 
        isLoggedIn={!!user}
        userName={user?.user_metadata?.full_name}
        userPhoto={user?.user_metadata?.avatar_url}
        onLogout={handleLogout}
      />
      
      <main className="container mx-auto px-4 pt-20 pb-16">
        {/* Back Button for logged-in users */}
        {user && (
          <div className="mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/app')}
              className="gap-2 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao painel
            </Button>
          </div>
        )}

        {/* Beta Banner */}
        {userPlan === "free" && (
          <div className="mb-8 px-6 py-4 bg-primary/10 border border-primary/30 rounded-lg">
            <p className="text-sm text-center">
              🎁 <strong>Você está testando gratuitamente recursos do plano Corretor Autônomo (Beta).</strong> Após o lançamento oficial, esses recursos serão exclusivos dos planos pagos.
            </p>
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-12 max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            💼 Encontre o plano certo para o seu momento.
          </h1>
          <p className="text-lg text-muted-foreground">
            Comece gratuito e evolua conforme sua operação cresce.
          </p>
        </div>

        {/* Plans Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16 max-w-7xl mx-auto">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const isCurrentPlan = userPlan === plan.id;
            
            return (
              <Card 
                key={plan.id}
                className={`relative flex flex-col transition-all hover:scale-105 ${
                  plan.highlight 
                    ? "border-primary shadow-[0_0_30px_rgba(0,255,127,0.35)]" 
                    : ""
                }`}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
                    {plan.badge}
                  </div>
                )}
                
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <CardDescription className="text-xs min-h-[40px]">
                    {plan.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col">
                  <div className="text-center mb-6">
                    <div className="text-4xl font-bold text-primary mb-1">
                      R$ {plan.price}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {plan.period}
                    </div>
                  </div>

                  {plan.cta === "beta" ? (
                    <div className="w-full mb-6">
                      <div className="bg-green-600 text-white px-4 py-3 rounded-xl text-center pointer-events-none">
                        <div className="flex items-center justify-center gap-2 mb-1">
                          🧪 <span className="font-semibold">Você está no modo Beta</span>
                        </div>
                        <p className="text-xs opacity-90">
                          Algumas funcionalidades do plano Corretor Autônomo ainda estão em desenvolvimento.
                        </p>
                      </div>
                    </div>
                   ) : plan.cta === "current" ? (
                    <Button variant="secondary" disabled className="w-full mb-6 bg-green-600 text-white opacity-100 cursor-default">
                      🟩 Plano atual
                    </Button>
                  ) : plan.ctaAction ? (
                    <Button 
                      variant={plan.highlight ? "default" : "outline"}
                      className="w-full mb-6"
                      onClick={plan.ctaAction}
                    >
                      {plan.cta}
                    </Button>
                  ) : (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="outline" 
                            disabled 
                            className="w-full mb-6 opacity-50 cursor-not-allowed"
                          >
                            {plan.cta} ⏳
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{plan.tooltip}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}

                  <div className="space-y-3 text-sm">
                    {features.map((feature, idx) => {
                      const planKey = plan.id as keyof Omit<PlanFeature, "name">;
                      const value = feature[planKey];
                      
                      return (
                        <div key={idx} className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground text-xs flex-1">
                            {feature.name}
                          </span>
                          <div className="flex-shrink-0">
                            {renderFeatureValue(value)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* ImobiZap CARE Banner */}
        <div className="max-w-2xl mx-auto mb-8">
          <CareBanner />
        </div>

        {/* Beta Notice */}
        <div className="text-center max-w-3xl mx-auto mb-8">
          <p className="text-sm text-muted-foreground mb-4">
            💡 <strong>Durante o modo Beta, todas as funções do plano Corretor Autônomo estão liberadas gratuitamente, exceto métricas avançadas.</strong>
          </p>
          <p className="text-xs text-muted-foreground">
            💡 As funcionalidades de automação via ZAPI e IA avançada serão liberadas conforme o lançamento dos planos pagos.
          </p>
        </div>
      </main>

      {/* Footer Beta Banner */}
      <footer className="bg-[#111827] border-t border-border py-6">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            🧪 <strong className="text-foreground">Você está participando do programa Beta do ImobiZap!</strong><br />
            Durante essa fase, alguns recursos podem não estar 100% operacionais. Agradecemos seu feedback 💬.
          </p>
        </div>
      </footer>

      {/* WhatsApp Modal */}
      <Dialog open={showWhatsAppModal} onOpenChange={setShowWhatsAppModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <MessageSquare className="w-6 h-6 text-primary" />
              Falar com especialista
            </DialogTitle>
            <DialogDescription className="text-base pt-4">
              Entre em contato com nossa equipe comercial para conhecer todas as vantagens do plano Corretor Premium e como a IA pode transformar sua operação imobiliária.
            </DialogDescription>
          </DialogHeader>
          <Button 
            className="w-full"
            onClick={() => window.open("https://wa.me/5511999999999?text=Olá!%20Quero%20conhecer%20o%20plano%20Premium", "_blank")}
          >
            Abrir WhatsApp
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Planos;

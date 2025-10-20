import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

type PaymentFrequency = "monthly" | "quarterly" | "semiannual" | "annual";

interface PlanFeature {
  name: string;
  autonomo: string | boolean;
  pro: string | boolean;
  master: string | boolean;
}

const Planos = () => {
  const navigate = useNavigate();
  const [frequency, setFrequency] = useState<PaymentFrequency>("monthly");
  const [showModal, setShowModal] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setUserEmail(session?.user?.email ?? "");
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

  const discounts = {
    monthly: 0,
    quarterly: 0.1,
    semiannual: 0.15,
    annual: 0.25,
  };

  const basePrices = {
    autonomo: 49,
    pro: 99,
    master: 199,
  };

  const getPrice = (plan: keyof typeof basePrices) => {
    const basePrice = basePrices[plan];
    const discount = discounts[frequency];
    const multiplier = frequency === "monthly" ? 1 : frequency === "quarterly" ? 3 : frequency === "semiannual" ? 6 : 12;
    const totalPrice = basePrice * multiplier * (1 - discount);
    const monthlyEquivalent = totalPrice / multiplier;
    
    return { totalPrice, monthlyEquivalent, multiplier };
  };

  const features: PlanFeature[] = [
    { name: "Bio profissional (foto, CRECI, área)", autonomo: true, pro: true, master: true },
    { name: "Tipos de imóveis que atende", autonomo: true, pro: true, master: true },
    { name: "Link principal + QR Code", autonomo: true, pro: true, master: true },
    { name: "Página de contato com WhatsApp", autonomo: true, pro: true, master: true },
    { name: "Métricas básicas (views/cliques)", autonomo: true, pro: true, master: true },
    { name: "Painel de leads recebidos", autonomo: true, pro: true, master: true },
    { name: "Site com portfólio de imóveis", autonomo: false, pro: "Até 5 imóveis", master: "Ilimitados" },
    { name: "Dashboard CRM completo", autonomo: false, pro: true, master: true },
    { name: "Métricas detalhadas por imóvel", autonomo: false, pro: true, master: true },
    { name: "Domínio próprio personalizado", autonomo: false, pro: false, master: true },
    { name: "Equipe (múltiplos usuários)", autonomo: false, pro: false, master: "Até 3" },
    { name: "Campanhas Premium no imobizap.app", autonomo: false, pro: true, master: true },
    { name: "Agendamentos automáticos (em breve)", autonomo: false, pro: false, master: true },
    { name: "Chatbot qualificador (em breve)", autonomo: false, pro: false, master: true },
    { name: "Integração com portais (em breve)", autonomo: false, pro: false, master: true },
    { name: "Suporte", autonomo: "Email", pro: "Prioritário", master: "Dedicado" },
  ];

  const renderFeatureValue = (value: string | boolean) => {
    if (typeof value === "boolean") {
      return value ? (
        <span className="text-lg">✅</span>
      ) : (
        <span className="text-lg">❌</span>
      );
    }
    return <span className="text-sm text-center">{value}</span>;
  };

  const frequencyOptions = [
    { value: "monthly" as PaymentFrequency, label: "Mensal" },
    { value: "quarterly" as PaymentFrequency, label: "Trimestral (Economize 10%)" },
    { value: "semiannual" as PaymentFrequency, label: "Semestral (Economize 15%)" },
    { value: "annual" as PaymentFrequency, label: "Anual (Economize 25%)" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header 
        isLoggedIn={!!user}
        userName={user?.user_metadata?.full_name}
        userPhoto={user?.user_metadata?.avatar_url}
        onLogout={handleLogout}
      />
      
      <main className="container mx-auto px-4 pt-24 pb-16">
        {/* Banner de desenvolvimento */}
        <div className="mb-8 px-4 py-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-center">
          <p className="text-sm text-yellow-600 dark:text-yellow-400">
            🚧 Planos pagos em desenvolvimento — aproveite o plano gratuito enquanto isso!
          </p>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 px-2">
            Planos feitos para cada fase da sua jornada como corretor
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg px-2">
            Comece com sua bio profissional e evolua para seu site completo e gestão total de leads.
          </p>
        </div>

        {/* Frequency Selector */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {frequencyOptions.map((option) => (
            <Button
              key={option.value}
              variant={frequency === option.value ? "default" : "outline"}
              onClick={() => setFrequency(option.value)}
              className="min-w-[140px]"
            >
              {option.label}
            </Button>
          ))}
        </div>

        {/* Plans Grid */}
        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto mb-16">
          {/* Starter */}
          <Card className="p-6 flex flex-col">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold mb-3 self-start">
              Essencial
            </div>
            <h3 className="text-2xl font-bold mb-2">Starter</h3>
            <div className="mb-6">
              <div className="text-3xl font-bold text-primary mb-1">
                R$ {getPrice("autonomo").totalPrice.toFixed(2)}
              </div>
              <div className="text-sm text-muted-foreground">
                R$ {getPrice("autonomo").monthlyEquivalent.toFixed(2)}/mês
              </div>
            </div>
            <Button disabled variant="secondary" className="w-full mb-6 opacity-50 cursor-not-allowed">
              Em breve
            </Button>
            <p className="text-xs text-muted-foreground mb-4">Perfeito para começar a se posicionar no digital</p>
            <div className="space-y-3 flex-1">
              {features.map((feature, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground flex-1">{feature.name}</span>
                  <div className="flex-shrink-0">
                    {renderFeatureValue(feature.autonomo)}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Pro - Most Popular */}
          <Card className="p-6 flex flex-col relative border-primary shadow-glow">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-semibold flex items-center gap-1">
              <Sparkles className="w-4 h-4" />
              Recomendado
            </div>
            <h3 className="text-2xl font-bold mb-2">Pro</h3>
            <div className="mb-6">
              <div className="text-3xl font-bold text-primary mb-1">
                R$ {getPrice("pro").totalPrice.toFixed(2)}
              </div>
              <div className="text-sm text-muted-foreground">
                R$ {getPrice("pro").monthlyEquivalent.toFixed(2)}/mês
              </div>
            </div>
            <Button disabled variant="secondary" className="w-full mb-6 opacity-50 cursor-not-allowed">
              Disponível em breve
            </Button>
            <p className="text-xs text-muted-foreground mb-4">Seu site completo com CRM</p>
            <div className="space-y-3 flex-1">
              {features.map((feature, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground flex-1">{feature.name}</span>
                  <div className="flex-shrink-0">
                    {renderFeatureValue(feature.pro)}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Master */}
          <Card className="p-6 flex flex-col">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-500/10 text-yellow-500 rounded-full text-xs font-semibold mb-3 self-start">
              Premium
            </div>
            <h3 className="text-2xl font-bold mb-2">Master</h3>
            <div className="mb-6">
              <div className="text-3xl font-bold text-primary mb-1">
                R$ {getPrice("master").totalPrice.toFixed(2)}
              </div>
              <div className="text-sm text-muted-foreground">
                R$ {getPrice("master").monthlyEquivalent.toFixed(2)}/mês
              </div>
            </div>
            <Button disabled variant="secondary" className="w-full mb-6 opacity-50 cursor-not-allowed">
              Disponível em breve
            </Button>
            <p className="text-xs text-muted-foreground mb-4">Para corretores e equipes que querem escalar</p>
            <div className="space-y-3 flex-1">
              {features.map((feature, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground flex-1">{feature.name}</span>
                  <div className="flex-shrink-0">
                    {renderFeatureValue(feature.master)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Guarantee & Security */}
        <div className="text-center mb-8">
          <p className="text-sm text-muted-foreground mb-4">
            O plano gratuito já está 100% funcional. Os planos pagos serão lançados nas próximas semanas com recursos avançados.
          </p>
          <p className="text-sm text-muted-foreground mb-2">
            Todos os planos incluem 30 dias de garantia. Cancele quando quiser, sem multas.
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full text-xs font-semibold">
            🔒 LGPD-ready
          </div>
        </div>

        {/* Coming Soon Modal */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-2xl">Você será o primeiro a saber!</DialogTitle>
              <DialogDescription className="text-base pt-4">
                Os pagamentos automáticos via PIX serão liberados em breve. Nós vamos te notificar no e-mail abaixo assim que os planos estiverem disponíveis.
              </DialogDescription>
            </DialogHeader>
            <div className="bg-card border border-border rounded-lg p-4 my-4">
              <div className="text-sm text-muted-foreground mb-1">Seu e-mail cadastrado:</div>
              <div className="text-lg font-semibold text-primary">{userEmail || "Faça login para continuar"}</div>
            </div>
            <Button onClick={() => setShowModal(false)} className="w-full">
              Ok, me avise!
            </Button>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default Planos;

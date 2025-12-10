import { Helmet } from "react-helmet";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, Dog, Users, Baby, Dumbbell, ArrowRight, Shield, Eye, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const Care = () => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session?.user);
    });
  }, []);

  const causes = [
    {
      icon: Dog,
      title: "Proteção Animal",
      description: "Apoio a ONGs e abrigos que cuidam de animais abandonados, oferecendo ração, atendimento veterinário e estrutura.",
      color: "text-amber-500",
      bgColor: "bg-amber-500/10"
    },
    {
      icon: Users,
      title: "Apoio a Idosos",
      description: "Contribuição para lares de idosos e programas que garantem dignidade e cuidado na terceira idade.",
      color: "text-blue-500",
      bgColor: "bg-blue-500/10"
    },
    {
      icon: Baby,
      title: "Proteção à Infância",
      description: "Recursos para instituições que acolhem crianças em situação de vulnerabilidade, oferecendo educação e segurança.",
      color: "text-pink-500",
      bgColor: "bg-pink-500/10"
    },
    {
      icon: Dumbbell,
      title: "Projetos Esportivos",
      description: "Apoio a escolinhas de futebol e projetos esportivos em comunidades carentes, promovendo inclusão através do esporte.",
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10"
    }
  ];

  return (
    <>
      <Helmet>
        <title>ImobiZap CARE - 10% para Impacto Social</title>
        <meta name="description" content="O ImobiZap destina 10% de todo o faturamento para causas sociais. Conheça nosso programa de impacto social." />
      </Helmet>

      <div className="min-h-screen min-h-screen-ios bg-background safe-bottom">
        <Header />

        {/* Back Button for logged-in users */}
        {isLoggedIn && (
          <div className="container mx-auto px-4 pt-20">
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

        {/* Hero Section - adjusted padding when back button is shown */}
        <section className={`relative ${isLoggedIn ? 'pt-8' : 'pt-24'} pb-16 px-4 overflow-hidden`}>
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-pink-500/5" />
          
          <div className="container mx-auto max-w-5xl relative">
            <div className="text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium">
                <Heart className="w-4 h-4 fill-current" />
                Programa Institucional
              </div>
              
              <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                ImobiZap <span className="text-primary">CARE</span>
              </h1>
              
              <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto">
                <strong className="text-foreground">10% de todo o faturamento</strong> do ImobiZap é automaticamente destinado para impacto social.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 text-primary" />
                  Sem custo adicional para você
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Eye className="w-4 h-4 text-primary" />
                  Transparência total
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it Works */}
        <section className="py-16 px-4 bg-muted/30">
          <div className="container mx-auto max-w-5xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Como funciona?</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Todos os assinantes do Plano Autônomo contribuem automaticamente com o ImobiZap CARE. 
                Sem custo adicional — a contribuição é automática e transparente.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border-primary/20">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-primary">1</span>
                  </div>
                  <h3 className="font-semibold mb-2">Você assina o Plano Autônomo</h3>
                  <p className="text-sm text-muted-foreground">
                    Ao se tornar assinante, você automaticamente participa do ImobiZap CARE.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-primary/20">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-primary">2</span>
                  </div>
                  <h3 className="font-semibold mb-2">Nós destinamos 10%</h3>
                  <p className="text-sm text-muted-foreground">
                    O ImobiZap separa automaticamente 10% do faturamento para projetos sociais.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-primary/20">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-primary">3</span>
                  </div>
                  <h3 className="font-semibold mb-2">Impacto real acontece</h3>
                  <p className="text-sm text-muted-foreground">
                    Os recursos são direcionados para causas sociais verificadas e transparentes.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Causes */}
        <section className="py-16 px-4">
          <div className="container mx-auto max-w-5xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Causas que apoiamos</h2>
              <p className="text-muted-foreground">
                Seu investimento no ImobiZap gera impacto em diversas frentes sociais.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {causes.map((cause, index) => (
                <Card key={index} className="overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-xl ${cause.bgColor}`}>
                        <cause.icon className={`w-6 h-6 ${cause.color}`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg mb-2">{cause.title}</h3>
                        <p className="text-sm text-muted-foreground">{cause.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Message Box */}
        <section className="py-16 px-4 bg-primary/5">
          <div className="container mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
              <Heart className="w-8 h-8 text-primary fill-primary" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              "O ImobiZap destina 10% de todo o faturamento para impacto social — sem custo adicional para você."
            </h2>
            <p className="text-muted-foreground mb-8">
              Ao usar o ImobiZap, você não apenas impulsiona sua carreira como corretor, 
              mas também contribui para um mundo melhor. Isso é o ImobiZap CARE.
            </p>
            <Button size="lg" onClick={() => navigate('/planos')} className="gap-2">
              Conheça o Plano Autônomo
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-8 px-4 border-t">
          <div className="container mx-auto text-center">
            <p className="text-sm text-muted-foreground">
              ImobiZap CARE — Transformando o mercado imobiliário em um agente de mudança social.
            </p>
          </div>
        </footer>
      </div>
    </>
  );
};

export default Care;

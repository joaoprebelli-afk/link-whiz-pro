import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet";

const Termos = () => {
  const navigate = useNavigate();
  const currentDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  return (
    <>
      <Helmet>
        <title>Termos de Uso - ImobiZap</title>
        <meta name="description" content="Termos de Uso do ImobiZap - Marketplace que conecta corretores de imóveis e interessados." />
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
          <div className="container max-w-4xl mx-auto px-4 py-4 flex items-center">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>
          </div>
        </header>

        {/* Content */}
        <main className="container max-w-4xl mx-auto px-4 py-8 md:py-12">
          <article className="prose prose-slate max-w-none">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Termos de Uso
            </h1>
            <p className="text-muted-foreground mb-8">
              Última atualização: {currentDate}
            </p>

            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">1. Aceitação dos Termos</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Ao acessar e usar o ImobiZap, você concorda com estes termos. Se você não concordar com qualquer parte destes termos, não deve usar nossa plataforma.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">2. Sobre o ImobiZap</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Marketplace que conecta corretores de imóveis e interessados</li>
                  <li>Não somos intermediadores de negócios imobiliários</li>
                  <li>Facilitamos o contato direto via WhatsApp</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">3. Para Corretores de Imóveis</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Deve possuir CRECI ativo</li>
                  <li>Responsável pela veracidade das informações dos imóveis</li>
                  <li>Responsável pelo atendimento aos leads</li>
                  <li>Proibido uso para spam ou práticas fraudulentas</li>
                  <li>Leads captados são de sua propriedade</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">4. Para Interessados</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Dados fornecidos serão compartilhados com o corretor do imóvel</li>
                  <li>Contato será feito via WhatsApp</li>
                  <li>Não cobramos nada de interessados</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">5. Anúncios de Imóveis</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Corretores devem publicar informações verdadeiras</li>
                  <li>ImobiZap pode remover anúncios inadequados</li>
                  <li>Fotos e descrições devem ser do imóvel anunciado</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">6. Propriedade Intelectual</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Marca ImobiZap é propriedade da plataforma</li>
                  <li>Corretores mantêm direitos sobre suas fotos e descrições</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">7. Limitação de Responsabilidade</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>ImobiZap não se responsabiliza por negociações</li>
                  <li>Não verificamos documentação dos imóveis</li>
                  <li>Não garantimos fechamento de negócios</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">8. Modificações</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Podemos atualizar estes termos a qualquer momento. O uso continuado da plataforma significa aceitação das mudanças.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">9. Lei Aplicável</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Estes termos são regidos pelas leis brasileiras. Foro da comarca de São Paulo/SP.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">10. Contato</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Email: contato@imobizap.app</li>
                  <li>Dúvidas sobre os termos: suporte@imobizap.app</li>
                </ul>
              </div>
            </section>
          </article>
        </main>

        {/* Footer */}
        <footer className="border-t border-border py-6 mt-12">
          <div className="container max-w-4xl mx-auto px-4 text-center text-sm text-muted-foreground">
            © {new Date().getFullYear()} ImobiZap. Todos os direitos reservados.
          </div>
        </footer>
      </div>
    </>
  );
};

export default Termos;

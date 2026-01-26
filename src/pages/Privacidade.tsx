import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet";

const Privacidade = () => {
  const navigate = useNavigate();
  const currentDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  return (
    <>
      <Helmet>
        <title>Política de Privacidade - ImobiZap</title>
        <meta name="description" content="Política de Privacidade do ImobiZap - Como coletamos, usamos e protegemos seus dados conforme a LGPD." />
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
              Política de Privacidade
            </h1>
            <p className="text-muted-foreground mb-8">
              Última atualização: {currentDate}
            </p>

            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">1. Informações que Coletamos</h2>
                
                <h3 className="text-lg font-medium text-foreground mt-4 mb-2">1.1 De Corretores:</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li>Nome completo</li>
                  <li>CRECI (número e UF)</li>
                  <li>Email</li>
                  <li>Telefone/WhatsApp</li>
                  <li>Dados da imobiliária (opcional)</li>
                  <li>Localização (cidade)</li>
                </ul>

                <h3 className="text-lg font-medium text-foreground mt-4 mb-2">1.2 De Interessados:</h3>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li>Nome completo</li>
                  <li>Telefone/WhatsApp</li>
                  <li>Email (opcional)</li>
                  <li>Cidade e bairro de interesse (opcional)</li>
                  <li>Tipo de imóvel desejado (opcional)</li>
                  <li>Faixa de orçamento (opcional)</li>
                  <li>Observações/mensagens</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">2. Como Usamos Seus Dados</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li><strong>Conectar interessados com corretores:</strong> Compartilhamos seus dados com o corretor do imóvel de interesse</li>
                  <li><strong>Melhorar a plataforma:</strong> Análise de uso para melhorias</li>
                  <li><strong>Comunicações:</strong> Envio de informações importantes sobre sua conta</li>
                  <li><strong>Suporte:</strong> Responder suas dúvidas</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">3. Compartilhamento de Dados</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li><strong>Dados de leads:</strong> Compartilhados APENAS com o corretor do imóvel específico</li>
                  <li><strong>Não vendemos dados</strong> a terceiros</li>
                  <li><strong>Não fazemos spam</strong></li>
                  <li>Podemos compartilhar com autoridades quando exigido por lei</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">4. Base Legal (LGPD)</h2>
                <p className="text-muted-foreground mb-2">Processamos seus dados com base em:</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li><strong>Consentimento:</strong> Ao preencher formulários</li>
                  <li><strong>Execução de contrato:</strong> Serviços da plataforma</li>
                  <li><strong>Legítimo interesse:</strong> Melhorias e segurança</li>
                  <li><strong>Obrigação legal:</strong> Quando exigido por lei</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">5. Armazenamento e Segurança</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Dados armazenados em servidores seguros</li>
                  <li>Uso de criptografia para dados sensíveis</li>
                  <li>Acesso restrito aos dados</li>
                  <li>Retenção apenas pelo tempo necessário</li>
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">6. Seus Direitos (LGPD)</h2>
                <p className="text-muted-foreground mb-2">Você tem direito a:</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li><strong>Acessar</strong> seus dados</li>
                  <li><strong>Corrigir</strong> dados incorretos</li>
                  <li><strong>Excluir</strong> seus dados (direito ao esquecimento)</li>
                  <li><strong>Portabilidade</strong> dos dados</li>
                  <li><strong>Revogar consentimento</strong></li>
                  <li><strong>Opor-se</strong> ao processamento</li>
                </ul>
                <p className="text-muted-foreground mt-3">
                  Para exercer seus direitos: <a href="mailto:privacidade@imobizap.app" className="text-primary hover:underline">privacidade@imobizap.app</a>
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">7. Cookies</h2>
                <p className="text-muted-foreground mb-2">Utilizamos cookies para:</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Manter sua sessão ativa</li>
                  <li>Lembrar suas preferências</li>
                  <li>Análise de uso (Google Analytics)</li>
                </ul>
                <p className="text-muted-foreground mt-2">
                  Você pode desativar cookies no seu navegador.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">8. Dados de Menores</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Não coletamos intencionalmente dados de menores de 18 anos.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">9. Transferência Internacional</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Dados podem ser armazenados em servidores fora do Brasil, com proteções adequadas conforme exigido pela LGPD.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">10. Alterações nesta Política</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Podemos atualizar esta política. Mudanças significativas serão notificadas através da plataforma.
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">11. Encarregado de Dados (DPO)</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Para questões sobre privacidade: <a href="mailto:dpo@imobizap.app" className="text-primary hover:underline">dpo@imobizap.app</a>
                </p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-foreground mb-3">12. Contato</h2>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Email: <a href="mailto:privacidade@imobizap.app" className="text-primary hover:underline">privacidade@imobizap.app</a></li>
                  <li>WhatsApp: <a href="https://wa.me/14155909677" className="text-primary hover:underline">+1 (415) 590-9677</a></li>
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

export default Privacidade;

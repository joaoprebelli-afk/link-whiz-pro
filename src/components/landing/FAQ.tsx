import { useIsMobile } from "@/hooks/use-mobile";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "É realmente grátis por 30 dias?",
    answer: "Sim! Você pode usar todas as funcionalidades do ImobiZap por 30 dias sem pagar nada. Não pedimos cartão de crédito. Após o período de teste, o plano custa R$ 49/mês."
  },
  {
    question: "Preciso saber programar?",
    answer: "Não! O ImobiZap foi criado para corretores, não para desenvolvedores. Você configura tudo pelo celular ou computador, sem escrever uma linha de código. É como montar um perfil no Instagram, só que para imóveis."
  },
  {
    question: "Posso cancelar quando quiser?",
    answer: "Sim, você pode cancelar a qualquer momento sem multas ou taxas. Se cancelar, seu site continua funcionando até o fim do período pago."
  },
  {
    question: "Os leads ficam salvos?",
    answer: "Sim! Todos os leads que entrarem em contato ficam salvos no seu CRM dentro do ImobiZap. Você pode ver o histórico, adicionar observações e acompanhar o status de cada negociação."
  },
  {
    question: "Funciona no celular?",
    answer: "Sim! Tanto o seu site público quanto o painel de administração funcionam perfeitamente no celular. Você pode adicionar imóveis, responder leads e ver métricas direto do smartphone."
  },
  {
    question: "E se eu já tiver um site?",
    answer: "Você pode usar o ImobiZap como complemento! Muitos corretores usam o ImobiZap para compartilhar em redes sociais e materiais impressos, enquanto mantêm o site tradicional. O link do ImobiZap é mais fácil de compartilhar: imobizap.app/seu-nome"
  },
  {
    question: "Quantos imóveis posso cadastrar?",
    answer: "No plano atual você pode cadastrar até 8 imóveis ativos (2 em destaque + 6 regulares), cada um com até 10 fotos. Além disso, pode manter até 2 imóveis arquivados."
  },
  {
    question: "Como os leads chegam até mim?",
    answer: "Quando alguém clica no botão de contato do seu site, você recebe uma mensagem no WhatsApp com o nome da pessoa, o imóvel de interesse e a mensagem que ela escreveu. Tudo automático!"
  }
];

export const FAQ = () => {
  const isMobile = useIsMobile();

  // On mobile, first 3 open by default
  const defaultValue = isMobile
    ? ["item-0", "item-1", "item-2"]
    : undefined;

  return (
    <section className="py-8 md:py-20 px-4">
      <div className="container mx-auto max-w-3xl">
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            ❓ Perguntas Frequentes
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground">
            Tudo que você precisa saber antes de começar
          </p>
        </div>

        <Accordion
          type="multiple"
          defaultValue={defaultValue}
          className="w-full"
        >
          {faqs.map((faq, index) => (
            <AccordionItem key={index} value={`item-${index}`}>
              <AccordionTrigger className="text-left text-base sm:text-lg">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base leading-relaxed">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};

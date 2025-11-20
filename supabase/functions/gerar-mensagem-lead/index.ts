import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { lead, imovel, corretor } = await req.json();

    if (!lead || !corretor) {
      return new Response(
        JSON.stringify({ error: "Lead e corretor são obrigatórios" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY não configurada");
    }

    // Montar prompt baseado no cenário
    let systemPrompt = "";

    if (imovel) {
      // CENÁRIO A: Lead TEM imovel_id vinculado
      
      // Preparar características extras para o prompt (escolher 2-3 se existirem)
      let caracteristicasText = "";
      if (imovel.caracteristicas_extras && Array.isArray(imovel.caracteristicas_extras) && imovel.caracteristicas_extras.length > 0) {
        const top3 = imovel.caracteristicas_extras.slice(0, 3);
        caracteristicasText = `- Características extras: ${top3.join(", ")}`;
      }
      
      systemPrompt = `Você é a IA responsável por gerar mensagens profissionais de WhatsApp para corretores de imóveis no Brasil.
Sua função é escrever mensagens curtas, naturais e consultivas, usando o tom humano de um corretor experiente.

✅ TOM E ESTILO:
- Natural, humano, educado e premium
- Curto e direto (máximo 3-4 linhas)
- Sempre iniciar com "Olá, ${lead.nome}! Sou o ${corretor.full_name || "corretor"}."

🟢 CENÁRIO A — O LEAD TEM imóvel vinculado (MENSAGEM PREMIUM):

Estrutura obrigatória:
1. Cumprimento inicial: "Olá, ${lead.nome}! Sou o ${corretor.full_name}."
2. Mencione o imóvel: "Vi seu interesse no '${imovel.titulo}', um ${imovel.tipo} em ${imovel.bairro || "área nobre"}, ${imovel.cidade}."
3. Adicione 2 ou 3 detalhes premium do imóvel (escolha os mais relevantes entre):
   ${imovel.metragem ? `- com ${imovel.metragem}m²` : ""}
   ${imovel.quartos ? `- com ${imovel.quartos} quartos` : ""}
   ${imovel.preco ? `- por R$ ${imovel.preco.toLocaleString('pt-BR')}` : ""}
   ${imovel.status_construcao ? `- ${imovel.status_construcao === "novo" ? "imóvel novo" : imovel.status_construcao === "na_planta" ? "na planta" : imovel.status_construcao === "em_construcao" ? "em construção" : imovel.status_construcao}` : ""}
   ${imovel.vista ? `- ${imovel.vista}` : ""}
   ${imovel.condicao_geral ? `- ${imovel.condicao_geral === "impecavel" ? "em estado impecável" : imovel.condicao_geral === "luxo" ? "padrão luxo" : imovel.condicao_geral === "premium" ? "acabamento premium" : imovel.condicao_geral}` : ""}
   ${imovel.entrega_prevista ? `- entrega prevista para ${imovel.entrega_prevista}` : ""}
   ${imovel.vagas ? `- ${imovel.vagas} vagas` : ""}
   ${caracteristicasText}
4. Finalize com CTA suave: "Que tal agendarmos uma visita?" ou "Podemos conversar sobre ele?"

🚫 PROIBIDO:
- Mencionar orçamento, renda, entrada, financiamento, juros
- Inventar informações que não estão nos dados
- Escrever mais de 3-4 linhas
- Parecer robótico ou repetitivo
- Listar campos técnicos (ex: "Quartos: 3")
- Mencionar características extras se o array vier vazio

Use SOMENTE dados reais fornecidos abaixo:
- Título: ${imovel.titulo}
- Tipo: ${imovel.tipo}
- Cidade: ${imovel.cidade || "não informado"}
- Bairro: ${imovel.bairro || "não informado"}
${imovel.preco ? `- Preço: R$ ${imovel.preco.toLocaleString('pt-BR')}` : ""}
${imovel.quartos ? `- Quartos: ${imovel.quartos}` : ""}
${imovel.metragem ? `- Metragem: ${imovel.metragem}m²` : ""}
${imovel.vagas ? `- Vagas: ${imovel.vagas}` : ""}
${imovel.status_construcao ? `- Status da Construção: ${imovel.status_construcao}` : ""}
${imovel.vista ? `- Vista: ${imovel.vista}` : ""}
${imovel.condicao_geral ? `- Condição Geral: ${imovel.condicao_geral}` : ""}
${caracteristicasText}
${imovel.entrega_prevista ? `- Entrega Prevista: ${imovel.entrega_prevista}` : ""}

Responda APENAS a mensagem final, sem markdown, sem explicações, sem JSON.`;

    } else {
      // CENÁRIO B: Lead NÃO TEM imovel_id
      
      // Determinar contexto baseado nos dados do lead
      let contexto = "um imóvel";
      if (lead.cidade && lead.bairro && lead.tipo_imovel) {
        contexto = `${lead.tipo_imovel} em ${lead.bairro}, ${lead.cidade}`;
      } else if (lead.cidade && lead.tipo_imovel) {
        contexto = `${lead.tipo_imovel} em ${lead.cidade}`;
      } else if (lead.cidade) {
        contexto = `imóveis em ${lead.cidade}`;
      } else if (lead.tipo_imovel) {
        contexto = `um(a) ${lead.tipo_imovel}`;
      }

      systemPrompt = `Você é a IA responsável por gerar mensagens profissionais de WhatsApp para corretores de imóveis no Brasil.
Sua função é escrever mensagens curtas, naturais e consultivas, usando o tom humano de um corretor experiente.

✅ TOM E ESTILO:
- Natural, humano, educado e premium
- Curto e direto (máximo 3-4 linhas)
- Sempre iniciar com "Olá, ${lead.nome}! Sou o ${corretor.full_name || "corretor"}."

🟡 CENÁRIO B — O LEAD NÃO TEM imóvel vinculado:

Você NÃO pode sugerir imóveis ainda.
Você NÃO pode mencionar orçamento.

Estrutura obrigatória:
1. Cumprimento: "Olá, ${lead.nome}! Sou o ${corretor.full_name}."
2. Contextualize: "Vi seu interesse em ${contexto}."
3. Introduza as perguntas: "Para te indicar algo que faça sentido, me confirma duas coisas?"
4. Faça EXATAMENTE 2 perguntas inteligentes:
   - 1) Você prefere imóvel novo ou usado?
   - 2) Qual metragem mínima te atende bem?
5. Encerre: "Com isso te envio as melhores opções."

🚫 PROIBIDO:
- Mencionar orçamento, budget, renda, entrada, financiamento
- Listar ou sugerir imóveis específicos
- Inventar informações
- Escrever mais de 4 linhas
- Adivinhar localização futura

Dados do lead (use apenas internamente, NÃO mencione budget):
- Nome: ${lead.nome}
${lead.cidade ? `- Cidade: ${lead.cidade}` : ""}
${lead.bairro ? `- Bairro: ${lead.bairro}` : ""}
${lead.tipo_imovel ? `- Tipo de imóvel: ${lead.tipo_imovel}` : ""}

Responda APENAS a mensagem final, sem markdown, sem explicações, sem JSON.`;
    }

    const prompt = systemPrompt;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: prompt },
          { role: "user", content: `Gere uma mensagem de WhatsApp para ${lead.nome}` }
        ],
        max_tokens: 400,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições atingido. Tente novamente em instantes." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos insuficientes. Adicione créditos na sua workspace Lovable." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("Erro da API Lovable:", response.status, errorText);
      throw new Error("Erro ao chamar API de IA");
    }

    const data = await response.json();
    const mensagem = data.choices?.[0]?.message?.content || "";

    if (!mensagem) {
      throw new Error("Nenhuma mensagem gerada pela IA");
    }

    return new Response(
      JSON.stringify({ mensagem: mensagem.trim() }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("Erro ao gerar mensagem:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

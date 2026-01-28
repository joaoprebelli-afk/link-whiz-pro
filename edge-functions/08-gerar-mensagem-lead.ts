/**
 * Edge Function: gerar-mensagem-lead
 * Descrição: Gera mensagens personalizadas de WhatsApp para leads usando IA
 * CORS: Configurado para produção (imobizap.app)
 * Secrets necessários: LOVABLE_API_KEY
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

// ============ CORS Headers (Produção) ============
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://imobizap.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ============ Helpers ============
function capitalizeName(name: string): string {
  if (!name) return '';
  return name.split(' ').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  ).join(' ');
}

// ============ Main Handler ============
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { lead, imovel, corretor, tone } = await req.json();

    const leadNome = capitalizeName(lead?.nome || '');
    const corretorNome = capitalizeName(corretor?.full_name || 'corretor');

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

    // Define tone instructions based on selection
    let toneInstruction = "";
    switch (tone) {
      case 'formal':
        toneInstruction = `
TOM: FORMAL E PROFISSIONAL
- Use linguagem formal e respeitosa
- Trate por "senhor(a)" ou pelo nome completo
- Evite gírias, emojis e abreviações
- Seja objetivo e direto
- Exemplo: "Prezado(a) ${leadNome}, é um prazer..."`;
        break;
      case 'casual':
        toneInstruction = `
TOM: CASUAL E AMIGÁVEL
- Use linguagem leve e descontraída
- Pode usar emojis com moderação (1-2 no máximo)
- Seja simpático e acolhedor
- Use expressões como "oi", "tudo bem?", "que legal"
- Exemplo: "Oi ${leadNome}! Tudo bem? 😊"`;
        break;
      case 'objective':
        toneInstruction = `
TOM: OBJETIVO E DIRETO
- Vá direto ao ponto sem rodeios
- Sem cumprimentos longos
- Foco total na informação útil
- Máximo 2 linhas
- Exemplo: "${leadNome}, sobre o imóvel X..."`;
        break;
      default:
        toneInstruction = `
TOM: NATURAL E CONSULTIVO
- Equilíbrio entre formal e informal
- Educado mas não rígido
- Humano e acolhedor`;
    }

    let systemPrompt = "";

    if (imovel) {
      // SCENARIO A: Lead HAS imovel_id linked
      let caracteristicasText = "";
      if (imovel.caracteristicas_extras && Array.isArray(imovel.caracteristicas_extras) && imovel.caracteristicas_extras.length > 0) {
        const top3 = imovel.caracteristicas_extras.slice(0, 3);
        caracteristicasText = `- Características extras: ${top3.join(", ")}`;
      }
      
      systemPrompt = `Você é a IA responsável por gerar mensagens profissionais de WhatsApp para corretores de imóveis no Brasil.
Sua função é escrever mensagens curtas, naturais e consultivas.

${toneInstruction}

🟢 CENÁRIO A — O LEAD TEM imóvel vinculado (MENSAGEM PREMIUM):

Estrutura obrigatória:
1. Cumprimento inicial mencionando o corretor ${corretorNome}
2. Mencione o imóvel: "${imovel.titulo}", ${imovel.tipo} em ${imovel.bairro || "área nobre"}, ${imovel.cidade}
3. Adicione 2 ou 3 detalhes premium do imóvel (escolha os mais relevantes):
   ${imovel.metragem ? `- ${imovel.metragem}m²` : ""}
   ${imovel.quartos ? `- ${imovel.quartos} quartos` : ""}
   ${imovel.preco ? `- R$ ${imovel.preco.toLocaleString('pt-BR')}` : ""}
   ${imovel.status_construcao ? `- ${imovel.status_construcao === "novo" ? "imóvel novo" : imovel.status_construcao === "na_planta" ? "na planta" : imovel.status_construcao === "em_construcao" ? "em construção" : imovel.status_construcao}` : ""}
   ${imovel.vista ? `- ${imovel.vista}` : ""}
   ${imovel.condicao_geral ? `- ${imovel.condicao_geral === "impecavel" ? "em estado impecável" : imovel.condicao_geral === "luxo" ? "padrão luxo" : imovel.condicao_geral === "premium" ? "acabamento premium" : imovel.condicao_geral}` : ""}
   ${imovel.vagas ? `- ${imovel.vagas} vagas` : ""}
   ${caracteristicasText}
4. Finalize com CTA suave

DADOS DO LEAD:
- Nome: ${leadNome}

DADOS DO CORRETOR:
- Nome: ${corretorNome}

DADOS DO IMÓVEL:
- Título: ${imovel.titulo}
- Tipo: ${imovel.tipo}
- Cidade: ${imovel.cidade || "não informado"}
- Bairro: ${imovel.bairro || "não informado"}
${imovel.preco ? `- Preço: R$ ${imovel.preco.toLocaleString('pt-BR')}` : ""}
${imovel.quartos ? `- Quartos: ${imovel.quartos}` : ""}
${imovel.metragem ? `- Metragem: ${imovel.metragem}m²` : ""}
${imovel.vagas ? `- Vagas: ${imovel.vagas}` : ""}
${imovel.status_construcao ? `- Status: ${imovel.status_construcao}` : ""}
${imovel.vista ? `- Vista: ${imovel.vista}` : ""}
${caracteristicasText}

🚫 PROIBIDO:
- Mencionar orçamento, renda, entrada, financiamento
- Inventar informações
- Escrever mais de 4 linhas
- Parecer robótico

Responda APENAS a mensagem final, sem markdown, sem explicações, sem JSON.`;

    } else {
      // SCENARIO B: Lead does NOT have imovel_id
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
Sua função é escrever mensagens curtas, naturais e consultivas.

${toneInstruction}

🟡 CENÁRIO B — O LEAD NÃO TEM imóvel vinculado:

Você NÃO pode sugerir imóveis ainda.
Você NÃO pode mencionar orçamento.

Estrutura obrigatória:
1. Cumprimento mencionando o corretor ${corretorNome}
2. Contextualize: interesse em ${contexto}
3. Faça 2 perguntas qualificadoras:
   - Preferência: novo ou usado?
   - Metragem mínima desejada?
4. Encerre oferecendo ajuda

DADOS DO LEAD:
- Nome: ${leadNome}
${lead.cidade ? `- Cidade: ${lead.cidade}` : ""}
${lead.bairro ? `- Bairro: ${lead.bairro}` : ""}
${lead.tipo_imovel ? `- Tipo: ${lead.tipo_imovel}` : ""}

DADOS DO CORRETOR:
- Nome: ${corretorNome}

🚫 PROIBIDO:
- Mencionar orçamento, budget, renda, entrada, financiamento
- Sugerir imóveis específicos
- Inventar informações
- Escrever mais de 4 linhas

Responda APENAS a mensagem final, sem markdown, sem explicações, sem JSON.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Gere uma mensagem de WhatsApp para ${leadNome}` }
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

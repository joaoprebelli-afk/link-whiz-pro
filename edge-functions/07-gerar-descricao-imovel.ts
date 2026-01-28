/**
 * Edge Function: gerar-descricao-imovel
 * Descrição: Gera descrições de imóveis usando IA (Gemini via Lovable AI Gateway)
 * CORS: Configurado para produção (imobizap.app)
 * Secrets necessários: LOVABLE_API_KEY
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ============ CORS Headers (Produção) ============
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://imobizap.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ============ Main Handler ============
serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      titulo, 
      tipo, 
      quartos, 
      banheiros, 
      metragem, 
      cidade, 
      bairro, 
      preco,
      caracteristicas,
      andar,
      vagas,
      mobilia,
      status_construcao,
      vista,
      condicao_geral
    } = await req.json();

    // Validação básica
    if (!titulo || !tipo) {
      return new Response(
        JSON.stringify({ error: "Título e tipo são obrigatórios" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY não configurada");
    }

    // Montar contexto do imóvel para o prompt
    const detalhes: string[] = [];
    if (titulo) detalhes.push(`Título: ${titulo}`);
    if (tipo) detalhes.push(`Tipo: ${tipo}`);
    if (bairro && cidade) {
      detalhes.push(`Localização: ${bairro}, ${cidade}`);
    } else if (cidade) {
      detalhes.push(`Cidade: ${cidade}`);
    } else if (bairro) {
      detalhes.push(`Bairro: ${bairro}`);
    }
    if (preco) detalhes.push(`Preço: R$ ${Number(preco).toLocaleString('pt-BR')}`);
    if (metragem) detalhes.push(`Área: ${metragem}m²`);
    if (quartos !== null && quartos !== undefined) {
      detalhes.push(`Quartos: ${quartos === 0 ? 'Studio' : quartos}`);
    }
    if (banheiros) detalhes.push(`Banheiros: ${banheiros}`);
    if (andar) detalhes.push(`Andar: ${andar}º`);
    if (vagas) detalhes.push(`Vagas: ${vagas}`);
    if (mobilia) detalhes.push(`Mobília: ${mobilia}`);
    if (status_construcao) detalhes.push(`Status: ${status_construcao}`);
    if (condicao_geral) detalhes.push(`Condição: ${condicao_geral}`);
    if (vista) detalhes.push(`Vista: ${vista}`);
    if (caracteristicas && caracteristicas.length > 0) {
      detalhes.push(`Características: ${caracteristicas.join(', ')}`);
    }

    const dadosImovel = detalhes.join('\n- ');

    const prompt = `Você é um redator especializado em descrições de imóveis de alto padrão no Brasil.

Crie uma descrição atrativa e profissional para este imóvel:

DADOS DO IMÓVEL:
- ${dadosImovel}

INSTRUÇÕES:
1. Máximo 80 palavras (descrição curta e impactante)
2. Foque nos diferenciais e localização
3. Use linguagem persuasiva mas profissional
4. Destaque as características mais importantes
5. Termine com um call-to-action sutil sobre agendar visita
6. NÃO use emojis
7. NÃO use frases clichês como "oportunidade única", "não perca", "imperdível"
8. Escreva em português brasileiro natural

Exemplo de estrutura:
"[Frase impactante sobre o imóvel]. Este [tipo] de [área]m² em [bairro] oferece [principais características]. [Detalhe diferencial]. [Call-to-action sutil sobre agendar visita]."

Retorne APENAS a descrição, sem aspas, sem formatação extra, sem explicações.`;

    console.log('[gerar-descricao-imovel] Gerando descrição para:', titulo);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: "Você é um copywriter especialista em descrições de imóveis imobiliários brasileiros. Responda apenas com a descrição solicitada, sem formatação extra."
          },
          {
            role: "user",
            content: prompt
          }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns instantes." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos de IA esgotados. Por favor, adicione créditos." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      const errorText = await response.text();
      console.error("[gerar-descricao-imovel] Erro da API:", response.status, errorText);
      throw new Error("Erro ao gerar descrição");
    }

    const data = await response.json();
    const descricao = data.choices?.[0]?.message?.content?.trim();

    if (!descricao) {
      throw new Error("Resposta inválida da IA");
    }

    console.log('[gerar-descricao-imovel] Descrição gerada com sucesso');

    return new Response(
      JSON.stringify({ descricao }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("[gerar-descricao-imovel] Erro:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Erro ao processar requisição" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

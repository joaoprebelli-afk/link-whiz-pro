/**
 * Edge Function: refine-bio
 * Descrição: Refina bio de corretores com IA, gerando versões profissional e humana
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
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { bioText, cidade } = await req.json();
    
    if (!bioText || bioText.trim() === '') {
      return new Response(
        JSON.stringify({ error: "Bio vazia" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY não configurada");
    }

    const cidadeContext = cidade ? `A cidade onde atua é: ${cidade}` : "";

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
            content: `Você é um copywriter especialista em criar bios profissionais para corretores de imóveis.

Quando receber uma bio, reescreva-a em DUAS versões distintas, cada uma com MÁXIMO 60 PALAVRAS (3-4 linhas):

[VERSÃO PROFISSIONAL]
Tom confiante e formal, mostrando autoridade. Foque em resultados concretos e números específicos.${cidadeContext ? ` Mencione: ${cidade}.` : ""}

[VERSÃO HUMANA]
Tom empático e acessível, mostrando conexão genuína com clientes. Linguagem natural e acolhedora.${cidadeContext ? ` Mencione: ${cidade}.` : ""}

REGRAS CRÍTICAS:
- MÁXIMO 60 palavras por versão (3-4 linhas curtas)
- Foco em resultados concretos (anos de experiência, famílias atendidas, áreas)
- USE números específicos quando fornecidos na bio original
- NÃO invente dados, certificações ou números que não existem no texto
- Evite clichês: "sou apaixonado", "comprometido com excelência", "sonho da casa própria"
- Tom profissional mas direto

ESTRUTURA IDEAL (cada versão):
1. Especialidade + localização (1 frase)
2. Experiência quantificada (1 frase)
3. Diferencial ou promessa (1 frase)

EXEMPLO DE BOA BIO (58 palavras):
"Especialista em imóveis de alto padrão na Bay Area com 25 anos de experiência. Já auxiliei mais de 150 famílias a encontrarem o imóvel perfeito. Meu foco é conectar pessoas aos lares que merecem, com atendimento personalizado e resultados comprovados."

Retorne APENAS o JSON, sem markdown:
{
  "profissional": "texto da versão profissional (máx 60 palavras)",
  "humana": "texto da versão humana (máx 60 palavras)"
}`
          },
          {
            role: "user",
            content: `Reescreva esta bio de corretor:\n\n${bioText}`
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
      console.error("Erro da API Lovable AI:", response.status, errorText);
      throw new Error("Erro ao refinar bio");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new Error("Resposta inválida da IA");
    }

    // Parse JSON response
    let parsedVersions;
    try {
      // Remove markdown code blocks if present
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      parsedVersions = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error("Erro ao parsear resposta:", content);
      throw new Error("Formato de resposta inválido");
    }

    return new Response(
      JSON.stringify({ 
        profissional: parsedVersions.profissional,
        humana: parsedVersions.humana
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Erro em refine-bio:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Erro ao processar requisição" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

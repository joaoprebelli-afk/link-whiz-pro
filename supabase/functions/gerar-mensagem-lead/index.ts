import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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

    // Montar prompt dinâmico
    let promptParts = [
      "Você é um assistente que escreve mensagens curtas, claras e profissionais para WhatsApp entre corretores de imóveis e clientes.",
      "",
      "Dados do lead:",
      `- Nome: ${lead.nome || "não informado"}`,
    ];

    if (lead.cidade) promptParts.push(`- Cidade: ${lead.cidade}`);
    if (lead.bairro) promptParts.push(`- Bairro/Região: ${lead.bairro}`);
    if (lead.tipo_imovel) promptParts.push(`- Tipo de imóvel: ${lead.tipo_imovel}`);
    if (lead.budget) promptParts.push(`- Orçamento: R$ ${lead.budget.toLocaleString('pt-BR')}`);
    if (lead.observacoes) promptParts.push(`- Observações: ${lead.observacoes}`);

    promptParts.push("", `Dados do corretor:`, `- Nome: ${corretor.full_name || "Corretor"}`);

    if (imovel) {
      promptParts.push(
        "",
        "Dados do imóvel (ignore campos nulos, não liste nomes de campos, fale de forma natural):",
        `- Título: ${imovel.titulo}`,
        `- Cidade: ${imovel.cidade || "não informado"}`,
        `- Bairro: ${imovel.bairro || "não informado"}`,
        `- Preço: R$ ${imovel.preco.toLocaleString('pt-BR')}`,
      );
      
      if (imovel.quartos) promptParts.push(`- Quartos: ${imovel.quartos}`);
      if (imovel.banheiros) promptParts.push(`- Banheiros: ${imovel.banheiros}`);
      if (imovel.metragem) promptParts.push(`- Metragem: ${imovel.metragem}m²`);
      if (imovel.vagas) promptParts.push(`- Vagas: ${imovel.vagas}`);
      if (imovel.andar) promptParts.push(`- Andar: ${imovel.andar}`);
      if (imovel.mobilia) promptParts.push(`- Mobília: ${imovel.mobilia}`);
      if (imovel.walk_score) promptParts.push(`- Walk Score: ${imovel.walk_score}`);
      if (imovel.transporte_proximo) promptParts.push(`- Transporte próximo: ${imovel.transporte_proximo}`);
      if (imovel.condominio) promptParts.push(`- Condomínio: R$ ${imovel.condominio.toLocaleString('pt-BR')}`);
      if (imovel.iptu) promptParts.push(`- IPTU: R$ ${imovel.iptu.toLocaleString('pt-BR')}`);
      if (imovel.status) promptParts.push(`- Status: ${imovel.status}`);
      if (imovel.descricao) promptParts.push(`- Descrição: ${imovel.descricao}`);
      if (imovel.tags && Array.isArray(imovel.tags) && imovel.tags.length > 0) {
        promptParts.push(`- Tags/Características: ${imovel.tags.join(', ')}`);
      }
      
      // Contexto adicional (não mostrar na mensagem)
      if (imovel.latitude && imovel.longitude) {
        promptParts.push(`- Localização (contexto): lat ${imovel.latitude}, lng ${imovel.longitude}`);
      }
      if (imovel.is_featured) {
        promptParts.push(`- Imóvel em destaque`);
      }
    }

    promptParts.push(
      "",
      "Regras:",
      "- Se o lead veio de um imóvel específico, mencione o imóvel de forma natural e detalhada.",
      "- Transforme os dados técnicos em texto fluido e profissional (ex: '3 quartos, 2 banheiros, 85m²').",
      "- NUNCA liste campos como 'Quartos: 3'. Fale naturalmente: 'possui 3 quartos'.",
      "- Se houver condomínio e IPTU, mencione ambos de forma clara.",
      "- Se o status for 'na planta', 'entrega imediata', etc., mencione isso.",
      "- Se não houver imóvel, pergunte sobre preferências de região, tipo e orçamento.",
      "- Tom simpático, humano e profissional.",
      "- Máximo de 4 linhas (cerca de 250 caracteres).",
      "- Não seja formal demais.",
      "- Responda APENAS a mensagem, sem introdução ou explicação."
    );

    const prompt = promptParts.join("\n");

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
        temperature: 0.7,
        max_tokens: 350,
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

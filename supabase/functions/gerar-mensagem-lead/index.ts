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

    // Se não houver imóvel vinculado, buscar imóveis sugeridos
    let imoveisSugeridos = [];
    if (!imovel && corretor.id) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      // Montar query com filtros inteligentes
      let query = supabase
        .from("imoveis")
        .select("*")
        .eq("corretor_id", corretor.id)
        .eq("ativo", true);

      // Filtrar por cidade se o lead informou
      if (lead.cidade) {
        query = query.ilike("cidade", `%${lead.cidade}%`);
      }

      // Filtrar por bairro se o lead informou
      if (lead.bairro) {
        query = query.ilike("bairro", `%${lead.bairro}%`);
      }

      // Filtrar por orçamento (preço dentro de ±30% do budget)
      if (lead.budget) {
        const minPrice = lead.budget * 0.7;
        const maxPrice = lead.budget * 1.3;
        query = query.gte("preco", minPrice).lte("preco", maxPrice);
      }

      // Ordenar: featured primeiro, depois mais recentes
      query = query.order("is_featured", { ascending: false });
      query = query.order("created_at", { ascending: false });
      query = query.limit(3);

      const { data: imoveisEncontrados, error } = await query;

      if (!error && imoveisEncontrados && imoveisEncontrados.length > 0) {
        imoveisSugeridos = imoveisEncontrados;
      } else {
        // Se não encontrou nada com os filtros, buscar 3 imóveis ativos qualquer
        const { data: imoveisAtivos } = await supabase
          .from("imoveis")
          .select("*")
          .eq("corretor_id", corretor.id)
          .eq("ativo", true)
          .order("is_featured", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(3);

        if (imoveisAtivos && imoveisAtivos.length > 0) {
          imoveisSugeridos = imoveisAtivos;
        }
      }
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

    // Se houver imóvel vinculado (lead de imóvel específico)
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
    // Se houver imóveis sugeridos (lead sem imóvel vinculado)
    else if (imoveisSugeridos.length > 0) {
      promptParts.push(
        "",
        "Imóveis sugeridos para este lead (fale de forma consultiva e natural, apresentando as opções):",
      );

      imoveisSugeridos.forEach((im, idx) => {
        promptParts.push(`\nOpção ${idx + 1}:`);
        promptParts.push(`- Título: ${im.titulo}`);
        if (im.cidade || im.bairro) promptParts.push(`- Localização: ${[im.cidade, im.bairro].filter(Boolean).join(', ')}`);
        promptParts.push(`- Preço: R$ ${im.preco.toLocaleString('pt-BR')}`);
        if (im.quartos) promptParts.push(`- Quartos: ${im.quartos}`);
        if (im.banheiros) promptParts.push(`- Banheiros: ${im.banheiros}`);
        if (im.metragem) promptParts.push(`- Metragem: ${im.metragem}m²`);
        if (im.vagas) promptParts.push(`- Vagas: ${im.vagas}`);
        if (im.status) promptParts.push(`- Status: ${im.status}`);
        if (im.condominio) promptParts.push(`- Condomínio: R$ ${im.condominio.toLocaleString('pt-BR')}`);
        if (im.iptu) promptParts.push(`- IPTU: R$ ${im.iptu.toLocaleString('pt-BR')}`);
      });
    }

    promptParts.push(
      "",
      "Regras:",
    );

    if (imovel) {
      // Regras para lead com imóvel específico
      promptParts.push(
        "- Mencione o imóvel de forma natural e detalhada.",
        "- Transforme os dados técnicos em texto fluido e profissional (ex: '3 quartos, 2 banheiros, 85m²').",
        "- NUNCA liste campos como 'Quartos: 3'. Fale naturalmente: 'possui 3 quartos'.",
        "- Se houver condomínio e IPTU, mencione ambos de forma clara.",
        "- Se o status for 'na planta', 'entrega imediata', etc., mencione isso.",
      );
    } else if (imoveisSugeridos.length > 0) {
      // Regras para lead sem imóvel (com sugestões)
      promptParts.push(
        "- Seja consultivo e prestativo.",
        "- Mencione que separou opções que combinam com o que o lead busca (região, orçamento, tipo).",
        "- Apresente as opções de forma resumida mas atrativa (ex: 'apartamento de 3 quartos, 85m², R$ 450 mil').",
        "- NUNCA diga 'não encontrei' ou 'não temos'. Sempre apresente as opções disponíveis.",
        "- Inclua um CTA claro: 'Quer que eu te envie fotos?', 'Posso agendar uma visita?', 'Te mando os detalhes?'",
      );
    } else {
      // Fallback se não tiver nem imóvel nem sugestões
      promptParts.push(
        "- Pergunte sobre preferências de região, tipo de imóvel e orçamento.",
        "- Seja acolhedor e mostre interesse em ajudar a encontrar o imóvel ideal.",
      );
    }

    promptParts.push(
      "- Tom simpático, humano e profissional.",
      "- Máximo de 4 linhas (cerca de 300 caracteres).",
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

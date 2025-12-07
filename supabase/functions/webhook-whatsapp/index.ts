import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WhatsAppWebhookPayload {
  nome: string;
  telefone: string;
  mensagem: string;
  utm_source?: string; // Para detectar se veio de um link ImobiZap
}

// Função para validar se a mensagem é profissional
function isProfessionalMessage(message: string, hasUtmSource: boolean): boolean {
  // Se veio de um link do ImobiZap, é sempre profissional
  if (hasUtmSource) {
    return true;
  }

  // Lista de palavras-chave do mercado imobiliário
  const keywords = [
    'imobizap',
    'imovel',
    'imóvel',
    'apartamento',
    'casa',
    'aluguel',
    'alugar',
    'compra',
    'comprar',
    'venda',
    'vender',
    'visita',
    'visitar',
    'corretor',
    'corretora',
    'imobiliaria',
    'imobiliária',
    'interesse',
    'interessado',
    'interessada',
    'quarto',
    'quartos',
    'suite',
    'suíte',
    'garagem',
    'vaga',
    'condominio',
    'condomínio',
    'bairro',
    'zona',
    'metragem',
    'metro',
    'iptu',
    'financiamento',
    'entrada',
    'parcela',
    'negocio',
    'negócio',
    'proposta',
    'oferta'
  ];

  // Converter mensagem para minúsculas
  const lowerMessage = message.toLowerCase();

  // Verificar se contém alguma palavra-chave
  return keywords.some(keyword => lowerMessage.includes(keyword));
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[webhook-whatsapp] Received request:', req.method);

    // Only accept POST requests
    if (req.method !== 'POST') {
      console.log('[webhook-whatsapp] Method not allowed:', req.method);
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Parse request body
    const payload: WhatsAppWebhookPayload = await req.json();
    console.log('[webhook-whatsapp] Payload received:', {
      nome: payload.nome,
      telefone: payload.telefone,
      mensagem: payload.mensagem?.substring(0, 50) + '...'
    });

    // Validate required fields
    if (!payload.nome || !payload.telefone || !payload.mensagem) {
      console.log('[webhook-whatsapp] Missing required fields');
      return new Response(
        JSON.stringify({ error: 'Missing required fields: nome, telefone, mensagem' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Initialize Supabase client with service role key for admin access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Normalize phone number (remove non-digits)
    const normalizedPhone = payload.telefone.replace(/\D/g, '');
    console.log('[webhook-whatsapp] Normalized phone:', normalizedPhone);

    // Find corretor_id by matching phone number in links table
    const { data: linkData, error: linkError } = await supabase
      .from('links')
      .select('corretor_id')
      .eq('phone_number', normalizedPhone)
      .maybeSingle();

    if (linkError) {
      console.error('[webhook-whatsapp] Error finding corretor:', linkError);
      return new Response(
        JSON.stringify({ error: 'Database error while finding corretor' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!linkData) {
      console.log('[webhook-whatsapp] No corretor found for phone:', normalizedPhone);
      return new Response(
        JSON.stringify({ 
          error: 'No corretor found for this phone number',
          message: 'Nenhum corretor vinculado a este número'
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const corretorId = linkData.corretor_id;
    console.log('[webhook-whatsapp] Found corretor_id:', corretorId);

    // Validar se a mensagem é profissional
    const hasUtmSource = !!payload.utm_source;
    const isProMesage = isProfessionalMessage(payload.mensagem, hasUtmSource);
    
    console.log('[webhook-whatsapp] Message validation:', {
      hasUtmSource,
      isProfessional: isProMesage,
      messagePreview: payload.mensagem.substring(0, 50)
    });

    if (!isProMesage) {
      console.log('[webhook-whatsapp] Message ignored - not professional');
      return new Response(
        JSON.stringify({ 
          success: false,
          ignored: true,
          message: 'Mensagem ignorada — não parece ser um contato de cliente',
          reason: 'Message does not contain professional keywords or UTM source'
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Create lead automatically
    const { data: leadData, error: leadError } = await supabase
      .from('leads')
      .insert({
        corretor_id: corretorId,
        nome: payload.nome,
        telefone: payload.telefone,
        mensagem_inicial: payload.mensagem,
        origem: 'WhatsApp',
        status: 'Novo'
      })
      .select()
      .single();

    if (leadError) {
      console.error('[webhook-whatsapp] Error creating lead:', leadError);
      return new Response(
        JSON.stringify({ error: 'Failed to create lead', details: leadError.message }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('[webhook-whatsapp] Lead created successfully:', leadData.id);

    // Return success response
    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Lead created successfully',
        lead_id: leadData.id
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('[webhook-whatsapp] Unexpected error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

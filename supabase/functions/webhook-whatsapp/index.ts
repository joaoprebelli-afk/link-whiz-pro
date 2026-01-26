import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-signature, x-webhook-timestamp',
};

interface WhatsAppWebhookPayload {
  nome: string;
  telefone: string;
  mensagem: string;
  utm_source?: string;
}

// Rate limiting: track requests per phone number
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

function isRateLimited(phoneNumber: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(phoneNumber);
  
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(phoneNumber, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  
  if (entry.count >= RATE_LIMIT_MAX) {
    return true;
  }
  
  entry.count++;
  return false;
}

// HMAC signature validation
async function validateSignature(
  payload: string,
  signature: string | null,
  timestamp: string | null,
  secret: string
): Promise<boolean> {
  if (!signature || !timestamp) {
    return false;
  }
  
  // Check timestamp is within 5 minutes to prevent replay attacks
  const timestampMs = parseInt(timestamp, 10);
  const now = Date.now();
  if (isNaN(timestampMs) || Math.abs(now - timestampMs) > 5 * 60 * 1000) {
    console.log('[webhook-whatsapp] Timestamp validation failed: too old or invalid');
    return false;
  }
  
  // Compute expected signature
  const message = `${timestamp}.${payload}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  return signature === expectedSignature;
}

// Phone number format validation (Brazilian format)
function isValidPhoneNumber(phone: string): boolean {
  const normalized = phone.replace(/\D/g, '');
  // Brazilian phones: 10-11 digits (with area code)
  // International: 12-13 digits (with country code 55)
  return normalized.length >= 10 && normalized.length <= 13 && /^\d+$/.test(normalized);
}

// Validate input fields
function validateInput(payload: WhatsAppWebhookPayload): { valid: boolean; error?: string } {
  if (!payload.nome || typeof payload.nome !== 'string' || payload.nome.trim().length < 2 || payload.nome.length > 100) {
    return { valid: false, error: 'Invalid name: must be 2-100 characters' };
  }
  
  if (!payload.telefone || !isValidPhoneNumber(payload.telefone)) {
    return { valid: false, error: 'Invalid phone number format' };
  }
  
  if (!payload.mensagem || typeof payload.mensagem !== 'string' || payload.mensagem.trim().length < 1 || payload.mensagem.length > 1000) {
    return { valid: false, error: 'Invalid message: must be 1-1000 characters' };
  }
  
  return { valid: true };
}

// Função para validar se a mensagem é profissional
function isProfessionalMessage(message: string, hasUtmSource: boolean): boolean {
  if (hasUtmSource) {
    return true;
  }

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

  const lowerMessage = message.toLowerCase();
  return keywords.some(keyword => lowerMessage.includes(keyword));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[webhook-whatsapp] Received request:', req.method);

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

    // Get raw body for signature validation
    const rawBody = await req.text();
    
    // Validate HMAC signature if WEBHOOK_SECRET is configured
    const webhookSecret = Deno.env.get('WEBHOOK_WHATSAPP_SECRET');
    if (webhookSecret) {
      const signature = req.headers.get('x-webhook-signature');
      const timestamp = req.headers.get('x-webhook-timestamp');
      
      const isValid = await validateSignature(rawBody, signature, timestamp, webhookSecret);
      if (!isValid) {
        console.log('[webhook-whatsapp] Invalid signature or missing auth headers');
        return new Response(
          JSON.stringify({ error: 'Unauthorized: Invalid signature' }),
          { 
            status: 401, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
      console.log('[webhook-whatsapp] Signature validated successfully');
    } else {
      console.warn('[webhook-whatsapp] WARNING: WEBHOOK_WHATSAPP_SECRET not configured - running without authentication');
    }

    // Parse request body
    let payload: WhatsAppWebhookPayload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON payload' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }
    
    console.log('[webhook-whatsapp] Payload received:', {
      nome: payload.nome,
      telefone: payload.telefone,
      mensagem: payload.mensagem?.substring(0, 50) + '...'
    });

    // Validate input fields
    const validation = validateInput(payload);
    if (!validation.valid) {
      console.log('[webhook-whatsapp] Validation failed:', validation.error);
      return new Response(
        JSON.stringify({ error: validation.error }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Rate limiting check
    const normalizedPhone = payload.telefone.replace(/\D/g, '');
    if (isRateLimited(normalizedPhone)) {
      console.log('[webhook-whatsapp] Rate limit exceeded for:', normalizedPhone);
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded. Try again later.' }),
        { 
          status: 429, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('[webhook-whatsapp] Normalized phone:', normalizedPhone);

    // Initialize Supabase client with service role key for admin access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find corretor_id by matching phone number in links table
    // FIXED: Use whatsapp_number instead of phone_number (column was renamed)
    const { data: linkData, error: linkError } = await supabase
      .from('links')
      .select('corretor_id')
      .eq('whatsapp_number', normalizedPhone)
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
    const isProMessage = isProfessionalMessage(payload.mensagem, hasUtmSource);
    
    console.log('[webhook-whatsapp] Message validation:', {
      hasUtmSource,
      isProfessional: isProMessage,
      messagePreview: payload.mensagem.substring(0, 50)
    });

    if (!isProMessage) {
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
        nome: payload.nome.trim(),
        telefone: normalizedPhone,
        mensagem_inicial: payload.mensagem.trim(),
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
        error: 'Internal server error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
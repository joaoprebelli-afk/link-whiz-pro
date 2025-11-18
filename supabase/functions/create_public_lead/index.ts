import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request body
    const body = await req.json();
    const { corretor_id, nome, telefone, cidade, bairro, tipo_imovel, budget, observacoes, imovel_id } = body;

    // Validate required fields
    if (!corretor_id || !nome || !telefone) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: corretor_id, nome, telefone' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build automatic mensagem_inicial
    let mensagem_inicial = 'Lead público pelo perfil: quer ser contactado';
    if (cidade) mensagem_inicial += `, cidade = ${cidade}`;
    if (bairro) mensagem_inicial += `, bairro = ${bairro}`;
    if (tipo_imovel) mensagem_inicial += `, tipo de imóvel = ${tipo_imovel}`;
    if (budget) mensagem_inicial += `, orçamento ≈ R$ ${budget}`;
    mensagem_inicial += '.';

    // Parse budget to numeric if provided
    const budgetNumeric = budget ? parseFloat(budget.toString().replace(/[^0-9.]/g, '')) : null;

    // Insert lead into database
    const { data, error } = await supabase
      .from('leads')
      .insert({
        corretor_id,
        nome: nome.trim(),
        telefone: telefone.trim(),
        cidade: cidade?.trim() || null,
        bairro: bairro?.trim() || null,
        tipo_imovel: tipo_imovel || null,
        mensagem_inicial,
        origem: 'Página pública - Quero ser contactado',
        status: 'Novo',
        observacoes: observacoes?.trim() || null,
        budget: budgetNumeric,
        valor_entrada: null,
        financiamento_aprovado: false,
        interest: null,
        last_contact_at: null,
        next_follow_up: null,
        priority: 'media',
        auto_action: null,
        origin_logo: 'public',
        prospect_date: new Date().toISOString(),
        follow_up_notes: null,
        imovel_id: imovel_id || null,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Database error:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to create lead', details: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Lead created successfully:', data.id);

    return new Response(
      JSON.stringify({ success: true, lead_id: data.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in create_public_lead function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

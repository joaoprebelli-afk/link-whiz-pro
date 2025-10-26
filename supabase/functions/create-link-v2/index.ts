// create-link-v2 — Nova versão simplificada para criação de links
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CreateLinkRequest {
  slug: string;
  whatsapp_number?: string;
  message?: string;
  email_profissional?: string;
  type?: 'primary' | 'alias' | 'vanity';
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from JWT token
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Autorização não fornecida');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Não autorizado');
    }

    console.log('✅ User authenticated:', user.id);

    // Parse request body
    const { slug, whatsapp_number, message, email_profissional, type }: CreateLinkRequest = await req.json();

    if (!slug) {
      return new Response(
        JSON.stringify({ error: 'Slug é obrigatório' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!whatsapp_number) {
      return new Response(
        JSON.stringify({ error: 'WhatsApp é obrigatório' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if slug is already taken
    const { data: existingLink } = await supabase
      .from('links')
      .select('slug')
      .eq('slug', slug)
      .maybeSingle();

    if (existingLink) {
      return new Response(
        JSON.stringify({ error: 'Este link já está em uso.' }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user email if email_profissional is not provided
    let finalEmail = email_profissional;
    if (!finalEmail) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email')
        .eq('id', user.id)
        .single();
      
      finalEmail = profile?.email || null;
    }

    // Default values
    const linkType = type || 'primary';
    const linkMessage = message || 'Olá! Vi seu anúncio e gostaria de mais informações.';

    // Create the new link
    const { data: newLink, error: insertError } = await supabase
      .from('links')
      .insert({
        user_id: user.id,
        slug,
        whatsapp_number,
        message: linkMessage,
        email_profissional: finalEmail,
        is_primary: linkType === 'primary',
        type: linkType,
      })
      .select()
      .single();

    if (insertError) {
      console.error('❌ Error creating link:', insertError);
      
      // Handle duplicate slug error
      if (insertError.code === '23505') {
        return new Response(
          JSON.stringify({ error: 'Este link já está em uso.' }),
          { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw insertError;
    }

    console.log('✅ Novo link criado:', newLink.slug);

    return new Response(
      JSON.stringify({ data: newLink }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('❌ Error in create-link-v2:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Erro ao criar link' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

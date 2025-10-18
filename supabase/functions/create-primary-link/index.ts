// ⚠️ DEPRECATED — Esta função está obsoleta
// Use create-link-v2 para criar novos links
// Mantida apenas para retrocompatibilidade temporária

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CreateLinkRequest {
  slug: string;
  phone_number: string;
  message?: string;
  email_profissional?: string;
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

    console.log('User authenticated:', user.id);

    // Parse request body
    const { slug, phone_number, message, email_profissional }: CreateLinkRequest = await req.json();

    if (!slug || !phone_number) {
      return new Response(
        JSON.stringify({ error: 'Slug e número de telefone são obrigatórios' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Normalize phone number - remove all non-digit characters
    const normalizedPhone = phone_number.replace(/\D/g, '');
    console.log('Normalized phone:', normalizedPhone);

    // Check if this phone number already has a primary link
    const { data: existingLinks, error: searchError } = await supabase
      .from('links')
      .select('id, user_id, phone_number')
      .eq('is_primary', true);

    if (searchError) {
      console.error('Error searching for existing links:', searchError);
      throw new Error('Erro ao verificar números existentes');
    }

    console.log('Found existing links:', existingLinks?.length || 0);

    // Check if any of the existing links has the same normalized phone number
    const duplicateLink = existingLinks?.find(link => {
      const existingNormalized = link.phone_number.replace(/\D/g, '');
      return existingNormalized === normalizedPhone;
    });

    if (duplicateLink) {
      console.log('Duplicate phone number found for user:', duplicateLink.user_id);
      return new Response(
        JSON.stringify({ 
          error: 'Este número de WhatsApp já está a ser usado por outra conta ImobiZap. Se esta conta é sua, por favor, faça o login com o e-mail correto.' 
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate vCard content
    const fullName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Corretor';
    const emailToUse = email_profissional || user.email || '';
    const vcardContent = `BEGIN:VCARD
VERSION:3.0
FN:${fullName}
EMAIL:${emailToUse}
TEL;TYPE=CELL:${phone_number}
URL:https://imobizap.app/${slug}
ORG:ImobiZap
TITLE:Corretor(a) de Imóveis
NOTE:Contato gerado via ImobiZap
END:VCARD`;

    // Upload vCard to storage
    const vcardFileName = `${user.id}/${slug}.vcf`;
    const { error: uploadError } = await supabase.storage
      .from('vcards')
      .upload(vcardFileName, new Blob([vcardContent], { type: 'text/vcard' }), {
        contentType: 'text/vcard',
        upsert: true,
      });

    if (uploadError) {
      console.error('Error uploading vCard:', uploadError);
      // Continue without vCard - not critical
    }

    // Get public URL for vCard
    const { data: { publicUrl } } = supabase.storage
      .from('vcards')
      .getPublicUrl(vcardFileName);

    // Create the new primary link
    const { data: newLink, error: insertError } = await supabase
      .from('links')
      .insert({
        user_id: user.id,
        slug,
        phone_number,
        message: message || null,
        email_profissional: email_profissional || null,
        is_primary: true,
        vcard_url: publicUrl,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating link:', insertError);
      throw insertError;
    }

    console.log('Link created successfully:', newLink.id);

    return new Response(
      JSON.stringify({ data: newLink }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in create-primary-link:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Erro ao criar link' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// create-link-v2 — Nova versão simplificada para criação de links
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CreateLinkRequest {
  slug: string;
  whatsapp_number?: string;
  message?: string;
  email_profissional?: string;
  email?: string;
  type?: "primary" | "alias" | "vanity";
  user_id?: string; // ignored - derived from auth token
  full_name?: string;
  profissao?: string;
  photo_url?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from JWT token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Autorização não fornecida");
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error("Não autorizado");
    }

    console.log("✅ User authenticated:", user.id);

    // Parse request body
    const { 
      slug, 
      whatsapp_number, 
      message, 
      email_profissional, 
      email, 
      type,
      full_name,
      profissao,
      photo_url 
    }: CreateLinkRequest = await req.json();
    
    console.log("create-link-v2 payload:", { 
      slug, 
      whatsapp_number, 
      message, 
      email_profissional, 
      email, 
      type,
      full_name,
      profissao,
      photo_url
    });

    // Validate required fields
    if (!full_name || full_name.trim() === "") {
      return new Response(JSON.stringify({ error: "Nome completo é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!slug || slug.trim() === "") {
      return new Response(JSON.stringify({ error: "Slug é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!whatsapp_number || whatsapp_number.trim() === "") {
      return new Response(JSON.stringify({ error: "WhatsApp é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!profissao || profissao.trim() === "") {
      return new Response(JSON.stringify({ error: "Profissão é obrigatória" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Normalize slug (convert spaces to hyphens)
    const normalizedSlug = slug
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\-_.]/g, "")
      .trim();

    console.log("Normalized slug:", normalizedSlug);

    // Check if slug is already taken
    const { data: existingLink } = await supabase
      .from("links")
      .select("slug")
      .eq("slug", normalizedSlug)
      .maybeSingle();

    if (existingLink) {
      return new Response(JSON.stringify({ error: "slug_exists" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get email, prioritizing explicit param
    let finalEmail = email_profissional || email || null;
    if (!finalEmail) {
      const { data: profile } = await supabase.from("profiles").select("email").eq("id", user.id).maybeSingle();
      finalEmail = profile?.email || null;
    }

    // Default values
    const linkType = type || "primary";
    const linkMessage = message || "Olá! Estou interessado em saber mais sobre seus imóveis.";

    // Update or create profile data
    const profileUpdateData: any = {
      full_name: full_name.trim(),
      email: finalEmail,
      whatsapp_number,
      profissao: profissao.trim()
    };

    if (photo_url) {
      profileUpdateData.profile_photo = photo_url;
      profileUpdateData.avatar_url = photo_url;
    }

    if (message) {
      profileUpdateData.whatsapp_message = message;
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update(profileUpdateData)
      .eq("id", user.id);

    if (profileError) {
      console.error("❌ Error updating profile:", profileError);
      throw new Error("Erro ao atualizar perfil");
    }

    console.log("✅ Profile updated successfully");

    // Create the new link
    const { data: newLink, error: insertError } = await supabase
      .from("links")
      .insert({
        user_id: user.id,
        slug: normalizedSlug,
        whatsapp_number,
        message: linkMessage,
        email_profissional: finalEmail,
        is_primary: linkType === "primary",
        type: linkType,
      })
      .select()
      .single();

    if (insertError) {
      console.error("❌ Error creating link:", insertError);

      // Handle duplicate slug error
      if (insertError.code === "23505") {
        return new Response(JSON.stringify({ error: "slug_exists" }), {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      throw insertError;
    }

    console.log("✅ Novo link criado:", newLink.slug);

    return new Response(
      JSON.stringify({ 
        success: true,
        slug: newLink.slug, 
        link_id: newLink.id, 
        profile_id: user.id,
        whatsapp_number: newLink.whatsapp_number 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error: any) {
    console.error("❌ Error in create-link-v2:", error);
    console.error("Erro ao criar link:", error?.message);
    return new Response(JSON.stringify({ error: error?.message || "Erro ao criar link" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

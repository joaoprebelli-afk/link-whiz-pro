/**
 * Edge Function: create-link-v2
 * Descrição: Cria novo link/perfil para corretor durante onboarding
 * CORS: Configurado para produção (imobizap.app)
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// ============ CORS Headers (Produção) ============
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://imobizap.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ============ Zod Validation Schema ============
const createLinkSchema = z.object({
  full_name: z.string().min(3).max(100),
  slug: z.string().min(3).max(50).regex(/^[a-z0-9-_.]+$/),
  whatsapp_number: z.string().regex(/^\+\d{1,4}\d{10,11}$/),
  profissao: z.string().min(3).max(100),
  email_profissional: z.string().email().optional().or(z.literal("")),
  message: z.string().max(500).optional()
});

// ============ Types ============
interface CreateLinkRequest {
  slug: string;
  whatsapp_number?: string;
  message?: string;
  email_profissional?: string;
  email?: string;
  type?: "primary" | "alias" | "vanity";
  corretor_id?: string;
  full_name?: string;
  profissao?: string;
  photo_url?: string;
  gender?: "M" | "F" | null;
}

// ============ Main Handler ============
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

    // Parse and validate request body with Zod
    const body: CreateLinkRequest = await req.json();
    
    console.log('Received request body:', {
      has_full_name: !!body.full_name,
      has_slug: !!body.slug,
      has_whatsapp: !!body.whatsapp_number,
      has_profissao: !!body.profissao,
      has_photo_url: !!body.photo_url,
      corretor_id: user.id
    });
    
    try {
      createLinkSchema.parse({
        full_name: body.full_name?.trim(),
        slug: body.slug?.trim(),
        whatsapp_number: body.whatsapp_number?.trim(),
        profissao: body.profissao?.trim(),
        email_profissional: body.email_profissional?.trim() || "",
        message: body.message?.trim() || ""
      });
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        console.error('Validation error:', validationError.errors);
        return new Response(JSON.stringify({ 
          error: "Dados inválidos", 
          details: validationError.errors 
        }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const { 
      slug, 
      whatsapp_number, 
      message, 
      email_profissional, 
      email, 
      type,
      full_name,
      profissao,
      photo_url,
      gender
    } = body;

    // Normalize slug (convert spaces to hyphens)
    const normalizedSlug = slug
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\-_.]/g, "")
      .trim();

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

    // Check if WhatsApp is already registered (prevent duplicates)
    if (whatsapp_number) {
      const { data: existingWhatsApp } = await supabase
        .from("links")
        .select("whatsapp_number")
        .eq("whatsapp_number", whatsapp_number)
        .maybeSingle();

      if (existingWhatsApp) {
        console.log('WhatsApp already exists:', whatsapp_number);
        return new Response(JSON.stringify({ error: "whatsapp_exists" }), {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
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
      full_name: (full_name || "").trim(),
      email: finalEmail,
      whatsapp_number,
      profissao: (profissao || "").trim()
    };

    if (gender !== undefined) {
      profileUpdateData.gender = gender;
    }

    if (photo_url) {
      profileUpdateData.profile_photo = photo_url;
      profileUpdateData.avatar_url = photo_url;
      console.log('Setting profile photo:', photo_url);
    }

    if (message) {
      profileUpdateData.whatsapp_message = message;
    }

    console.log('Updating profile with data:', profileUpdateData);

    const { error: profileError } = await supabase
      .from("profiles")
      .update(profileUpdateData)
      .eq("id", user.id);

    if (profileError) {
      console.error('Profile update error:', profileError);
      throw new Error("Erro ao atualizar perfil");
    }

    // Create the new link
    console.log('Creating link with slug:', normalizedSlug);
    
    const { data: newLink, error: insertError } = await supabase
      .from("links")
      .insert({
        corretor_id: user.id,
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
      console.error('Link insert error:', insertError);
      // Handle duplicate slug error
      if (insertError.code === "23505") {
        return new Response(JSON.stringify({ error: "slug_exists" }), {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      throw insertError;
    }

    console.log('Link created successfully:', newLink.id);

    // Verify the link was created by querying it back
    const { data: verifyLink } = await supabase
      .from("links")
      .select("*")
      .eq("id", newLink.id)
      .single();
    
    console.log('Link verification:', verifyLink);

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
    console.error('Edge function error:', error);
    return new Response(JSON.stringify({ error: error?.message || "Erro ao criar link" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

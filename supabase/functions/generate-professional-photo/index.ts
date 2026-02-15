import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://imobizap.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BASE64_SIZE = 5 * 1024 * 1024 * 1.37; // ~5MB in base64

function getPromptByGender(gender: string | null): string {
  if (gender === "F") {
    return "Transform this selfie into a professional corporate headshot photo for a Brazilian female real estate agent. She should be wearing an elegant blazer or professional dress. Add subtle natural makeup enhancement and improve lighting to soft professional studio lighting. Use a clean neutral gray or soft gradient background. CRITICAL: Do not alter the person's facial features, skin color, age, or body shape. Keep their natural appearance and identity exactly the same. Only change clothing, background, lighting, and add subtle makeup.";
  }
  if (gender === "M") {
    return "Transform this selfie into a professional corporate headshot photo for a Brazilian male real estate agent. He should be wearing a modern dark business suit with a subtle tie. Improve lighting to soft professional studio lighting. Use a clean neutral gray or soft gradient background. CRITICAL: Do not alter the person's facial features, skin color, age, or body shape. Keep their natural appearance and identity exactly the same. Only change clothing, background, and lighting.";
  }
  return "Transform this selfie into a professional corporate headshot photo for a Brazilian real estate agent. The person should be wearing professional business attire appropriate for their appearance. Improve lighting to soft professional studio lighting. Use a clean neutral gray or soft gradient background. CRITICAL: Do not alter the person's facial features, skin color, age, or body shape. Keep their natural appearance and identity exactly the same. Only change clothing, background, and lighting.";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Token de autenticação não fornecido." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Token inválido ou expirado." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse body
    const { image, mimeType, gender: requestGender } = await req.json();

    if (!image || !mimeType) {
      return new Response(JSON.stringify({ error: "Imagem e tipo são obrigatórios." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      return new Response(JSON.stringify({ error: "Formato de imagem não suportado. Use JPEG, PNG ou WebP." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (image.length > MAX_BASE64_SIZE) {
      return new Response(JSON.stringify({ error: "Imagem muito grande. Máximo 5MB." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Rate limiting
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await supabase
      .from("ai_photo_generations")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", twentyFourHoursAgo);

    if (countError) {
      console.error("Rate limit check error:", countError);
    }

    if ((count ?? 0) >= 3) {
      return new Response(JSON.stringify({ error: "Você atingiu o limite de 3 fotos por dia. Tente novamente amanhã." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Resolve gender
    let gender = requestGender ?? null;
    if (gender === undefined || gender === null) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("gender")
        .eq("id", user.id)
        .single();
      gender = profile?.gender ?? null;
    }

    // Call Gemini
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) {
      console.error("GEMINI_API_KEY not configured");
      return new Response(JSON.stringify({ error: "Serviço de IA temporariamente indisponível." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = getPromptByGender(gender);
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${geminiApiKey}`;

    const geminiResponse = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { inlineData: { mimeType, data: image } },
            { text: prompt },
          ],
        }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      }),
    });

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      console.error("Gemini API error:", geminiResponse.status, errText);
      return new Response(JSON.stringify({ error: "Erro ao processar a imagem com IA. Tente novamente." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const geminiData = await geminiResponse.json();

    // Extract generated image
    let generatedImageData: string | null = null;
    let generatedMimeType = "image/jpeg";

    const parts = geminiData?.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData) {
          generatedImageData = part.inlineData.data;
          generatedMimeType = part.inlineData.mimeType || "image/jpeg";
          break;
        }
      }
    }

    if (!generatedImageData) {
      console.error("No image in Gemini response:", JSON.stringify(geminiData).substring(0, 500));
      return new Response(JSON.stringify({ error: "A IA não conseguiu gerar a foto. Tente com outra selfie." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Convert base64 to Uint8Array and upload
    const binaryStr = atob(generatedImageData);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    const ext = generatedMimeType.includes("png") ? "png" : "jpg";
    const filePath = `${user.id}/professional-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, bytes, {
        contentType: generatedMimeType,
        upsert: true,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return new Response(JSON.stringify({ error: "Erro ao salvar a foto gerada. Tente novamente." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { publicUrl } } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);

    // Record generation for rate limiting
    await supabase.from("ai_photo_generations").insert({ user_id: user.id });

    return new Response(JSON.stringify({
      success: true,
      imageUrl: publicUrl,
      message: "Foto profissional gerada com sucesso!",
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(JSON.stringify({ error: "Erro inesperado. Tente novamente." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

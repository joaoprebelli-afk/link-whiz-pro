/**
 * Edge Function: send_push_notification
 * Descrição: Envia push notifications via Web Push API para tokens armazenados
 * CORS: Configurado para produção (imobizap.app)
 * Secrets necessários: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============ CORS Headers (Produção) ============
const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://imobizap.app',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// ============ Types ============
interface PushPayload {
  corretor_id: string;
  title: string;
  body: string;
  url?: string;
}

// ============ Main Handler ============
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { corretor_id, title, body, url }: PushPayload = await req.json();

    console.log("Enviando push notification para:", corretor_id);

    // Buscar tokens do usuário
    const { data: tokens, error: tokensError } = await supabase
      .from("push_tokens")
      .select("token")
      .eq("corretor_id", corretor_id);

    if (tokensError) {
      console.error("Erro ao buscar tokens:", tokensError);
      throw tokensError;
    }

    if (!tokens || tokens.length === 0) {
      console.log("Nenhum token de push encontrado para o usuário");
      return new Response(
        JSON.stringify({ success: true, message: "No tokens found" }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Preparar dados da notificação
    const notification = {
      title,
      body,
      url: url || "https://imobizap.app/app",
    };

    // Enviar notificação para cada token
    const results = await Promise.allSettled(
      tokens.map(async (tokenRecord) => {
        try {
          const subscription = JSON.parse(tokenRecord.token);
          
          // Enviar usando Web Push API
          const response = await fetch(subscription.endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "TTL": "86400",
            },
            body: JSON.stringify({
              notification: {
                title: notification.title,
                body: notification.body,
                icon: "/favicon.png",
                data: { url: notification.url },
              },
            }),
          });

          if (!response.ok) {
            console.error("Erro ao enviar push:", response.status, response.statusText);
            
            // Se o token estiver inválido (410 Gone), remover do banco
            if (response.status === 410) {
              await supabase
                .from("push_tokens")
                .delete()
                .eq("token", tokenRecord.token);
            }
          }

          return { success: response.ok };
        } catch (error) {
          console.error("Erro ao processar token:", error);
          return { success: false, error };
        }
      })
    );

    const successCount = results.filter(r => r.status === "fulfilled" && r.value.success).length;
    
    console.log(`Push notifications enviadas: ${successCount}/${tokens.length}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        sent: successCount, 
        total: tokens.length 
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Erro no send_push_notification:", error);
    
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

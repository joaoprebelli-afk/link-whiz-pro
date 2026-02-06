import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const totalSlots = 30;

    // Count profiles with plan = 'pro' or subscription_status = 'active' as early adopters
    const { count, error } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("plan", "pro");

    if (error) {
      console.error("Error counting early adopters:", error);
    }

    const earlyAdoptersCount = count ?? 0;
    const remainingSlots = Math.max(0, totalSlots - earlyAdoptersCount);

    console.log(`Early adopters: ${earlyAdoptersCount}, remaining: ${remainingSlots}`);

    return new Response(
      JSON.stringify({
        remaining_slots: remainingSlots,
        total_slots: totalSlots,
        early_adopters_count: earlyAdoptersCount,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});

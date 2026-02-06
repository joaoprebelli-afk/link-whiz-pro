import { createClient } from '@supabase/supabase-js';

const EXTERNAL_SUPABASE_URL = 'https://tqnibsnrtgufafznqbez.supabase.co';
const EXTERNAL_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRxbmlic25ydGd1ZmFmem5xYmV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzg2OTQ3MTQsImV4cCI6MjA1NDI3MDcxNH0.6te9KPjGCqOoT0-wFLHyfX5s7QL7HipbTdq8vGCfge8';

// Use this client for all external Supabase operations
// import { supabaseExternal } from "@/integrations/supabase/externalClient";
export const supabaseExternal = createClient(EXTERNAL_SUPABASE_URL, EXTERNAL_SUPABASE_ANON_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
});

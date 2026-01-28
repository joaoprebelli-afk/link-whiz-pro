/**
 * Edge Function: share-profile
 * Descrição: Gera HTML com Open Graph tags para compartilhamento de perfis de corretores
 * CORS: Aberto (para crawlers)
 * Secrets necessários: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ============ CORS Headers ============
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============ Types ============
interface OgData {
  title: string;
  description: string;
  imageUrl: string;
  canonicalUrl: string;
}

// ============ Helpers ============
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function generateOgData(profile: any, profileSlug: string, reviewsCount: number, averageRating: number): OgData {
  const baseUrl = 'https://imobizap.app';
  const name = profile.full_name || 'Corretor';
  
  // Build title based on cidade availability
  let title: string;
  if (profile.cidade) {
    title = `${name} • Corretor em ${profile.cidade}`;
  } else {
    title = `${name} • Corretor de Imóveis`;
  }

  // Build description based on reviews count
  let description: string;
  if (reviewsCount >= 5) {
    const ratingFormatted = averageRating.toFixed(1).replace('.', ',');
    description = `⭐ ${ratingFormatted} • ${reviewsCount} avaliações\nConheça o corretor ${name}. Veja avaliações, contatos e todos os imóveis anunciados.`;
  } else {
    description = `Conheça o corretor ${name}. Veja avaliações, contatos e todos os imóveis anunciados.`;
  }

  // Get profile image: prefer avatar_url, then profile_photo, then fallback
  const imageUrl = profile.avatar_url 
    || profile.profile_photo 
    || `${baseUrl}/og-default-profile.png`;

  const canonicalUrl = `${baseUrl}/${profileSlug}`;

  return {
    title,
    description,
    imageUrl,
    canonicalUrl,
  };
}

function generateHtml(ogData: OgData): string {
  const escapedTitle = escapeHtml(ogData.title);
  const escapedDescription = escapeHtml(ogData.description);
  const escapedImageUrl = escapeHtml(ogData.imageUrl);
  const escapedCanonicalUrl = escapeHtml(ogData.canonicalUrl);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapedTitle}</title>
  <meta name="description" content="${escapedDescription}">
  
  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="website">
  <meta property="og:url" content="${escapedCanonicalUrl}">
  <meta property="og:title" content="${escapedTitle}">
  <meta property="og:description" content="${escapedDescription}">
  <meta property="og:image" content="${escapedImageUrl}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:site_name" content="ImobiZap">
  <meta property="og:locale" content="pt_BR">
  
  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${escapedCanonicalUrl}">
  <meta name="twitter:title" content="${escapedTitle}">
  <meta name="twitter:description" content="${escapedDescription}">
  <meta name="twitter:image" content="${escapedImageUrl}">
  
  <!-- Canonical -->
  <link rel="canonical" href="${escapedCanonicalUrl}">
  
  <!-- Favicon -->
  <link rel="icon" type="image/png" href="https://imobizap.app/favicon.png">
  
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      text-align: center;
      padding: 20px;
    }
    .container { max-width: 400px; }
    .spinner {
      width: 40px;
      height: 40px;
      border: 3px solid rgba(255,255,255,0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 20px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    h1 { font-size: 1.25rem; margin-bottom: 10px; }
    p { opacity: 0.9; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="container">
    <div class="spinner"></div>
    <h1>Redirecionando...</h1>
    <p>Você será levado para o perfil do corretor.</p>
  </div>
  <script>
    window.location.href = "${escapedCanonicalUrl}";
  </script>
</body>
</html>`;
}

function generateNotFoundHtml(): Response {
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Perfil não encontrado | ImobiZap</title>
  <meta name="description" content="Este perfil não está mais disponível.">
  <meta property="og:title" content="Perfil não encontrado | ImobiZap">
  <meta property="og:description" content="Este perfil não está mais disponível.">
  <meta property="og:image" content="https://imobizap.app/og-default-profile.png">
  <link rel="icon" type="image/png" href="https://imobizap.app/favicon.png">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: #f3f4f6;
      color: #374151;
      text-align: center;
      padding: 20px;
    }
    .container { max-width: 400px; }
    h1 { font-size: 1.5rem; margin-bottom: 10px; }
    p { color: #6b7280; }
    a {
      display: inline-block;
      margin-top: 20px;
      padding: 12px 24px;
      background: #10b981;
      color: white;
      text-decoration: none;
      border-radius: 8px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Perfil não encontrado</h1>
    <p>Este perfil não está mais disponível ou foi removido.</p>
    <a href="https://imobizap.app">Ir para o ImobiZap</a>
  </div>
</body>
</html>`;

  return new Response(html, {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

// ============ Main Handler ============
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const profileSlug = pathParts[pathParts.length - 1];

    // Detect social media crawlers via User-Agent
    const userAgent = req.headers.get('user-agent') || '';
    const isSocialCrawler = /WhatsApp|facebookexternalhit|Facebot|Twitterbot|LinkedInBot|Discordbot|Slackbot|TelegramBot|Pinterest|Googlebot/i.test(userAgent);

    console.log('Share profile request for slug:', profileSlug, '| User-Agent:', userAgent.substring(0, 100), '| Is crawler:', isSocialCrawler);

    if (!profileSlug) {
      return new Response('Profile slug is required', { status: 400 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find the link by slug to get corretor_id
    const { data: link, error: linkError } = await supabase
      .from('links')
      .select('corretor_id, slug')
      .eq('slug', profileSlug)
      .in('type', ['primary', 'vanity'])
      .maybeSingle();

    if (linkError) {
      console.error('Error fetching link:', linkError);
      return new Response('Error fetching profile', { status: 500 });
    }

    if (!link) {
      console.log('Profile link not found:', profileSlug);
      if (isSocialCrawler) {
        return generateNotFoundHtml();
      }
      return new Response(null, {
        status: 302,
        headers: { 'Location': 'https://imobizap.app' },
      });
    }

    // Fetch profile data
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, full_name, cidade, avatar_url, profile_photo')
      .eq('id', link.corretor_id)
      .maybeSingle();

    if (profileError) {
      console.error('Error fetching profile:', profileError);
      return new Response('Error fetching profile data', { status: 500 });
    }

    if (!profile) {
      console.log('Profile not found for corretor_id:', link.corretor_id);
      if (isSocialCrawler) {
        return generateNotFoundHtml();
      }
      return new Response(null, {
        status: 302,
        headers: { 'Location': 'https://imobizap.app' },
      });
    }

    // Fetch real reviews data for this corretor - using public view that hides sensitive data
    const { data: reviews, error: reviewsError } = await supabase
      .from('public_reviews')
      .select('rating')
      .eq('corretor_id', profile.id);

    let reviewsCount = 0;
    let averageRating = 0;

    if (!reviewsError && reviews && reviews.length > 0) {
      reviewsCount = reviews.length;
      const totalRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
      averageRating = totalRating / reviewsCount;
    }

    console.log('Reviews data for profile:', profile.id, '| Count:', reviewsCount, '| Average:', averageRating.toFixed(1));

    // Build the public SPA URL
    const publicUrl = `https://imobizap.app/${profileSlug}`;

    // For human users (normal browsers), immediately redirect to SPA
    if (!isSocialCrawler) {
      console.log('Human user detected, redirecting to:', publicUrl);
      return new Response(null, {
        status: 302,
        headers: { 'Location': publicUrl },
      });
    }

    // For social media crawlers, return HTML with OG tags
    const ogData = generateOgData(profile, profileSlug, reviewsCount, averageRating);
    const html = generateHtml(ogData);

    console.log('Crawler detected, returning OG HTML for profile:', profileSlug);

    return new Response(html, {
      status: 200,
      headers: new Headers({
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      }),
    });

  } catch (error) {
    console.error('Unexpected error in share-profile:', error);
    return new Response('Internal server error', { status: 500 });
  }
});

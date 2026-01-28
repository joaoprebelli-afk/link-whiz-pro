/**
 * Edge Function: share-property
 * Descrição: Gera HTML com Open Graph tags para compartilhamento de imóveis em redes sociais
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
  redirectUrl: string;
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

function generateOgData(imovel: any, profileSlug: string, propertySlug: string): OgData {
  const baseUrl = 'https://imobizap.app';
  
  // Format price
  const formattedPrice = typeof imovel.preco === 'number'
    ? imovel.preco.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        maximumFractionDigits: 0,
      })
    : '';

  // Determine property type text
  let tipoTexto = '';
  if (imovel.tipo) {
    const quartos = imovel.quartos || 0;
    if (quartos === 0 || quartos === 1) {
      tipoTexto = 'Studio';
    } else if (quartos >= 2) {
      tipoTexto = `Apartamento de ${quartos} quartos`;
    } else {
      tipoTexto = imovel.tipo;
    }
  }

  // Build title
  let title = imovel.titulo || 'Imóvel';
  if (tipoTexto && formattedPrice) {
    title = `${imovel.titulo}! ${tipoTexto} a ${formattedPrice}, venha conferir!`;
  } else if (formattedPrice) {
    title = `${imovel.titulo} – ${formattedPrice}`;
  }

  // Build description
  const detalhes = [
    imovel.banheiros ? `${imovel.banheiros} banheiro${imovel.banheiros > 1 ? 's' : ''}` : null,
    imovel.vagas ? `${imovel.vagas} vaga${imovel.vagas > 1 ? 's' : ''}` : null,
    imovel.metragem ? `${imovel.metragem}m²` : null,
  ].filter(Boolean).join(' • ');

  const locationText = [imovel.bairro, imovel.cidade].filter(Boolean).join(', ');
  
  const descriptionParts = [tipoTexto, locationText, detalhes].filter(Boolean);
  const description = descriptionParts.length > 0 
    ? descriptionParts.join(' • ')
    : 'Confira este imóvel no ImobiZap';

  // Get cover image
  const imageUrl = imovel.foto_capa 
    || (imovel.fotos && imovel.fotos.length > 0 ? imovel.fotos[0] : null)
    || `${baseUrl}/og-default-property.png`;

  const redirectUrl = `${baseUrl}/${profileSlug}/${propertySlug}`;
  const canonicalUrl = `${baseUrl}/share/property/${propertySlug}`;

  return {
    title,
    description,
    imageUrl,
    redirectUrl,
    canonicalUrl,
  };
}

function generateHtml(ogData: OgData): string {
  const escapedTitle = escapeHtml(ogData.title);
  const escapedDescription = escapeHtml(ogData.description);
  const escapedImageUrl = escapeHtml(ogData.imageUrl);
  const escapedRedirectUrl = escapeHtml(ogData.redirectUrl);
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
    <p>Você será levado para a página do imóvel.</p>
  </div>
  <script>
    window.location.href = "${escapedRedirectUrl}";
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
  <title>Imóvel não encontrado | ImobiZap</title>
  <meta name="description" content="Este imóvel não está mais disponível.">
  <meta property="og:title" content="Imóvel não encontrado | ImobiZap">
  <meta property="og:description" content="Este imóvel não está mais disponível.">
  <meta property="og:image" content="https://imobizap.app/og-default-property.png">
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
    <h1>Imóvel não encontrado</h1>
    <p>Este imóvel não está mais disponível ou foi removido.</p>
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
    const propertySlug = pathParts[pathParts.length - 1];

    // Detect social media crawlers via User-Agent
    const userAgent = req.headers.get('user-agent') || '';
    const isSocialCrawler = /WhatsApp|facebookexternalhit|Facebot|Twitterbot|LinkedInBot|Discordbot|Slackbot|TelegramBot|Pinterest|Googlebot/i.test(userAgent);

    console.log('Share property request for slug:', propertySlug, '| User-Agent:', userAgent.substring(0, 100), '| Is crawler:', isSocialCrawler);

    if (!propertySlug) {
      return new Response('Property slug is required', { status: 400 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch property by slug
    const { data: imovel, error: imovelError } = await supabase
      .from('imoveis')
      .select('*')
      .eq('slug', propertySlug)
      .eq('ativo', true)
      .maybeSingle();

    if (imovelError) {
      console.error('Error fetching property:', imovelError);
      return new Response('Error fetching property', { status: 500 });
    }

    if (!imovel) {
      console.log('Property not found:', propertySlug);
      if (isSocialCrawler) {
        return generateNotFoundHtml();
      }
      return new Response(null, {
        status: 302,
        headers: { 'Location': 'https://imobizap.app' },
      });
    }

    // Fetch corretor's profile slug
    const { data: link, error: linkError } = await supabase
      .from('links')
      .select('slug')
      .eq('corretor_id', imovel.corretor_id)
      .eq('type', 'primary')
      .maybeSingle();

    if (linkError) {
      console.error('Error fetching corretor link:', linkError);
      return new Response('Error fetching corretor data', { status: 500 });
    }

    const profileSlug = link?.slug || '';
    
    if (!profileSlug) {
      console.log('Corretor profile slug not found for corretor_id:', imovel.corretor_id);
      if (isSocialCrawler) {
        return generateNotFoundHtml();
      }
      return new Response(null, {
        status: 302,
        headers: { 'Location': 'https://imobizap.app' },
      });
    }

    // Build the public SPA URL
    const publicUrl = `https://imobizap.app/${profileSlug}/${propertySlug}`;

    // For human users (normal browsers), immediately redirect to SPA
    if (!isSocialCrawler) {
      console.log('Human user detected, redirecting to:', publicUrl);
      return new Response(null, {
        status: 302,
        headers: { 'Location': publicUrl },
      });
    }

    // For social media crawlers, return HTML with OG tags
    const ogData = generateOgData(imovel, profileSlug, propertySlug);
    const html = generateHtml(ogData);

    console.log('Crawler detected, returning OG HTML for:', propertySlug);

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
    console.error('Unexpected error in share-property:', error);
    return new Response('Internal server error', { status: 500 });
  }
});

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";
import { Resend } from "https://esm.sh/resend@4.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function createEmailText(lead: any, corretor: any, imovel: any | null): string {
  const telefone_limpo = lead.telefone.replace(/\D/g, '');
  const origemTexto = imovel 
    ? `Página do imóvel: ${imovel.titulo}`
    : 'Página pública do seu perfil';

  let text = `Novo lead recebido pelo ImobiZap

Olá, ${corretor?.full_name ? corretor.full_name.split(' ')[0] : 'Corretor'}! Você recebeu um novo contato através do seu link.

Resumo do Lead:
- Nome: ${lead.nome}
- Telefone: ${lead.telefone}
- Origem: ${origemTexto}
`;

  // Detalhes adicionais
  const detalhes: string[] = [];
  if (lead.cidade) detalhes.push(`- Cidade: ${lead.cidade}`);
  if (lead.bairro) detalhes.push(`- Bairro: ${lead.bairro}`);
  if (lead.tipo_imovel) detalhes.push(`- Tipo de imóvel: ${lead.tipo_imovel}`);
  if (lead.budget) detalhes.push(`- Orçamento: ${formatCurrency(lead.budget)}`);

  if (detalhes.length > 0) {
    text += `
Detalhes Adicionais:
${detalhes.join('\n')}
`;
  }

  if (lead.observacoes) {
    text += `
Observações:
${lead.observacoes}
`;
  }

  text += `
Responda este lead o mais rápido possível.
WhatsApp direto: https://wa.me/${telefone_limpo}

ImobiZap – Plano Autônomo`;

  return text;
}

function createEmailHTML(lead: any, corretor: any, imovel: any | null): string {
  const telefone_limpo = lead.telefone.replace(/\D/g, '');
  const imovelUrl = imovel?.slug && corretor?.slug 
    ? `https://imobizap.app/${corretor.slug}/${imovel.slug}`
    : null;

  const origemTexto = imovel 
    ? `Página do imóvel: ${imovel.titulo}`
    : 'Página pública do seu perfil';

  // Detalhes adicionais do lead (só mostrar se existirem)
  const detalhesAdicionais: string[] = [];
  if (lead.cidade) detalhesAdicionais.push(`<tr style="background-color: #2a2a2a;"><td style="padding: 12px; color: #a1a1aa; font-size: 14px; font-weight: 500; border-bottom: 1px solid #3f3f46;">Cidade</td><td style="padding: 12px; color: #fafafa; font-size: 14px; border-bottom: 1px solid #3f3f46;">${lead.cidade}</td></tr>`);
  if (lead.bairro) detalhesAdicionais.push(`<tr style="background-color: #1f1f1f;"><td style="padding: 12px; color: #a1a1aa; font-size: 14px; font-weight: 500; border-bottom: 1px solid #3f3f46;">Bairro / Região</td><td style="padding: 12px; color: #fafafa; font-size: 14px; border-bottom: 1px solid #3f3f46;">${lead.bairro}</td></tr>`);
  if (lead.tipo_imovel) detalhesAdicionais.push(`<tr style="background-color: #2a2a2a;"><td style="padding: 12px; color: #a1a1aa; font-size: 14px; font-weight: 500; border-bottom: 1px solid #3f3f46;">Tipo de Imóvel</td><td style="padding: 12px; color: #fafafa; font-size: 14px; border-bottom: 1px solid #3f3f46;">${lead.tipo_imovel}</td></tr>`);
  if (lead.budget) detalhesAdicionais.push(`<tr style="background-color: #1f1f1f;"><td style="padding: 12px; color: #a1a1aa; font-size: 14px; font-weight: 500; border-bottom: 1px solid #3f3f46;">Orçamento</td><td style="padding: 12px; color: #fafafa; font-size: 14px; border-bottom: 1px solid #3f3f46;">${formatCurrency(lead.budget)}</td></tr>`);

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Novo Lead - ImobiZap</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0a;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0a; padding: 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #18181b; border-radius: 8px; overflow: hidden; border: 1px solid #27272a;">
              
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); padding: 30px 40px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 600;">
                    Novo cliente interessado
                  </h1>
                </td>
              </tr>

              <!-- Saudação -->
              <tr>
                <td style="padding: 30px 40px 0 40px;">
                  <p style="margin: 0; color: #fafafa; font-size: 16px; line-height: 1.6;">
                    Olá${corretor?.full_name ? `, <strong>${corretor.full_name.split(' ')[0]}</strong>` : ''}! Você recebeu um novo lead pelo ImobiZap.
                  </p>
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding: 30px 40px 40px 40px;">
                  
                  <!-- Lead Info - Resumo Rápido -->
                  <div style="margin-bottom: 30px;">
                    <h2 style="margin: 0 0 20px 0; color: #fafafa; font-size: 18px; font-weight: 600;">
                      Resumo do Lead
                    </h2>
                    <table width="100%" cellpadding="8" cellspacing="0" style="border: 1px solid #3f3f46; border-radius: 6px;">
                      <tr style="background-color: #2a2a2a;">
                        <td style="padding: 12px; color: #a1a1aa; font-size: 14px; font-weight: 500; border-bottom: 1px solid #3f3f46;">Nome</td>
                        <td style="padding: 12px; color: #fafafa; font-size: 14px; font-weight: 600; border-bottom: 1px solid #3f3f46;">${lead.nome}</td>
                      </tr>
                      <tr style="background-color: #1f1f1f;">
                        <td style="padding: 12px; color: #a1a1aa; font-size: 14px; font-weight: 500; border-bottom: 1px solid #3f3f46;">WhatsApp</td>
                        <td style="padding: 12px; color: #fafafa; font-size: 14px; border-bottom: 1px solid #3f3f46;">
                          <a href="https://wa.me/${telefone_limpo}" style="color: #4ade80; text-decoration: none; font-weight: 500;">${lead.telefone}</a>
                        </td>
                      </tr>
                      <tr style="background-color: #2a2a2a;">
                        <td style="padding: 12px; color: #a1a1aa; font-size: 14px; font-weight: 500;">Origem</td>
                        <td style="padding: 12px; color: #fafafa; font-size: 14px;">${origemTexto}</td>
                      </tr>
                    </table>
                  </div>

                  ${detalhesAdicionais.length > 0 ? `
                  <!-- Detalhes Adicionais -->
                  <div style="margin-bottom: 30px;">
                    <h2 style="margin: 0 0 20px 0; color: #fafafa; font-size: 18px; font-weight: 600;">
                      Detalhes Adicionais
                    </h2>
                    <table width="100%" cellpadding="8" cellspacing="0" style="border: 1px solid #3f3f46; border-radius: 6px;">
                      ${detalhesAdicionais.join('')}
                    </table>
                  </div>
                  ` : ''}

                  ${imovel ? `
                  <!-- Property Info -->
                  <div style="margin-bottom: 30px;">
                    <h2 style="margin: 0 0 20px 0; color: #fafafa; font-size: 18px; font-weight: 600;">
                      Imóvel de Interesse
                    </h2>
                    <div style="border: 1px solid #3f3f46; border-radius: 6px; padding: 20px; background-color: #1f1f1f;">
                      <h3 style="margin: 0 0 12px 0; color: #fafafa; font-size: 16px; font-weight: 600;">
                        ${imovel.titulo}
                      </h3>
                      <p style="margin: 0 0 16px 0; color: #4ade80; font-size: 20px; font-weight: 700;">
                        ${formatCurrency(imovel.preco)}
                      </p>
                      ${imovel.bairro || imovel.cidade ? `
                        <p style="margin: 0 0 12px 0; color: #a1a1aa; font-size: 14px;">
                          ${[imovel.bairro, imovel.cidade].filter(Boolean).join(' - ')}
                        </p>
                      ` : ''}
                      <div style="margin-top: 12px;">
                        ${imovel.metragem ? `<span style="color: #a1a1aa; font-size: 14px; margin-right: 16px;">${imovel.metragem}m²</span>` : ''}
                        ${imovel.quartos ? `<span style="color: #a1a1aa; font-size: 14px; margin-right: 16px;">${imovel.quartos} quartos</span>` : ''}
                        ${imovel.banheiros ? `<span style="color: #a1a1aa; font-size: 14px; margin-right: 16px;">${imovel.banheiros} banheiros</span>` : ''}
                        ${imovel.vagas ? `<span style="color: #a1a1aa; font-size: 14px;">${imovel.vagas} vagas</span>` : ''}
                      </div>
                      ${imovelUrl ? `
                        <div style="margin-top: 20px;">
                          <a href="${imovelUrl}" style="display: inline-block; background-color: #27272a; color: #fafafa; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500; font-size: 14px; border: 1px solid #3f3f46;">
                            Ver Imóvel Completo
                          </a>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                  ` : ''}

                  ${lead.observacoes ? `
                  <!-- Observações -->
                  <div style="margin-bottom: 30px;">
                    <h2 style="margin: 0 0 12px 0; color: #fafafa; font-size: 18px; font-weight: 600;">
                      Observações
                    </h2>
                    <p style="margin: 0; color: #a1a1aa; font-size: 14px; line-height: 1.6; padding: 16px; background-color: #1f1f1f; border-left: 4px solid #4ade80; border-radius: 4px;">
                      ${lead.observacoes}
                    </p>
                  </div>
                  ` : ''}

                  <!-- CTA -->
                  <div style="text-align: center; padding: 24px; background-color: #14532d; border-radius: 6px;">
                    <p style="margin: 0 0 16px 0; color: #bbf7d0; font-size: 15px; font-weight: 500;">
                      Responda este lead o mais rápido possível!
                    </p>
                    <a href="https://wa.me/${telefone_limpo}" style="display: inline-block; background-color: #25D366; color: #ffffff; padding: 14px 36px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 15px;">
                      Enviar WhatsApp agora
                    </a>
                  </div>

                </td>
              </tr>

              <!-- Footer Premium -->
              <tr>
                <td style="background-color: #1f1f1f; padding: 30px 40px; text-align: center; border-top: 1px solid #27272a;">
                  <p style="margin: 0 0 12px 0; color: #fafafa; font-size: 16px; font-weight: 600;">
                    ImobiZap
                  </p>
                  <p style="margin: 0; color: #71717a; font-size: 13px; line-height: 1.6;">
                    Este lead foi gerado automaticamente pelo ImobiZap – Plano Autônomo.<br/>
                    Em breve você terá ainda mais recursos de automação e IA para acelerar suas vendas.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

serve(async (req) => {
  console.log('[create_public_lead] função chamada');
  const hasKey = !!Deno.env.get('RESEND_API_KEY');
  console.log('[create_public_lead] RESEND_API_KEY existe?', hasKey);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse request body
    const body = await req.json();
    const { 
      corretor_id, 
      nome, 
      telefone, 
      cidade, 
      bairro, 
      tipo_imovel, 
      budget, 
      observacoes, 
      imovel_id,
      // New tracking fields
      intent,
      source,
      corretor_slug,
      property_slug,
      property_title,
      origin
    } = body;

    // Log incoming request with tracking info
    console.log('[LEAD_FLOW] incoming request:', { 
      corretor_id, 
      intent, 
      source, 
      property_slug: property_slug || 'no-property',
      imovel_id: imovel_id || 'none'
    });

    // Validate required fields
    if (!corretor_id || !nome || !telefone) {
      console.error('[LEAD_FLOW] missing required fields');
      return new Response(
        JSON.stringify({ error: 'Missing required fields: corretor_id, nome, telefone' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check leads limit (250 leads max for Plano Corretor Autônomo)
    const PLAN_AUTONOMO_LEADS_LIMIT = 250;
    const { count: currentLeadsCount, error: countError } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('corretor_id', corretor_id);

    if (countError) {
      console.error('Error counting leads:', countError);
    } else if (currentLeadsCount !== null && currentLeadsCount >= PLAN_AUTONOMO_LEADS_LIMIT) {
      console.log(`Lead limit reached for corretor ${corretor_id}: ${currentLeadsCount}/${PLAN_AUTONOMO_LEADS_LIMIT}`);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'leads_limit_reached',
          message: 'Este corretor atingiu o limite de leads do plano atual. Fale diretamente com ele pelo WhatsApp para continuar o atendimento.'
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build automatic mensagem_inicial with tracking info
    let mensagem_inicial = `Lead público - ${source || 'unknown_source'}`;
    if (intent === 'WHATSAPP') mensagem_inicial += ' (WhatsApp)';
    if (property_title) mensagem_inicial += ` | Imóvel: ${property_title}`;
    if (cidade) mensagem_inicial += `, cidade = ${cidade}`;
    if (bairro) mensagem_inicial += `, bairro = ${bairro}`;
    if (tipo_imovel) mensagem_inicial += `, tipo de imóvel = ${tipo_imovel}`;
    if (budget) mensagem_inicial += `, orçamento ≈ R$ ${budget}`;
    mensagem_inicial += '.';

    // Parse budget to numeric if provided
    const budgetNumeric = budget ? parseFloat(budget.toString().replace(/[^0-9.]/g, '')) : null;

    // Use origin from request or build default
    const origemFinal = origin || 'Página pública - Quero ser contactado';

    // Insert lead into database
    const { data, error } = await supabase
      .from('leads')
      .insert({
        corretor_id,
        nome: nome.trim(),
        telefone: telefone.trim(),
        cidade: cidade?.trim() || null,
        bairro: bairro?.trim() || null,
        tipo_imovel: tipo_imovel || null,
        mensagem_inicial,
        origem: origemFinal,
        status: 'Novo',
        observacoes: observacoes?.trim() || null,
        budget: budgetNumeric,
        valor_entrada: null,
        financiamento_aprovado: false,
        interest: intent || null,
        last_contact_at: null,
        next_follow_up: null,
        priority: 'media',
        auto_action: null,
        origin_logo: 'public',
        prospect_date: new Date().toISOString(),
        follow_up_notes: null,
        imovel_id: imovel_id || null,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Database error:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to create lead', details: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[LEAD_FLOW] Lead created successfully:', data.id, 'source:', source, 'intent:', intent, 'property:', property_slug || 'none');

    // Track property-level lead metric (ALL properties)
    if (imovel_id) {
      try {
        // Increment leads_count for this property
        await supabase.rpc('increment_imovel_leads', { p_imovel_id: imovel_id });
        console.log('Imovel lead metric tracked for:', imovel_id);

        // Also track featured property metric if sponsored
        const { error: metricsError } = await supabase.rpc('increment_featured_property_metrics', {
          p_imovel_id: imovel_id,
          p_metric_type: 'lead',
          p_source: 'organic'
        });
        
        if (metricsError) {
          console.warn('Featured property lead tracking failed:', metricsError);
        }
      } catch (metricsErr) {
        console.warn('Property lead tracking error:', metricsErr);
      }
    }

    // Send email notification to corretor
    try {
      // Check if RESEND_API_KEY is configured
      const resendApiKey = Deno.env.get('RESEND_API_KEY');
      if (!resendApiKey) {
        console.error('RESEND_API_KEY not configured - skipping email notification');
      } else {
        // Fetch corretor details from profiles
        const { data: corretorData, error: corretorError } = await supabase
          .from('profiles')
          .select('email, full_name')
          .eq('id', corretor_id)
          .single();

        if (corretorError) {
          console.error('Error fetching corretor:', corretorError);
        } else {
          // Fetch corretor slug and email_profissional from links
          const { data: linkData } = await supabase
            .from('links')
            .select('slug, email_profissional')
            .eq('corretor_id', corretor_id)
            .eq('is_primary', true)
            .single();

          const corretor = {
            ...corretorData,
            slug: linkData?.slug || null,
            email_profissional: linkData?.email_profissional || null,
          };

          // Fetch imovel details if provided
          let imovel = null;
          if (imovel_id) {
            const { data: imovelData } = await supabase
              .from('imoveis')
              .select('titulo, preco, bairro, cidade, metragem, quartos, banheiros, vagas, slug')
              .eq('id', imovel_id)
              .single();
            
            imovel = imovelData;
          }

          // Determine email recipient: prefer email_profissional from link, fallback to profile email
          const recipientEmail = corretor.email_profissional || corretor.email;

          if (recipientEmail) {
            console.log('Sending lead email via Resend para', recipientEmail);
            
            const resend = new Resend(resendApiKey);
            
            const leadData = {
              nome,
              telefone,
              cidade: cidade || null,
              bairro: bairro || null,
              tipo_imovel: tipo_imovel || null,
              budget: budgetNumeric || null,
              observacoes,
            };

            const textBody = createEmailText(leadData, corretor, imovel);
            const htmlBody = createEmailHTML(leadData, corretor, imovel);

            // IMPORTANTE: O domínio verificado no Resend é send.imobizap.app
            // Usar from com esse subdomínio e replyTo para direcionar respostas
            const emailResult = await resend.emails.send({
              from: 'ImobiZap Leads <leads@send.imobizap.app>',
              replyTo: 'leads@imobizap.app',
              to: [recipientEmail],
              subject: 'Novo lead recebido pelo ImobiZap',
              text: textBody,
              html: htmlBody,
            });

            if (emailResult.error) {
              console.error('[Resend] Erro ao enviar email:', JSON.stringify(emailResult.error));
              console.error('[Resend] Status code provável: RESEND_ERROR');
            } else {
              console.log('[Resend] Email enviado com sucesso:', emailResult.data?.id);
            }
          } else {
            console.warn('No email found for corretor:', corretor_id);
          }
        }
      }
    } catch (emailError: unknown) {
      // Log email error but don't fail the request
      const errMsg = emailError instanceof Error ? emailError.message : JSON.stringify(emailError);
      console.error('[Resend] Exception ao enviar email:', errMsg);
    }

    // Enviar Push Notification
    try {
      // Reusar dados já buscados ou buscar novamente se necessário
      const { data: linkData } = await supabase
        .from('links')
        .select('slug')
        .eq('corretor_id', corretor_id)
        .eq('is_primary', true)
        .single();

      const corretorSlug = linkData?.slug || "app";

      let notificationBody = `${nome} acabou de demonstrar interesse`;
      if (imovel_id) {
        const { data: imovelData } = await supabase
          .from('imoveis')
          .select('titulo')
          .eq('id', imovel_id)
          .single();
        
        if (imovelData) {
          notificationBody += ` no imóvel ${imovelData.titulo}`;
        }
      }
      notificationBody += ".";

      await fetch(
        `${Deno.env.get("SUPABASE_URL")}/functions/v1/send_push_notification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`
          },
          body: JSON.stringify({
            corretor_id: corretor_id,
            title: "Novo cliente interessado!",
            body: notificationBody,
            url: `https://imobizap.app/${corretorSlug}`
          })
        }
      );
      console.log("Push notification enviada com sucesso");
    } catch (pushError) {
      // Log push error but don't fail the request
      console.error("Erro ao enviar push notification:", pushError);
    }

    return new Response(
      JSON.stringify({ success: true, lead_id: data.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

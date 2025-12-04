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

function createEmailHTML(lead: any, corretor: any, imovel: any | null): string {
  const imovelUrl = imovel?.slug && corretor?.slug 
    ? `https://imobizap.app/${corretor.slug}/${imovel.slug}`
    : null;

  // Detalhes adicionais do lead (só mostrar se existirem)
  const detalhesAdicionais: string[] = [];
  if (lead.cidade) detalhesAdicionais.push(`<tr style="background-color: #f9fafb;"><td style="padding: 12px; color: #6b7280; font-size: 14px; font-weight: 500; border-bottom: 1px solid #e5e7eb;">Cidade</td><td style="padding: 12px; color: #1f2937; font-size: 14px; border-bottom: 1px solid #e5e7eb;">${lead.cidade}</td></tr>`);
  if (lead.bairro) detalhesAdicionais.push(`<tr><td style="padding: 12px; color: #6b7280; font-size: 14px; font-weight: 500; border-bottom: 1px solid #e5e7eb;">Bairro / Região</td><td style="padding: 12px; color: #1f2937; font-size: 14px; border-bottom: 1px solid #e5e7eb;">${lead.bairro}</td></tr>`);
  if (lead.tipo_imovel) detalhesAdicionais.push(`<tr style="background-color: #f9fafb;"><td style="padding: 12px; color: #6b7280; font-size: 14px; font-weight: 500; border-bottom: 1px solid #e5e7eb;">Tipo de Imóvel</td><td style="padding: 12px; color: #1f2937; font-size: 14px; border-bottom: 1px solid #e5e7eb;">${lead.tipo_imovel}</td></tr>`);
  if (lead.budget) detalhesAdicionais.push(`<tr><td style="padding: 12px; color: #6b7280; font-size: 14px; font-weight: 500; border-bottom: 1px solid #e5e7eb;">Orçamento</td><td style="padding: 12px; color: #1f2937; font-size: 14px; border-bottom: 1px solid #e5e7eb;">${formatCurrency(lead.budget)}</td></tr>`);

  const origemTexto = imovel 
    ? `Página do imóvel: ${imovel.titulo}`
    : 'Página pública do seu perfil';

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Novo Lead - ImobiZap</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); padding: 30px 40px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 600;">
                    🔔 Novo Cliente Interessado!
                  </h1>
                </td>
              </tr>

              <!-- Saudação -->
              <tr>
                <td style="padding: 30px 40px 0 40px;">
                  <p style="margin: 0; color: #1f2937; font-size: 16px; line-height: 1.6;">
                    Olá${corretor?.full_name ? `, <strong>${corretor.full_name.split(' ')[0]}</strong>` : ''}! Você recebeu um novo lead pelo ImobiZap.
                  </p>
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding: 30px 40px 40px 40px;">
                  
                  <!-- Lead Info - Resumo Rápido -->
                  <div style="margin-bottom: 30px;">
                    <h2 style="margin: 0 0 20px 0; color: #1f2937; font-size: 18px; font-weight: 600;">
                      Resumo do Lead
                    </h2>
                    <table width="100%" cellpadding="8" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 6px;">
                      <tr style="background-color: #f9fafb;">
                        <td style="padding: 12px; color: #6b7280; font-size: 14px; font-weight: 500; border-bottom: 1px solid #e5e7eb;">Nome</td>
                        <td style="padding: 12px; color: #1f2937; font-size: 14px; font-weight: 600; border-bottom: 1px solid #e5e7eb;">${lead.nome}</td>
                      </tr>
                      <tr>
                        <td style="padding: 12px; color: #6b7280; font-size: 14px; font-weight: 500; border-bottom: 1px solid #e5e7eb;">WhatsApp</td>
                        <td style="padding: 12px; color: #1f2937; font-size: 14px; border-bottom: 1px solid #e5e7eb;">
                          <a href="https://wa.me/${lead.telefone.replace(/\D/g, '')}" style="color: #16a34a; text-decoration: none; font-weight: 500;">${lead.telefone}</a>
                        </td>
                      </tr>
                      <tr style="background-color: #f9fafb;">
                        <td style="padding: 12px; color: #6b7280; font-size: 14px; font-weight: 500;">Origem</td>
                        <td style="padding: 12px; color: #1f2937; font-size: 14px;">${origemTexto}</td>
                      </tr>
                    </table>
                  </div>

                  ${detalhesAdicionais.length > 0 ? `
                  <!-- Detalhes Adicionais -->
                  <div style="margin-bottom: 30px;">
                    <h2 style="margin: 0 0 20px 0; color: #1f2937; font-size: 18px; font-weight: 600;">
                      Detalhes Adicionais
                    </h2>
                    <table width="100%" cellpadding="8" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 6px;">
                      ${detalhesAdicionais.join('')}
                    </table>
                  </div>
                  ` : ''}

                  ${imovel ? `
                  <!-- Property Info -->
                  <div style="margin-bottom: 30px;">
                    <h2 style="margin: 0 0 20px 0; color: #1f2937; font-size: 18px; font-weight: 600;">
                      Imóvel de Interesse
                    </h2>
                    <div style="border: 1px solid #e5e7eb; border-radius: 6px; padding: 20px; background-color: #f9fafb;">
                      <h3 style="margin: 0 0 12px 0; color: #1f2937; font-size: 16px; font-weight: 600;">
                        ${imovel.titulo}
                      </h3>
                      <p style="margin: 0 0 16px 0; color: #16a34a; font-size: 20px; font-weight: 700;">
                        ${formatCurrency(imovel.preco)}
                      </p>
                      ${imovel.bairro || imovel.cidade ? `
                        <p style="margin: 0 0 12px 0; color: #6b7280; font-size: 14px;">
                          📍 ${[imovel.bairro, imovel.cidade].filter(Boolean).join(' - ')}
                        </p>
                      ` : ''}
                      <div style="display: flex; gap: 16px; margin-top: 12px; flex-wrap: wrap;">
                        ${imovel.metragem ? `<span style="color: #6b7280; font-size: 14px;">📐 ${imovel.metragem}m²</span>` : ''}
                        ${imovel.quartos ? `<span style="color: #6b7280; font-size: 14px;">🛏️ ${imovel.quartos} quartos</span>` : ''}
                        ${imovel.banheiros ? `<span style="color: #6b7280; font-size: 14px;">🚿 ${imovel.banheiros} banheiros</span>` : ''}
                        ${imovel.vagas ? `<span style="color: #6b7280; font-size: 14px;">🚗 ${imovel.vagas} vagas</span>` : ''}
                      </div>
                      ${imovelUrl ? `
                        <div style="margin-top: 20px;">
                          <a href="${imovelUrl}" style="display: inline-block; background-color: #16a34a; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 500; font-size: 14px;">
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
                    <h2 style="margin: 0 0 12px 0; color: #1f2937; font-size: 18px; font-weight: 600;">
                      Observações do Cliente
                    </h2>
                    <p style="margin: 0; color: #6b7280; font-size: 14px; line-height: 1.6; padding: 16px; background-color: #f9fafb; border-left: 4px solid #16a34a; border-radius: 4px;">
                      ${lead.observacoes}
                    </p>
                  </div>
                  ` : ''}

                  <!-- CTA -->
                  <div style="text-align: center; padding: 24px; background-color: #f0fdf4; border-radius: 6px;">
                    <p style="margin: 0 0 16px 0; color: #15803d; font-size: 15px; font-weight: 500;">
                      ⚡ Responda rápido! Leads contactados em até 5 minutos têm muito mais chance de fechar negócio.
                    </p>
                    <a href="https://wa.me/${lead.telefone.replace(/\D/g, '')}" style="display: inline-block; background-color: #25D366; color: #ffffff; padding: 14px 36px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 15px;">
                      💬 Enviar WhatsApp Agora
                    </a>
                  </div>

                </td>
              </tr>

              <!-- Footer Premium -->
              <tr>
                <td style="background-color: #f9fafb; padding: 30px 40px; text-align: center; border-top: 1px solid #e5e7eb;">
                  <p style="margin: 0 0 12px 0; color: #1f2937; font-size: 16px; font-weight: 600;">
                    ImobiZap
                  </p>
                  <p style="margin: 0; color: #6b7280; font-size: 13px; line-height: 1.6;">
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
    const { corretor_id, nome, telefone, cidade, bairro, tipo_imovel, budget, observacoes, imovel_id } = body;

    // Validate required fields
    if (!corretor_id || !nome || !telefone) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: corretor_id, nome, telefone' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build automatic mensagem_inicial
    let mensagem_inicial = 'Lead público pelo perfil: quer ser contactado';
    if (cidade) mensagem_inicial += `, cidade = ${cidade}`;
    if (bairro) mensagem_inicial += `, bairro = ${bairro}`;
    if (tipo_imovel) mensagem_inicial += `, tipo de imóvel = ${tipo_imovel}`;
    if (budget) mensagem_inicial += `, orçamento ≈ R$ ${budget}`;
    mensagem_inicial += '.';

    // Parse budget to numeric if provided
    const budgetNumeric = budget ? parseFloat(budget.toString().replace(/[^0-9.]/g, '')) : null;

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
        origem: 'Página pública - Quero ser contactado',
        status: 'Novo',
        observacoes: observacoes?.trim() || null,
        budget: budgetNumeric,
        valor_entrada: null,
        financiamento_aprovado: false,
        interest: null,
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

    console.log('Lead created successfully:', data.id);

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
            .eq('user_id', corretor_id)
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
            
            const emailSubject = imovel 
              ? `🔔 Novo cliente interessado no imóvel: ${imovel.titulo}`
              : '🔔 Novo cliente interessado';

            const emailHTML = createEmailHTML(
              {
                nome,
                telefone,
                cidade: cidade || null,
                bairro: bairro || null,
                tipo_imovel: tipo_imovel || null,
                budget: budgetNumeric || null,
                observacoes,
              },
              corretor,
              imovel
            );

            const emailResult = await resend.emails.send({
              from: 'ImobiZap <no-reply@imobizap.app>',
              to: recipientEmail,
              subject: emailSubject,
              html: emailHTML,
            });

            console.log('Resend email response', emailResult);
          } else {
            console.warn('No email found for corretor:', corretor_id);
          }
        }
      }
    } catch (emailError) {
      // Log email error but don't fail the request
      console.error('Erro ao enviar email via Resend', emailError);
    }

    // Enviar Push Notification
    try {
      // Reusar dados já buscados ou buscar novamente se necessário
      const { data: linkData } = await supabase
        .from('links')
        .select('slug')
        .eq('user_id', corretor_id)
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
            user_id: corretor_id,
            title: "📣 Novo cliente interessado!",
            body: notificationBody,
            url: `https://imobizap.app/${corretorSlug}`
          })
        }
      );
      console.log("Push notification enviada com sucesso");
    } catch (pushError) {
      console.error("Erro ao enviar push notification:", pushError);
      // Não quebrar o fluxo se o push falhar
    }

    return new Response(
      JSON.stringify({ success: true, lead_id: data.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in create_public_lead function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

# 🏠 ImobiZap - Briefing Técnico Completo

## Visão Geral

**ImobiZap** é uma plataforma SaaS para corretores de imóveis criarem sua presença digital profissional. Cada corretor recebe uma página pública (ex: `imobizap.app/joao-silva`) onde pode exibir seu perfil, imóveis e captar leads via WhatsApp.

**Stack**: React 18 + Vite + TypeScript + Tailwind CSS + shadcn/ui + Supabase (Lovable Cloud)

**URL de Produção**: https://link-whiz-pro.lovable.app

---

## 🗄️ Arquitetura do Banco de Dados

### Tabelas Principais

| Tabela | Propósito |
|--------|-----------|
| `profiles` | Dados do corretor (nome, CRECI, bio, foto, plano) |
| `links` | Links únicos do corretor (slug, WhatsApp, tipo: primary/alias/vanity) |
| `imoveis` | Imóveis cadastrados (título, preço, fotos, características) |
| `leads` | Leads captados (nome, telefone, origem, status, imovel_id opcional) |
| `analytics` | Métricas por link (page_views, whatsapp_clicks, vcard_downloads) |
| `reviews` | Avaliações de clientes (rating 1-5, comentário, foto) |
| `review_links` | Tokens temporários para solicitar avaliações |
| `featured_property_metrics` | Métricas específicas de imóveis patrocinados |
| `push_tokens` | Tokens para notificações push |
| `imobizap_care_contributions` | Registro de contribuições sociais (10% do plano) |

### Enums Customizados
- `link_type`: 'primary' | 'alias' | 'vanity'
- `imovel_status`: 'disponivel' | 'vendido' | 'em_negociacao'
- `lead_priority`: 'baixa' | 'media' | 'alta'
- `badge_type`: 'destaque' | 'verificado' | 'vip'

### Padrões de Nomenclatura
- **SEMPRE** usar `corretor_id` como FK para `profiles.id` (não `user_id`)
- Números de WhatsApp normalizados (apenas dígitos + opcional `+`)
- Slugs de imóveis gerados automaticamente via trigger

---

## 🔐 Segurança

### Row Level Security (RLS)
- Todas as tabelas têm RLS habilitado
- Corretores só acessam seus próprios dados
- Imóveis ativos (`ativo = true`) são públicos para leitura
- Reviews públicos via view `public_reviews` (esconde email/telefone)

### Proteção de PII
- View `public_reviews` mascara dados sensíveis de avaliadores
- Edge functions usam `SUPABASE_SERVICE_ROLE_KEY` para bypass de RLS quando necessário

### Webhook Security
- `webhook-whatsapp` implementa validação HMAC-SHA256
- Rate limiting: 10 requests/hora por telefone
- Timestamp validation (5 min window) contra replay attacks

---

## ⚡ Edge Functions

| Função | Propósito |
|--------|-----------|
| `create_public_lead` | Cria lead público, envia email via Resend, dispara push notification |
| `gerar-mensagem-lead` | Gera mensagem WhatsApp personalizada com IA (Gemini) |
| `gerar-descricao-imovel` | Gera descrição profissional de imóvel com IA |
| `refine-bio` | Refina bio do corretor com IA (max 60 palavras) |
| `share-profile` | Gera HTML com Open Graph para preview social do perfil |
| `share-property` | Gera HTML com Open Graph para preview social do imóvel |
| `send_push_notification` | Envia push notification via Web Push API |
| `webhook-whatsapp` | Recebe mensagens de integração WhatsApp externa |
| `create-link-v2` | Cria link primário do corretor com validações |

### Secrets Necessários
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `LOVABLE_API_KEY` (para IA Gemini)
- `RESEND_API_KEY` (para emails)
- `WEBHOOK_WHATSAPP_SECRET` (HMAC validation)

---

## 🎨 Sistema de Design

### Cores (HSL em index.css)
- Tema claro/escuro com tokens semânticos
- Primary: Verde (#25D366 - cor do WhatsApp)
- Accent: Amarelo para destaques

### Componentes UI
- Baseado em shadcn/ui com customizações
- Bottom Sheet híbrido para modais mobile
- Inputs com font-size 16px (previne zoom iOS)

---

## 📱 Fluxos Principais

### 1. Onboarding do Corretor
```
Login OAuth (Google) → OnboardingWizard → 
  Step 1: Boas-vindas
  Step 2: Dados básicos (nome, WhatsApp, slug customizado)
  Step 3: CRECI
  Step 4: Foto + Bio (com IA)
  Step 5: Primeiro imóvel
→ Dashboard
```

### 2. Captação de Lead (Lead Intercept)
```
Visitante na página pública → 
  Clica "Tenho interesse" ou "WhatsApp" →
  PublicLeadModal captura dados →
  Edge function create_public_lead:
    - Salva lead no banco
    - Envia email ao corretor (Resend)
    - Dispara push notification
    - Atualiza métricas
→ Redireciona para wa.me (se intent = WhatsApp)
```

### 3. Sistema de Reviews
```
Corretor gera link temporário (7 dias) →
  Cliente acessa /review/{token} →
  Preenche avaliação (1-5 estrelas, comentário, foto opcional) →
  Review salvo como não-aprovado →
  Corretor aprova no dashboard →
  Review aparece na página pública
```

### 4. Imóvel Patrocinado (Featured)
```
Corretor seleciona até 2 imóveis como destaque →
  is_featured = true, featured_since = now() →
  Aparecem com borda amarela no topo do perfil →
  Métricas separadas em featured_property_metrics
```

---

## 🔗 Rotas da Aplicação

### Públicas
- `/` - Landing page
- `/:slug` - Perfil público do corretor
- `/:slug/:imovelSlug` - Página do imóvel
- `/review/:token` - Formulário de avaliação
- `/termos`, `/privacidade` - Páginas legais
- `/care` - Página institucional ImobiZap CARE

### Privadas (requer auth)
- `/app` - Dashboard (Painel de Controle)
- `/app/leads` - Gestão de leads
- `/app/imoveis` - Gestão de imóveis
- `/app/metricas` - Métricas e analytics
- `/app/destaques` - Imóveis patrocinados

### Auxiliares
- `/login` - Autenticação
- `/auth/callback` - OAuth callback
- `/go/:slug` - Redirecionamento rápido para WhatsApp

---

## 📊 Sistema de Métricas

### Analytics Gerais (tabela `analytics`)
- `total_page_views` - Visualizações do perfil
- `whatsapp_clicks` - Cliques no WhatsApp
- `vcard_downloads` - Downloads do cartão virtual
- `badge_clicks` - Cliques no badge de verificação

### Métricas de Patrocinado (tabela `featured_property_metrics`)
- `views` - Visualizações do imóvel destaque
- `whatsapp_clicks` - Cliques WhatsApp desse imóvel
- `leads_public` - Leads gerados por esse imóvel
- `source` - 'organic' ou 'meta_ads'

### RPCs de Incremento
- `increment_page_views(slug, alias?, utm_source?)`
- `increment_whatsapp_clicks(slug, alias?, utm_source?)`
- `increment_featured_property_metrics(imovel_id, metric_type, source?)`

---

## 🏷️ Plano e Limites

### Plano Pro (único durante beta)
- 5 imóveis ativos (+ ilimitados arquivados)
- 2 slots de destaque
- Leads ilimitados
- Geração de mensagens com IA

### Campos Relevantes em `profiles`
- `plan`: 'pro' | 'gratuito'
- `subscription_status`: 'free' | 'active' | 'canceled'
- `badge_type`: para badges premium

---

## 🗂️ Storage Buckets

| Bucket | Público | Uso |
|--------|---------|-----|
| `avatars` | ✅ | Fotos de perfil |
| `imoveis` | ✅ | Fotos de imóveis |
| `vcards` | ✅ | Cartões virtuais .vcf |
| `review-photos` | ✅ | Fotos de avaliadores |

---

## 🔄 Integrações

### IA (Lovable AI Gateway)
- Modelo: `google/gemini-2.5-flash`
- Usos: Bio refinada, descrição de imóvel, mensagem WhatsApp personalizada

### Email (Resend)
- From: `leads@send.imobizap.app`
- Templates em HTML inline nas edge functions

### Push Notifications
- Web Push API via service worker (`sw.js`)
- VAPID keys configurados

---

## 📝 Convenções de Código

### Componentes
- Pasta `src/components/app/` para componentes do dashboard
- Pasta `src/components/landing/` para landing page
- Pasta `src/components/ui/` para shadcn/ui

### Hooks Customizados
- `useLeadModal` - Controle do modal de lead
- `usePushNotifications` - Gerenciamento de push
- `usePinchZoomPan` - Gestos de galeria mobile

### Utilities
- `src/lib/analyticsUtils.ts` - Tracking de eventos
- `src/lib/planLimits.ts` - Verificação de limites do plano
- `src/lib/genderUtils.ts` - Flexão de gênero em textos

---

## ⚠️ Pontos de Atenção

1. **Nunca expor PII de reviews** - Sempre usar view `public_reviews`
2. **Lead Intercept obrigatório** - Todo CTA passa pelo PublicLeadModal antes de redirecionar
3. **Telefones internacionais** - Suporte a DDI variados, não apenas Brasil
4. **Demo Mode** - OnboardingWizard tem modo demo para testes sem backend
5. **Duplicatas de WhatsApp** - Validar antes de criar perfil/link

---

## 🚀 Para Continuar o Desenvolvimento

Ao fazer alterações:
1. Verificar se afeta RLS policies
2. Usar `corretor_id` (não `user_id`) em novas tabelas
3. Adicionar tracking de analytics em novos CTAs
4. Manter Lead Intercept pattern em novos botões de contato
5. Testar fluxo mobile (bottom sheet, font-size 16px)

---

*Documento gerado em: Janeiro 2026*
*Versão do projeto: Beta Profissional*

# ImobiZap Edge Functions

Este diretório contém todas as Edge Functions do ImobiZap exportadas para migração.

## 📁 Arquivos

| # | Arquivo | Função | Descrição |
|---|---------|--------|-----------|
| 01 | `01-create-link-v2.ts` | `create-link-v2` | Cria novo link/perfil durante onboarding |
| 02 | `02-create_public_lead.ts` | `create_public_lead` | Captura leads públicos, email via Resend, push notification |
| 03 | `03-webhook-whatsapp.ts` | `webhook-whatsapp` | Recebe webhooks WhatsApp com HMAC auth |
| 04 | `04-send_push_notification.ts` | `send_push_notification` | Envia push notifications via Web Push API |
| 05 | `05-share-property.ts` | `share-property` | Gera OG tags para compartilhamento de imóveis |
| 06 | `06-share-profile.ts` | `share-profile` | Gera OG tags para compartilhamento de perfis |
| 07 | `07-gerar-descricao-imovel.ts` | `gerar-descricao-imovel` | Gera descrições de imóveis com IA |
| 08 | `08-gerar-mensagem-lead.ts` | `gerar-mensagem-lead` | Gera mensagens WhatsApp personalizadas com IA |
| 09 | `09-refine-bio.ts` | `refine-bio` | Refina bio de corretores com IA |

## 🔐 Secrets Necessários

Configure os seguintes secrets no seu projeto Supabase:

```
SUPABASE_URL              # URL do projeto Supabase
SUPABASE_SERVICE_ROLE_KEY # Service role key (admin)
RESEND_API_KEY            # API key do Resend para emails
LOVABLE_API_KEY           # API key do Lovable AI Gateway
WEBHOOK_WHATSAPP_SECRET   # Secret para validação HMAC de webhooks
```

## 🌐 CORS

As funções estão configuradas para produção:
- **Funções autenticadas**: `Access-Control-Allow-Origin: https://imobizap.app`
- **Webhooks/Share**: `Access-Control-Allow-Origin: *` (para crawlers e integrações externas)

## 📦 Deploy

Para cada função, crie uma pasta em `supabase/functions/` com o nome da função e um arquivo `index.ts`:

```bash
supabase/functions/
├── create-link-v2/
│   └── index.ts
├── create_public_lead/
│   └── index.ts
├── webhook-whatsapp/
│   └── index.ts
├── send_push_notification/
│   └── index.ts
├── share-property/
│   └── index.ts
├── share-profile/
│   └── index.ts
├── gerar-descricao-imovel/
│   └── index.ts
├── gerar-mensagem-lead/
│   └── index.ts
└── refine-bio/
    └── index.ts
```

## ⚙️ supabase/config.toml

```toml
project_id = "SEU_PROJECT_ID"

[functions.webhook-whatsapp]
verify_jwt = false

[functions.create_public_lead]
verify_jwt = false

[functions.send_push_notification]
verify_jwt = false

[functions.share-property]
verify_jwt = false

[functions.share-profile]
verify_jwt = false

[functions.gerar-descricao-imovel]
verify_jwt = false

[functions.gerar-mensagem-lead]
verify_jwt = false

[functions.refine-bio]
verify_jwt = false
```

## 🧪 Testando

Use o Supabase CLI para testar localmente:

```bash
supabase functions serve
```

Ou faça deploy:

```bash
supabase functions deploy nome-da-funcao
```

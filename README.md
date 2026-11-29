# ImobiZap — WhatsApp lead capture SaaS for real estate brokers

**A SaaS for Brazilian real estate brokers: a public profile + property pages, WhatsApp lead capture, a leads dashboard, and AI-generated listings and replies.**

> Status: launched to real brokers in Brazil, later discontinued after product-market-fit research. Kept here as a reference build.

## The problem

In Brazil, almost every real estate lead arrives through WhatsApp. Brokers lose leads because messages get buried, there is no record of where a lead came from, and writing listing descriptions and follow-up messages takes time.

## What it does

- **Broker link page** (`imobizap.app/{slug}`): bio, WhatsApp button and published properties, shareable on Instagram and WhatsApp.
- **Property pages** with photo galleries, maps and a "Tenho interesse" (I'm interested) flow.
- **Lead intercept:** before opening WhatsApp, the visitor leaves name and phone, so every lead is saved with its source and intent.
- **Leads dashboard** with priority, status and analytics (views, clicks, conversions per property).
- **WhatsApp webhook:** incoming messages create leads automatically.
- **AI features:** property descriptions, broker bio refinement, and ready-to-send WhatsApp replies to each lead.
- **Notifications:** email (Resend, custom verified domain) and native web push.
- Client reviews, campaigns and shareable Open Graph previews for profiles and properties.

## Backend and integrations

The interesting part is the backend: **10 Supabase Edge Functions (Deno/TypeScript, ~2,700 lines)**.

| Function | What it does |
|---|---|
| `webhook-whatsapp` | Receives WhatsApp messages and creates leads. **HMAC-SHA256 signature validation, 5-minute replay protection, per-phone rate limiting**, input validation |
| `create_public_lead` | Lead intercept from public pages: validation, lead creation, email + push notification |
| `gerar-mensagem-lead` | LLM-generated WhatsApp reply for a lead, using property data |
| `gerar-descricao-imovel` | LLM-generated property description |
| `refine-bio` | LLM rewrite of the broker bio |
| `generate-professional-photo` | AI-enhanced profile photos (Gemini image API) |
| `create-link-v2` | Onboarding: unique slug and WhatsApp validation |
| `share-profile`, `share-property` | Server-rendered Open Graph previews for social sharing |
| `send_push_notification` | Web Push delivery |

**Database:** PostgreSQL on Supabase with Row Level Security on every table, triggers (auto profile creation, slug generation), RPCs for public reads, and a public view that strips reviewer PII. Full schema and migrations are in `imobizap-complete-schema.sql`.

**External APIs:** LLM gateway (Gemini 2.5 Flash), Resend (email with DKIM/SPF/DMARC), Web Push API, Google Maps.

Full technical documentation (schema, RLS policies, edge functions, flows with sequence diagrams) is in [`DOCUMENTACAO_TECNICA_IMOBIZAP.md`](DOCUMENTACAO_TECNICA_IMOBIZAP.md) (Portuguese).

## Lead capture flow

```
Visitor on broker page ──► "I'm interested" modal ──► create_public_lead
                                                        │
                       ┌────────────────────────────────┼──────────────────┐
                       ▼                                ▼                  ▼
                 leads table (RLS)              email to broker      web push
                       │
                       ▼
             Broker dashboard ──► "Generate reply" ──► gerar-mensagem-lead (LLM) ──► WhatsApp
```

## Stack

React · TypeScript · Vite · Tailwind · shadcn/ui · TanStack Query · Supabase (Postgres, Auth, Storage, Edge Functions, RLS) · Resend · Web Push · Google Maps

## Run it

```bash
npm install
# .env: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_GOOGLE_MAPS_API_KEY
npm run dev
```

Edge functions are deployed with the Supabase CLI (`supabase functions deploy <name>`). Required secrets are listed in section 7 of the technical documentation.

## How it was built

Product, UX and architecture by João Prebelli. Frontend started in Lovable; backend, security hardening and integrations built with AI-assisted development (Claude).

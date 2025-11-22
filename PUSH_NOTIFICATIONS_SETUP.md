# Configuração de Push Notifications

Este documento explica como configurar as Push Notifications no ImobiZap.

## 1. Gerar VAPID Keys

As VAPID keys são necessárias para enviar push notifications. Execute o comando abaixo para gerá-las:

```bash
npx web-push generate-vapid-keys
```

Isso irá gerar algo como:

```
=======================================
Public Key:
BNxKjZmZQh0Vv5K0YJYqxQ8j0Y9XqN0Z8yX1Z2Y3Z4Y5Z6Y7Z8Y9Z0Y1Y2Y3Y4Y5Y6Y7Y8Y9Y0Y1Y2Y3Y4Y5Y6Y7Y8Y9Y0Y1Y2Y3Y4Y5Y6

Private Key:
ABC123DEF456GHI789JKL012MNO345PQR678STU901VWX234YZ
=======================================
```

## 2. Configurar as Chaves

### Frontend (Public Key)

Abra o arquivo `src/hooks/usePushNotifications.tsx` e substitua a constante `VAPID_PUBLIC_KEY` pela sua chave pública:

```typescript
const VAPID_PUBLIC_KEY = "SUA_CHAVE_PUBLICA_AQUI";
```

### Backend (Private Key)

Adicione a chave privada como uma secret no Supabase:

1. Acesse o dashboard do Supabase
2. Vá em Settings → Edge Functions
3. Adicione uma nova secret:
   - Nome: `VAPID_PRIVATE_KEY`
   - Valor: Sua chave privada gerada

Ou via CLI:

```bash
supabase secrets set VAPID_PRIVATE_KEY="SUA_CHAVE_PRIVADA_AQUI"
```

## 3. Como Funciona

### Fluxo de Registro

1. Quando o corretor faz login, o Service Worker é registrado (`public/sw.js`)
2. O navegador solicita permissão para enviar notificações
3. Se aceito, uma subscription é criada e salva na tabela `push_tokens`

### Fluxo de Notificação

1. Cliente demonstra interesse em um imóvel
2. Edge function `create_public_lead` cria o lead no banco
3. Edge function `send_push_notification` é chamada
4. Notificação push é enviada para todos os dispositivos do corretor

### Tabela push_tokens

```sql
- id (uuid)
- user_id (uuid) → referencia profiles.id
- token (text) → subscription do navegador (JSON)
- created_at (timestamptz)
- updated_at (timestamptz)
```

## 4. Testando

### No Desenvolvimento

1. Acesse a aplicação no navegador (HTTPS obrigatório, use localhost)
2. Faça login como corretor
3. Aceite as permissões de notificação
4. Crie um lead de teste
5. Você deve receber uma notificação push

### No Navegador

Push notifications funcionam em:
- ✅ Chrome/Edge (Desktop e Mobile)
- ✅ Firefox (Desktop e Mobile)
- ✅ Safari (Desktop e iOS 16.4+)
- ❌ Firefox iOS (não suporta Service Workers)

### Requisitos

- **HTTPS obrigatório** (exceto localhost)
- Service Worker registrado
- Permissão do usuário concedida

## 5. Solução de Problemas

### Notificação não aparece

1. Verifique se o Service Worker está registrado:
   ```javascript
   navigator.serviceWorker.getRegistrations()
   ```

2. Verifique se há permissão:
   ```javascript
   Notification.permission // deve ser "granted"
   ```

3. Verifique os logs da edge function `send_push_notification`

### Token não é salvo

Verifique se o usuário está autenticado e se as RLS policies estão corretas.

### Edge function falha

Certifique-se de que as VAPID keys estão configuradas corretamente no Supabase.

## 6. Segurança

- ✅ Tokens são únicos por dispositivo/navegador
- ✅ RLS protege os tokens (apenas o dono pode ver/modificar)
- ✅ Tokens inválidos (410 Gone) são removidos automaticamente
- ✅ VAPID keys privadas ficam apenas no backend
- ✅ Notificações não quebram o fluxo principal (tratamento de erros)

## 7. Customização

### Mudar título/corpo da notificação

Edite `supabase/functions/create_public_lead/index.ts`:

```typescript
body: JSON.stringify({
  user_id: corretor_id,
  title: "🎉 Seu título aqui",
  body: "Sua mensagem aqui",
  url: `https://imobizap.app/${corretorSlug}`
})
```

### Mudar ícone da notificação

Edite `public/sw.js`:

```javascript
icon: "/seu-icone.png",
badge: "/seu-badge.png",
```

### Adicionar mais dados

Você pode passar dados customizados no campo `data`:

```javascript
data: { 
  url: notification.url,
  leadId: "abc123",
  priority: "alta"
}
```

## 8. Monitoramento

Logs estão disponíveis em:
- Edge function logs: Supabase Dashboard → Edge Functions
- Browser console: F12 → Console
- Service Worker status: chrome://serviceworker-internals/

## Referências

- [Web Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [VAPID Protocol](https://datatracker.ietf.org/doc/html/rfc8292)

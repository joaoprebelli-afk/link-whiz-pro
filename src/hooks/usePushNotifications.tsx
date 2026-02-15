import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// IMPORTANTE: Gere suas VAPID keys executando:
// npx web-push generate-vapid-keys
// E adicione a chave pública aqui:
const VAPID_PUBLIC_KEY = "BNxKjZmZQh0Vv5K0YJYqxQ8j0Y9XqN0Z8yX1Z2Y3Z4Y5Z6Y7Z8Y9Z0Y1Y2Y3Y4Y5Y6Y7Y8Y9Y0Y1Y2Y3Y4Y5Y6Y7Y8Y9Y0Y1Y2Y3Y4Y5Y6";

export const usePushNotifications = (userId: string | undefined) => {
  const { toast } = useToast();

  useEffect(() => {
    if (!userId) return;

    const registerPushNotifications = async () => {
      // Verificar se o navegador suporta notificações
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        console.log("Push notifications não são suportadas neste navegador");
        return;
      }

      try {
        // Registrar o Service Worker
        const registration = await navigator.serviceWorker.register("/sw.js");
        console.log("Service Worker registrado:", registration);

        // Pedir permissão para notificações
        const permission = await Notification.requestPermission();
        
        if (permission !== "granted") {
          console.log("Permissão para notificações negada");
          return;
        }

        // Verificar se já existe uma subscrição
        let subscription = await (registration as any).pushManager.getSubscription();

        if (!subscription) {
          // Criar nova subscrição
          subscription = await (registration as any).pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
          });
        }

        // Salvar o token no Supabase
        const { error } = await supabase.from("push_tokens").upsert({
          corretor_id: userId,
          token: JSON.stringify(subscription),
        });

        if (error) {
          console.error("Erro ao salvar token de push:", error);
        } else {
          console.log("Token de push salvo com sucesso");
          toast({
            title: "Notificações ativadas",
            description: "Você receberá alertas de novos clientes!",
          });
        }
      } catch (error) {
        console.error("Erro ao registrar push notifications:", error);
      }
    };

    registerPushNotifications();
  }, [userId, toast]);
};

// Função auxiliar para converter a chave VAPID
function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

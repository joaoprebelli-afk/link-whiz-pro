import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

const Redirect = () => {
  const { slug } = useParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const redirectToWhatsApp = async () => {
      if (!slug) {
        setError("Link inválido");
        return;
      }

      try {
        // Call the secure function to get link data
        const { data, error } = await supabase.rpc('get_link_by_slug', {
          slug_text: slug
        });

        if (error) {
          console.error('Erro ao buscar link:', error);
          setError("Link não encontrado");
          return;
        }

        if (!data || data.length === 0) {
          setError("Link não encontrado ou expirado");
          return;
        }

        const linkData = data[0];
        const { phone_number, message } = linkData;

        // Build WhatsApp URL
        const cleanPhone = phone_number.replace(/\D/g, '');
        let whatsappUrl = `https://wa.me/${cleanPhone}`;
        
        if (message) {
          whatsappUrl += `?text=${encodeURIComponent(message)}`;
        }

        // Redirect to WhatsApp
        window.location.href = whatsappUrl;
      } catch (err) {
        console.error('Erro inesperado:', err);
        setError("Erro ao processar o link");
      }
    };

    redirectToWhatsApp();
  }, [slug]);

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Oops!</h1>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
        <p className="text-muted-foreground">Redirecionando para o WhatsApp...</p>
      </div>
    </div>
  );
};

export default Redirect;

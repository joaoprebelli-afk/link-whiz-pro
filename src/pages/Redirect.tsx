import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

const Redirect = () => {
  const { slug } = useParams();

  useEffect(() => {
    const redirectToWhatsApp = async () => {
      if (!slug) {
        window.location.href = '/';
        return;
      }

      try {
        // Call the secure function to get link data
        const { data, error } = await supabase.rpc('get_link_by_slug', {
          slug_text: slug
        });

        if (error || !data || data.length === 0) {
          // Silently redirect to home page if link not found
          window.location.href = '/';
          return;
        }

        const linkData = data[0];
        const { phone_number, message } = linkData;

        // Increment click count
        await supabase.rpc('increment_link_clicks', {
          link_slug: slug
        });

        // Build WhatsApp URL
        const cleanPhone = phone_number.replace(/\D/g, '');
        let whatsappUrl = `https://wa.me/${cleanPhone}`;
        
        if (message) {
          whatsappUrl += `?text=${encodeURIComponent(message)}`;
        }

        // Redirect to WhatsApp
        window.location.href = whatsappUrl;
      } catch (err) {
        // Silently redirect to home page on any error
        window.location.href = '/';
      }
    };

    redirectToWhatsApp();
  }, [slug]);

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

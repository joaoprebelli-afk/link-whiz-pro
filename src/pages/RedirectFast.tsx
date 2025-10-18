import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const RedirectFast = () => {
  const { slug } = useParams();

  useEffect(() => {
    const redirectToWhatsApp = async () => {
      if (!slug) {
        window.location.href = '/';
        return;
      }

      try {
        // Get link data
        const { data: linkData, error: linkError } = await supabase
          .from('links')
          .select('phone_number, message')
          .eq('slug', slug)
          .eq('is_primary', true)
          .maybeSingle();

        if (linkError || !linkData) {
          window.location.href = '/';
          return;
        }

        const { phone_number, message } = linkData;

        // Increment click count and WhatsApp clicks in parallel
        await Promise.all([
          supabase.rpc('increment_link_clicks', { link_slug: slug }),
          supabase.rpc('increment_whatsapp_clicks', { link_slug: slug })
        ]);

        // Build WhatsApp URL
        const cleanPhone = phone_number.replace(/\D/g, '');
        let whatsappUrl = `https://wa.me/${cleanPhone}`;
        
        if (message) {
          whatsappUrl += `?text=${encodeURIComponent(message)}`;
        }

        // Immediate redirect
        window.location.href = whatsappUrl;
      } catch (err) {
        window.location.href = '/';
      }
    };

    redirectToWhatsApp();
  }, [slug]);

  return null;
};

export default RedirectFast;

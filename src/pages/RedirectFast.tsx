import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const RedirectFast = () => {
  const { slug } = useParams();

  useEffect(() => {
    const handleRedirect = async () => {
      if (!slug) {
        window.location.href = '/';
        return;
      }

      try {
        // Get link data (retrocompatível com registros sem type)
        const { data: linkData, error: linkError } = await supabase
          .from('links')
          .select('type, phone_number, message, target_path, slug')
          .eq('slug', slug)
          .or('type.in.(primary,vanity),type.is.null')
          .maybeSingle();

        if (linkError || !linkData) {
          window.location.href = '/';
          return;
        }

        // If vanity, redirect to target_path (301)
        if (linkData.type === 'vanity' && linkData.target_path) {
          window.location.href = linkData.target_path;
          return;
        }

        // For primary links or legacy links without type, redirect to WhatsApp
        if (linkData.phone_number && (!linkData.type || linkData.type === 'primary')) {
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
        } else {
          window.location.href = '/';
        }
      } catch (err) {
        window.location.href = '/';
      }
    };

    handleRedirect();
  }, [slug]);

  return null;
};

export default RedirectFast;

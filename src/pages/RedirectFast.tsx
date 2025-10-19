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
        // Call public RPC to get link info
        const { data, error } = await supabase.rpc('get_public_link_and_profile', {
          slug_text: slug,
          alias_text: null
        });

        if (error || !data || data.length === 0) {
          window.location.href = '/';
          return;
        }

        const linkInfo = data[0];

        // If vanity, redirect to target_path (301)
        if (linkInfo.type === 'vanity' && linkInfo.target_path) {
          window.location.href = linkInfo.target_path;
          return;
        }

        // For primary links, redirect to WhatsApp
        if (linkInfo.phone_number && (linkInfo.type === 'primary' || !linkInfo.type)) {
          // Build WhatsApp URL
          const cleanPhone = linkInfo.phone_number.replace(/\D/g, '');
          let whatsappUrl = `https://wa.me/${cleanPhone}`;
          
          if (linkInfo.message) {
            whatsappUrl += `?text=${encodeURIComponent(linkInfo.message)}`;
          }

          // Immediate redirect (synchronous to avoid iOS blocking)
          window.location.href = whatsappUrl;
          
          // Track analytics after redirect (non-blocking)
          supabase.rpc('increment_whatsapp_clicks', { link_slug: slug });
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

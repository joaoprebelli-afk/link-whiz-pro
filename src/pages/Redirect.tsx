import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

const Redirect = () => {
  const { slug } = useParams();
  const [vcardUrl, setVcardUrl] = useState<string | null>(null);
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const redirectToWhatsApp = async () => {
      if (!slug) {
        window.location.href = '/';
        return;
      }

      try {
        // Get link data including vcard_url
        const { data: linkData, error: linkError } = await supabase
          .from('links')
          .select('phone_number, message, vcard_url')
          .eq('slug', slug)
          .eq('is_primary', true)
          .maybeSingle();

        if (linkError || !linkData) {
          // Silently redirect to home page if link not found
          window.location.href = '/';
          return;
        }

        const { phone_number, message, vcard_url } = linkData;

        // Set vcard URL if available
        if (vcard_url) {
          setVcardUrl(vcard_url);
        }

        // Show button briefly before redirect
        setShowButton(true);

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

        // Wait 2 seconds to allow user to download vCard, then redirect
        setTimeout(() => {
          window.location.href = whatsappUrl;
        }, 2000);
      } catch (err) {
        // Silently redirect to home page on any error
        window.location.href = '/';
      }
    };

    redirectToWhatsApp();
  }, [slug]);

  const handleDownloadVCard = () => {
    if (vcardUrl) {
      window.open(vcardUrl, '_blank');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-6">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
        <p className="text-muted-foreground">Redirecionando para o WhatsApp...</p>
        
        {showButton && vcardUrl && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Button 
              onClick={handleDownloadVCard}
              size="lg"
              className="gap-2"
            >
              <Download className="w-5 h-5" />
              💾 Salvar Contato
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Redirect;

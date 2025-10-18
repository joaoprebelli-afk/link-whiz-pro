import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface ProfileData {
  full_name: string | null;
  avatar_url: string | null;
}

const Redirect = () => {
  const { slug } = useParams();
  const [vcardUrl, setVcardUrl] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!slug) {
        window.location.href = '/';
        return;
      }

      try {
        // Get link data
        const { data: linkData, error: linkError } = await supabase
          .from('links')
          .select('phone_number, message, vcard_url, user_id')
          .eq('slug', slug)
          .eq('is_primary', true)
          .maybeSingle();

        if (linkError || !linkData) {
          window.location.href = '/';
          return;
        }

        // Get profile data
        const { data: profileData } = await supabase
          .from('profiles')
          .select('full_name, avatar_url')
          .eq('id', linkData.user_id)
          .maybeSingle();

        setPhoneNumber(linkData.phone_number);
        setMessage(linkData.message || "");
        setVcardUrl(linkData.vcard_url);
        setProfile(profileData);

        // Increment page views
        await supabase.rpc('increment_page_views', { link_slug: slug });
      } catch (err) {
        console.error('Error loading data:', err);
        window.location.href = '/';
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [slug]);

  const handleWhatsAppClick = async () => {
    if (!slug) return;

    // Increment WhatsApp clicks
    await supabase.rpc('increment_whatsapp_clicks', { link_slug: slug });

    // Increment link clicks (legacy counter)
    await supabase.rpc('increment_link_clicks', { link_slug: slug });

    // Build WhatsApp URL
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    let whatsappUrl = `https://wa.me/${cleanPhone}`;
    
    if (message) {
      whatsappUrl += `?text=${encodeURIComponent(message)}`;
    }

    window.location.href = whatsappUrl;
  };

  const handleDownloadVCard = async () => {
    if (!vcardUrl || !slug) return;

    // Increment vCard downloads
    await supabase.rpc('increment_vcard_downloads', { link_slug: slug });

    window.open(vcardUrl, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-pulse text-gray-600">Carregando...</div>
      </div>
    );
  }

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <div className="min-h-screen bg-white text-black p-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        {/* Avatar */}
        <div className="flex justify-center">
          <Avatar className="w-32 h-32 border-4 border-gray-200">
            <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.full_name || 'Perfil'} />
            <AvatarFallback className="text-3xl bg-gray-100 text-gray-700">
              {initials}
            </AvatarFallback>
          </Avatar>
        </div>

        {/* Name and Title */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold">
            {profile?.full_name || 'Corretor(a)'}
          </h1>
          <p className="text-gray-600">Corretor(a) de Imóveis</p>
        </div>

        {/* Buttons */}
        <div className="space-y-3 pt-4">
          <Button
            onClick={handleWhatsAppClick}
            size="lg"
            className="w-full h-14 text-lg bg-[#25D366] hover:bg-[#20BA5A] text-white"
          >
            <MessageCircle className="w-6 h-6 mr-2" />
            Falar no WhatsApp
          </Button>

          {vcardUrl && (
            <Button
              onClick={handleDownloadVCard}
              size="lg"
              variant="outline"
              className="w-full h-14 text-lg border-2 border-[#128C7E] text-[#128C7E] hover:bg-[#128C7E] hover:text-white"
            >
              <Download className="w-5 h-5 mr-2" />
              💾 Salvar Contato
            </Button>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-gray-500 pt-8">
          Contato criado via ImobiZap 💚
        </p>
      </div>
    </div>
  );
};

export default Redirect;

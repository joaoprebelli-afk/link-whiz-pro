import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const AuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          toast.error("Erro na autenticação. Tente novamente.");
          navigate("/login");
          return;
        }

        if (session) {
          // Garantir que o perfil existe antes de redirecionar
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', session.user.id)
            .maybeSingle();

          // Se perfil não existe, criar agora (fallback caso trigger falhe)
          if (!profile && !profileError) {
            await supabase.from('profiles').insert({
              id: session.user.id,
              email: session.user.email!,
              full_name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email?.split('@')[0],
              avatar_url: session.user.user_metadata?.avatar_url,
              plan: 'gratuito'
            });
          }

          navigate("/app");
        } else {
          navigate("/login");
        }
      } catch (error) {
        toast.error("Erro inesperado. Tente novamente.");
        navigate("/login");
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
        <p className="text-lg text-muted-foreground">Finalizando autenticação...</p>
      </div>
    </div>
  );
};

export default AuthCallback;

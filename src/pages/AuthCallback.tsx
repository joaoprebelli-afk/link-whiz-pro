import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const AuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      let retries = 0;
      const maxRetries = 2;

      while (retries <= maxRetries) {
        try {
          const { data: { session }, error } = await supabase.auth.getSession();
          
          if (error) {
            toast.error("Erro na autenticação. Tente novamente.");
            navigate("/login");
            return;
          }

          if (session) {
            // Verificar se o perfil existe
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('id')
              .eq('id', session.user.id)
              .maybeSingle();

            // Se perfil não existe ou houve erro, tentar criar/recriar
            if (!profile || profileError) {
              if (retries > 0) {
                toast.info("Detectamos um erro. Recriando seu perfil automaticamente...");
                
                // Deleta perfil corrompido se existir
                await supabase.from('profiles').delete().eq('id', session.user.id);
              }

              // Criar perfil
              const { error: insertError } = await supabase.from('profiles').insert({
                id: session.user.id,
                email: session.user.email!,
                full_name: session.user.user_metadata?.full_name || 
                          session.user.user_metadata?.name || 
                          session.user.email?.split('@')[0],
                avatar_url: session.user.user_metadata?.avatar_url,
                plan: 'gratuito'
              });

              if (insertError && retries < maxRetries) {
                retries++;
                await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1s before retry
                continue;
              }

              if (insertError) {
                throw insertError;
              }
            }

            // Sucesso - redirecionar
            navigate("/app");
            return;
          } else {
            navigate("/login");
            return;
          }
        } catch (error: any) {
          console.error("Erro no callback:", error);
          
          if (retries < maxRetries) {
            retries++;
            await new Promise(resolve => setTimeout(resolve, 1000));
            continue;
          }
          
          toast.error("Erro ao criar perfil. Entre em contato com o suporte.");
          navigate("/login");
          return;
        }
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

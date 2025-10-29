import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const AuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        console.log("🔄 Processando callback do OAuth...");
        
        // Obter sessão
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error("❌ Erro ao obter sessão:", sessionError);
          toast.error("Erro na autenticação. Tente novamente.");
          navigate("/login");
          return;
        }

        if (!session) {
          console.log("⚠️ Nenhuma sessão encontrada, redirecionando para login");
          navigate("/login");
          return;
        }

        console.log("✅ Sessão obtida:", session);
        console.log("👤 User:", session.user);

        // Buscar perfil existente
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id, email, full_name, plan')
          .eq('id', session.user.id)
          .maybeSingle();

        if (profileError) {
          console.error("❌ Erro ao buscar perfil:", profileError);
        }

        console.log("🔍 Perfil encontrado:", profile);

        // Se perfil não existe, criar
        if (!profile) {
          console.log("📝 Perfil não existe, criando novo...");
          
          const newProfile = {
            id: session.user.id,
            email: session.user.email!,
            full_name: session.user.user_metadata?.full_name || 
                      session.user.user_metadata?.name || 
                      session.user.email?.split('@')[0],
            avatar_url: session.user.user_metadata?.avatar_url,
            plan: 'Básico'
          };

          console.log("📋 Dados do novo perfil:", newProfile);

          const { error: insertError } = await supabase
            .from('profiles')
            .insert(newProfile);

          if (insertError) {
            console.error("❌ Erro ao criar perfil:", insertError);
            toast.error("Erro ao criar perfil. Tente novamente.");
            navigate("/login");
            return;
          }

          console.log("✅ Novo perfil criado com sucesso!");
          toast.success("Criando seu perfil...");
        } else {
          console.log("👤 Perfil existente, redirecionando...");
          toast.success("Bem-vindo de volta!");
        }

        // Redirecionar para /app
        console.log("🚀 Redirecionando para /app");
        navigate("/app");

      } catch (error: any) {
        console.error("❌ Erro no fluxo de login:", error);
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

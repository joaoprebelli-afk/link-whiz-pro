import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const AuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        console.log("🔄 Callback recebido - processando OAuth...");
        
        // Verificar se há código na URL (callback do OAuth)
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        
        if (code) {
          console.log("🔑 Code recebido, trocando por sessão...");
          
          const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          
          if (exchangeError) {
            console.error("❌ Erro ao trocar code por sessão:", exchangeError);
            toast.error("Erro na autenticação. Tente novamente.");
            navigate("/login");
            return;
          }
          
          console.log("✅ Sessão criada com sucesso!");
          console.log("👤 User:", data.user);
          console.log("🔐 Session:", data.session);
          
          // Buscar perfil existente
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('id, email, full_name, plan')
            .eq('id', data.user.id)
            .maybeSingle();

          if (profileError) {
            console.error("❌ Erro ao buscar perfil:", profileError);
          }

          console.log("🔍 Perfil encontrado:", profile);

          // Se perfil não existe, criar
          if (!profile) {
            console.log("📝 Perfil não existe, criando novo...");
            
            const newProfile = {
              id: data.user.id,
              email: data.user.email!,
              full_name: data.user.user_metadata?.full_name || 
                        data.user.user_metadata?.name || 
                        data.user.email?.split('@')[0],
              avatar_url: data.user.user_metadata?.avatar_url,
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

            console.log("✅ Perfil criado com sucesso!");
            toast.success("Perfil criado! Redirecionando...");
          } else {
            console.log("👤 Perfil existente encontrado");
            toast.success("Bem-vindo de volta!");
          }

          // Redirecionar para /app
          console.log("🚀 Redirecionando para /app");
          setTimeout(() => {
            navigate("/app", { replace: true });
          }, 100);
          
        } else {
          // Sem code, tentar obter sessão existente
          console.log("⚠️ Nenhum code na URL, verificando sessão...");
          
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          
          if (sessionError || !session) {
            console.error("❌ Nenhuma sessão válida encontrada");
            toast.error("Sessão inválida. Faça login novamente.");
            navigate("/login");
            return;
          }
          
          console.log("✅ Sessão ativa encontrada → /app");
          setTimeout(() => {
            navigate("/app", { replace: true });
          }, 100);
        }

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

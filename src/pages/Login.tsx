import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";

const Login = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [isTestLogin, setIsTestLogin] = useState(false);

  // Verifica se o usuário já está logado
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        console.log("✅ Sessão ativa detectada, redirecionando para /app");
        navigate("/app");
      }
    };

    checkSession();

    // Escuta mudanças de autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        console.log("✅ SIGNED_IN event, redirecionando para /app");
        navigate("/app");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Função de login de teste
  const handleTestLogin = async () => {
    try {
      setIsTestLogin(true);
      const testEmail = `teste${Date.now()}@demo.imobizap.com`;
      const testPassword = "TesteSenha123!";
      
      console.log("🧪 Criando conta de teste:", testEmail);
      
      // Cria conta de teste
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: testEmail,
        password: testPassword,
        options: {
          data: {
            full_name: "Usuário Teste",
          }
        }
      });

      if (signUpError) {
        console.error("❌ Erro ao criar conta:", signUpError);
        toast.error("Erro ao criar conta de teste");
        return;
      }

      console.log("✅ Conta criada, fazendo login automático");
      
      // Com auto_confirm habilitado, já vai estar logado
      if (signUpData.session) {
        toast.success("Login de teste realizado!");
        navigate("/app");
      }
    } catch (error) {
      console.error("❌ Erro no login de teste:", error);
      toast.error("Erro ao fazer login de teste");
    } finally {
      setIsTestLogin(false);
    }
  };

  // Função principal de login com Google
  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      console.log("🔵 Login iniciado com Google");

      // Gera automaticamente o redirect para o domínio atual
      const redirectUrl = `${window.location.origin}/auth/callback`;
      console.log("🔁 redirectTo:", redirectUrl);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        console.error("❌ Erro ao iniciar OAuth:", error);
        toast.error("Erro ao conectar com Google. Tente novamente.");
      } else if (data?.url) {
        // Redireciona manualmente se o Supabase retornar a URL de login
        window.location.href = data.url;
      }
    } catch (error) {
      console.error("❌ Erro inesperado no login:", error);
      toast.error("Erro inesperado. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <MessageCircle className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold mb-2">Acesse sua conta</h1>
            <p className="text-muted-foreground">
              Entre com sua conta Google para continuar
            </p>
          </div>

          <div className="bg-card p-8 rounded-2xl border border-border">
            <Button
              variant="hero"
              size="lg"
              className="w-full"
              onClick={handleGoogleLogin}
              disabled={isLoading}
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {isLoading ? "Conectando..." : "Entrar com Google"}
            </Button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">ou</span>
              </div>
            </div>

            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={handleTestLogin}
              disabled={isTestLogin}
            >
              {isTestLogin ? "Criando conta..." : "🧪 Login de Teste Rápido"}
            </Button>

            <p className="text-xs text-center text-muted-foreground mt-6">
              Ao continuar, você concorda com nossos Termos de Uso e Política de Privacidade
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

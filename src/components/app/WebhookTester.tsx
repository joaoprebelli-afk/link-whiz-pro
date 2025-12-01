import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy, Loader2, CheckCircle2, AlertCircle, Zap, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

interface WebhookTesterProps {
  userPlan: string;
  userId: string;
}

export const WebhookTester = ({ userPlan, userId }: WebhookTesterProps) => {
  const navigate = useNavigate();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testData, setTestData] = useState({
    nome: "",
    telefone: "",
    mensagem: "Olá, vi o imóvel na Vila Mariana e gostaria de mais detalhes."
  });

  const webhookUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/webhook-whatsapp`;
  
  // Verifica se é plano Pro ou Master
  const isPro = userPlan.toLowerCase() === 'pro' || userPlan.toLowerCase() === 'master';

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    toast.success("Link copiado com sucesso!");
  };

  const handleSimulationTest = async () => {
    if (!testData.nome || !testData.telefone || !testData.mensagem) {
      toast.error("Preencha todos os campos do teste");
      return;
    }

    setTesting(true);
    setTestResult(null);
    
    // Show loading message
    await new Promise(resolve => setTimeout(resolve, 1500));

    try {
      // Para Free/Starter: criar um lead simulado via edge function
      const { data, error } = await supabase.functions.invoke('create_public_lead', {
        body: {
          corretor_id: userId,
          nome: testData.nome,
          telefone: testData.telefone,
          observacoes: testData.mensagem,
        }
      });

      if (error) throw error;
      if (!data || !(data as any).success) {
        throw new Error('Falha ao criar lead');
      }

      setTestResult({
        success: true,
        message: `🎯 Lead criado com sucesso!\n"${testData.nome}" foi identificado como um cliente interessado.`
      });
      toast.success("✅ Lead de teste criado! Confira na seção 'Gerenciador de Leads'");
      
      // Reset form
      setTestData({ 
        nome: "", 
        telefone: "", 
        mensagem: "Olá, vi o imóvel na Vila Mariana e gostaria de mais detalhes." 
      });
    } catch (error: any) {
      console.error("Erro ao criar lead simulado:", error);
      setTestResult({
        success: false,
        message: error.message || "Erro ao criar lead de teste"
      });
      toast.error("Erro ao criar lead de teste");
    } finally {
      setTesting(false);
    }
  };

  const handleProTest = async () => {
    setTesting(true);
    setTestResult(null);

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testData)
      });

      const data = await response.json();

      if (response.ok) {
        if (data.ignored) {
          setTestResult({
            success: false,
            message: '⚠️ ' + data.message
          });
          toast.info("Mensagem ignorada — não parece ser um contato de cliente");
        } else {
          setTestResult({
            success: true,
            message: `✅ Lead criado com sucesso — mensagem reconhecida como profissional! ID: ${data.lead_id}`
          });
          toast.success("Lead criado com sucesso!");
        }
      } else {
        setTestResult({
          success: false,
          message: data.error || '⚠️ Erro desconhecido'
        });
        toast.error("Erro ao testar conexão. Verifique o número.");
      }
    } catch (error) {
      setTestResult({
        success: false,
        message: error instanceof Error ? error.message : '⚠️ Erro de conexão'
      });
      toast.error("Erro ao conectar. Verifique a configuração.");
    } finally {
      setTesting(false);
    }
  };

  const handleTest = isPro ? handleProTest : handleSimulationTest;

  // Renderização para Free/Starter
  if (!isPro) {
    return (
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="text-xl">🧠 Teste a automação de leads</CardTitle>
          </div>
          <CardDescription>
            Veja como o filtro inteligente do ImobiZap identifica clientes interessados automaticamente — os leads reais são criados via ZAPI apenas no plano Pro.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Campos de teste */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="sim-nome">Nome do cliente</Label>
              <Input
                id="sim-nome"
                value={testData.nome}
                onChange={(e) => setTestData({ ...testData, nome: e.target.value })}
                placeholder="Ex: Carlos Silva"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="sim-telefone">Telefone</Label>
              <Input
                id="sim-telefone"
                value={testData.telefone}
                onChange={(e) => setTestData({ ...testData, telefone: e.target.value })}
                placeholder="+55 11 98765-4321"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="sim-mensagem">Mensagem simulada</Label>
              <Textarea
                id="sim-mensagem"
                value={testData.mensagem}
                onChange={(e) => setTestData({ ...testData, mensagem: e.target.value })}
                placeholder="Olá, vi o imóvel na Vila Mariana e gostaria de mais detalhes."
                rows={3}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                💡 Mensagem realista de exemplo já preenchida
              </p>
            </div>

            <Button
              onClick={handleTest}
              disabled={testing}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              {testing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processando lead...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Testar automação de leads
                </>
              )}
            </Button>

            {testResult && (
              <Alert className={testResult.success ? "border-green-500 bg-green-50 dark:bg-green-950/20" : "border-red-500 bg-red-50 dark:bg-red-950/20"}>
                {testResult.success ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600" />
                )}
                <AlertDescription className={testResult.success ? "text-green-800 dark:text-green-200 whitespace-pre-line" : "text-red-800 dark:text-red-200"}>
                  {testResult.message}
                </AlertDescription>
              </Alert>
            )}

            {testResult?.success && (
              <Alert className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                <Zap className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800 dark:text-blue-200">
                  🧩 A automação completa de leads será habilitada para contas Pro assim que a integração com a ZAPI for liberada.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Renderização para Pro/Master
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🧩 Automação de Leads via WhatsApp
        </CardTitle>
        <CardDescription>
          Configure o webhook Z-API para capturar leads automaticamente
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* URL de Integração */}
        <div>
          <Label className="text-sm font-semibold mb-2 block">🔗 Seu link de integração (Z-API)</Label>
          <div className="flex gap-2">
            <Input
              value={webhookUrl}
              readOnly
              className="font-mono text-xs"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopyUrl}
              title="Copiar Link"
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            💡 Configure este link uma única vez dentro da sua conta Z-API (em "Webhook de Recebimento de Mensagens").
            Após isso, todos os contatos recebidos no seu WhatsApp profissional serão registrados automaticamente como leads.
          </p>
        </div>

        {/* Filtro Inteligente */}
        <div className="bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
          <p className="text-sm font-semibold text-purple-800 dark:text-purple-200 mb-2">
            🧠 Filtro Inteligente de Leads
          </p>
          <p className="text-xs text-purple-700 dark:text-purple-300 mb-3">
            O ImobiZap reconhece automaticamente quando uma mensagem veio de um cliente interessado.
            Assim, apenas contatos profissionais são salvos como leads no seu painel — sem misturar conversas pessoais.
          </p>
          
          {/* Tabela de Exemplos */}
          <div className="bg-white dark:bg-gray-900 rounded-md overflow-hidden border border-purple-200 dark:border-purple-800">
            <table className="w-full text-xs">
              <thead className="bg-purple-100 dark:bg-purple-900/30">
                <tr>
                  <th className="px-3 py-2 text-left text-purple-800 dark:text-purple-200 font-semibold">Mensagem recebida</th>
                  <th className="px-3 py-2 text-center text-purple-800 dark:text-purple-200 font-semibold">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-100 dark:divide-purple-900/30">
                <tr>
                  <td className="px-3 py-2 text-purple-700 dark:text-purple-300">"Oi, vi o imóvel na Vila Mariana"</td>
                  <td className="px-3 py-2 text-center">✅ Lead criado</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-purple-700 dark:text-purple-300">"Boa noite primo"</td>
                  <td className="px-3 py-2 text-center">❌ Ignorado</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-purple-700 dark:text-purple-300">"Tenho interesse naquele apê"</td>
                  <td className="px-3 py-2 text-center">✅ Lead criado</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-purple-700 dark:text-purple-300">"Mãe, compra pão"</td>
                  <td className="px-3 py-2 text-center">❌ Ignorado</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Como Funciona */}
        <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <p className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2">
            📘 Como funciona:
          </p>
          <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-2 list-disc list-inside">
            <li>O sistema detecta mensagens recebidas pelo seu número do WhatsApp profissional</li>
            <li>Filtra automaticamente mensagens com palavras-chave do mercado imobiliário</li>
            <li>Cria leads apenas de contatos reais de clientes interessados</li>
            <li>Você pode acompanhar tudo em <strong>Meus Leads</strong></li>
          </ul>
        </div>

        {/* Testador */}
        <div className="border-t pt-6">
          <Label className="text-sm font-semibold mb-4 block">🧪 Testar Conexão Z-API</Label>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="test-nome">Nome do Cliente</Label>
              <Input
                id="test-nome"
                value={testData.nome}
                onChange={(e) => setTestData({ ...testData, nome: e.target.value })}
                placeholder="Nome completo"
              />
            </div>

            <div>
              <Label htmlFor="test-telefone">Telefone</Label>
              <Input
                id="test-telefone"
                value={testData.telefone}
                onChange={(e) => setTestData({ ...testData, telefone: e.target.value })}
                placeholder="+55 11 98765-4321"
              />
            </div>

            <div>
              <Label htmlFor="test-mensagem">Mensagem</Label>
              <Textarea
                id="test-mensagem"
                value={testData.mensagem}
                onChange={(e) => setTestData({ ...testData, mensagem: e.target.value })}
                placeholder="Mensagem inicial do cliente"
                rows={3}
              />
            </div>

            <Button
              onClick={handleTest}
              disabled={testing}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              {testing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Testando conexão Z-API...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  Testar Conexão Z-API
                </>
              )}
            </Button>

            {testResult && (
              <Alert variant={testResult.success ? "default" : "destructive"}>
                {testResult.success ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <AlertDescription>
                  {testResult.message}
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>

      </CardContent>
    </Card>
  );
};
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const WebhookTester = () => {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testData, setTestData] = useState({
    nome: "Carlos Silva",
    telefone: "+5511987654321",
    mensagem: "Olá, vi o imóvel na Vila Mariana"
  });

  const webhookUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/webhook-whatsapp`;

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    toast.success("Link copiado com sucesso!");
  };

  const handleTest = async () => {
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
        setTestResult({
          success: true,
          message: `✅ Lead criado com sucesso! ID: ${data.lead_id}`
        });
        toast.success("Lead criado com sucesso!");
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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          💬 Automação de Leads do WhatsApp
        </CardTitle>
        <CardDescription>
          Ative o recebimento automático de contatos pelo WhatsApp.
          Sempre que alguém enviar mensagem pro seu número, o ImobiZap cria um lead automaticamente no seu painel.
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
            💡 Você só precisa configurar esse link uma vez dentro da sua conta Z-API. Depois disso, todos os contatos do WhatsApp serão registrados automaticamente.
          </p>
        </div>

        {/* Como Funciona */}
        <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <p className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2">
            📘 Como funciona:
          </p>
          <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-2 list-disc list-inside">
            <li>O sistema detecta mensagens recebidas pelo seu número do WhatsApp profissional</li>
            <li>Quando há uma nova conversa, o ImobiZap cria um lead no painel</li>
            <li>Você pode acompanhar tudo em <strong>Meus Leads</strong></li>
          </ul>
        </div>

        {/* Testador */}
        <div className="border-t pt-6">
          <Label className="text-sm font-semibold mb-4 block">🧪 Testar Conexão</Label>
          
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
              className="w-full"
            >
              {testing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Testando conexão...
                </>
              ) : (
                'Testar Conexão'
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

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
    toast.success("URL copiada para a área de transferência!");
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
          message: `Lead criado com sucesso! ID: ${data.lead_id}`
        });
        toast.success("Webhook testado com sucesso!");
      } else {
        setTestResult({
          success: false,
          message: data.error || 'Erro desconhecido'
        });
        toast.error("Erro ao testar webhook");
      }
    } catch (error) {
      setTestResult({
        success: false,
        message: error instanceof Error ? error.message : 'Erro de conexão'
      });
      toast.error("Erro ao conectar com o webhook");
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🔗 Webhook WhatsApp (Z-API)
        </CardTitle>
        <CardDescription>
          Endpoint público para receber mensagens automáticas e criar leads
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* URL do Webhook */}
        <div>
          <Label className="text-sm font-semibold mb-2 block">URL do Webhook</Label>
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
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Use esta URL na configuração da sua conta Z-API para receber mensagens automaticamente.
          </p>
        </div>

        {/* Formato Esperado */}
        <div>
          <Label className="text-sm font-semibold mb-2 block">Formato JSON Esperado</Label>
          <div className="bg-muted p-4 rounded-lg font-mono text-xs overflow-x-auto">
            <pre>{`{
  "nome": "Carlos Silva",
  "telefone": "+5511987654321",
  "mensagem": "Olá, vi o imóvel..."
}`}</pre>
          </div>
        </div>

        {/* Testador */}
        <div className="border-t pt-6">
          <Label className="text-sm font-semibold mb-4 block">🧪 Testar Webhook</Label>
          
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
                  Testando...
                </>
              ) : (
                'Testar Webhook'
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

        {/* Observações */}
        <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            <strong>ℹ️ Como funciona:</strong>
          </p>
          <ul className="text-xs text-blue-700 dark:text-blue-300 mt-2 space-y-1 list-disc list-inside">
            <li>O webhook recebe mensagens via POST da Z-API</li>
            <li>Valida se o número de telefone está cadastrado em algum link</li>
            <li>Cria automaticamente um lead com origem "WhatsApp" e status "Novo"</li>
            <li>Retorna HTTP 200 em caso de sucesso</li>
            <li>Não envia resposta automática (apenas registra o lead)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { QrCode, Copy, Download, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const AppPage = () => {
  const navigate = useNavigate();
  // TODO: Implementar verificação de autenticação com Lovable Cloud
  const isLoggedIn = true; // Temporário para desenvolvimento - mude para false quando implementar OAuth
  const hasPrimaryLink = false; // Estado simulado - virá do banco de dados

  useEffect(() => {
    // Redireciona para login se não estiver autenticado
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [isLoggedIn, navigate]);

  const [formData, setFormData] = useState({
    slug: "",
    whatsapp: "",
    message: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Salvar no banco de dados via Lovable Cloud
    toast.success("Link criado com sucesso!");
  };

  const handleCopyLink = () => {
    toast.success("Link copiado!");
  };

  const handleDownloadQR = () => {
    toast.success("QR Code baixado!");
  };

  if (!hasPrimaryLink) {
    return (
      <div className="min-h-screen bg-background">
        <Header isLoggedIn={isLoggedIn} userName="Usuário" />
        
        <div className="container mx-auto px-4 pt-24 pb-12">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold mb-3">Crie seu Link Grátis</h1>
              <p className="text-muted-foreground">
                Configure seu primeiro link em menos de 1 minuto
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Configuração do Link</CardTitle>
                <CardDescription>
                  Este será seu link principal, sempre gratuito
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <Label htmlFor="slug">Seu Link Personalizado</Label>
                    <div className="flex mt-2">
                      <span className="inline-flex items-center px-4 bg-muted border border-r-0 border-input rounded-l-lg text-muted-foreground">
                        imobizap.com/
                      </span>
                      <Input
                        id="slug"
                        placeholder="seu-nome"
                        value={formData.slug}
                        onChange={(e) => setFormData({...formData, slug: e.target.value})}
                        className="rounded-l-none"
                        required
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Use apenas letras minúsculas, números e hífens
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="whatsapp">Número do WhatsApp</Label>
                    <Input
                      id="whatsapp"
                      type="tel"
                      placeholder="(11) 99999-9999"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({...formData, whatsapp: e.target.value})}
                      className="mt-2"
                      required
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Digite com DDD, sem espaços ou caracteres especiais
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="message">Mensagem Inicial (Opcional)</Label>
                    <Textarea
                      id="message"
                      placeholder="Olá! Vi seu anúncio e gostaria de saber mais..."
                      value={formData.message}
                      onChange={(e) => setFormData({...formData, message: e.target.value})}
                      className="mt-2"
                      rows={4}
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Essa mensagem aparecerá pré-digitada no WhatsApp do cliente
                    </p>
                  </div>

                  <Button type="submit" variant="hero" size="lg" className="w-full">
                    Criar Meu Link Grátis
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Estado quando já possui link primário
  return (
    <div className="min-h-screen bg-background">
      <Header isLoggedIn={isLoggedIn} userName="Usuário" />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <h1 className="text-4xl font-bold mb-8">Meus Links</h1>

        {/* Link Principal */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Seu Link Principal</CardTitle>
            <CardDescription>Link gratuito e permanente</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 bg-background p-4 rounded-lg border border-border font-mono text-primary">
                imobizap.com/joao-silva
              </div>
              <Button variant="outline" size="icon" onClick={handleCopyLink}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center gap-6">
              <div className="bg-background p-4 rounded-lg border border-border">
                <QrCode className="w-32 h-32 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold mb-2">QR Code</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Use em placas, panfletos e materiais impressos
                </p>
                <Button variant="outline" onClick={handleDownloadQR}>
                  <Download className="w-4 h-4 mr-2" />
                  Baixar QR Code
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Links de Campanha */}
        <Card>
          <CardHeader>
            <CardTitle>Links de Campanha</CardTitle>
            <CardDescription>
              Crie links específicos para diferentes campanhas e rastreie resultados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-6">
                Você ainda não possui links de campanha
              </p>
              <Button variant="hero" size="lg">
                <Plus className="w-5 h-5 mr-2" />
                Comprar Novo Link de Campanha
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AppPage;

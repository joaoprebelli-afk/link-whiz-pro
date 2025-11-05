import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Loader2, Pencil, Trash2, Home, X, Upload, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { PremiumFeatureReminder } from "./PremiumFeatureReminder";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Imovel {
  id: string;
  titulo: string;
  descricao: string | null;
  tipo: string;
  preco: number;
  bairro: string | null;
  cidade: string | null;
  fotos: string[];
  ativo: boolean;
  created_at: string;
  quartos?: number | null;
  banheiros?: number | null;
  metragem?: number | null;
  andar?: string | null;
  vagas?: number | null;
  mobilia?: string | null;
  walk_score?: number | null;
  transporte_proximo?: string | null;
}

interface ImoveisManagerProps {
  userId: string;
  userPlan?: string;
}

const tiposImoveis = [
  "Casa",
  "Apartamento",
  "Terreno",
  "Sobrado",
  "Cobertura",
  "Studio",
  "Chácara",
  "Fazenda",
  "Comercial",
  "Outro"
];

export const ImoveisManager = ({ userId, userPlan = 'gratuito' }: ImoveisManagerProps) => {
  const [imoveis, setImoveis] = useState<Imovel[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingImovel, setEditingImovel] = useState<Imovel | null>(null);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    titulo: "",
    descricao: "",
    tipo: "Apartamento",
    preco: "",
    bairro: "",
    cidade: "",
    ativo: true,
    quartos: "",
    banheiros: "",
    metragem: "",
    andar: "",
    vagas: "",
    mobilia: "",
    transporte_proximo: "",
    condominio: "",
    iptu: ""
  });

  useEffect(() => {
    fetchImoveis();
  }, [userId]);

  const fetchImoveis = async () => {
    try {
      const { data, error } = await supabase
        .from('imoveis')
        .select('*')
        .eq('corretor_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setImoveis(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar imóveis");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (files: FileList) => {
    if (files.length === 0) return;
    
    const remaining = 5 - previewUrls.length;
    if (files.length > remaining) {
      toast.error(`Você pode adicionar apenas ${remaining} foto(s). Máximo de 5 fotos por imóvel.`);
      return;
    }

    setUploadingPhotos(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} não é uma imagem válida`);
          continue;
        }

        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} é muito grande (máx 5MB)`);
          continue;
        }

        const fileExt = file.name.split('.').pop();
        const fileName = `${userId}/${Date.now()}-${i}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('imoveis')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('imoveis')
          .getPublicUrl(fileName);

        uploadedUrls.push(publicUrl);
      }

      setPreviewUrls([...previewUrls, ...uploadedUrls]);
      toast.success(`${uploadedUrls.length} foto(s) enviada(s)`);
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      toast.error('Erro ao enviar fotos');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPreviewUrls(previewUrls.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.titulo.trim() || !formData.preco || !formData.tipo) {
      toast.error("Preencha os campos obrigatórios");
      return;
    }

    // Limite de 1 imóvel nesta fase (não se aplica ao editar)
    if (!editingImovel && imoveis.length >= 1) {
      toast.error("Limite de 1 imóvel atingido nesta fase");
      return;
    }

    try {
      const imovelData = {
        titulo: formData.titulo,
        descricao: formData.descricao || null,
        tipo: formData.tipo,
        preco: parseFloat(formData.preco),
        bairro: formData.bairro || null,
        cidade: formData.cidade || null,
        fotos: previewUrls,
        ativo: formData.ativo,
        quartos: formData.quartos ? parseInt(formData.quartos) : null,
        banheiros: formData.banheiros ? parseInt(formData.banheiros) : null,
        metragem: formData.metragem ? parseFloat(formData.metragem) : null,
        andar: formData.andar || null,
        vagas: formData.vagas ? parseInt(formData.vagas) : null,
        mobilia: formData.mobilia || null,
        transporte_proximo: formData.transporte_proximo || null
      };

      if (editingImovel) {
        const { error } = await supabase
          .from('imoveis')
          .update(imovelData)
          .eq('id', editingImovel.id);

        if (error) throw error;
        toast.success("Imóvel atualizado com sucesso!");
      } else {
        const { data: newImovel, error } = await supabase
          .from('imoveis')
          .insert({
            ...imovelData,
            corretor_id: userId
          })
          .select()
          .single();

        if (error) throw error;
        
        toast.success("Imóvel publicado com sucesso!");

        // Toast adicional para recursos premium no Beta
        if (userPlan === 'free' || userPlan === 'gratuito') {
          setTimeout(() => {
            toast.success("Você acabou de usar um recurso do plano Corretor Autônomo — aproveite o acesso gratuito durante o Beta!", {
              duration: 4000,
              style: {
                background: 'rgba(0, 0, 0, 0.9)',
                color: 'hsl(var(--primary))',
                border: '1px solid hsl(var(--primary))'
              }
            });
          }, 500);
        }
      }

      setIsDialogOpen(false);
      resetForm();
      fetchImoveis();
    } catch (error: any) {
      toast.error(editingImovel ? "Erro ao atualizar imóvel" : "Erro ao criar imóvel");
      console.error(error);
    }
  };

  const handleEdit = (imovel: Imovel) => {
    setEditingImovel(imovel);
    setFormData({
      titulo: imovel.titulo,
      descricao: imovel.descricao || "",
      tipo: imovel.tipo,
      preco: imovel.preco.toString(),
      bairro: imovel.bairro || "",
      cidade: imovel.cidade || "",
      ativo: imovel.ativo,
      quartos: imovel.quartos?.toString() || "",
      banheiros: imovel.banheiros?.toString() || "",
      metragem: imovel.metragem?.toString() || "",
      andar: imovel.andar || "",
      vagas: imovel.vagas?.toString() || "",
      mobilia: imovel.mobilia || "",
      transporte_proximo: imovel.transporte_proximo || "",
      condominio: "",
      iptu: ""
    });
    setPreviewUrls(imovel.fotos || []);
    setIsDialogOpen(true);
  };

  const handleDelete = async (imovelId: string) => {
    if (!confirm("Tem certeza que deseja excluir este imóvel?")) return;

    try {
      const { error } = await supabase
        .from('imoveis')
        .delete()
        .eq('id', imovelId);

      if (error) throw error;
      toast.success("Imóvel excluído com sucesso!");
      fetchImoveis();
    } catch (error: any) {
      toast.error("Erro ao excluir imóvel");
      console.error(error);
    }
  };

  const toggleAtivo = async (imovel: Imovel) => {
    try {
      const { error } = await supabase
        .from('imoveis')
        .update({ ativo: !imovel.ativo })
        .eq('id', imovel.id);

      if (error) throw error;
      toast.success(imovel.ativo ? "Imóvel desativado" : "Imóvel ativado");
      fetchImoveis();
    } catch (error: any) {
      toast.error("Erro ao atualizar status");
      console.error(error);
    }
  };

  const resetForm = () => {
    setFormData({
      titulo: "",
      descricao: "",
      tipo: "Apartamento",
      preco: "",
      bairro: "",
      cidade: "",
      ativo: true,
      quartos: "",
      banheiros: "",
      metragem: "",
      andar: "",
      vagas: "",
      mobilia: "",
      transporte_proximo: "",
      condominio: "",
      iptu: ""
    });
    setPreviewUrls([]);
    setEditingImovel(null);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Premium Feature Reminder */}
      <PremiumFeatureReminder feature="imoveis" userPlan={userPlan} />
      
      <Card className="shadow-sm rounded-xl">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 font-semibold">
              🏠 Meus Imóveis
            </CardTitle>
            <CardDescription>
              Gerencie os imóveis disponíveis no seu portfólio
            </CardDescription>
            <p className="text-xs text-amber-600 dark:text-amber-500 mt-2">
              ⚠️ <strong>Beta:</strong> Limite de 1 imóvel. No lançamento: até 5 imóveis.
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DialogTrigger asChild>
                    <Button className="w-full sm:w-auto" disabled={imoveis.length >= 1}>
                      <Plus className="w-4 h-4 mr-2" />
                      Novo Imóvel
                    </Button>
                  </DialogTrigger>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">
                    {imoveis.length >= 1 
                      ? "🚧 Beta: 1 imóvel por corretor. Edite o existente ou exclua para adicionar outro. No lançamento: até 5 imóveis!" 
                      : "Adicione um imóvel para exibir na sua página pública e receber contatos diretos pelo WhatsApp."}
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingImovel ? "Editar Imóvel" : "Novo Imóvel"}</DialogTitle>
                <DialogDescription>
                  Preencha as informações do imóvel
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6">
                <Tabs defaultValue="basico" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="basico">Básico</TabsTrigger>
                    <TabsTrigger value="detalhes">Detalhes</TabsTrigger>
                    <TabsTrigger value="custos">Custos</TabsTrigger>
                    <TabsTrigger value="localizacao">Localização</TabsTrigger>
                  </TabsList>

                  <TabsContent value="basico" className="space-y-4 mt-4">
                    <div>
                      <Label htmlFor="titulo">Título *</Label>
                      <Input
                        id="titulo"
                        value={formData.titulo}
                        onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                        placeholder="Ex: Apartamento 3 quartos na Vila Mariana"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="tipo">Tipo *</Label>
                        <Select
                          value={formData.tipo}
                          onValueChange={(value) => setFormData({ ...formData, tipo: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {tiposImoveis.map((tipo) => (
                              <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

            <div>
              <Label htmlFor="preco">Preço (R$) *</Label>
              <Input
                id="preco"
                type="number"
                step="1"
                value={formData.preco}
                onChange={(e) => setFormData({ ...formData, preco: e.target.value })}
                placeholder="1200000"
                required
              />
              <p className="text-xs text-muted-foreground mt-1">
                Ex: 1200000 = {formatPrice(1200000)}
              </p>
            </div>
                    </div>

                    <div>
                      <Label htmlFor="descricao">Descrição</Label>
                      <Textarea
                        id="descricao"
                        value={formData.descricao}
                        onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                        placeholder="Descrição detalhada do imóvel"
                        rows={4}
                      />
                    </div>

                    {/* Photo Upload with Preview */}
                    <div>
                      <Label>Fotos (até 5)</Label>
                      <p className="text-xs text-muted-foreground mt-1 mb-3">
                        💡 A primeira foto é a capa — escolha a mais atrativa
                      </p>
                      <div className="mt-2 space-y-4">
                     <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => e.target.files && handlePhotoUpload(e.target.files)}
                            disabled={uploadingPhotos || previewUrls.length >= 5}
                            className="cursor-pointer"
                          />
                          {uploadingPhotos && <Loader2 className="w-5 h-5 animate-spin" />}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {previewUrls.length}/5 fotos • Clique na ⭐ para definir a capa
                        </p>
                      </div>
                        
                        {previewUrls.length > 0 && (
                          <div className="grid grid-cols-5 gap-2">
                            {previewUrls.map((url, index) => (
                              <div 
                                key={index} 
                                className="relative group"
                              >
                                {index === 0 && (
                                  <div className="absolute top-1 left-1 bg-yellow-500 text-white text-xs px-1.5 py-0.5 rounded z-10 font-semibold">
                                    ⭐
                                  </div>
                                )}
                                <img
                                  src={url}
                                  alt={`Foto ${index + 1}`}
                                  className="w-full h-20 object-cover rounded-lg border-2 border-border"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all rounded-lg flex items-center justify-center gap-1">
                                  <Button
                                    type="button"
                                    variant="destructive"
                                    size="icon"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => handleRemovePhoto(index)}
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="detalhes" className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="quartos">Quartos</Label>
                        <Input
                          id="quartos"
                          type="number"
                          min="0"
                          value={formData.quartos}
                          onChange={(e) => setFormData({ ...formData, quartos: e.target.value })}
                          placeholder="0"
                        />
                      </div>

                      <div>
                        <Label htmlFor="banheiros">Banheiros</Label>
                        <Input
                          id="banheiros"
                          type="number"
                          min="0"
                          value={formData.banheiros}
                          onChange={(e) => setFormData({ ...formData, banheiros: e.target.value })}
                          placeholder="0"
                        />
                      </div>

                      <div>
                        <Label htmlFor="metragem">Área (m²)</Label>
                        <Input
                          id="metragem"
                          type="number"
                          step="0.01"
                          min="0"
                          value={formData.metragem}
                          onChange={(e) => setFormData({ ...formData, metragem: e.target.value })}
                          placeholder="0.00"
                        />
                      </div>

                      <div>
                        <Label htmlFor="andar">Andar</Label>
                        <Input
                          id="andar"
                          value={formData.andar}
                          onChange={(e) => setFormData({ ...formData, andar: e.target.value })}
                          placeholder="Ex: 5º andar"
                        />
                      </div>

                      <div>
                        <Label htmlFor="vagas">Vagas</Label>
                        <Input
                          id="vagas"
                          type="number"
                          min="0"
                          value={formData.vagas}
                          onChange={(e) => setFormData({ ...formData, vagas: e.target.value })}
                          placeholder="0"
                        />
                      </div>

                      <div>
                        <Label htmlFor="mobilia">Mobiliado</Label>
                        <Select
                          value={formData.mobilia}
                          onValueChange={(value) => setFormData({ ...formData, mobilia: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Sim">Sim</SelectItem>
                            <SelectItem value="Não">Não</SelectItem>
                            <SelectItem value="Semi-mobiliado">Semi-mobiliado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="custos" className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="condominio">Condomínio (R$)</Label>
                        <Input
                          id="condominio"
                          type="number"
                          step="0.01"
                          min="0"
                          value={formData.condominio}
                          onChange={(e) => setFormData({ ...formData, condominio: e.target.value })}
                          placeholder="0.00"
                        />
                      </div>

                      <div>
                        <Label htmlFor="iptu">IPTU (R$)</Label>
                        <Input
                          id="iptu"
                          type="number"
                          step="0.01"
                          min="0"
                          value={formData.iptu}
                          onChange={(e) => setFormData({ ...formData, iptu: e.target.value })}
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="localizacao" className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="bairro">Bairro</Label>
                        <Input
                          id="bairro"
                          value={formData.bairro}
                          onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                          placeholder="Ex: Vila Mariana"
                        />
                      </div>

                      <div>
                        <Label htmlFor="cidade">Cidade</Label>
                        <Input
                          id="cidade"
                          value={formData.cidade}
                          onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                          placeholder="Ex: São Paulo"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="transporte_proximo">Transporte Próximo</Label>
                      <Input
                        id="transporte_proximo"
                        value={formData.transporte_proximo}
                        onChange={(e) => setFormData({ ...formData, transporte_proximo: e.target.value })}
                        placeholder="Ex: Próximo ao metrô Tatuapé"
                      />
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="flex items-center gap-2 mt-4">
                  <Switch
                    id="ativo"
                    checked={formData.ativo}
                    onCheckedChange={(checked) => setFormData({ ...formData, ativo: checked })}
                  />
                  <Label htmlFor="ativo" className="cursor-pointer">
                    Imóvel ativo
                  </Label>
                </div>

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1">
                    {editingImovel ? "✅ Salvar Alterações" : "✅ Criar Imóvel"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDialogOpenChange(false)}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {imoveis.length === 0 ? (
          <div className="text-center py-12">
            <Home className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              Você ainda não tem nenhum imóvel cadastrado
            </p>
            <p className="text-sm text-muted-foreground">
              Clique em "Novo Imóvel" para adicionar seu primeiro imóvel
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">Foto</TableHead>
                    <TableHead className="min-w-[200px]">Título</TableHead>
                    <TableHead className="min-w-[100px]">Tipo</TableHead>
                    <TableHead className="min-w-[120px]">Preço</TableHead>
                    <TableHead className="min-w-[100px]">Status</TableHead>
                    <TableHead className="w-[120px] text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {imoveis.map((imovel) => (
                    <TableRow key={imovel.id}>
                      <TableCell>
                        {imovel.fotos && imovel.fotos.length > 0 ? (
                          <img
                            src={imovel.fotos[0]}
                            alt={imovel.titulo}
                            className="w-16 h-16 object-cover rounded-lg"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
                            <Home className="w-6 h-6 text-muted-foreground" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        {imovel.titulo}
                        {imovel.bairro && (
                          <p className="text-xs text-muted-foreground">{imovel.bairro}</p>
                        )}
                      </TableCell>
                      <TableCell>{imovel.tipo}</TableCell>
                      <TableCell className="font-semibold text-green-600">
                        {formatPrice(imovel.preco)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleAtivo(imovel)}
                          className="gap-1"
                        >
                          {imovel.ativo ? (
                            <>
                              <Eye className="w-4 h-4" />
                              <Badge variant="default" className="bg-green-500">Ativo</Badge>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-4 h-4" />
                              <Badge variant="secondary">Inativo</Badge>
                            </>
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(imovel)}
                            className="h-8 w-8"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(imovel.id)}
                            className="h-8 w-8 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
    </>
  );
};

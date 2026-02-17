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
import { Plus, Loader2, Pencil, Trash2, Home, X, Upload, Eye, EyeOff, Star, ExternalLink, Copy, MessageCircle, Sparkles, Archive, RotateCcw, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { PremiumFeatureReminder } from "./PremiumFeatureReminder";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ImoveisGridSkeleton } from "./LoadingSkeletons";
import { ImoveisEmptyState } from "./EmptyStates";
import { getPlanLimits, isAtImoveisLimit, isAtPhotosLimit } from "@/lib/planLimits";
import { AddressAutocomplete, AddressData } from "./AddressAutocomplete";
import { getStaticMapUrl } from "@/lib/googleMaps";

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
  is_featured?: boolean;
  featured_since?: string | null;
  featured_order?: number | null;
  status_construcao?: string | null;
  vista?: string | null;
  condicao_geral?: string | null;
  caracteristicas_extras?: string[] | null;
  entrega_prevista?: string | null;
  slug?: string | null;
  archived_at?: string | null;
  endereco_completo?: string | null;
  estado?: string | null;
  cep?: string | null;
  place_id?: string | null;
  latitude?: number | null;
  longitude?: number | null;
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

const caracteristicasExtrasOptions = {
  "Tecnologia & Mobilidade": [
    { value: "carregador_carro_eletrico", label: "Carregador Carro Elétrico" },
    { value: "portaria_digital", label: "Portaria Digital" },
    { value: "fechadura_eletronica", label: "Fechadura Eletrônica" },
    { value: "wifi_areas_comuns", label: "WiFi Áreas Comuns" },
    { value: "coworking", label: "Coworking" },
    { value: "bicicletario", label: "Bicicletário" },
    { value: "maker_space", label: "Maker Space" }
  ],
  "Lazer & Conforto": [
    { value: "academia", label: "Academia" },
    { value: "piscina", label: "Piscina" },
    { value: "piscina_aquecida", label: "Piscina Aquecida" },
    { value: "sauna", label: "Sauna" },
    { value: "spa", label: "Spa" },
    { value: "sala_massagem", label: "Sala de Massagem" },
    { value: "quadra", label: "Quadra" },
    { value: "churrasqueira", label: "Churrasqueira" },
    { value: "salao_festas", label: "Salão de Festas" },
    { value: "brinquedoteca", label: "Brinquedoteca" },
    { value: "playground", label: "Playground" },
    { value: "pet_place", label: "Pet Place" },
    { value: "pet_wash", label: "Pet Wash" }
  ],
  "Áreas Sociais": [
    { value: "rooftop", label: "Rooftop" },
    { value: "lounge", label: "Lounge" },
    { value: "fire_pit", label: "Fire Pit" },
    { value: "varanda_gourmet", label: "Varanda Gourmet" },
    { value: "deck", label: "Deck" },
    { value: "cinema", label: "Cinema" },
    { value: "game_room", label: "Game Room" }
  ],
  "Segurança": [
    { value: "portaria_24h", label: "Portaria 24h" },
    { value: "monitoramento", label: "Monitoramento" },
    { value: "acesso_biometrico", label: "Acesso Biométrico" }
  ]
};

export const ImoveisManager = ({ userId, userPlan = 'gratuito' }: ImoveisManagerProps) => {
  const [imoveis, setImoveis] = useState<Imovel[]>([]);
  const [imoveisArquivados, setImoveisArquivados] = useState<Imovel[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingImovel, setEditingImovel] = useState<Imovel | null>(null);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [profileSlug, setProfileSlug] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [filterTab, setFilterTab] = useState<'active' | 'archived'>('active');
  const [isGeneratingDescricao, setIsGeneratingDescricao] = useState(false);
  const [descricaoVariacoes, setDescricaoVariacoes] = useState<string[]>([]);
  const [descricaoSegmento, setDescricaoSegmento] = useState<string>("");
  const [selectedVariacao, setSelectedVariacao] = useState(0);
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
    iptu: "",
    status_construcao: "",
    vista: "",
    condicao_geral: "",
    caracteristicas_extras: [] as string[],
    entrega_prevista: "",
    endereco_completo: "",
    estado: "",
    cep: "",
    place_id: "",
    latitude: null as number | null,
    longitude: null as number | null,
  });

  useEffect(() => {
    fetchImoveis();
    fetchProfileSlug();
  }, [userId]);

  const fetchProfileSlug = async () => {
    try {
      const { data, error } = await supabase
        .from('links')
        .select('slug')
        .eq('corretor_id', userId)
        .eq('type', 'primary')
        .single();

      if (error) throw error;
      setProfileSlug(data?.slug || null);
    } catch (error) {
      console.error('Error fetching profile slug:', error);
    }
  };

  const fetchImoveis = async () => {
    try {
      // Query imóveis ativos (não arquivados)
      const { data: ativos, error: ativosError } = await supabase
        .from('imoveis')
        .select('*, slug, featured_since, archived_at')
        .eq('corretor_id', userId)
        .is('archived_at', null)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (ativosError) throw ativosError;

      // Query imóveis arquivados
      const { data: arquivados, error: arquivadosError } = await supabase
        .from('imoveis')
        .select('*, slug, featured_since, archived_at')
        .eq('corretor_id', userId)
        .not('archived_at', 'is', null)
        .order('archived_at', { ascending: false });

      if (arquivadosError) throw arquivadosError;

      setImoveis(ativos || []);
      setImoveisArquivados(arquivados || []);
    } catch (error: any) {
      toast.error("Erro ao carregar imóveis");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

// Helpers para compatibilidade mobile (iOS/Android) e redução de tamanho
const handlePhotoUpload = async (files: FileList) => {
  if (files.length === 0) return;
  
  // Usar limite do plano (10 fotos no Plano Profissional)
  const limits = getPlanLimits(userPlan);
  const maxPhotos = limits.fotosPerImovel;
  const remaining = maxPhotos - previewUrls.length;
  
  if (remaining <= 0) {
    toast.error(`Limite de ${maxPhotos} fotos por imóvel atingido.`, {
      description: 'Remova uma foto existente para adicionar outra.',
    });
    return;
  }
  
  if (files.length > remaining) {
    toast.error(`Você pode adicionar apenas ${remaining} foto(s). Máximo de ${maxPhotos} fotos por imóvel.`);
    return;
  }

  // conversão HEIC/HEIF para JPEG
  const convertHeicIfNeeded = async (file: File): Promise<File> => {
    const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
    if (!isHeic) return file;
    try {
      const mod: any = await import('heic2any');
      const heic2any = mod?.default || mod;
      const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
      const blob: Blob = Array.isArray(converted) ? converted[0] : converted;
      const newName = file.name.replace(/\.(heic|heif)$/i, '.jpg');
      return new File([blob], newName, { type: 'image/jpeg' });
    } catch (e) {
      console.warn('HEIC conversion failed, using original file', e);
      return file;
    }
  };

  // Redimensiona mantendo proporção com lado máximo (1600px) e exporta como JPEG
  const resizeToMax = (file: File, maxSide = 1600, quality = 0.85): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          try {
            let { width, height } = img;
            // calcula novo tamanho mantendo proporção
            const ratio = Math.min(maxSide / width, maxSide / height, 1);
            const targetW = Math.round(width * ratio);
            const targetH = Math.round(height * ratio);

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas context not available'));
              return;
            }
            canvas.width = targetW;
            canvas.height = targetH;
            ctx.drawImage(img, 0, 0, targetW, targetH);

            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            const byteString = atob(dataUrl.split(',')[1]);
            const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
            const ab = new ArrayBuffer(byteString.length);
            const ia = new Uint8Array(ab);
            for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
            resolve(new Blob([ab], { type: mimeString }));
          } catch (err) {
            reject(err);
          }
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  setUploadingPhotos(true);
  const uploadedUrls: string[] = [];

  try {
    for (let i = 0; i < files.length; i++) {
      const original = files[i];
      if (!original.type.startsWith('image/')) {
        toast.error(`${original.name} não é uma imagem válida`);
        continue;
      }

      // Converte HEIC/HEIF se necessário e redimensiona antes de enviar
      const ensuredJpeg = await convertHeicIfNeeded(original);
      const resizedBlob = await resizeToMax(ensuredJpeg, 1600, 0.85);

      // valida tamanho final (máx 5MB)
      if (resizedBlob.size > 5 * 1024 * 1024) {
        toast.error(`${original.name} ficou acima de 5MB mesmo após otimização`);
        continue;
      }

      const fileName = `${userId}/${Date.now()}-${i}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('imoveis')
        .upload(fileName, resizedBlob, { contentType: 'image/jpeg', upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('imoveis')
        .getPublicUrl(fileName);

      uploadedUrls.push(publicUrl);
    }

    if (uploadedUrls.length) {
      setPreviewUrls([...previewUrls, ...uploadedUrls]);
      toast.success(`${uploadedUrls.length} foto(s) enviada(s)`);
    }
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

    // Limite de imóveis (20 no Plano Profissional)
    const limits = getPlanLimits(userPlan);
    if (!editingImovel && isAtImoveisLimit(imoveis.length, userPlan)) {
      toast.error(`Você atingiu o limite de ${limits.imoveis} imóveis ativos no Plano Profissional.`, {
        description: 'Desative ou exclua um imóvel para adicionar outro.',
        duration: 5000,
      });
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
        transporte_proximo: formData.transporte_proximo || null,
        status_construcao: formData.status_construcao || null,
        vista: formData.vista || null,
        condicao_geral: formData.condicao_geral || null,
        caracteristicas_extras: formData.caracteristicas_extras.length > 0 ? formData.caracteristicas_extras : null,
        entrega_prevista: formData.entrega_prevista || null,
        endereco_completo: formData.endereco_completo || null,
        estado: formData.estado || null,
        cep: formData.cep || null,
        place_id: formData.place_id || null,
        latitude: formData.latitude,
        longitude: formData.longitude,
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
      iptu: "",
      status_construcao: imovel.status_construcao || "",
      vista: imovel.vista || "",
      condicao_geral: imovel.condicao_geral || "",
      caracteristicas_extras: imovel.caracteristicas_extras || [],
      entrega_prevista: imovel.entrega_prevista || "",
      endereco_completo: imovel.endereco_completo || "",
      estado: imovel.estado || "",
      cep: imovel.cep || "",
      place_id: imovel.place_id || "",
      latitude: imovel.latitude ?? null,
      longitude: imovel.longitude ?? null,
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

  // Arquivar imóvel (mover para arquivados)
  const handleArquivar = async (imovelId: string) => {
    try {
      const { error } = await supabase
        .from('imoveis')
        .update({ 
          archived_at: new Date().toISOString(),
          is_featured: false,
          featured_since: null,
          featured_order: null
        })
        .eq('id', imovelId);

      if (error) throw error;
      toast.success("📦 Imóvel arquivado! Você pode reativá-lo a qualquer momento.");
      fetchImoveis();
    } catch (error: any) {
      toast.error("Erro ao arquivar imóvel");
      console.error(error);
    }
  };

  // Reativar imóvel (mover de arquivados para ativos)
  const handleReativar = async (imovelId: string) => {
    // Verificar limite de imóveis ativos usando planLimits
    const limits = getPlanLimits(userPlan);
    if (imoveis.length >= limits.imoveis) {
      toast.error(`Limite de ${limits.imoveis} imóveis ativos atingido. Arquive outro imóvel primeiro.`);
      return;
    }

    try {
      const { error } = await supabase
        .from('imoveis')
        .update({ archived_at: null })
        .eq('id', imovelId);

      if (error) throw error;
      toast.success("🔄 Imóvel reativado com sucesso!");
      fetchImoveis();
    } catch (error: any) {
      toast.error("Erro ao reativar imóvel");
      console.error(error);
    }
  };

  // Gerar descrição com IA
  const handleGerarDescricao = async () => {
    // Validar se campos essenciais estão preenchidos
    if (!formData.titulo || !formData.tipo) {
      toast.error("Preencha pelo menos título e tipo antes de gerar descrição");
      return;
    }

    setIsGeneratingDescricao(true);
    setDescricaoVariacoes([]);
    setDescricaoSegmento("");
    setSelectedVariacao(0);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error("Você precisa estar logado para usar a IA.");
        setIsGeneratingDescricao(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke('gerar-descricao-imovel', {
        body: {
          titulo: formData.titulo,
          tipo: formData.tipo,
          quartos: formData.quartos ? parseInt(formData.quartos) : null,
          banheiros: formData.banheiros ? parseInt(formData.banheiros) : null,
          metragem: formData.metragem ? parseFloat(formData.metragem) : null,
          cidade: formData.cidade,
          bairro: formData.bairro,
          preco: formData.preco ? parseFloat(formData.preco) : null,
          caracteristicas: formData.caracteristicas_extras,
          andar: formData.andar,
          vagas: formData.vagas ? parseInt(formData.vagas) : null,
          mobilia: formData.mobilia,
          status_construcao: formData.status_construcao,
          vista: formData.vista,
          condicao_geral: formData.condicao_geral,
          endereco_completo: formData.endereco_completo,
          estado: formData.estado,
          cep: formData.cep
        }
      });

      if (error) throw error;

      if (data?.variacoes && data.variacoes.length > 1) {
        setDescricaoVariacoes(data.variacoes);
        setDescricaoSegmento(data.segmento || "");
        toast.success("✨ 3 variações geradas! Escolha a que mais combina.");
      } else if (data?.descricao) {
        setFormData({ ...formData, descricao: data.descricao });
        toast.success("✨ Descrição gerada com sucesso! Você pode editá-la se quiser.");
      } else {
        throw new Error("Resposta inválida");
      }
    } catch (error: any) {
      console.error("Erro ao gerar descrição:", error);
      toast.error(error?.message || "Erro ao gerar descrição. Tente novamente.");
    } finally {
      setIsGeneratingDescricao(false);
    }
  };

  // Helper para obter informações dos imóveis patrocinados (sem lock de 7 dias)
  // Suporta até 2 imóveis em destaque
  const getFeaturedInfo = (): {
    featuredIds: string[];
    featuredCount: number;
    maxFeatured: number;
    canAddMore: boolean;
  } => {
    const limits = getPlanLimits(userPlan);
    const maxFeatured = limits.featuredProperties;
    const featuredImoveis = imoveis.filter(i => i.is_featured);
    const featuredIds = featuredImoveis.map(i => i.id);
    
    return {
      featuredIds,
      featuredCount: featuredIds.length,
      maxFeatured,
      canAddMore: featuredIds.length < maxFeatured
    };
  };

  // Helper simplificado - sem lock de 7 dias
  const getFeaturedBlockInfo = (imovel: Imovel): { 
    isFeatured: boolean;
    canAddMore: boolean;
  } => {
    const info = getFeaturedInfo();
    const isFeatured = imovel.is_featured;
    const canAddMore = info.featuredCount < info.maxFeatured;
    
    return { 
      isFeatured: !!isFeatured,
      canAddMore
    };
  };

  // Usar RPC backend para toggle de destaque
  // Sempre passa o ID do imóvel - a RPC verifica se já é featured e faz toggle
  const toggleFeatured = async (imovel: Imovel) => {
    try {
      const { data, error } = await supabase.rpc('set_featured_imovel', {
        p_imovel_id: imovel.id
      });

      if (error) {
        // Trigger ou RPC pode retornar mensagem de bloqueio
        const msg = error.message || 'Erro ao atualizar patrocinado';
        toast.error(msg);
        return;
      }

      if (data && data.length > 0) {
        const result = data[0];
        if (result.locked) {
          toast.error(result.message);
          return;
        }
        toast.success(result.message);
      }

      fetchImoveis();
    } catch (error: any) {
      toast.error(error?.message || "Erro ao atualizar patrocinado");
      console.error(error);
    }
  };

  // Toggle imóvel como principal (hero) - define featured_order = 1
  const togglePrincipal = async (imovel: Imovel) => {
    try {
      // Se já é principal (order = 1), remover; senão, definir como principal
      const newOrder = imovel.featured_order === 1 ? null : 1;
      
      // Se vamos marcar como principal, primeiro remover o principal atual
      if (newOrder === 1) {
        // Desmarcar qualquer outro imóvel que seja principal
        await supabase
          .from('imoveis')
          .update({ featured_order: null })
          .eq('corretor_id', userId)
          .eq('is_featured', true)
          .eq('featured_order', 1);
      }
      
      // Atualizar o imóvel selecionado
      const { error } = await supabase
        .from('imoveis')
        .update({ featured_order: newOrder })
        .eq('id', imovel.id);

      if (error) {
        toast.error('Erro ao definir imóvel principal');
        console.error(error);
        return;
      }

      toast.success(newOrder === 1 
        ? '★ Imóvel definido como principal na capa!' 
        : 'Imóvel removido da posição principal');
      fetchImoveis();
    } catch (error: any) {
      toast.error(error?.message || "Erro ao atualizar imóvel principal");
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
      iptu: "",
      status_construcao: "",
      vista: "",
      condicao_geral: "",
      caracteristicas_extras: [],
      entrega_prevista: "",
      endereco_completo: "",
      estado: "",
      cep: "",
      place_id: "",
      latitude: null,
      longitude: null,
    });
    setPreviewUrls([]);
    setEditingImovel(null);
    setDescricaoVariacoes([]);
    setDescricaoSegmento("");
    setSelectedVariacao(0);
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

  const handleOpenNewDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  if (loading) {
    return (
      <Card className="shadow-sm rounded-xl">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 font-semibold">
                🏠 Meus Imóveis
              </CardTitle>
              <CardDescription>
                Gerencie até 5 imóveis no seu portfólio (Plano Corretor Autônomo)
              </CardDescription>
            </div>
            <div className="h-10 w-32 bg-muted animate-pulse rounded" />
          </div>
        </CardHeader>
        <CardContent>
          <ImoveisGridSkeleton />
        </CardContent>
      </Card>
    );
  }

  // Empty state quando não há imóveis
  if (imoveis.length === 0) {
    return (
      <Card className="shadow-sm rounded-xl">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 font-semibold">
                🏠 Meus Imóveis
              </CardTitle>
              <CardDescription>
                Gerencie até 5 imóveis no seu portfólio (Plano Corretor Autônomo)
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto">
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Imóvel
                </Button>
              </DialogTrigger>
              {/* Dialog content will be rendered when open */}
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <ImoveisEmptyState onAddProperty={handleOpenNewDialog} />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="shadow-sm rounded-xl">
      <CardHeader className="pb-4 px-3 sm:px-6">
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
            <div className="space-y-1 min-w-0">
              <CardTitle className="flex flex-wrap items-center gap-2 font-semibold text-base sm:text-lg">
                <span className="flex items-center gap-2">
                  🏠 Meus Imóveis
                </span>
                <Badge 
                  variant={isAtImoveisLimit(imoveis.length, userPlan) ? "destructive" : "outline"} 
                  className="font-normal text-xs"
                >
                  {imoveis.length}/{getPlanLimits(userPlan).imoveis} imóveis
                  {isAtImoveisLimit(imoveis.length, userPlan) && " ⚠️"}
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {isAtImoveisLimit(imoveis.length, userPlan) 
                  ? "Limite atingido. Desative um imóvel para adicionar outro."
                  : "Gerencie seu portfólio de imóveis"}
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DialogTrigger asChild>
                      <Button className="w-full sm:w-auto flex-shrink-0" disabled={isAtImoveisLimit(imoveis.length, userPlan)} size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Novo Imóvel
                      </Button>
                    </DialogTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-[250px]">
                    <p className="text-xs">
                      {isAtImoveisLimit(imoveis.length, userPlan) 
                        ? `Limite de ${getPlanLimits(userPlan).imoveis} imóveis atingido no Plano Profissional.` 
                        : "Adicione um imóvel para exibir na sua página pública."}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" onPointerDownOutside={(e) => {
                const target = e.target as HTMLElement;
                if (target.closest('.pac-container')) {
                  e.preventDefault();
                }
              }} onInteractOutside={(e) => {
                const target = e.target as HTMLElement;
                if (target.closest('.pac-container')) {
                  e.preventDefault();
                }
              }}>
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
                type="text"
                value={formData.preco}
                onChange={(e) => {
                  // Remove tudo exceto números
                  const numbers = e.target.value.replace(/\D/g, '');
                  setFormData({ ...formData, preco: numbers });
                }}
                placeholder="1200000"
                required
              />
              <p className="text-xs text-muted-foreground mt-1">
                {formData.preco && `Será exibido como: ${formatPrice(parseFloat(formData.preco) || 0)}`}
              </p>
            </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="descricao">Descrição</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleGerarDescricao}
                          disabled={isGeneratingDescricao || !formData.titulo || !formData.tipo}
                          className="h-8 text-xs"
                        >
                          {isGeneratingDescricao ? (
                            <Loader2 className="w-3 h-3 animate-spin mr-1.5" />
                          ) : (
                            <Sparkles className="w-3 h-3 mr-1.5" />
                          )}
                          {isGeneratingDescricao ? "Gerando variações..." : "Gerar com IA"}
                        </Button>
                      </div>

                      {/* Warning when description is empty */}
                      {!formData.descricao && !isGeneratingDescricao && descricaoVariacoes.length === 0 && (
                        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-lg p-3 text-sm">
                          💡 Para uma descrição mais completa, preencha todas as informações do imóvel (endereço, características, preço, metragem) antes de gerar.
                        </div>
                      )}

                      {/* Loading state */}
                      {isGeneratingDescricao && (
                        <div className="space-y-2 animate-pulse">
                          <div className="h-4 bg-muted rounded w-3/4" />
                          <div className="h-4 bg-muted rounded w-full" />
                          <div className="h-4 bg-muted rounded w-2/3" />
                          <p className="text-xs text-muted-foreground text-center mt-2">
                            Gerando 3 variações de descrição...
                          </p>
                        </div>
                      )}

                      {/* 3 Variations UI */}
                      {!isGeneratingDescricao && descricaoVariacoes.length > 1 && (
                        <div className="space-y-3">
                          <Tabs value={selectedVariacao.toString()} onValueChange={(v) => setSelectedVariacao(parseInt(v))}>
                            <TabsList className="grid w-full grid-cols-3 h-auto">
                              <TabsTrigger value="0" className="text-xs py-1.5 data-[state=active]:bg-primary/20 data-[state=active]:border-primary">
                                ✨ Lifestyle
                              </TabsTrigger>
                              <TabsTrigger value="1" className="text-xs py-1.5 data-[state=active]:bg-primary/20 data-[state=active]:border-primary">
                                📋 Prática
                              </TabsTrigger>
                              <TabsTrigger value="2" className="text-xs py-1.5 data-[state=active]:bg-primary/20 data-[state=active]:border-primary">
                                📍 Localização
                              </TabsTrigger>
                            </TabsList>
                            {descricaoVariacoes.map((variacao, idx) => (
                              <TabsContent key={idx} value={idx.toString()} className="mt-2">
                                <Card className="bg-card border-border">
                                  <CardContent className="p-3 space-y-2">
                                    <p className="text-sm text-foreground leading-relaxed">{variacao}</p>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-xs hover:bg-green-500/10 hover:text-green-400 hover:border-green-500/30"
                                      onClick={() => {
                                        setFormData({ ...formData, descricao: variacao });
                                        setDescricaoVariacoes([]);
                                        toast.success("Descrição aplicada!");
                                      }}
                                    >
                                      ✅ Usar esta descrição
                                    </Button>
                                  </CardContent>
                                </Card>
                              </TabsContent>
                            ))}
                          </Tabs>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleGerarDescricao}
                            disabled={isGeneratingDescricao}
                            className="w-full text-xs text-muted-foreground"
                          >
                            🔄 Gerar novas variações
                          </Button>
                        </div>
                      )}

                      {/* Standard textarea (always visible for manual editing) */}
                      {!isGeneratingDescricao && (
                        <Textarea
                          id="descricao"
                          value={formData.descricao}
                          onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                          placeholder="Descrição detalhada do imóvel"
                          rows={4}
                        />
                      )}
                    </div>

                    {/* Photo Upload with Preview */}
                    <div>
                      <Label>Fotos do Imóvel</Label>
                      <div className="mt-3 space-y-6">
                        {/* Foto de Capa */}
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold">Foto de Capa *</Label>
                          <p className="text-xs text-muted-foreground mb-2">
                            Primeira foto que aparece no anúncio — escolha a mais atrativa
                          </p>
                          <div className="flex items-center gap-2">
                            <Input
                              type="file"
                              accept="image/*,image/heic,image/heif"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  handlePhotoUpload(e.target.files);
                                }
                              }}
                              disabled={uploadingPhotos || previewUrls.length >= 1}
                              className="cursor-pointer"
                            />
                            {uploadingPhotos && <Loader2 className="w-5 h-5 animate-spin" />}
                          </div>
                          {previewUrls.length > 0 && (
                            <div className="mt-2">
                              <div className="relative group w-32 h-32">
                                <img
                                  src={previewUrls[0]}
                                  alt="Foto de Capa"
                                  className="w-full h-full object-cover rounded-lg border-2 border-primary"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all rounded-lg flex items-center justify-center">
                                  <Button
                                    type="button"
                                    variant="destructive"
                                    size="icon"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => handleRemovePhoto(0)}
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Galeria (até 9 fotos) */}
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold">Galeria (até 9 fotos)</Label>
                          <p className="text-xs text-muted-foreground mb-2">
                            Fotos adicionais do imóvel para a galeria
                          </p>
                          <div className="flex items-center gap-2">
                            <Input
                              type="file"
                              accept="image/*,image/heic,image/heif"
                              multiple
                              onChange={(e) => e.target.files && handlePhotoUpload(e.target.files)}
                              disabled={uploadingPhotos || previewUrls.length >= 10}
                              className="cursor-pointer"
                            />
                            {uploadingPhotos && <Loader2 className="w-5 h-5 animate-spin" />}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {Math.max(0, previewUrls.length - 1)}/9 fotos na galeria
                          </p>
                        </div>
                        
                        {previewUrls.length > 1 && (
                          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-2">
                            {previewUrls.slice(1).map((url, index) => (
                              <div 
                                key={index} 
                                className="relative group"
                              >
                                <img
                                  src={url}
                                  alt={`Galeria ${index + 1}`}
                                  className="w-full h-16 sm:h-20 object-cover rounded-lg border-2 border-border"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all rounded-lg flex items-center justify-center">
                                  <Button
                                    type="button"
                                    variant="destructive"
                                    size="icon"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => handleRemovePhoto(index + 1)}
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
                          value={formData.mobilia || undefined}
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

                    {/* Novos campos adicionados */}
                    <div className="space-y-4 border-t pt-4 mt-4">
                      <h3 className="font-medium text-sm">Informações Adicionais</h3>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="status_construcao">Status da Construção</Label>
                          <Select
                            value={formData.status_construcao || undefined}
                            onValueChange={(value) => setFormData({ ...formData, status_construcao: value })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="novo">Novo</SelectItem>
                              <SelectItem value="usado">Usado</SelectItem>
                              <SelectItem value="pronto">Pronto</SelectItem>
                              <SelectItem value="na_planta">Na Planta</SelectItem>
                              <SelectItem value="em_construcao">Em Construção</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label htmlFor="condicao_geral">Condição Geral</Label>
                          <Select
                            value={formData.condicao_geral || undefined}
                            onValueChange={(value) => setFormData({ ...formData, condicao_geral: value })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="impecavel">Impecável</SelectItem>
                              <SelectItem value="reformado">Reformado</SelectItem>
                              <SelectItem value="original">Original</SelectItem>
                              <SelectItem value="precisa_reforma">Precisa Reforma</SelectItem>
                              <SelectItem value="luxo">Luxo</SelectItem>
                              <SelectItem value="premium">Premium</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="vista">Vista</Label>
                        <Input
                          id="vista"
                          value={formData.vista}
                          onChange={(e) => setFormData({ ...formData, vista: e.target.value })}
                          placeholder="Ex: Vista para o mar, Vista panorâmica"
                        />
                      </div>

                      <div>
                        <Label htmlFor="entrega_prevista">Entrega Prevista</Label>
                        <Input
                          id="entrega_prevista"
                          value={formData.entrega_prevista}
                          onChange={(e) => setFormData({ ...formData, entrega_prevista: e.target.value })}
                          placeholder="Ex: 2026, 2º semestre de 2025"
                        />
                      </div>

                      <div>
                        <Label>Características Extras</Label>
                        <div className="mt-3 space-y-4 max-h-80 overflow-y-auto border rounded-lg p-4">
                          {Object.entries(caracteristicasExtrasOptions).map(([grupo, opcoes]) => (
                            <div key={grupo}>
                              <h4 className="font-medium text-sm mb-2 text-foreground">{grupo}</h4>
                              <div className="grid grid-cols-2 gap-3">
                                {opcoes.map((opcao) => (
                                  <div key={opcao.value} className="flex items-center space-x-2">
                                    <Checkbox
                                      id={opcao.value}
                                      checked={formData.caracteristicas_extras.includes(opcao.value)}
                                      onCheckedChange={(checked) => {
                                        const newExtras = checked
                                          ? [...formData.caracteristicas_extras, opcao.value]
                                          : formData.caracteristicas_extras.filter(item => item !== opcao.value);
                                        setFormData({ ...formData, caracteristicas_extras: newExtras });
                                      }}
                                    />
                                    <Label
                                      htmlFor={opcao.value}
                                      className="text-sm font-normal cursor-pointer"
                                    >
                                      {opcao.label}
                                    </Label>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          {formData.caracteristicas_extras.length} característica(s) selecionada(s)
                        </p>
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
                    <div>
                      <Label>Endereço do Imóvel</Label>
                      <p className="text-xs text-muted-foreground mb-2">
                        Busque o endereço para preencher automaticamente os campos abaixo
                      </p>
                      <AddressAutocomplete
                        defaultValue={formData.endereco_completo}
                        onAddressSelect={(addr: AddressData) => {
                          setFormData({
                            ...formData,
                            endereco_completo: addr.endereco_completo,
                            bairro: addr.bairro || formData.bairro,
                            cidade: addr.cidade || formData.cidade,
                            estado: addr.estado,
                            cep: addr.cep,
                            latitude: addr.latitude,
                            longitude: addr.longitude,
                            place_id: addr.place_id,
                          });
                        }}
                      />
                      {/* Mini map preview */}
                      {formData.latitude && formData.longitude && (
                        <div className="mt-3">
                          <img
                            src={getStaticMapUrl(formData.latitude, formData.longitude, 400, 200)}
                            alt="Localização no mapa"
                            className="w-full max-w-md rounded-lg border border-border"
                            loading="lazy"
                          />
                        </div>
                      )}
                    </div>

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

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="estado">Estado</Label>
                        <Input
                          id="estado"
                          value={formData.estado}
                          onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                          placeholder="Ex: SP"
                        />
                      </div>
                      <div>
                        <Label htmlFor="cep">CEP</Label>
                        <Input
                          id="cep"
                          value={formData.cep}
                          onChange={(e) => setFormData({ ...formData, cep: e.target.value })}
                          placeholder="Ex: 04101-300"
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
        </div>
      </CardHeader>
      <CardContent>
        {/* Tabs de filtro Ativos/Arquivados */}
        <div className="flex gap-2 mb-4">
          <Button
            variant={filterTab === 'active' ? 'default' : 'outline'}
            onClick={() => setFilterTab('active')}
            size="sm"
          >
            ✅ Ativos ({imoveis.length})
          </Button>
          <Button
            variant={filterTab === 'archived' ? 'default' : 'outline'}
            onClick={() => setFilterTab('archived')}
            size="sm"
          >
            📦 Arquivados ({imoveisArquivados.length})
          </Button>
        </div>

        {filterTab === 'active' ? (
          // Lista de imóveis ativos
          imoveis.length === 0 ? (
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
                      <TableHead className="w-[100px]">Patrocinado ⭐</TableHead>
                      <TableHead className="w-[220px] text-right">Ações</TableHead>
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
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  {(() => {
                                    const blockInfo = getFeaturedBlockInfo(imovel);
                                    const isDisabled = !blockInfo.isFeatured && !blockInfo.canAddMore;
                                    return (
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => toggleFeatured(imovel)}
                                        disabled={isDisabled}
                                        className={`h-8 w-8 ${imovel.is_featured ? 'text-amber-500' : isDisabled ? 'text-muted-foreground/50' : 'text-muted-foreground'}`}
                                      >
                                        <Star className={`w-5 h-5 ${imovel.is_featured ? 'fill-amber-500' : ''}`} />
                                      </Button>
                                    );
                                  })()}
                                </TooltipTrigger>
                                <TooltipContent className="max-w-[250px]">
                                  {(() => {
                                    const blockInfo = getFeaturedBlockInfo(imovel);
                                    const featuredInfo = getFeaturedInfo();
                                    
                                    if (imovel.is_featured) {
                                      return <p className="text-xs">Remover destaque ⭐</p>;
                                    }
                                    if (!blockInfo.canAddMore) {
                                      return (
                                        <p className="text-xs">
                                          Limite de {featuredInfo.maxFeatured} destaques atingido. Remova um destaque primeiro.
                                        </p>
                                      );
                                    }
                                    return (
                                      <p className="text-xs">
                                        Marcar como destaque ⭐ ({featuredInfo.featuredCount}/{featuredInfo.maxFeatured} slots usados)
                                      </p>
                                    );
                                  })()}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            
                            {/* Botão "Principal" - aparece apenas para imóveis patrocinados */}
                            {imovel.is_featured && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant={imovel.featured_order === 1 ? "default" : "outline"}
                                      size="sm"
                                      onClick={() => togglePrincipal(imovel)}
                                      className={`h-7 text-xs px-2 ${imovel.featured_order === 1 ? 'bg-amber-500 hover:bg-amber-600 text-white' : ''}`}
                                    >
                                      {imovel.featured_order === 1 ? '★ Hero' : 'Principal'}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-[250px]">
                                    <p className="text-xs">
                                      {imovel.featured_order === 1 
                                        ? 'Este imóvel aparece na capa do seu perfil' 
                                        : 'Clique para definir este imóvel como principal na capa do perfil'}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end flex-wrap">
                            {/* Ver página pública */}
                            {profileSlug && imovel.slug && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => window.open(`https://imobizap.app/${profileSlug}/${imovel.slug}`, '_blank')}
                                      className="h-8 w-8 text-blue-600 hover:text-blue-700"
                                    >
                                      <ExternalLink className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p className="text-xs">Ver página pública do imóvel</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            {/* Copiar link do imóvel */}
                            {imovel.slug && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => {
                                        const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1';
                                        const shareUrl = `${baseUrl}/share-property/${imovel.slug}`;
                                        navigator.clipboard.writeText(shareUrl);
                                        toast.success("Link do imóvel copiado!");
                                      }}
                                      className="h-8 w-8 text-green-600 hover:text-green-700"
                                    >
                                      <Copy className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p className="text-xs">Copiar link público do imóvel</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            {/* Compartilhar no WhatsApp */}
                            {imovel.slug && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => {
                                        const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1';
                                        const shareUrl = `${baseUrl}/share-property/${imovel.slug}`;
                                        // Texto com link isolado na última linha para compatibilidade com WhatsApp iOS
                                        const shareText = `Confira este imóvel no ImobiZap 👇\n\n${shareUrl}`;
                                        const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
                                        window.open(waUrl, '_blank');
                                      }}
                                      className="h-8 w-8 text-[#25D366] hover:text-[#128C7E]"
                                    >
                                      <MessageCircle className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p className="text-xs">Compartilhar imóvel no WhatsApp</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            {/* Editar */}
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEdit(imovel)}
                                    className="h-8 w-8"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs">Editar imóvel</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            {/* Arquivar */}
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleArquivar(imovel.id)}
                                    className="h-8 w-8 text-orange-600 hover:text-orange-700"
                                  >
                                    <Archive className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs">Arquivar imóvel (vendido/alugado)</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            {/* Deletar */}
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDelete(imovel.id)}
                                    className="h-8 w-8 text-destructive hover:text-destructive"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs">Excluir imóvel</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )
        ) : (
          // Lista de imóveis arquivados
          imoveisArquivados.length === 0 ? (
            <div className="text-center py-12">
              <Archive className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">
                Nenhum imóvel arquivado
              </p>
              <p className="text-sm text-muted-foreground">
                Imóveis vendidos ou alugados aparecerão aqui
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
                      <TableHead className="min-w-[120px]">Arquivado em</TableHead>
                      <TableHead className="w-[150px] text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {imoveisArquivados.map((imovel) => (
                      <TableRow key={imovel.id} className="opacity-75">
                        <TableCell>
                          {imovel.fotos && imovel.fotos.length > 0 ? (
                            <img
                              src={imovel.fotos[0]}
                              alt={imovel.titulo}
                              className="w-16 h-16 object-cover rounded-lg grayscale"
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
                        <TableCell className="font-semibold text-muted-foreground">
                          {formatPrice(imovel.preco)}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {imovel.archived_at ? new Date(imovel.archived_at).toLocaleDateString('pt-BR') : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            {/* Reativar */}
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleReativar(imovel.id)}
                                    disabled={isAtImoveisLimit(imoveis.length, userPlan)}
                                    className="gap-1"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                    Reativar
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs">
                                    {isAtImoveisLimit(imoveis.length, userPlan) 
                                      ? `Limite de ${getPlanLimits(userPlan).imoveis} imóveis ativos atingido` 
                                      : 'Reativar imóvel'}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            {/* Deletar */}
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDelete(imovel.id)}
                                    className="h-8 w-8 text-destructive hover:text-destructive"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs">Excluir permanentemente</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )
        )}
      </CardContent>
    </Card>
    </>
  );
};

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
import { Plus, Loader2, Pencil, Trash2, Home, X, Upload, Eye, EyeOff, Star, ExternalLink, Copy, MessageCircle, Sparkles, Archive, RotateCcw, MapPin, MoreHorizontal, QrCode } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ImovelQRCode } from "./ImovelQRCode";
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
  foto_capa?: string | null;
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
  "Remanescente",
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
  const [uploadingCoverPhoto, setUploadingCoverPhoto] = useState(false);
  const [profileSlug, setProfileSlug] = useState<string | null>(null);
  const [coverPhotoUrl, setCoverPhotoUrl] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [filterTab, setFilterTab] = useState<'active' | 'archived'>('active');
  const [isGeneratingDescricao, setIsGeneratingDescricao] = useState(false);
  const [descricaoVariacoes, setDescricaoVariacoes] = useState<string[]>([]);
  const [descricaoSegmento, setDescricaoSegmento] = useState<string>("");
  const [selectedVariacao, setSelectedVariacao] = useState(0);
  const [qrImovel, setQrImovel] = useState<{ slug: string; title: string } | null>(null);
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
  
  // Gallery limited to 9 photos
  const maxPhotos = 9;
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
        foto_capa: coverPhotoUrl || null,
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
    setCoverPhotoUrl(imovel.foto_capa || null);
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
    setCoverPhotoUrl(null);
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
                Gerencie até 8 imóveis no seu portfólio (Plano Profissional)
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

  const renderPropertyForm = () => (
    <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" onPointerDownOutside={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest('.pac-container')) e.preventDefault();
      }} onInteractOutside={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest('.pac-container')) e.preventDefault();
      }}>
        <DialogHeader>
          <DialogTitle>{editingImovel ? "Editar Imóvel" : "Novo Imóvel"}</DialogTitle>
          <DialogDescription>Preencha as informações do imóvel</DialogDescription>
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
                <Input id="titulo" value={formData.titulo} onChange={(e) => setFormData({ ...formData, titulo: e.target.value })} placeholder="Ex: Apartamento 3 quartos na Vila Mariana" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tipo">Tipo *</Label>
                  <Select value={formData.tipo} onValueChange={(value) => setFormData({ ...formData, tipo: value })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {tiposImoveis.map((tipo) => (<SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="preco">Preço (R$) *</Label>
                  <Input id="preco" type="text" value={formData.preco} onChange={(e) => { const numbers = e.target.value.replace(/\D/g, ''); setFormData({ ...formData, preco: numbers }); }} placeholder="1200000" required />
                  <p className="text-xs text-muted-foreground mt-1">{formData.preco && `Será exibido como: ${formatPrice(parseFloat(formData.preco) || 0)}`}</p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="descricao">Descrição</Label>
                  <Button type="button" variant="outline" size="sm" onClick={handleGerarDescricao} disabled={isGeneratingDescricao || !formData.titulo || !formData.tipo} className="h-8 text-xs">
                    {isGeneratingDescricao ? <Loader2 className="w-3 h-3 animate-spin mr-1.5" /> : <Sparkles className="w-3 h-3 mr-1.5" />}
                    {isGeneratingDescricao ? "Gerando variações..." : "Gerar com IA"}
                  </Button>
                </div>
                {!formData.descricao && !isGeneratingDescricao && descricaoVariacoes.length === 0 && (
                  <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-lg p-3 text-sm">
                    💡 Para uma descrição mais completa, preencha todas as informações do imóvel antes de gerar.
                  </div>
                )}
                {isGeneratingDescricao && (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-full" />
                    <div className="h-4 bg-muted rounded w-2/3" />
                    <p className="text-xs text-muted-foreground text-center mt-2">Gerando 3 variações de descrição...</p>
                  </div>
                )}
                {!isGeneratingDescricao && descricaoVariacoes.length > 1 && (
                  <div className="space-y-3">
                    <Tabs value={selectedVariacao.toString()} onValueChange={(v) => setSelectedVariacao(parseInt(v))}>
                      <TabsList className="grid w-full grid-cols-3 h-auto">
                        <TabsTrigger value="0" className="text-xs py-1.5">✨ Lifestyle</TabsTrigger>
                        <TabsTrigger value="1" className="text-xs py-1.5">📋 Prática</TabsTrigger>
                        <TabsTrigger value="2" className="text-xs py-1.5">📍 Localização</TabsTrigger>
                      </TabsList>
                      {descricaoVariacoes.map((variacao, index) => (
                        <TabsContent key={index} value={index.toString()} className="mt-2">
                          <div className="bg-muted/50 rounded-lg p-3 text-sm whitespace-pre-wrap border">{variacao}</div>
                          <Button type="button" size="sm" variant="outline" className="mt-2 w-full" onClick={() => { setFormData({ ...formData, descricao: variacao }); setDescricaoVariacoes([]); toast.success("Descrição aplicada!"); }}>
                            Usar esta variação
                          </Button>
                        </TabsContent>
                      ))}
                    </Tabs>
                  </div>
                )}
                <Textarea id="descricao" value={formData.descricao} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder="Descreva o imóvel..." rows={4} />
              </div>
              {/* Foto de Capa */}
              <div>
                <Label>Foto de Capa *</Label>
                <p className="text-xs text-muted-foreground mb-2">Primeira foto que aparece no anúncio — escolha a mais atrativa</p>
                {coverPhotoUrl ? (
                  <div className="relative group w-full max-w-xs">
                    <img src={coverPhotoUrl} alt="Foto de capa" className="w-full h-32 object-cover rounded-lg border-2 border-primary/30" />
                    <button type="button" onClick={() => setCoverPhotoUrl(null)} className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center gap-2 cursor-pointer border-2 border-dashed border-primary/40 rounded-lg p-4 hover:bg-muted/50 transition-colors">
                    {uploadingCoverPhoto ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5 text-muted-foreground" />}
                    <span className="text-sm text-muted-foreground">{uploadingCoverPhoto ? "Enviando..." : "Clique para adicionar a foto de capa"}</span>
                    <input type="file" accept="image/*,.heic,.heif" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingCoverPhoto(true);
                      try {
                        // Reuse the same HEIC conversion + resize logic
                        let processedFile = file;
                        const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
                        if (isHeic) {
                          try {
                            const mod: any = await import('heic2any');
                            const heic2any = mod?.default || mod;
                            const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
                            const blob: Blob = Array.isArray(converted) ? converted[0] : converted;
                            processedFile = new File([blob], file.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg' });
                          } catch (err) { console.warn('HEIC conversion failed', err); }
                        }
                        const fileName = `${userId}/capa-${Date.now()}.jpg`;
                        const { error: uploadError } = await supabase.storage
                          .from('imoveis')
                          .upload(fileName, processedFile, { contentType: 'image/jpeg', upsert: true });
                        if (uploadError) throw uploadError;
                        const { data: { publicUrl } } = supabase.storage.from('imoveis').getPublicUrl(fileName);
                        setCoverPhotoUrl(publicUrl);
                        toast.success("Foto de capa enviada!");
                      } catch (err) {
                        console.error('Erro ao enviar foto de capa:', err);
                        toast.error("Erro ao enviar foto de capa");
                      } finally {
                        setUploadingCoverPhoto(false);
                      }
                    }} disabled={uploadingCoverPhoto} />
                  </label>
                )}
              </div>

              {/* Galeria */}
              <div>
                <Label>Galeria (até 9 fotos)</Label>
                <p className="text-xs text-muted-foreground mb-2">Fotos adicionais do imóvel para a galeria</p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-2">
                  {previewUrls.map((url, index) => (
                    <div key={index} className="relative group">
                      <img src={url} alt={`Foto ${index + 1}`} className="w-full h-20 object-cover rounded-lg" />
                      <button type="button" onClick={() => handleRemovePhoto(index)} className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                {previewUrls.length < 9 && (
                  <label className="flex items-center gap-2 cursor-pointer border-2 border-dashed rounded-lg p-4 hover:bg-muted/50 transition-colors">
                    {uploadingPhotos ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5 text-muted-foreground" />}
                    <span className="text-sm text-muted-foreground">{uploadingPhotos ? "Enviando..." : "Clique para adicionar fotos da galeria"}</span>
                    <input type="file" multiple accept="image/*,.heic,.heif" className="hidden" onChange={(e) => e.target.files && handlePhotoUpload(e.target.files)} disabled={uploadingPhotos} />
                  </label>
                )}
              </div>
            </TabsContent>

            <TabsContent value="detalhes" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label htmlFor="quartos">Quartos</Label><Input id="quartos" type="number" value={formData.quartos} onChange={(e) => setFormData({ ...formData, quartos: e.target.value })} placeholder="3" /></div>
                <div><Label htmlFor="banheiros">Banheiros</Label><Input id="banheiros" type="number" value={formData.banheiros} onChange={(e) => setFormData({ ...formData, banheiros: e.target.value })} placeholder="2" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label htmlFor="metragem">Metragem (m²)</Label><Input id="metragem" type="number" value={formData.metragem} onChange={(e) => setFormData({ ...formData, metragem: e.target.value })} placeholder="85" /></div>
                <div><Label htmlFor="vagas">Vagas</Label><Input id="vagas" type="number" value={formData.vagas} onChange={(e) => setFormData({ ...formData, vagas: e.target.value })} placeholder="2" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label htmlFor="andar">Andar</Label><Input id="andar" value={formData.andar} onChange={(e) => setFormData({ ...formData, andar: e.target.value })} placeholder="12º" /></div>
                <div>
                  <Label htmlFor="mobilia">Mobília</Label>
                  <Select value={formData.mobilia} onValueChange={(value) => setFormData({ ...formData, mobilia: value })}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mobiliado">Mobiliado</SelectItem>
                      <SelectItem value="semi-mobiliado">Semi-mobiliado</SelectItem>
                      <SelectItem value="sem-mobilia">Sem mobília</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label htmlFor="vista">Vista</Label><Input id="vista" value={formData.vista} onChange={(e) => setFormData({ ...formData, vista: e.target.value })} placeholder="Mar, cidade, jardim..." /></div>
                <div>
                  <Label htmlFor="condicao_geral">Condição</Label>
                  <Select value={formData.condicao_geral} onValueChange={(value) => setFormData({ ...formData, condicao_geral: value })}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="novo">Novo</SelectItem>
                      <SelectItem value="reformado">Reformado</SelectItem>
                      <SelectItem value="bom-estado">Bom estado</SelectItem>
                      <SelectItem value="para-reformar">Para reformar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="status_construcao">Status da Construção</Label>
                  <Select value={formData.status_construcao} onValueChange={(value) => setFormData({ ...formData, status_construcao: value })}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pronto">Pronto para morar</SelectItem>
                      <SelectItem value="em-construcao">Em construção</SelectItem>
                      <SelectItem value="na-planta">Na planta</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label htmlFor="entrega_prevista">Entrega Prevista</Label><Input id="entrega_prevista" value={formData.entrega_prevista} onChange={(e) => setFormData({ ...formData, entrega_prevista: e.target.value })} placeholder="Dez/2026" /></div>
              </div>
              <div><Label htmlFor="transporte_proximo">Transporte Próximo</Label><Input id="transporte_proximo" value={formData.transporte_proximo} onChange={(e) => setFormData({ ...formData, transporte_proximo: e.target.value })} placeholder="Metrô Vila Mariana (5 min)" /></div>
              <div className="space-y-3">
                <Label>Características extras</Label>
                {Object.entries(caracteristicasExtrasOptions).map(([category, options]) => (
                  <div key={category} className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">{category}</p>
                    <div className="flex flex-wrap gap-2">
                      {options.map((opt) => (
                        <label key={opt.value} className="flex items-center gap-1.5 text-xs cursor-pointer">
                          <Checkbox checked={formData.caracteristicas_extras.includes(opt.value)} onCheckedChange={(checked) => {
                            if (checked) { setFormData({ ...formData, caracteristicas_extras: [...formData.caracteristicas_extras, opt.value] }); }
                            else { setFormData({ ...formData, caracteristicas_extras: formData.caracteristicas_extras.filter(v => v !== opt.value) }); }
                          }} />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="custos" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label htmlFor="condominio">Condomínio (R$)</Label><Input id="condominio" type="text" value={formData.condominio} onChange={(e) => { const numbers = e.target.value.replace(/\D/g, ''); setFormData({ ...formData, condominio: numbers }); }} placeholder="800" /></div>
                <div><Label htmlFor="iptu">IPTU (R$/ano)</Label><Input id="iptu" type="text" value={formData.iptu} onChange={(e) => { const numbers = e.target.value.replace(/\D/g, ''); setFormData({ ...formData, iptu: numbers }); }} placeholder="3600" /></div>
              </div>
            </TabsContent>

            <TabsContent value="localizacao" className="space-y-4 mt-4">
              <div>
                <Label htmlFor="endereco">Endereço</Label>
                <AddressAutocomplete onAddressSelect={(address: AddressData) => {
                  setFormData({ ...formData, endereco_completo: address.endereco_completo, bairro: address.bairro || formData.bairro, cidade: address.cidade || formData.cidade, estado: address.estado || formData.estado, cep: address.cep || formData.cep, place_id: address.place_id || formData.place_id, latitude: address.latitude ?? formData.latitude, longitude: address.longitude ?? formData.longitude });
                }} placeholder="Buscar endereço..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label htmlFor="bairro">Bairro</Label><Input id="bairro" value={formData.bairro} onChange={(e) => setFormData({ ...formData, bairro: e.target.value })} placeholder="Vila Mariana" /></div>
                <div><Label htmlFor="cidade">Cidade</Label><Input id="cidade" value={formData.cidade} onChange={(e) => setFormData({ ...formData, cidade: e.target.value })} placeholder="São Paulo" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label htmlFor="estado">Estado</Label><Input id="estado" value={formData.estado} onChange={(e) => setFormData({ ...formData, estado: e.target.value })} placeholder="SP" /></div>
                <div><Label htmlFor="cep">CEP</Label><Input id="cep" value={formData.cep} onChange={(e) => setFormData({ ...formData, cep: e.target.value })} placeholder="04101-300" /></div>
              </div>
              {formData.latitude && formData.longitude && (
                <div>
                  <Label>Mapa</Label>
                  <div className="rounded-lg overflow-hidden border">
                    <img src={getStaticMapUrl(formData.latitude, formData.longitude)} alt="Localização no mapa" className="w-full h-48 object-cover" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><MapPin className="w-3 h-3" />{formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}</p>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <div className="flex flex-col sm:flex-row gap-2 pt-4 border-t">
            <Button type="submit" className="flex-1">{editingImovel ? "Salvar Alterações" : "Publicar Imóvel"}</Button>
            <Button type="button" variant="outline" onClick={() => handleDialogOpenChange(false)}>Cancelar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );

  const isEmpty = imoveis.length === 0;

  return (
    <>
      <Card className="shadow-sm rounded-xl">
      {isEmpty ? (
        <>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 font-semibold">
                🏠 Meus Imóveis
              </CardTitle>
              <CardDescription>
                Gerencie até 8 imóveis no seu portfólio (Plano Profissional)
              </CardDescription>
            </div>
            <Button className="w-full sm:w-auto" onClick={handleOpenNewDialog}>
              <Plus className="w-4 h-4 mr-2" />
              Novo Imóvel
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ImoveisEmptyState onAddProperty={handleOpenNewDialog} />
        </CardContent>
        </>
      ) : (
      <>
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
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button className="w-full sm:w-auto flex-shrink-0" disabled={isAtImoveisLimit(imoveis.length, userPlan)} size="sm" onClick={handleOpenNewDialog}>
                    <Plus className="w-4 h-4 mr-2" />
                    Novo Imóvel
                  </Button>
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
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2 mb-4">
          <Button variant={filterTab === 'active' ? 'default' : 'outline'} onClick={() => setFilterTab('active')} size="sm">
            ✅ Ativos ({imoveis.length})
          </Button>
          <Button variant={filterTab === 'archived' ? 'default' : 'outline'} onClick={() => setFilterTab('archived')} size="sm">
            📦 Arquivados ({imoveisArquivados.length})
          </Button>
        </div>

        {filterTab === 'active' ? (
          imoveis.length === 0 ? (
            <div className="text-center py-12">
              <Home className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">Você ainda não tem nenhum imóvel cadastrado</p>
              <p className="text-sm text-muted-foreground">Clique em "Novo Imóvel" para adicionar seu primeiro imóvel</p>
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
                            <img src={imovel.fotos[0]} alt={imovel.titulo} className="w-16 h-16 object-cover rounded-lg" />
                          ) : (
                            <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center"><Home className="w-6 h-6 text-muted-foreground" /></div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {imovel.titulo}
                          {imovel.bairro && <p className="text-xs text-muted-foreground">{imovel.bairro}</p>}
                        </TableCell>
                        <TableCell>{imovel.tipo}</TableCell>
                        <TableCell className="font-semibold text-green-600">{formatPrice(imovel.preco)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => toggleAtivo(imovel)} className="gap-1">
                            {imovel.ativo ? (<><Eye className="w-4 h-4" /><Badge variant="default" className="bg-green-500">Ativo</Badge></>) : (<><EyeOff className="w-4 h-4" /><Badge variant="secondary">Inativo</Badge></>)}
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
                                      <Button variant="ghost" size="icon" onClick={() => toggleFeatured(imovel)} disabled={isDisabled} className={`h-8 w-8 ${imovel.is_featured ? 'text-amber-500' : isDisabled ? 'text-muted-foreground/50' : 'text-muted-foreground'}`}>
                                        <Star className={`w-5 h-5 ${imovel.is_featured ? 'fill-amber-500' : ''}`} />
                                      </Button>
                                    );
                                  })()}
                                </TooltipTrigger>
                                <TooltipContent className="max-w-[250px]">
                                  {(() => {
                                    const blockInfo = getFeaturedBlockInfo(imovel);
                                    const featuredInfo = getFeaturedInfo();
                                    if (imovel.is_featured) return <p className="text-xs">Remover destaque ⭐</p>;
                                    if (!blockInfo.canAddMore) return <p className="text-xs">Limite de {featuredInfo.maxFeatured} destaques atingido. Remova um destaque primeiro.</p>;
                                    return <p className="text-xs">Marcar como destaque ⭐ ({featuredInfo.featuredCount}/{featuredInfo.maxFeatured} slots usados)</p>;
                                  })()}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            {imovel.is_featured && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant={imovel.featured_order === 1 ? "default" : "outline"} size="sm" onClick={() => togglePrincipal(imovel)} className={`h-7 text-xs px-2 ${imovel.featured_order === 1 ? 'bg-amber-500 hover:bg-amber-600 text-white' : ''}`}>
                                      {imovel.featured_order === 1 ? '★ Hero' : 'Principal'}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-[250px]">
                                    <p className="text-xs">{imovel.featured_order === 1 ? 'Este imóvel aparece na capa do seu perfil' : 'Clique para definir este imóvel como principal na capa do perfil'}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {/* Desktop: all icon buttons with tooltips */}
                          <div className="hidden md:flex gap-1 justify-end flex-wrap">
                            {profileSlug && imovel.slug && (
                              <TooltipProvider><Tooltip><TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={() => window.open(`https://imobizap.app/${profileSlug}/${imovel.slug}`, '_blank')} className="h-8 w-8 text-blue-600 hover:text-blue-700"><ExternalLink className="w-4 h-4" /></Button>
                              </TooltipTrigger><TooltipContent><p className="text-xs">Ver página pública do imóvel</p></TooltipContent></Tooltip></TooltipProvider>
                            )}
                            {imovel.slug && (
                              <TooltipProvider><Tooltip><TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={() => { const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1'; navigator.clipboard.writeText(`${baseUrl}/share-property/${imovel.slug}`); toast.success("Link do imóvel copiado!"); }} className="h-8 w-8 text-green-600 hover:text-green-700"><Copy className="w-4 h-4" /></Button>
                              </TooltipTrigger><TooltipContent><p className="text-xs">Copiar link público do imóvel</p></TooltipContent></Tooltip></TooltipProvider>
                            )}
                            {imovel.slug && (
                              <TooltipProvider><Tooltip><TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" onClick={() => { const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1'; const shareUrl = `${baseUrl}/share-property/${imovel.slug}`; const shareText = `Confira este imóvel no ImobiZap 👇\n\n${shareUrl}`; window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank'); }} className="h-8 w-8 text-[#25D366] hover:text-[#128C7E]"><MessageCircle className="w-4 h-4" /></Button>
                              </TooltipTrigger><TooltipContent><p className="text-xs">Compartilhar imóvel no WhatsApp</p></TooltipContent></Tooltip></TooltipProvider>
                            )}
                            {profileSlug && imovel.slug && (
                              <TooltipProvider><Tooltip><TooltipTrigger asChild>
                                <ImovelQRCode slug={profileSlug} imovelSlug={imovel.slug} imovelTitle={imovel.titulo} />
                              </TooltipTrigger><TooltipContent><p className="text-xs">QR Code do imóvel</p></TooltipContent></Tooltip></TooltipProvider>
                            )}
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => handleEdit(imovel)} className="h-8 w-8"><Pencil className="w-4 h-4" /></Button>
                            </TooltipTrigger><TooltipContent><p className="text-xs">Editar imóvel</p></TooltipContent></Tooltip></TooltipProvider>
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => handleArquivar(imovel.id)} className="h-8 w-8 text-orange-600 hover:text-orange-700"><Archive className="w-4 h-4" /></Button>
                            </TooltipTrigger><TooltipContent><p className="text-xs">Arquivar imóvel (vendido/alugado)</p></TooltipContent></Tooltip></TooltipProvider>
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(imovel.id)} className="h-8 w-8 text-destructive hover:text-destructive"><Trash2 className="w-4 h-4" /></Button>
                            </TooltipTrigger><TooltipContent><p className="text-xs">Excluir imóvel</p></TooltipContent></Tooltip></TooltipProvider>
                          </div>

                          {/* Mobile: Edit + View + More dropdown */}
                          <div className="flex md:hidden gap-1 justify-end items-center">
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(imovel)} className="h-8 px-2 flex flex-col items-center gap-0.5">
                              <Pencil className="w-4 h-4" />
                              <span className="text-[10px] leading-none">Editar</span>
                            </Button>
                            {profileSlug && imovel.slug && (
                              <Button variant="ghost" size="sm" onClick={() => window.open(`https://imobizap.app/${profileSlug}/${imovel.slug}`, '_blank')} className="h-8 px-2 flex flex-col items-center gap-0.5 text-blue-600">
                                <ExternalLink className="w-4 h-4" />
                                <span className="text-[10px] leading-none">Ver</span>
                              </Button>
                            )}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 px-2 flex flex-col items-center gap-0.5">
                                  <MoreHorizontal className="w-4 h-4" />
                                  <span className="text-[10px] leading-none">Mais</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="z-50 bg-popover">
                                {imovel.slug && (
                                  <DropdownMenuItem onClick={() => { const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1'; navigator.clipboard.writeText(`${baseUrl}/share-property/${imovel.slug}`); toast.success("Link do imóvel copiado!"); }}>
                                    <Copy className="w-4 h-4 mr-2" /> Copiar link
                                  </DropdownMenuItem>
                                )}
                                {imovel.slug && (
                                  <DropdownMenuItem onClick={() => { const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1'; const shareUrl = `${baseUrl}/share-property/${imovel.slug}`; const shareText = `Confira este imóvel no ImobiZap 👇\n\n${shareUrl}`; window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank'); }}>
                                    <MessageCircle className="w-4 h-4 mr-2" /> WhatsApp
                                  </DropdownMenuItem>
                                )}
                                {profileSlug && imovel.slug && (
                                  <DropdownMenuItem onClick={() => setQrImovel({ slug: imovel.slug!, title: imovel.titulo })}>
                                    <QrCode className="w-4 h-4 mr-2" /> QR Code
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => handleArquivar(imovel.id)} className="text-orange-600">
                                  <Archive className="w-4 h-4 mr-2" /> Arquivar
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleDelete(imovel.id)} className="text-destructive focus:text-destructive">
                                  <Trash2 className="w-4 h-4 mr-2" /> Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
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
          imoveisArquivados.length === 0 ? (
            <div className="text-center py-12">
              <Archive className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">Nenhum imóvel arquivado</p>
              <p className="text-sm text-muted-foreground">Imóveis vendidos ou alugados aparecerão aqui</p>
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
                            <img src={imovel.fotos[0]} alt={imovel.titulo} className="w-16 h-16 object-cover rounded-lg" />
                          ) : (
                            <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center"><Home className="w-6 h-6 text-muted-foreground" /></div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {imovel.titulo}
                          {imovel.bairro && <p className="text-xs text-muted-foreground">{imovel.bairro}</p>}
                        </TableCell>
                        <TableCell>{imovel.tipo}</TableCell>
                        <TableCell className="font-semibold text-muted-foreground">{formatPrice(imovel.preco)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{imovel.archived_at ? new Date(imovel.archived_at).toLocaleDateString('pt-BR') : '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end">
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button variant="outline" size="sm" onClick={() => handleReativar(imovel.id)} disabled={isAtImoveisLimit(imoveis.length, userPlan)} className="h-8 text-xs"><RotateCcw className="w-4 h-4" /> Reativar</Button>
                            </TooltipTrigger><TooltipContent><p className="text-xs">{isAtImoveisLimit(imoveis.length, userPlan) ? `Limite de ${getPlanLimits(userPlan).imoveis} imóveis ativos atingido` : 'Reativar imóvel'}</p></TooltipContent></Tooltip></TooltipProvider>
                            <TooltipProvider><Tooltip><TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(imovel.id)} className="h-8 w-8 text-destructive hover:text-destructive"><Trash2 className="w-4 h-4" /></Button>
                            </TooltipTrigger><TooltipContent><p className="text-xs">Excluir permanentemente</p></TooltipContent></Tooltip></TooltipProvider>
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
      </>
      )}
      </Card>

      {renderPropertyForm()}

      {/* QR Code Dialog — rendered outside dropdown so it doesn't unmount */}
      {profileSlug && qrImovel && (
        <ImovelQRCode
          slug={profileSlug}
          imovelSlug={qrImovel.slug}
          imovelTitle={qrImovel.title}
          triggerVariant="external"
          externalOpen={!!qrImovel}
          onExternalOpenChange={(open) => { if (!open) setQrImovel(null); }}
        />
      )}
    </>
  );
};

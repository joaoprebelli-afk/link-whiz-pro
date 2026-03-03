import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { 
  Loader2, Upload, X, CheckCircle2, XCircle, 
  ArrowRight, ArrowLeft, Copy,
  User, Camera, Share2, Wand2, HelpCircle,
  Instagram, Linkedin, Facebook, Youtube, ExternalLink, Star, Home, Eye
} from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useNavigate } from "react-router-dom";

// TikTok icon component (lucide doesn't have it)
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

interface OnboardingWizardProps {
  userId: string;
  userEmail: string;
  userName?: string;
  onComplete: () => void;
}

const ESTADOS_BRASILEIROS = [
  { value: "AC", label: "Acre" },
  { value: "AL", label: "Alagoas" },
  { value: "AP", label: "Amapá" },
  { value: "AM", label: "Amazonas" },
  { value: "BA", label: "Bahia" },
  { value: "CE", label: "Ceará" },
  { value: "DF", label: "Distrito Federal" },
  { value: "ES", label: "Espírito Santo" },
  { value: "GO", label: "Goiás" },
  { value: "MA", label: "Maranhão" },
  { value: "MT", label: "Mato Grosso" },
  { value: "MS", label: "Mato Grosso do Sul" },
  { value: "MG", label: "Minas Gerais" },
  { value: "PA", label: "Pará" },
  { value: "PB", label: "Paraíba" },
  { value: "PR", label: "Paraná" },
  { value: "PE", label: "Pernambuco" },
  { value: "PI", label: "Piauí" },
  { value: "RJ", label: "Rio de Janeiro" },
  { value: "RN", label: "Rio Grande do Norte" },
  { value: "RS", label: "Rio Grande do Sul" },
  { value: "RO", label: "Rondônia" },
  { value: "RR", label: "Roraima" },
  { value: "SC", label: "Santa Catarina" },
  { value: "SP", label: "São Paulo" },
  { value: "SE", label: "Sergipe" },
  { value: "TO", label: "Tocantins" }
];

const AREAS_OPCOES = ["Zona Sul", "Zona Norte", "Zona Leste", "Zona Oeste", "Centro"];
const SEGMENTOS_OPCOES = ["Linha Econômica (MCMV)", "Médio Padrão", "Alto Padrão", "Lançamentos", "Em Obras", "Prontos", "Locação", "Comerciais", "Remanescentes"];

const countryOptions = [
  { code: "+55", country: "Brasil", flag: "🇧🇷" },
  { code: "+1", country: "EUA", flag: "🇺🇸" },
  { code: "+351", country: "Portugal", flag: "🇵🇹" },
];

export const OnboardingWizard = ({ userId, userEmail, userName, onComplete }: OnboardingWizardProps) => {
  const navigate = useNavigate();
  const isDemoMode = !userId || userId === '' || userId === 'demo';

  const getSavedStep = (): number => {
    if (isDemoMode) return 1;
    try {
      const saved = localStorage.getItem(`onboarding_step_${userId}`);
      const step = saved ? parseInt(saved, 10) : 1;
      return step < 1 ? 1 : step;
    } catch {
      return 1;
    }
  };

  const [currentStep, setCurrentStep] = useState(getSavedStep);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!isDemoMode);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugExists, setSlugExists] = useState(false);
  const [checkingWhatsApp, setCheckingWhatsApp] = useState(false);
  const [whatsAppExists, setWhatsAppExists] = useState(false);
  const [createdSlug, setCreatedSlug] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [shouldSkipOnboarding, setShouldSkipOnboarding] = useState(false);

  // AI Bio states
  const [refiningBio, setRefiningBio] = useState(false);
  const [bioVersions, setBioVersions] = useState<{ profissional: string; humana: string; storytelling?: string | null } | null>(null);
  const [showBioVersions, setShowBioVersions] = useState(false);

  // Review link states
  const [generatingReview, setGeneratingReview] = useState(false);
  const [generatedReviewLink, setGeneratedReviewLink] = useState("");
  const [formTouched, setFormTouched] = useState(false);

  const getSavedFormData = () => {
    try {
      const saved = localStorage.getItem(`onboarding_data_${userId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...parsed, full_name: parsed.full_name || userName || "" };
      }
    } catch { /* ignore */ }
    return null;
  };

  const [formData, setFormData] = useState(() => {
    const saved = getSavedFormData();
    return saved || {
      full_name: userName || "",
      slug: "",
      country_code: "+55",
      whatsapp_number: "",
      cidade: "",
      estado: "",
      gender: null as "M" | "F" | null,
      creci: "",
      areas_atuacao: [] as string[],
      segmentos: [] as string[],
      bio_text: "",
      redes: { instagram: "", linkedin: "", facebook: "", tiktok: "", youtube: "" },
    };
  });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");

  // Save step + data to localStorage
  useEffect(() => {
    if (currentStep >= 1 && currentStep <= 3) {
      try {
        localStorage.setItem(`onboarding_step_${userId}`, currentStep.toString());
        localStorage.setItem(`onboarding_data_${userId}`, JSON.stringify(formData));
      } catch { /* ignore */ }
    }
    if (currentStep === 4) {
      try {
        localStorage.removeItem(`onboarding_step_${userId}`);
        localStorage.removeItem(`onboarding_data_${userId}`);
      } catch { /* ignore */ }
    }
  }, [currentStep, formData, userId]);

  // Mark form as touched when user interacts with step 1 fields
  useEffect(() => {
    if (currentStep === 1 && !formTouched) {
      const hasInteraction = formData.full_name.length > 0 || formData.slug.length > 0 || 
        formData.whatsapp_number.length > 0 || formData.cidade.length > 0;
      if (hasInteraction) setFormTouched(true);
    }
  }, [formData.full_name, formData.slug, formData.whatsapp_number, formData.cidade, currentStep]);

  // Check if user already has complete profile on mount
  useEffect(() => {
    if (isDemoMode) { setInitialLoading(false); return; }
    const checkExistingProfile = async () => {
      try {
        const { data: profile, error: profileError } = await supabase
          .from('profiles').select('full_name, whatsapp_number, cidade').eq('id', userId).maybeSingle();
        if (profileError) throw profileError;
        const { data: properties, error: propError } = await supabase
          .from('imoveis').select('id').eq('corretor_id', userId).eq('ativo', true).limit(1);
        if (propError) throw propError;
        const hasCompleteProfile = profile?.full_name && profile?.whatsapp_number && profile?.cidade;
        const hasActiveProperty = properties && properties.length > 0;
        if (hasCompleteProfile && hasActiveProperty) {
          setShouldSkipOnboarding(true);
          onComplete();
          navigate('/app');
          return;
        }
      } catch (error) {
        console.error("Erro ao verificar perfil existente:", error);
      } finally {
        setInitialLoading(false);
      }
    };
    checkExistingProfile();
  }, [userId, onComplete, navigate, isDemoMode]);

  // Normalize slug
  const normalizeSlug = (text: string): string => {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "-").replace(/[^a-z0-9\-_.]/g, "").replace(/-+/g, "-").trim();
  };

  // Auto-generate slug from name
  useEffect(() => {
    if (formData.full_name && !formData.slug) {
      setFormData(prev => ({ ...prev, slug: normalizeSlug(formData.full_name) }));
    }
  }, [formData.full_name]);

  // Check slug availability with debounce
  useEffect(() => {
    if (isDemoMode) { setSlugExists(false); setCheckingSlug(false); return; }
    const checkSlug = async () => {
      if (formData.slug.length < 3) { setSlugExists(false); return; }
      setCheckingSlug(true);
      try {
        const { data, error } = await supabase.from('links').select('slug').eq('slug', formData.slug).maybeSingle();
        setSlugExists(error ? false : !!data);
      } catch { setSlugExists(false); } finally { setCheckingSlug(false); }
    };
    const timeoutId = setTimeout(checkSlug, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.slug, isDemoMode]);

  // Check WhatsApp availability with debounce
  useEffect(() => {
    if (isDemoMode) { setWhatsAppExists(false); setCheckingWhatsApp(false); return; }
    const checkWhatsApp = async () => {
      const cleanNumber = formData.whatsapp_number.replace(/\D/g, '');
      if (cleanNumber.length < 10) { setWhatsAppExists(false); return; }
      const fullNumber = `${formData.country_code}${cleanNumber}`;
      setCheckingWhatsApp(true);
      try {
        const { data: linkData } = await supabase.from('links').select('whatsapp_number').eq('whatsapp_number', fullNumber).maybeSingle();
        if (linkData) { setWhatsAppExists(true); setCheckingWhatsApp(false); return; }
        const { data: profileData } = await supabase.from('profiles').select('whatsapp_number').eq('whatsapp_number', fullNumber).maybeSingle();
        setWhatsAppExists(!!profileData);
      } catch { setWhatsAppExists(false); } finally { setCheckingWhatsApp(false); }
    };
    const timeoutId = setTimeout(checkWhatsApp, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.whatsapp_number, formData.country_code, isDemoMode]);

  // HEIC conversion
  const convertHeicIfNeeded = async (file: File): Promise<File> => {
    const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
    if (!isHeic) return file;
    try {
      const mod: any = await import('heic2any');
      const heic2any = mod?.default || mod;
      const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
      const blob: Blob = Array.isArray(converted) ? converted[0] : converted;
      return new File([blob], file.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg' });
    } catch (e) { console.warn('HEIC conversion failed', e); return file; }
  };

  // Resize image
  const resizeImage = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) { reject(new Error('Canvas context not available')); return; }
            canvas.width = 500; canvas.height = 500;
            const size = Math.min(img.width, img.height);
            const x = (img.width - size) / 2;
            const y = (img.height - size) / 2;
            ctx.drawImage(img, x, y, size, size, 0, 0, 500, 500);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            const byteString = atob(dataUrl.split(',')[1]);
            const ab = new ArrayBuffer(byteString.length);
            const ia = new Uint8Array(ab);
            for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
            resolve(new Blob([ab], { type: 'image/jpeg' }));
          } catch (error) { reject(error); }
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("Foto muito grande! Máximo 10MB"); return; }
    try {
      toast.loading("Processando foto...", { id: "photo-process" });
      const ensured = await convertHeicIfNeeded(file);
      const resizedBlob = await resizeImage(ensured);
      const resizedFile = new File([resizedBlob], ensured.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg' });
      setPhotoFile(resizedFile);
      const previewUrl = URL.createObjectURL(resizedFile);
      setPhotoPreview(previewUrl);
      toast.success("Foto pronta!", { id: "photo-process" });
      setTimeout(() => URL.revokeObjectURL(previewUrl), 15000);
    } catch (error) {
      console.error("Erro ao processar imagem:", error);
      toast.error("Erro ao processar imagem. Tente outra foto.", { id: "photo-process" });
    }
  };

  const removePhoto = () => { setPhotoFile(null); setPhotoPreview(""); };

  // AI Bio refinement
  const handleRefineBio = async () => {
    if (!formData.bio_text.trim()) { toast.error("Escreva uma bio primeiro para melhorar"); return; }
    setRefiningBio(true);
    try {
      const { data, error } = await supabase.functions.invoke('refine-bio', {
        body: { bioText: formData.bio_text, cidade: formData.cidade, gender: formData.gender }
      });
      if (error) throw error;
      if (data?.profissional && data?.humana) {
        setBioVersions({ profissional: data.profissional, humana: data.humana, storytelling: data.storytelling || null });
        setShowBioVersions(true);
        toast.success(data.storytelling ? "✨ Três versões geradas com IA!" : "✨ Duas versões geradas com IA!");
      }
    } catch (error: any) {
      console.error("Erro ao refinar bio:", error);
      toast.error(error.message || "Erro ao refinar bio. Tente novamente.");
    } finally { setRefiningBio(false); }
  };

  const useBioVersion = (version: 'profissional' | 'humana' | 'storytelling' | 'original') => {
    if (version === 'original') { setShowBioVersions(false); setBioVersions(null); return; }
    if (bioVersions && bioVersions[version]) {
      setFormData(prev => ({ ...prev, bio_text: bioVersions[version] as string }));
      setShowBioVersions(false); setBioVersions(null);
      toast.success(`Versão ${version} aplicada!`);
    }
  };

  // Progress
  const getProgress = () => {
    switch (currentStep) { case 1: return 33; case 2: return 66; case 3: return 100; default: return 0; }
  };

  // Validation
  const canProceed = () => {
    if (currentStep === 1) {
      const cleanNumber = formData.whatsapp_number.replace(/\D/g, '');
      return formData.full_name.length >= 3 && cleanNumber.length >= 10 && formData.cidade.length >= 2 &&
        formData.slug.length >= 3 && !slugExists && !whatsAppExists && !checkingSlug && !checkingWhatsApp;
    }
    return true;
  };

  const getStep1ValidationMessage = (): string | null => {
    if (!formTouched || currentStep !== 1) return null;
    if (formData.full_name.length < 3) return "Preencha seu nome completo";
    if (formData.slug.length < 3) return "Seu link precisa ter pelo menos 3 caracteres";
    if (slugExists) return "Esse link já está em uso. Escolha outro";
    const cleanNumber = formData.whatsapp_number.replace(/\D/g, '');
    if (cleanNumber.length < 10) return "Preencha seu WhatsApp completo";
    if (whatsAppExists) return "Esse WhatsApp já está cadastrado";
    if (formData.cidade.length < 2) return "Preencha sua cidade";
    return null;
  };

  // Retry wrapper
  const withRetry = async <T,>(fn: () => Promise<T>, maxRetries = 3, delay = 1000): Promise<T> => {
    let lastError: any;
    for (let i = 0; i < maxRetries; i++) {
      try { return await fn(); } catch (error) {
        lastError = error; console.warn(`Tentativa ${i + 1} falhou:`, error);
        if (i < maxRetries - 1) await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
      }
    }
    throw lastError;
  };

  // Save Step 1: basic data + create link
  const handleSaveStep1 = async (): Promise<boolean> => {
    const fullNumber = `${formData.country_code}${formData.whatsapp_number.replace(/\D/g, '')}`;
    const normalizedSlug = normalizeSlug(formData.slug);
    const cidadeCompleta = formData.estado ? `${formData.cidade} - ${formData.estado}` : formData.cidade;
    setLoading(true);
    try {
      const result = await withRetry(async () => {
        const { data: linkData, error: linkError } = await supabase.functions.invoke("create-link-v2", {
          body: {
            slug: normalizedSlug, whatsapp_number: fullNumber,
            message: "Olá! Estou interessado em saber mais sobre seus imóveis.",
            type: "primary", full_name: formData.full_name, profissao: "Corretor de Imóveis", gender: formData.gender
          },
        });
        if (linkError) throw linkError;
        if (linkData?.error) {
          if (linkData.error === "slug_exists") throw new Error("Este link já está em uso. Tente outro.");
          if (linkData.error === "whatsapp_exists") throw new Error("Este WhatsApp já está cadastrado.");
          throw new Error(linkData.error);
        }
        return linkData;
      }, 3, 1500);

      // Update profile with cidade + CRECI
      await withRetry(async () => {
        const { error } = await supabase.from('profiles').update({
          cidade: cidadeCompleta, whatsapp_number: fullNumber, creci: formData.creci || null
        }).eq('id', userId);
        if (error) throw error;
      }, 2, 1000);

      setCreatedSlug(normalizedSlug);
      setRetryCount(0);
      toast.success("Dados salvos com sucesso!");
      return true;
    } catch (error: any) {
      console.error("Erro ao salvar:", error);
      setRetryCount(prev => prev + 1);
      const errorMsg = error?.message || "Erro ao criar link";
      if (errorMsg.includes("link já está em uso")) { setSlugExists(true); toast.error("Este link já está em uso. Escolha outro."); }
      else if (errorMsg.includes("WhatsApp já está cadastrado")) { setWhatsAppExists(true); toast.error("Este WhatsApp já está cadastrado."); }
      else { toast.error(`Erro ao salvar. ${retryCount >= 2 ? 'Verifique sua conexão.' : 'Tente novamente.'}`); }
      return false;
    } finally { setLoading(false); }
  };

  // Save Step 2: photo, bio, areas, segmentos
  const handleSaveStep2 = async (): Promise<boolean> => {
    setLoading(true);
    try {
      let photoUrl = "";
      if (!photoFile && photoPreview && photoPreview.startsWith("http")) photoUrl = photoPreview;
      if (photoFile) {
        toast.loading("Enviando foto...", { id: "photo-upload" });
        const timestamp = Date.now();
        const filePath = `${userId}/avatar-${timestamp}.jpg`;
        await withRetry(async () => {
          const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, photoFile, { contentType: 'image/jpeg', upsert: true });
          if (uploadError) throw uploadError;
        }, 2, 1500);
        const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
        photoUrl = publicUrl;
        toast.success("Foto enviada!", { id: "photo-upload" });
      }

      const updateData: any = {
        bio_text: formData.bio_text || null,
        areas_atuacao: formData.areas_atuacao.length > 0 ? formData.areas_atuacao : null,
        segmentos: formData.segmentos.length > 0 ? formData.segmentos : null
      };
      if (photoUrl) { updateData.profile_photo = photoUrl; updateData.avatar_url = photoUrl; }

      await withRetry(async () => {
        const { error } = await supabase.from('profiles').update(updateData).eq('id', userId);
        if (error) throw error;
      }, 2, 1000);

      toast.success("Perfil salvo!");
      return true;
    } catch (error) {
      console.error("Erro ao salvar:", error);
      toast.error("Erro ao salvar. Tente novamente.");
      return false;
    } finally { setLoading(false); }
  };

  // Normalize social links
  const normalizeSocialLinks = (redes: typeof formData.redes) => {
    const normalize = (url: string, platform: string) => {
      if (!url || url.trim() === '') return "";
      url = url.trim();
      if (!url.includes('/') && !url.includes('.')) {
        const username = url.replace('@', '');
        switch (platform) {
          case 'instagram': return `https://instagram.com/${username}`;
          case 'linkedin': return `https://linkedin.com/in/${username}`;
          case 'facebook': return `https://facebook.com/${username}`;
          case 'tiktok': return `https://tiktok.com/@${username}`;
          case 'youtube': return `https://youtube.com/@${username}`;
        }
      }
      if (!url.startsWith('http://') && !url.startsWith('https://')) return `https://${url}`;
      return url;
    };
    return {
      instagram: normalize(redes.instagram, 'instagram'),
      linkedin: normalize(redes.linkedin, 'linkedin'),
      facebook: normalize(redes.facebook, 'facebook'),
      tiktok: normalize(redes.tiktok, 'tiktok'),
      youtube: normalize(redes.youtube, 'youtube'),
    };
  };

  const validateSocialLink = (url: string, platform: string): { valid: boolean; message: string } | null => {
    if (!url || url.trim() === '') return null;
    const trimmed = url.trim().toLowerCase();
    const patterns: Record<string, RegExp[]> = {
      instagram: [/^@?[a-z0-9._]+$/i, /instagram\.com\/[a-z0-9._]+/i],
      linkedin: [/^[a-z0-9-]+$/i, /linkedin\.com\/(in|company)\/[a-z0-9-]+/i],
      facebook: [/^[a-z0-9.]+$/i, /facebook\.com\/[a-z0-9.]+/i],
      tiktok: [/^@?[a-z0-9._]+$/i, /tiktok\.com\/@?[a-z0-9._]+/i],
      youtube: [/^@?[a-z0-9._-]+$/i, /youtube\.com\/(@|channel\/|c\/)?[a-z0-9._-]+/i, /youtu\.be\/[a-z0-9._-]+/i],
    };
    const isValid = (patterns[platform] || []).some(p => p.test(trimmed));
    return isValid ? { valid: true, message: 'Link válido!' } : { valid: false, message: 'Formato inválido.' };
  };

  // Save Step 3: social media
  const handleSaveStep3 = async (): Promise<boolean> => {
    setLoading(true);
    try {
      const normalizedRedes = normalizeSocialLinks(formData.redes);
      await withRetry(async () => {
        const { error } = await supabase.from('profiles').update({ redes: normalizedRedes }).eq('id', userId);
        if (error) throw error;
      }, 2, 1000);
      toast.success("Redes sociais salvas!");
      return true;
    } catch (error) {
      console.error("Erro ao salvar:", error);
      toast.error("Erro ao salvar. Tente novamente.");
      return false;
    } finally { setLoading(false); }
  };

  // Generate review link
  const generateReviewLink = async () => {
    setGeneratingReview(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Erro de autenticação"); setGeneratingReview(false); return; }
      const { data, error } = await supabase.from("review_links").insert({ corretor_id: user.id }).select().single();
      if (error) { toast.error("Erro ao gerar link de avaliação"); setGeneratingReview(false); return; }
      const reviewUrl = `${window.location.origin}/review/${data.token}`;
      setGeneratedReviewLink(reviewUrl);
      toast.success("Link de avaliação gerado!");
    } catch { toast.error("Erro ao gerar link"); } finally { setGeneratingReview(false); }
  };

  // Handle next
  const handleNext = async () => {
    if (!canProceed()) { toast.error("Preencha todos os campos obrigatórios"); return; }
    if (isDemoMode) {
      toast.success("🎭 Modo Demo: Avançando sem salvar", { duration: 2000 });
      setCreatedSlug(formData.slug || 'demo-slug');
      setCurrentStep(prev => prev + 1);
      return;
    }
    let success = true;
    switch (currentStep) {
      case 1: success = await handleSaveStep1(); break;
      case 2: success = await handleSaveStep2(); break;
      case 3: success = await handleSaveStep3(); break;
    }
    if (success) setCurrentStep(prev => prev + 1);
  };

  const toggleArea = (area: string) => {
    setFormData(prev => ({
      ...prev, areas_atuacao: prev.areas_atuacao.includes(area) ? prev.areas_atuacao.filter(a => a !== area) : [...prev.areas_atuacao, area]
    }));
  };
  const toggleSegmento = (segmento: string) => {
    setFormData(prev => ({
      ...prev, segmentos: prev.segmentos.includes(segmento) ? prev.segmentos.filter(s => s !== segmento) : [...prev.segmentos, segmento]
    }));
  };

  const slugAvailable = !slugExists && formData.slug.length >= 3;
  const whatsAppAvailable = !whatsAppExists && formData.whatsapp_number.replace(/\D/g, '').length >= 10;

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (shouldSkipOnboarding) return null;

  // ==================== RENDER STEPS ====================
  const renderStep = () => {
    switch (currentStep) {
      // ===== SCREEN 1: Seus dados =====
      case 1:
        return (
          <div className="space-y-4 sm:space-y-5">
            {isDemoMode && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
                <p className="text-amber-600 dark:text-amber-400 text-sm font-medium">🎭 Modo Demo — Navegue sem salvar dados</p>
              </div>
            )}
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Vamos montar seu perfil</h2>
                <p className="text-xs text-muted-foreground">Etapa 1 de 3</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Preencha seus dados. Em 2 minutos seu site tá no ar.</p>

            <div className="space-y-4">
              {/* Nome */}
              <div className="space-y-2">
                <Label htmlFor="full_name">Nome Completo *</Label>
                <Input id="full_name" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} placeholder="Seu nome completo" />
              </div>

              {/* Slug */}
              <div className="space-y-2">
                <Label htmlFor="slug">Seu Link *</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground whitespace-nowrap">imobizap.app/</span>
                  <Input id="slug" value={formData.slug} onChange={(e) => setFormData({ ...formData, slug: normalizeSlug(e.target.value) })} placeholder="seu-nome" className="flex-1" />
                  {checkingSlug && <Loader2 className="h-4 w-4 animate-spin" />}
                  {!checkingSlug && formData.slug.length >= 3 && (
                    slugAvailable ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : <XCircle className="h-5 w-5 text-red-500" />
                  )}
                </div>
                {formData.slug.length >= 3 && (
                  <p className={`text-xs ${slugAvailable ? 'text-green-600' : 'text-red-600'}`}>
                    {slugAvailable ? '✓ Link disponível' : '✗ Este link já está em uso'}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">É esse link que você vai compartilhar com seus clientes</p>
              </div>

              {/* WhatsApp */}
              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp *</Label>
                <div className="flex items-center gap-2">
                  <Select value={formData.country_code} onValueChange={(value) => setFormData({ ...formData, country_code: value })}>
                    <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {countryOptions.map((opt) => (
                        <SelectItem key={opt.code} value={opt.code}>{opt.flag} {opt.code}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input id="whatsapp" type="tel" inputMode="tel" value={formData.whatsapp_number}
                    onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                    placeholder="11999999999" className="flex-1" />
                  {checkingWhatsApp && <Loader2 className="h-4 w-4 animate-spin" />}
                  {!checkingWhatsApp && formData.whatsapp_number.replace(/\D/g, '').length >= 10 && (
                    whatsAppAvailable ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : <XCircle className="h-5 w-5 text-red-500" />
                  )}
                </div>
                {formData.whatsapp_number.replace(/\D/g, '').length >= 10 && (
                  <p className={`text-xs ${whatsAppAvailable ? 'text-green-600' : 'text-red-600'}`}>
                    {whatsAppAvailable ? '✓ WhatsApp disponível' : '✗ Este WhatsApp já está cadastrado'}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">Os leads vão falar com você por esse número</p>
              </div>

              {/* Cidade + Estado */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cidade">Cidade *</Label>
                  <Input id="cidade" value={formData.cidade} onChange={(e) => setFormData({ ...formData, cidade: e.target.value })} placeholder="São Paulo" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="estado">Estado</Label>
                  <Select value={formData.estado} onValueChange={(value) => setFormData({ ...formData, estado: value })}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {ESTADOS_BRASILEIROS.map((e) => (<SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* CRECI */}
              <div className="space-y-2">
                <Label htmlFor="creci">CRECI (opcional)</Label>
                <Input id="creci" value={formData.creci} onChange={(e) => setFormData({ ...formData, creci: e.target.value })} placeholder="CRECI 12345-F" />
                <p className="text-xs text-muted-foreground">Aparece no seu perfil. Passa confiança pro cliente.</p>
              </div>

              {/* Gênero */}
              <div className="space-y-2">
                <Label className="text-sm">Gênero</Label>
                <div className="flex gap-4">
                  {[{ value: "M", label: "Masculino" }, { value: "F", label: "Feminino" }, { value: null, label: "Não informar" }].map((option) => (
                    <div key={option.label} className="flex items-center space-x-2">
                      <input type="radio" id={`gender-${option.value}`} name="gender" checked={formData.gender === option.value}
                        onChange={() => setFormData({ ...formData, gender: option.value as any })} className="w-4 h-4 text-primary" />
                      <label htmlFor={`gender-${option.value}`} className="text-sm cursor-pointer">{option.label}</label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      // ===== SCREEN 2: Seu perfil =====
      case 2:
        return (
          <div className="space-y-4 sm:space-y-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Camera className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Mostre quem você é</h2>
                <p className="text-xs text-muted-foreground">Etapa 2 de 3</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Foto e bio são o que fazem o cliente confiar antes de ligar.</p>

            <div className="space-y-4">
              {/* Photo */}
              <div className="space-y-2">
                <Label>Foto Profissional (opcional)</Label>
                <div className="flex items-center gap-4">
                  {photoPreview ? (
                    <div className="relative">
                      <img src={photoPreview} alt="Preview" className="h-20 w-20 rounded-full object-cover" />
                      <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={removePhoto}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1">
                    <Input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={handlePhotoChange} />
                    <p className="text-xs text-muted-foreground mt-1">Pode ser do celular. O importante é mostrar seu rosto.</p>
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="bio_text">Biografia (opcional)</Label>
                  <Button type="button" variant="outline" size="sm" onClick={handleRefineBio} disabled={refiningBio || !formData.bio_text.trim()} className="gap-2">
                    {refiningBio ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                    Melhorar com IA
                  </Button>
                </div>
                <Textarea id="bio_text" value={formData.bio_text} onChange={(e) => setFormData({ ...formData, bio_text: e.target.value })}
                  placeholder="Ex: Corretor há 8 anos na zona sul de São Paulo. Especialista em apartamentos e financiamento pela Caixa." rows={4} />
                <p className="text-xs text-muted-foreground">Escreve uma versão básica e a IA melhora pra você</p>
              </div>

              {/* Áreas */}
              <div className="space-y-2">
                <Label>Onde você atua?</Label>
                <div className="flex flex-wrap gap-2">
                  {AREAS_OPCOES.map((area) => (
                    <button key={area} type="button" onClick={() => toggleArea(area)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        formData.areas_atuacao.includes(area) ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}>
                      {formData.areas_atuacao.includes(area) && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                      {area}
                    </button>
                  ))}
                </div>
              </div>

              {/* Segmentos */}
              <div className="space-y-2">
                <Label>Suas especialidades</Label>
                <div className="flex flex-wrap gap-2">
                  {SEGMENTOS_OPCOES.map((seg) => (
                    <button key={seg} type="button" onClick={() => toggleSegmento(seg)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        formData.segmentos.includes(seg) ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}>
                      {formData.segmentos.includes(seg) && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                      {seg}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      // ===== SCREEN 3: Redes sociais =====
      case 3:
        return (
          <div className="space-y-4 sm:space-y-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Share2 className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Conecte suas redes sociais</h2>
                <p className="text-xs text-muted-foreground">Etapa 3 de 3</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Aparecem no seu perfil público. Se não tiver, pode pular.</p>

            <div className="space-y-4">
              {/* Instagram */}
              <SocialInput icon={<Instagram className="w-4 h-4 text-muted-foreground" />} value={formData.redes.instagram}
                onChange={(v) => setFormData({ ...formData, redes: { ...formData.redes, instagram: v } })}
                placeholder="@seuperfil" platform="instagram" validate={validateSocialLink}
                helpUrl="https://www.instagram.com/" helpText="Onde encontro meu @? Abra seu perfil e copie o nome de usuário" />

              {/* TikTok */}
              <SocialInput icon={<TikTokIcon className="w-4 h-4 text-muted-foreground" />} value={formData.redes.tiktok}
                onChange={(v) => setFormData({ ...formData, redes: { ...formData.redes, tiktok: v } })}
                placeholder="@seuperfil" platform="tiktok" validate={validateSocialLink}
                helpUrl="https://www.tiktok.com/" helpText="Onde encontro meu @? Abra seu perfil e copie o nome" />

              {/* LinkedIn */}
              <SocialInput icon={<Linkedin className="w-4 h-4 text-muted-foreground" />} value={formData.redes.linkedin}
                onChange={(v) => setFormData({ ...formData, redes: { ...formData.redes, linkedin: v } })}
                placeholder="linkedin.com/in/seunome" platform="linkedin" validate={validateSocialLink}
                helpUrl="https://www.linkedin.com/" helpText="Onde encontro? Abra seu perfil e copie a URL" />

              {/* Facebook */}
              <SocialInput icon={<Facebook className="w-4 h-4 text-muted-foreground" />} value={formData.redes.facebook}
                onChange={(v) => setFormData({ ...formData, redes: { ...formData.redes, facebook: v } })}
                placeholder="facebook.com/seunome" platform="facebook" validate={validateSocialLink}
                helpUrl="https://www.facebook.com/" helpText="Onde encontro? Abra seu perfil e copie a URL" />

              {/* YouTube */}
              <SocialInput icon={<Youtube className="w-4 h-4 text-muted-foreground" />} value={formData.redes.youtube}
                onChange={(v) => setFormData({ ...formData, redes: { ...formData.redes, youtube: v } })}
                placeholder="@seucanal" platform="youtube" validate={validateSocialLink}
                helpUrl="https://www.youtube.com/" helpText="Onde encontro? Abra seu canal e copie o @" />
            </div>
          </div>
        );

      // ===== SCREEN 4: Pronto! =====
      case 4: {
        const slugToUse = createdSlug || formData.slug;
        const baseUrl = import.meta.env.VITE_SHARE_BASE_URL || 'https://api.imobizap.app/functions/v1';
        const shareUrl = `${baseUrl}/share-profile/${slugToUse}`;

        return (
          <div className="space-y-6 py-2">
            <div className="text-center">
              <div className="text-5xl mb-3">🎉</div>
              <h2 className="text-2xl font-bold text-foreground">Seu perfil tá pronto!</h2>
              <p className="text-sm text-muted-foreground mt-1">Dá uma olhada em como ficou e comece a usar.</p>
            </div>

            {/* Section 1: See profile */}
            <Card className="border-primary/20">
              <CardContent className="pt-5 space-y-3">
                <p className="text-xs text-muted-foreground">Seu site profissional:</p>
                <p className="font-semibold text-primary text-lg break-all">imobizap.app/{slugToUse}</p>
                <Button className="w-full" size="lg" onClick={() => window.open(shareUrl, '_blank')}>
                  Abrir meu site <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
                <Button variant="outline" className="w-full" onClick={() => {
                  const message = encodeURIComponent(`Dá uma olhada no meu novo site profissional de imóveis: ${shareUrl}`);
                  window.open(`https://api.whatsapp.com/send?text=${message}`, '_blank');
                }}>
                  Compartilhar no WhatsApp
                </Button>
              </CardContent>
            </Card>

            {/* Section 2: Reviews */}
            <Card>
              <CardContent className="pt-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500" />
                  <h3 className="font-semibold text-foreground">Peça avaliações para seus clientes e colegas</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Avaliações no seu perfil aumentam a confiança de quem visita. Gere um link e mande pra pelo menos 5 pessoas.
                </p>
                {!generatedReviewLink ? (
                  <Button variant="outline" className="w-full" onClick={generateReviewLink} disabled={generatingReview}>
                    {generatingReview ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Gerando...</> : "Gerar link de avaliação"}
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <div className="bg-muted rounded-lg p-3 text-sm break-all">{generatedReviewLink}</div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => { navigator.clipboard.writeText(generatedReviewLink); toast.success("Link copiado!"); }}>
                        📋 Copiar link
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => {
                        const msg = encodeURIComponent(`Oi! Trabalhamos juntos e eu adoraria ouvir sua opinião sobre meu trabalho. Pode deixar um depoimento rápido aqui? ${generatedReviewLink} Obrigado! 🙏`);
                        window.open(`https://api.whatsapp.com/send?text=${msg}`, '_blank');
                      }}>
                        📱 Enviar no WhatsApp
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Section 3: Actions */}
            <div className="border-t pt-4 space-y-3">
              <div>
                <p className="text-sm font-medium text-foreground">Cadastre seus imóveis</p>
                <p className="text-xs text-muted-foreground">Seu site fica completo com imóveis. Adicione fotos, mapa e descrição com IA.</p>
              </div>
              <Button size="lg" className="w-full" onClick={() => { 
                localStorage.setItem('show_profile_tour', 'true');
                onComplete(); 
                navigate(`/${createdSlug || formData.slug}`); 
              }}>
                <Eye className="mr-2 w-4 h-4" /> Ver meu site como cliente vê <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
              <Button variant="outline" className="w-full" onClick={() => { onComplete(); navigate('/app/imoveis'); }}>
                <Home className="mr-2 w-4 h-4" /> Adicionar meu primeiro imóvel
              </Button>
              <div className="border-t pt-3">
                <Button variant="ghost" className="w-full" onClick={() => { onComplete(); navigate('/app'); }}>
                  Ir para meu painel
                </Button>
              </div>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen min-h-screen-ios bg-background flex items-center justify-center p-4 py-6 sm:py-8 overflow-y-auto safe-bottom">
        <Card className="w-full max-w-lg my-auto mb-[max(1rem,env(safe-area-inset-bottom))]">
          {/* Progress bar — not shown on screen 4 */}
          {currentStep >= 1 && currentStep <= 3 && (
            <div className="px-4 sm:px-6 pt-4 sm:pt-6">
              <div className="flex items-center justify-between mb-2 gap-2">
                <span className="text-xs sm:text-sm font-medium text-foreground">{getProgress()}% completo</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">Etapa {currentStep} de 3</span>
              </div>
              <Progress value={getProgress()} className="h-2" />
            </div>
          )}

          <CardContent className="p-4 sm:p-6">
            <div className="space-y-4 sm:space-y-6">{renderStep()}</div>

            {/* Navigation buttons — screens 1-3 */}
            {currentStep >= 1 && currentStep <= 3 && (
              <div className="flex flex-col gap-3 mt-6 sm:mt-8 pt-4 sm:pt-6 border-t">
                {/* Screen 3 has two options */}
                {currentStep === 3 ? (
                  <>
                    <Button onClick={handleNext} disabled={loading} className="w-full" size="lg">
                      {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...</> : <>Salvar e continuar <ArrowRight className="ml-2 w-4 h-4" /></>}
                    </Button>
                    <Button variant="ghost" onClick={() => { setCurrentStep(4); }} disabled={loading} className="w-full text-muted-foreground">
                      Pular por enquanto
                    </Button>
                  </>
                ) : (
                  <>
                    <Button onClick={handleNext} disabled={loading || !canProceed()} className="w-full" size="lg">
                      {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...</> : <>Continuar <ArrowRight className="ml-2 w-4 h-4" /></>}
                    </Button>
                    {currentStep === 1 && !canProceed() && getStep1ValidationMessage() && (
                      <p className="text-sm text-destructive text-center">{getStep1ValidationMessage()}</p>
                    )}
                  </>
                )}

                {currentStep > 1 && (
                  <Button variant="outline" onClick={() => setCurrentStep(prev => prev - 1)} disabled={loading} size="sm" className="w-fit">
                    <ArrowLeft className="mr-1 w-4 h-4" /> Voltar
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bio Versions Dialog */}
        <Dialog open={showBioVersions} onOpenChange={setShowBioVersions}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-primary" /> Escolha sua versão preferida
              </DialogTitle>
              <DialogDescription>
                A IA gerou {bioVersions?.storytelling ? 'três' : 'duas'} versões da sua bio. Escolha a que mais combina com você.
              </DialogDescription>
            </DialogHeader>
            {bioVersions && (
              <div className="space-y-4">
                <Tabs defaultValue="profissional">
                  <TabsList className="w-full">
                    <TabsTrigger value="profissional" className="flex-1 text-xs">💼 Profissional</TabsTrigger>
                    <TabsTrigger value="humana" className="flex-1 text-xs">🤝 Humana</TabsTrigger>
                    {bioVersions.storytelling && <TabsTrigger value="storytelling" className="flex-1 text-xs">✨ Storytelling</TabsTrigger>}
                  </TabsList>
                  <TabsContent value="profissional" className="space-y-3 mt-3">
                    <p className="text-xs text-muted-foreground">Tom confiante e formal, destaca autoridade</p>
                    <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed">{bioVersions.profissional}</div>
                    <Button onClick={() => useBioVersion('profissional')} className="w-full">Usar esta versão</Button>
                  </TabsContent>
                  <TabsContent value="humana" className="space-y-3 mt-3">
                    <p className="text-xs text-muted-foreground">Tom empático e natural, mostra acolhimento</p>
                    <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed">{bioVersions.humana}</div>
                    <Button onClick={() => useBioVersion('humana')} className="w-full">Usar esta versão</Button>
                  </TabsContent>
                  {bioVersions.storytelling && (
                    <TabsContent value="storytelling" className="space-y-3 mt-3">
                      <p className="text-xs text-muted-foreground">Narrativa envolvente, conta sua história</p>
                      <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed">{bioVersions.storytelling}</div>
                      <Button onClick={() => useBioVersion('storytelling')} className="w-full">Usar esta versão</Button>
                    </TabsContent>
                  )}
                </Tabs>
                <Button variant="ghost" className="w-full" onClick={() => useBioVersion('original')}>Manter minha versão original</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
};

// ===== Social Input Helper Component =====
function SocialInput({ icon, value, onChange, placeholder, platform, validate, helpUrl, helpText }: {
  icon: React.ReactNode; value: string; onChange: (v: string) => void;
  placeholder: string; platform: string;
  validate: (url: string, platform: string) => { valid: boolean; message: string } | null;
  helpUrl: string; helpText: string;
}) {
  const validation = validate(value, platform);
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span className="flex-shrink-0">{icon}</span>
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="flex-1" />
        {validation && (validation.valid ? <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" /> : <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />)}
      </div>
      <a href={helpUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1 ml-6">
        <HelpCircle className="w-3 h-3" /> {helpText}
      </a>
    </div>
  );
}

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { 
  Loader2, Upload, X, CheckCircle2, XCircle, 
  ArrowRight, ArrowLeft, Copy, Sparkles,
  User, Award, Camera, Home, Circle,
  Instagram, Linkedin, Facebook, Youtube, Wand2, ExternalLink, HelpCircle
} from "lucide-react";
import { ProfessionalPhotoGenerator } from "@/components/app/ProfessionalPhotoGenerator";

// TikTok icon component (lucide doesn't have it)
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useNavigate } from "react-router-dom";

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
const SEGMENTOS_OPCOES = ["Minha Casa Minha Vida", "Alto Padrão", "Lançamentos", "Locação", "Comerciais"];
const TIPOS_IMOVEL = ["Apartamento", "Casa", "Terreno", "Comercial", "Sala", "Galpão", "Cobertura", "Studio"];

const countryOptions = [
  { code: "+55", country: "Brasil", flag: "🇧🇷" },
  { code: "+1", country: "EUA", flag: "🇺🇸" },
  { code: "+351", country: "Portugal", flag: "🇵🇹" },
];

export const OnboardingWizard = ({ userId, userEmail, userName, onComplete }: OnboardingWizardProps) => {
  const navigate = useNavigate();
  
  // Demo mode: allows testing UI without backend calls
  // Activated when userId is empty/invalid or explicitly set
  const isDemoMode = !userId || userId === '' || userId === 'demo';
  
  // Get saved step from localStorage (for re-entry)
  const getSavedStep = (): number => {
    if (isDemoMode) return 0;
    try {
      const saved = localStorage.getItem(`onboarding_step_${userId}`);
      return saved ? parseInt(saved, 10) : 0;
    } catch {
      return 0;
    }
  };
  
  const [currentStep, setCurrentStep] = useState(getSavedStep);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!isDemoMode); // Skip loading in demo mode
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugExists, setSlugExists] = useState(false);
  const [checkingWhatsApp, setCheckingWhatsApp] = useState(false);
  const [whatsAppExists, setWhatsAppExists] = useState(false);
  const [skippedProperty, setSkippedProperty] = useState(false);
  const [hasProperty, setHasProperty] = useState(false);
  const [createdSlug, setCreatedSlug] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [shouldSkipOnboarding, setShouldSkipOnboarding] = useState(false);

  // AI Bio states
  const [refiningBio, setRefiningBio] = useState(false);
  const [bioVersions, setBioVersions] = useState<{ profissional: string; humana: string; storytelling?: string | null } | null>(null);
  const [showBioVersions, setShowBioVersions] = useState(false);

  // Get saved form data from localStorage (for re-entry)
  const getSavedFormData = () => {
    try {
      const saved = localStorage.getItem(`onboarding_data_${userId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          full_name: parsed.full_name || userName || "",
        };
      }
    } catch {
      // Ignore parse errors
    }
    return null;
  };

  // Form data
  const [formData, setFormData] = useState(() => {
    const saved = getSavedFormData();
    return saved || {
      // Step 1 - Basic data
      full_name: userName || "",
      slug: "",
      country_code: "+55",
      whatsapp_number: "",
      cidade: "",
      estado: "",
      gender: null as "M" | "F" | null,
      
      // Step 2 - Professional identity
      creci: "",
      areas_atuacao: [] as string[],
      segmentos: [] as string[],
      
      // Step 3 - Photo, bio and social
      bio_text: "",
      redes: {
        instagram: "",
        linkedin: "",
        facebook: "",
        tiktok: "",
        youtube: "",
      },
      
      // Step 4 - First property
      imovel_titulo: "",
      imovel_tipo: "",
      imovel_cidade: "",
      imovel_bairro: "",
      imovel_preco: "",
      imovel_quartos: "",
      imovel_vagas: "",
    };
  });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");

  // Save current step and form data to localStorage
  useEffect(() => {
    if (currentStep > 0 && currentStep < 5) {
      try {
        localStorage.setItem(`onboarding_step_${userId}`, currentStep.toString());
        localStorage.setItem(`onboarding_data_${userId}`, JSON.stringify(formData));
      } catch {
        // Ignore storage errors
      }
    }
    // Clear storage when completed
    if (currentStep === 5) {
      try {
        localStorage.removeItem(`onboarding_step_${userId}`);
        localStorage.removeItem(`onboarding_data_${userId}`);
      } catch {
        // Ignore
      }
    }
  }, [currentStep, formData, userId]);

  // Check if user already has complete profile on mount
  useEffect(() => {
    // Skip check in demo mode
    if (isDemoMode) {
      setInitialLoading(false);
      return;
    }

    const checkExistingProfile = async () => {
      try {
        // Check profile data
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('full_name, whatsapp_number, cidade')
          .eq('id', userId)
          .maybeSingle();

        if (profileError) throw profileError;

        // Check if user has at least one active property
        const { data: properties, error: propError } = await supabase
          .from('imoveis')
          .select('id')
          .eq('corretor_id', userId)
          .eq('ativo', true)
          .limit(1);

        if (propError) throw propError;

        const hasCompleteProfile = profile?.full_name && 
                                   profile?.whatsapp_number && 
                                   profile?.cidade;
        const hasActiveProperty = properties && properties.length > 0;

        // If user has complete profile AND at least one property, skip onboarding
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
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\-_.]/g, "")
      .replace(/-+/g, "-")
      .trim();
  };

  // Auto-generate slug from name
  useEffect(() => {
    if (formData.full_name && !formData.slug) {
      const generatedSlug = normalizeSlug(formData.full_name);
      setFormData(prev => ({ ...prev, slug: generatedSlug }));
    }
  }, [formData.full_name]);

  // Check slug availability with debounce (skip in demo mode)
  useEffect(() => {
    // In demo mode, always show as available
    if (isDemoMode) {
      setSlugExists(false);
      setCheckingSlug(false);
      return;
    }

    const checkSlug = async () => {
      if (formData.slug.length < 3) {
        setSlugExists(false);
        return;
      }

      setCheckingSlug(true);
      try {
        const { data, error } = await supabase
          .from('links')
          .select('slug')
          .eq('slug', formData.slug)
          .maybeSingle();
        
        if (error) {
          console.error("Erro ao verificar slug:", error);
          setSlugExists(false);
        } else {
          setSlugExists(!!data);
        }
      } catch (error) {
        console.error("Erro ao verificar slug:", error);
        setSlugExists(false);
      } finally {
        setCheckingSlug(false);
      }
    };

    const timeoutId = setTimeout(checkSlug, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.slug, isDemoMode]);

  // Check WhatsApp availability with debounce (skip in demo mode)
  useEffect(() => {
    // In demo mode, always show as available
    if (isDemoMode) {
      setWhatsAppExists(false);
      setCheckingWhatsApp(false);
      return;
    }

    const checkWhatsApp = async () => {
      const cleanNumber = formData.whatsapp_number.replace(/\D/g, '');
      if (cleanNumber.length < 10) {
        setWhatsAppExists(false);
        return;
      }

      const fullNumber = `${formData.country_code}${cleanNumber}`;
      
      setCheckingWhatsApp(true);
      try {
        // Check in links table
        const { data: linkData, error: linkError } = await supabase
          .from('links')
          .select('whatsapp_number')
          .eq('whatsapp_number', fullNumber)
          .maybeSingle();
        
        if (linkError) {
          console.error("Erro ao verificar WhatsApp:", linkError);
          setWhatsAppExists(false);
          setCheckingWhatsApp(false);
          return;
        }

        if (linkData) {
          setWhatsAppExists(true);
          setCheckingWhatsApp(false);
          return;
        }

        // Also check in profiles table
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('whatsapp_number')
          .eq('whatsapp_number', fullNumber)
          .maybeSingle();
        
        if (profileError) {
          console.error("Erro ao verificar WhatsApp em profiles:", profileError);
          setWhatsAppExists(false);
        } else {
          setWhatsAppExists(!!profileData);
        }
      } catch (error) {
        console.error("Erro ao verificar WhatsApp:", error);
        setWhatsAppExists(false);
      } finally {
        setCheckingWhatsApp(false);
      }
    };

    const timeoutId = setTimeout(checkWhatsApp, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.whatsapp_number, formData.country_code, isDemoMode]);

  // Convert HEIC to JPEG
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
      console.warn('HEIC conversion failed', e);
      return file;
    }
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
            if (!ctx) {
              reject(new Error('Canvas context not available'));
              return;
            }
            canvas.width = 500;
            canvas.height = 500;
            const size = Math.min(img.width, img.height);
            const x = (img.width - size) / 2;
            const y = (img.height - size) / 2;
            ctx.drawImage(img, x, y, size, size, 0, 0, 500, 500);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            const byteString = atob(dataUrl.split(',')[1]);
            const ab = new ArrayBuffer(byteString.length);
            const ia = new Uint8Array(ab);
            for (let i = 0; i < byteString.length; i++) {
              ia[i] = byteString.charCodeAt(i);
            }
            resolve(new Blob([ab], { type: 'image/jpeg' }));
          } catch (error) {
            reject(error);
          }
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

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Foto muito grande! Máximo 10MB");
      return;
    }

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

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview("");
  };

  // AI Bio refinement
  const handleRefineBio = async () => {
    if (!formData.bio_text.trim()) {
      toast.error("Escreva uma bio primeiro para melhorar");
      return;
    }

    setRefiningBio(true);
    try {
      const { data, error } = await supabase.functions.invoke('refine-bio', {
        body: { 
          bioText: formData.bio_text,
          cidade: formData.cidade 
        }
      });

      if (error) throw error;

      if (data?.profissional && data?.humana) {
        setBioVersions({
          profissional: data.profissional,
          humana: data.humana,
          storytelling: data.storytelling || null
        });
        setShowBioVersions(true);
        toast.success(data.storytelling ? "✨ Três versões geradas com IA!" : "✨ Duas versões geradas com IA!");
      }
    } catch (error: any) {
      console.error("Erro ao refinar bio:", error);
      toast.error(error.message || "Erro ao refinar bio. Tente novamente.");
    } finally {
      setRefiningBio(false);
    }
  };

  const useBioVersion = (version: 'profissional' | 'humana' | 'storytelling' | 'original') => {
    if (version === 'original') {
      setShowBioVersions(false);
      setBioVersions(null);
      return;
    }
    if (bioVersions && bioVersions[version]) {
      setFormData(prev => ({ ...prev, bio_text: bioVersions[version] as string }));
      setShowBioVersions(false);
      setBioVersions(null);
      toast.success(`Versão ${version} aplicada!`);
    }
  };

  // Calculate progress percentage
  const getProgress = () => {
    switch (currentStep) {
      case 0: return 0;
      case 1: return 25;
      case 2: return 50;
      case 3: return 75;
      case 4: return 90;
      case 5: return 100;
      default: return 0;
    }
  };

  // Step validation
  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return true;
      case 1:
        const cleanNumber = formData.whatsapp_number.replace(/\D/g, '');
        return formData.full_name.length >= 3 && 
               cleanNumber.length >= 10 && 
               formData.cidade.length >= 2 &&
               formData.slug.length >= 3 &&
               !slugExists &&
               !whatsAppExists &&
               !checkingSlug &&
               !checkingWhatsApp;
      case 2:
        return true; // Optional fields
      case 3:
        return true; // Optional fields
      case 4:
        return formData.imovel_titulo.length >= 3 && 
               formData.imovel_tipo.length > 0 &&
               formData.imovel_preco.length > 0;
      default:
        return true;
    }
  };

  // Retry wrapper for API calls
  const withRetry = async <T,>(
    fn: () => Promise<T>, 
    maxRetries: number = 3, 
    delay: number = 1000
  ): Promise<T> => {
    let lastError: any;
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        console.warn(`Tentativa ${i + 1} falhou:`, error);
        if (i < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        }
      }
    }
    throw lastError;
  };

  // Handle step 1 save (basic data + create link)
  const handleSaveStep1 = async (): Promise<boolean> => {
    const fullNumber = `${formData.country_code}${formData.whatsapp_number.replace(/\D/g, '')}`;
    const normalizedSlug = normalizeSlug(formData.slug);
    const cidadeCompleta = formData.estado ? `${formData.cidade} - ${formData.estado}` : formData.cidade;

    setLoading(true);
    try {
      // Use retry wrapper for edge function call
      const result = await withRetry(async () => {
        const { data: linkData, error: linkError } = await supabase.functions.invoke("create-link-v2", {
          body: {
            slug: normalizedSlug,
            whatsapp_number: fullNumber,
            message: "Olá! Estou interessado em saber mais sobre seus imóveis.",
            type: "primary",
            full_name: formData.full_name,
            profissao: "Corretor de Imóveis",
            gender: formData.gender
          },
        });

        if (linkError) {
          throw linkError;
        }

        // Check for API-level errors
        if (linkData?.error) {
          if (linkData.error === "slug_exists") {
            throw new Error("Este link já está em uso. Tente outro.");
          }
          if (linkData.error === "whatsapp_exists") {
            throw new Error("Este WhatsApp já está cadastrado.");
          }
          throw new Error(linkData.error);
        }

        return linkData;
      }, 3, 1500);

      // Update profile with cidade using retry
      await withRetry(async () => {
        const { error } = await supabase
          .from('profiles')
          .update({ 
            cidade: cidadeCompleta,
            whatsapp_number: fullNumber
          })
          .eq('id', userId);
        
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
      if (errorMsg.includes("link já está em uso")) {
        setSlugExists(true);
        toast.error("Este link já está em uso. Escolha outro.");
      } else if (errorMsg.includes("WhatsApp já está cadastrado")) {
        setWhatsAppExists(true);
        toast.error("Este WhatsApp já está cadastrado.");
      } else {
        toast.error(`Erro ao salvar. ${retryCount >= 2 ? 'Verifique sua conexão.' : 'Tente novamente.'}`);
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Handle step 2 save (professional identity)
  const handleSaveStep2 = async (): Promise<boolean> => {
    setLoading(true);
    try {
      await withRetry(async () => {
        const { error } = await supabase
          .from('profiles')
          .update({
            creci: formData.creci || null,
            areas_atuacao: formData.areas_atuacao.length > 0 ? formData.areas_atuacao : null,
            segmentos: formData.segmentos.length > 0 ? formData.segmentos : null
          })
          .eq('id', userId);
        
        if (error) throw error;
      }, 2, 1000);

      toast.success("Identidade profissional salva!");
      return true;
    } catch (error) {
      console.error("Erro ao salvar:", error);
      toast.error("Erro ao salvar. Tente novamente.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Normalize social links
  const normalizeSocialLinks = (redes: typeof formData.redes) => {
    const normalize = (url: string, platform: string) => {
      if (!url || url.trim() === '') return "";
      url = url.trim();
      
      // If it's just a username (no / or .)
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
      
      // Add https if missing
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        return `https://${url}`;
      }
      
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

  // Validate social link format - returns null if empty (no validation needed)
  const validateSocialLink = (url: string, platform: string): { valid: boolean; message: string } | null => {
    // If empty, return null (not validated, no icon shown)
    if (!url || url.trim() === '') return null;
    
    const trimmed = url.trim().toLowerCase();
    
    // Check if it's a valid username or URL format
    const patterns: Record<string, RegExp[]> = {
      instagram: [
        /^@?[a-z0-9._]+$/i, // username
        /instagram\.com\/[a-z0-9._]+/i, // URL
      ],
      linkedin: [
        /^[a-z0-9-]+$/i, // username
        /linkedin\.com\/(in|company)\/[a-z0-9-]+/i, // URL
      ],
      facebook: [
        /^[a-z0-9.]+$/i, // username
        /facebook\.com\/[a-z0-9.]+/i, // URL
      ],
      tiktok: [
        /^@?[a-z0-9._]+$/i, // username
        /tiktok\.com\/@?[a-z0-9._]+/i, // URL
      ],
      youtube: [
        /^@?[a-z0-9._-]+$/i, // username/handle
        /youtube\.com\/(@|channel\/|c\/)?[a-z0-9._-]+/i, // URL
        /youtu\.be\/[a-z0-9._-]+/i, // short URL
      ],
    };

    const platformPatterns = patterns[platform] || [];
    const isValid = platformPatterns.some(pattern => pattern.test(trimmed));
    
    if (isValid) {
      return { valid: true, message: 'Link válido!' };
    }
    
    return { valid: false, message: 'Formato inválido. Verifique o link.' };
  };

  // Handle step 3 save (photo, bio and social)
  const handleSaveStep3 = async (): Promise<boolean> => {
    setLoading(true);
    try {
      let photoUrl = "";

      // If photoFile is null but photoPreview is a URL (AI-generated), use it directly
      if (!photoFile && photoPreview && photoPreview.startsWith("http")) {
        photoUrl = photoPreview;
      }

      // Upload photo if provided
      if (photoFile) {
        toast.loading("Enviando foto...", { id: "photo-upload" });
        
        const timestamp = Date.now();
        const filePath = `${userId}/avatar-${timestamp}.jpg`;

        await withRetry(async () => {
          const { error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(filePath, photoFile, {
              contentType: 'image/jpeg',
              upsert: true
            });

          if (uploadError) throw uploadError;
        }, 2, 1500);

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);
        
        photoUrl = publicUrl;
        toast.success("Foto enviada!", { id: "photo-upload" });
      }

      const normalizedRedes = normalizeSocialLinks(formData.redes);

      const updateData: any = {
        bio_text: formData.bio_text || null,
        redes: normalizedRedes
      };

      if (photoUrl) {
        updateData.profile_photo = photoUrl;
        updateData.avatar_url = photoUrl;
      }

      await withRetry(async () => {
        const { error } = await supabase
          .from('profiles')
          .update(updateData)
          .eq('id', userId);
        
        if (error) throw error;
      }, 2, 1000);

      toast.success("Perfil salvo!");
      return true;
    } catch (error) {
      console.error("Erro ao salvar:", error);
      toast.error("Erro ao salvar. Tente novamente.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Handle step 4 save (first property)
  const handleSaveStep4 = async (): Promise<boolean> => {
    setLoading(true);
    try {
      const preco = parseFloat(formData.imovel_preco.replace(/\D/g, '')) || 0;
      
      await withRetry(async () => {
        const { error } = await supabase
          .from('imoveis')
          .insert({
            corretor_id: userId,
            titulo: formData.imovel_titulo,
            tipo: formData.imovel_tipo,
            cidade: formData.imovel_cidade || null,
            bairro: formData.imovel_bairro || null,
            preco: preco,
            quartos: formData.imovel_quartos ? parseInt(formData.imovel_quartos) : null,
            vagas: formData.imovel_vagas ? parseInt(formData.imovel_vagas) : null,
            ativo: true
          });

        if (error) throw error;
      }, 2, 1000);

      setHasProperty(true);
      toast.success("Imóvel cadastrado com sucesso!");
      return true;
    } catch (error: any) {
      console.error("Erro ao cadastrar imóvel:", error);
      toast.error("Erro ao cadastrar imóvel. Tente novamente.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Handle next step
  const handleNext = async () => {
    if (!canProceed()) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    // In demo mode, skip all backend calls and just advance
    if (isDemoMode) {
      toast.success("🎭 Modo Demo: Avançando sem salvar", { duration: 2000 });
      setCreatedSlug(formData.slug || 'demo-slug');
      setCurrentStep(prev => prev + 1);
      return;
    }

    let success = true;

    switch (currentStep) {
      case 1:
        success = await handleSaveStep1();
        break;
      case 2:
        success = await handleSaveStep2();
        break;
      case 3:
        success = await handleSaveStep3();
        break;
      case 4:
        success = await handleSaveStep4();
        break;
    }

    if (success) {
      setCurrentStep(prev => prev + 1);
    }
  };

  // Handle skip property step
  const handleSkipProperty = () => {
    setSkippedProperty(true);
    setCurrentStep(5); // Go to summary
  };

  // Copy link to clipboard
  const handleCopyLink = () => {
    const slugToUse = createdSlug || formData.slug;
    const url = `https://imobizap.app/${slugToUse}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado! Envie para seus clientes no WhatsApp agora mesmo.");
  };

  // Toggle checkbox arrays
  const toggleArea = (area: string) => {
    setFormData(prev => ({
      ...prev,
      areas_atuacao: prev.areas_atuacao.includes(area)
        ? prev.areas_atuacao.filter(a => a !== area)
        : [...prev.areas_atuacao, area]
    }));
  };

  const toggleSegmento = (segmento: string) => {
    setFormData(prev => ({
      ...prev,
      segmentos: prev.segmentos.includes(segmento)
        ? prev.segmentos.filter(s => s !== segmento)
        : [...prev.segmentos, segmento]
    }));
  };

  // Format price input
  const formatPrice = (value: string) => {
    const numericValue = value.replace(/\D/g, '');
    if (!numericValue) return '';
    const number = parseInt(numericValue);
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0
    }).format(number);
  };

  const slugAvailable = !slugExists && formData.slug.length >= 3;
  const whatsAppAvailable = !whatsAppExists && formData.whatsapp_number.replace(/\D/g, '').length >= 10;

  // Checklist helpers for step 5
  const hasBasicData = !!formData.full_name && !!formData.cidade && !!formData.whatsapp_number;
  const hasProfessionalIdentity = !!formData.creci || (formData.areas_atuacao?.length > 0) || (formData.segmentos?.length > 0);
  const hasBioOrPhoto = !!formData.bio_text || !!photoPreview;
  const hasAnyProperty = hasProperty && !skippedProperty;

  // Show loading while checking if should skip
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

  // Don't render if should skip
  if (shouldSkipOnboarding) {
    return null;
  }

  // Render steps
  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="text-center space-y-4 sm:space-y-6 py-4 sm:py-8">
            {/* Demo mode banner */}
            {isDemoMode && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 mb-4">
                <p className="text-amber-600 dark:text-amber-400 text-sm font-medium">
                  🎭 Modo Demo — Navegue pelos passos sem salvar dados
                </p>
              </div>
            )}
            <div className="text-5xl sm:text-6xl mb-2 sm:mb-4">👋</div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground px-2">
              Bem-vindo ao ImobiZap
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-md mx-auto px-2 leading-relaxed">
              Em menos de 2 minutos, vamos deixar seu perfil pronto para receber leads pelo WhatsApp.
            </p>
            
            <div className="space-y-2 sm:space-y-3 text-left max-w-sm mx-auto pt-2 sm:pt-4 px-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <span className="text-foreground text-sm sm:text-base">Seu link profissional pronto para compartilhar</span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <span className="text-foreground text-sm sm:text-base">Imóveis organizados em um só lugar</span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <span className="text-foreground text-sm sm:text-base">Clientes falando direto com você pelo WhatsApp</span>
              </div>
            </div>

            <Button 
              size="lg" 
              className="mt-4 sm:mt-8 w-full sm:w-auto"
              onClick={() => setCurrentStep(1)}
            >
              Começar agora
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        );

      case 1:
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center gap-3 mb-2 sm:mb-4">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-semibold truncate">Seus dados básicos</h2>
                <p className="text-xs sm:text-sm text-muted-foreground">Etapa 1 de 4</p>
              </div>
            </div>

            {/* Educational tip */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 sm:p-4">
              <h4 className="font-medium text-foreground flex items-center gap-2 mb-2 text-sm sm:text-base">
                <Sparkles className="w-4 h-4 text-primary flex-shrink-0" />
                Por que isso importa?
              </h4>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Esses são os dados que vão aparecer no seu cartão de visitas digital.
                É com esse número que os leads vão falar com você pelo WhatsApp.
              </p>
            </div>

            <div className="space-y-4">
              {/* Nome */}
              <div className="space-y-2">
                <Label htmlFor="full_name">Nome Completo *</Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="João da Silva"
                />
              </div>

              {/* Link personalizado */}
              <div className="space-y-2">
                <Label htmlFor="slug">Seu Link Personalizado *</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground whitespace-nowrap">imobizap.app/</span>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: normalizeSlug(e.target.value) })}
                    placeholder="joao-silva"
                    className="flex-1"
                  />
                  {checkingSlug && <Loader2 className="h-4 w-4 animate-spin" />}
                  {!checkingSlug && formData.slug.length >= 3 && (
                    slugAvailable ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )
                  )}
                </div>
                {formData.slug.length >= 3 && (
                  <p className={`text-sm ${slugAvailable ? 'text-green-600' : 'text-red-600'}`}>
                    {slugAvailable ? '✓ Link disponível!' : '✗ Link já está em uso'}
                  </p>
                )}
              </div>

              {/* WhatsApp */}
              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp *</Label>
                <div className="flex gap-2">
                  <Select
                    value={formData.country_code}
                    onValueChange={(value) => setFormData({ ...formData, country_code: value })}
                  >
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {countryOptions.map((option) => (
                        <SelectItem key={option.code} value={option.code}>
                          <span className="flex items-center gap-2">
                            <span>{option.flag}</span>
                            <span>{option.code}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    id="whatsapp"
                    type="tel"
                    inputMode="tel"
                    value={formData.whatsapp_number}
                    onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                    placeholder="Só o número, sem DDI (ex: 11999999999)"
                    className="flex-1"
                  />
                  {checkingWhatsApp && <Loader2 className="h-4 w-4 animate-spin self-center" />}
                  {!checkingWhatsApp && formData.whatsapp_number.replace(/\D/g, '').length >= 10 && (
                    whatsAppAvailable ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500 self-center" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500 self-center" />
                    )
                  )}
                </div>
                {formData.whatsapp_number.replace(/\D/g, '').length >= 10 && (
                  <p className={`text-sm ${whatsAppAvailable ? 'text-green-600' : 'text-red-600'}`}>
                    {whatsAppAvailable ? '✓ WhatsApp disponível' : '✗ Este WhatsApp já está cadastrado'}
                  </p>
                )}
              </div>

              {/* Cidade e Estado */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cidade">Cidade *</Label>
                  <Input
                    id="cidade"
                    value={formData.cidade}
                    onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                    placeholder="São Paulo"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="estado">Estado</Label>
                  <Select
                    value={formData.estado}
                    onValueChange={(value) => setFormData({ ...formData, estado: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS_BRASILEIROS.map((estado) => (
                        <SelectItem key={estado.value} value={estado.value}>
                          {estado.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Gênero */}
              <div className="space-y-2">
                <Label className="text-sm">Gênero (para ajustar textos)</Label>
                <div className="flex gap-4">
                  {[
                    { value: "M", label: "Masculino" },
                    { value: "F", label: "Feminino" },
                    { value: null, label: "Não informar" }
                  ].map((option) => (
                    <div key={option.label} className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id={`gender-${option.value}`}
                        name="gender"
                        checked={formData.gender === option.value}
                        onChange={() => setFormData({ ...formData, gender: option.value as any })}
                        className="w-4 h-4 text-primary"
                      />
                      <label htmlFor={`gender-${option.value}`} className="text-sm cursor-pointer">
                        {option.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Award className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Sua identidade profissional</h2>
                <p className="text-sm text-muted-foreground">Etapa 2 de 4</p>
              </div>
            </div>

            {/* Educational tip */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <h4 className="font-medium text-foreground flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Mostre que você é especialista
              </h4>
              <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
                <p>Aqui é onde você se diferencia de corretores genéricos.</p>
                <p>Use o CRECI, as áreas de atuação e os segmentos para mostrar:</p>
                <ul className="list-disc list-inside pl-2 space-y-1">
                  <li>onde você trabalha,</li>
                  <li>que tipo de imóvel você mais domina,</li>
                  <li>e qual perfil de cliente você mais ajuda.</li>
                </ul>
                <p className="font-medium text-foreground">Isso aumenta MUITO a confiança do cliente no seu trabalho.</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* CRECI */}
              <div className="space-y-2">
                <Label htmlFor="creci">CRECI (opcional)</Label>
                <Input
                  id="creci"
                  value={formData.creci}
                  onChange={(e) => setFormData({ ...formData, creci: e.target.value })}
                  placeholder="CRECI 12345-F"
                />
                <p className="text-xs text-muted-foreground">
                  Ter o CRECI visível transmite confiança e profissionalismo.
                </p>
              </div>

              {/* Áreas de Atuação */}
              <div className="space-y-2">
                <Label>Áreas de Atuação (opcional)</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Selecione as regiões onde você atua
                </p>
                <div className="flex flex-wrap gap-2">
                  {AREAS_OPCOES.map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleArea(area)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        formData.areas_atuacao.includes(area)
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      {formData.areas_atuacao.includes(area) && (
                        <CheckCircle2 className="w-3 h-3 inline mr-1" />
                      )}
                      {area}
                    </button>
                  ))}
                </div>
              </div>

              {/* Especialidades */}
              <div className="space-y-2">
                <Label>Especialidades (opcional)</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Que tipo de cliente você mais ajuda?
                </p>
                <div className="flex flex-wrap gap-2">
                  {SEGMENTOS_OPCOES.map((segmento) => (
                    <button
                      key={segmento}
                      type="button"
                      onClick={() => toggleSegmento(segmento)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        formData.segmentos.includes(segmento)
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      {formData.segmentos.includes(segmento) && (
                        <CheckCircle2 className="w-3 h-3 inline mr-1" />
                      )}
                      {segmento}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Camera className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Foto, Bio e Redes Sociais</h2>
                <p className="text-sm text-muted-foreground">Etapa 3 de 4</p>
              </div>
            </div>

            {/* Educational tip */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <h4 className="font-medium text-foreground flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Seu rosto e sua história vendem por você
              </h4>
              <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
                <p>Clientes querem saber com quem estão falando. Use sua foto e sua biografia para mostrar que você é humano, acessível e profissional.</p>
                <p className="font-medium text-foreground">Dica de biografia:</p>
                <ul className="list-disc list-inside pl-2 space-y-1">
                  <li>há quanto tempo você atua,</li>
                  <li>em quais regiões você atende,</li>
                  <li>que tipo de imóvel/financiamento você domina.</li>
                </ul>
                <p className="italic">Exemplo: "Corretora há 8 anos na zona sul de Fortaleza, especialista em Minha Casa Minha Vida e financiamento bancário".</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Foto */}
              <div className="space-y-2">
                <Label>Foto Profissional (opcional)</Label>
                <div className="flex items-center gap-4">
                  {photoPreview ? (
                    <div className="relative">
                      <img src={photoPreview} alt="Preview" className="h-20 w-20 rounded-full object-cover" />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                        onClick={removePhoto}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="h-20 w-20 rounded-full bg-muted flex flex-col items-center justify-center">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                      onChange={handlePhotoChange}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Adicione uma foto profissional (pode ser de celular mesmo).
                    </p>
                  </div>
                </div>
              </div>

              {/* AI Photo Generator - temporarily hidden, will be reactivated with better AI model */}
              {/* <div className="flex items-center gap-3 my-4">
                <div className="flex-1 border-t" />
                <span className="text-sm text-muted-foreground">ou</span>
                <div className="flex-1 border-t" />
              </div>
              <ProfessionalPhotoGenerator
                userId={userId}
                gender={formData.gender}
                onPhotoGenerated={(imageUrl) => {
                  setPhotoPreview(imageUrl);
                  setPhotoFile(null);
                }}
              /> */}

              {/* Biografia */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="bio_text">Biografia (opcional)</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRefineBio}
                    disabled={refiningBio || !formData.bio_text.trim()}
                    className="gap-2"
                  >
                    {refiningBio ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                    Melhorar com IA
                  </Button>
                </div>
                <Textarea
                  id="bio_text"
                  value={formData.bio_text}
                  onChange={(e) => setFormData({ ...formData, bio_text: e.target.value })}
                  placeholder="Exemplo: Corretor há 8 anos na zona sul de São Paulo, especialista em Minha Casa Minha Vida e financiamento bancário. Já ajudei mais de 100 famílias a realizarem o sonho da casa própria."
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  Escreva uma versão inicial e depois clique em "Melhorar com IA" para ter duas versões prontas.
                </p>
              </div>

              {/* Redes Sociais */}
              <div className="space-y-3 pt-2">
                <Label className="flex items-center gap-2">
                  Redes Sociais (opcional)
                  <span className="text-xs text-muted-foreground font-normal">
                    - Aparecem no seu perfil público
                  </span>
                </Label>
                
                <div className="grid gap-4">
                  {/* Instagram */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Instagram className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <Input
                        value={formData.redes.instagram}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          redes: { ...formData.redes, instagram: e.target.value } 
                        })}
                        placeholder="@seuperfil"
                        className="flex-1"
                      />
                      {(() => {
                        const validation = validateSocialLink(formData.redes.instagram, 'instagram');
                        if (!validation) return null;
                        return validation.valid ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        );
                      })()}
                    </div>
                    <a 
                      href="https://www.instagram.com/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1 ml-6"
                    >
                      <HelpCircle className="w-3 h-3" />
                      Onde encontro meu @? Abra seu perfil e copie o nome de usuário
                    </a>
                  </div>

                  {/* TikTok */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <TikTokIcon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <Input
                        value={formData.redes.tiktok}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          redes: { ...formData.redes, tiktok: e.target.value } 
                        })}
                        placeholder="@seuperfil"
                        className="flex-1"
                      />
                      {(() => {
                        const validation = validateSocialLink(formData.redes.tiktok, 'tiktok');
                        if (!validation) return null;
                        return validation.valid ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        );
                      })()}
                    </div>
                    <a 
                      href="https://www.tiktok.com/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1 ml-6"
                    >
                      <HelpCircle className="w-3 h-3" />
                      Onde encontro meu @? Abra seu perfil e copie o nome de usuário
                    </a>
                  </div>

                  {/* LinkedIn */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Linkedin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <Input
                        value={formData.redes.linkedin}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          redes: { ...formData.redes, linkedin: e.target.value } 
                        })}
                        placeholder="linkedin.com/in/seunome"
                        className="flex-1"
                      />
                      {(() => {
                        const validation = validateSocialLink(formData.redes.linkedin, 'linkedin');
                        if (!validation) return null;
                        return validation.valid ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        );
                      })()}
                    </div>
                    <a 
                      href="https://www.linkedin.com/public-profile/settings" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1 ml-6"
                    >
                      <HelpCircle className="w-3 h-3" />
                      Onde encontro meu link? Clique aqui
                    </a>
                  </div>

                  {/* Facebook */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Facebook className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <Input
                        value={formData.redes.facebook}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          redes: { ...formData.redes, facebook: e.target.value } 
                        })}
                        placeholder="facebook.com/seunome"
                        className="flex-1"
                      />
                      {(() => {
                        const validation = validateSocialLink(formData.redes.facebook, 'facebook');
                        if (!validation) return null;
                        return validation.valid ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        );
                      })()}
                    </div>
                    <a 
                      href="https://www.facebook.com/me" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1 ml-6"
                    >
                      <HelpCircle className="w-3 h-3" />
                      Onde encontro meu link? Abra seu perfil e copie a URL
                    </a>
                  </div>

                  {/* YouTube */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Youtube className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <Input
                        value={formData.redes.youtube}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          redes: { ...formData.redes, youtube: e.target.value } 
                        })}
                        placeholder="@seucanal"
                        className="flex-1"
                      />
                      {(() => {
                        const validation = validateSocialLink(formData.redes.youtube, 'youtube');
                        if (!validation) return null;
                        return validation.valid ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                        );
                      })()}
                    </div>
                    <a 
                      href="https://www.youtube.com/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1 ml-6"
                    >
                      <HelpCircle className="w-3 h-3" />
                      Onde encontro meu @? Abra seu canal e copie o nome de usuário
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Home className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Seu primeiro imóvel</h2>
                <p className="text-sm text-muted-foreground">Etapa 4 de 4</p>
              </div>
            </div>

            {/* Educational tip */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <h4 className="font-medium text-foreground flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Seu perfil só vira máquina de leads com imóveis cadastrados
              </h4>
              <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
                <p>Esse será o primeiro imóvel do seu portfólio no ImobiZap. Ele já pode aparecer no seu link profissional e te ajudar a gerar leads reais.</p>
                <p><strong>Não precisa ser seu melhor imóvel:</strong> comece com um que você realmente consiga mostrar para o cliente hoje. Você pode adicionar outros depois no painel.</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Título */}
              <div className="space-y-2">
                <Label htmlFor="imovel_titulo">Título do Imóvel *</Label>
                <Input
                  id="imovel_titulo"
                  value={formData.imovel_titulo}
                  onChange={(e) => setFormData({ ...formData, imovel_titulo: e.target.value })}
                  placeholder="Apartamento 3 quartos no Centro"
                />
              </div>

              {/* Tipo */}
              <div className="space-y-2">
                <Label htmlFor="imovel_tipo">Tipo do Imóvel *</Label>
                <Select
                  value={formData.imovel_tipo}
                  onValueChange={(value) => setFormData({ ...formData, imovel_tipo: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS_IMOVEL.map((tipo) => (
                      <SelectItem key={tipo} value={tipo}>
                        {tipo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Cidade e Bairro */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="imovel_cidade">Cidade</Label>
                  <Input
                    id="imovel_cidade"
                    value={formData.imovel_cidade}
                    onChange={(e) => setFormData({ ...formData, imovel_cidade: e.target.value })}
                    placeholder="São Paulo"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imovel_bairro">Bairro</Label>
                  <Input
                    id="imovel_bairro"
                    value={formData.imovel_bairro}
                    onChange={(e) => setFormData({ ...formData, imovel_bairro: e.target.value })}
                    placeholder="Centro"
                  />
                </div>
              </div>

              {/* Preço */}
              <div className="space-y-2">
                <Label htmlFor="imovel_preco">Preço *</Label>
                <Input
                  id="imovel_preco"
                  value={formData.imovel_preco}
                  onChange={(e) => setFormData({ ...formData, imovel_preco: formatPrice(e.target.value) })}
                  placeholder="R$ 350.000"
                />
              </div>

              {/* Quartos e Vagas */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="imovel_quartos">Quartos</Label>
                  <Select
                    value={formData.imovel_quartos}
                    onValueChange={(value) => setFormData({ ...formData, imovel_quartos: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Quartos" />
                    </SelectTrigger>
                    <SelectContent>
                      {["1", "2", "3", "4", "5+"].map((n) => (
                        <SelectItem key={n} value={n}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="imovel_vagas">Vagas</Label>
                  <Select
                    value={formData.imovel_vagas}
                    onValueChange={(value) => setFormData({ ...formData, imovel_vagas: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Vagas" />
                    </SelectTrigger>
                    <SelectContent>
                      {["0", "1", "2", "3", "4+"].map((n) => (
                        <SelectItem key={n} value={n}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Skip message */}
              <div className="pt-2 border-t">
                <p className="text-xs text-muted-foreground">
                  Se você ainda não tem um imóvel pronto para cadastrar, pode pular essa etapa agora e cadastrar depois no painel.
                </p>
              </div>
            </div>
          </div>
        );

      case 5:
        const slugToUse = createdSlug || formData.slug;
        return (
          <div className="space-y-6 py-4">
            <div className="text-center">
              <div className="text-5xl mb-4">{hasAnyProperty ? '🎉' : '⚡'}</div>
              <h2 className="text-2xl font-bold text-foreground">
                {hasAnyProperty 
                  ? 'Pronto! Seu perfil está pronto para receber clientes'
                  : 'Quase lá! Seu perfil está configurado, falta só cadastrar um imóvel'}
              </h2>
            </div>

            {/* Checklist */}
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <h3 className="font-medium mb-4 text-sm text-muted-foreground uppercase tracking-wide">
                  Checklist do seu perfil
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    {hasBasicData ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    )}
                    <span className={hasBasicData ? 'text-foreground' : 'text-muted-foreground'}>
                      Nome e WhatsApp
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {hasBasicData ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    )}
                    <span className={hasBasicData ? 'text-foreground' : 'text-muted-foreground'}>
                      Cidade / Estado
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {hasProfessionalIdentity ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    )}
                    <span className={hasProfessionalIdentity ? 'text-foreground' : 'text-muted-foreground'}>
                      CRECI, áreas de atuação e segmentos
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {hasBioOrPhoto ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    )}
                    <span className={hasBioOrPhoto ? 'text-foreground' : 'text-muted-foreground'}>
                      Foto e biografia
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {hasAnyProperty ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-amber-500 flex-shrink-0" />
                    )}
                    <span className={hasAnyProperty ? 'text-foreground' : 'text-amber-600 font-medium'}>
                      Pelo menos 1 imóvel cadastrado
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Message */}
            <div className="bg-muted/50 rounded-lg p-4">
              {hasAnyProperty ? (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Seu link profissional já está ativo.
                  Agora é só compartilhar com clientes, grupos e redes sociais – e deixar o ImobiZap organizar seus leads.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Você já tem seu link profissional e seus dados configurados.
                  Para ter mais resultados, <strong>cadastre pelo menos um imóvel</strong> no painel e deixe seu link mais atrativo para os clientes.
                </p>
              )}
            </div>

            {/* Link preview */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <p className="text-xs text-muted-foreground mb-2">Seu link profissional:</p>
              <div className="flex items-center gap-2">
                <p className="font-medium text-primary break-all flex-1">
                  imobizap.app/{slugToUse}
                </p>
                <a
                  href={`https://imobizap.app/${slugToUse}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-primary"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-3">
              <Button 
                size="lg" 
                className="w-full"
                onClick={handleCopyLink}
              >
                <Copy className="mr-2 w-5 h-5" />
                Copiar meu link profissional
              </Button>
              
              <Button 
                variant="outline" 
                size="lg" 
                className="w-full"
                onClick={() => {
                  onComplete();
                  navigate('/app');
                }}
              >
                Ir para meu painel
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>

              {!hasAnyProperty && (
                <Button 
                  variant="secondary" 
                  size="lg" 
                  className="w-full"
                  onClick={() => {
                    onComplete();
                    navigate('/app/imoveis');
                  }}
                >
                  <Home className="mr-2 w-5 h-5" />
                  Cadastrar meu primeiro imóvel agora
                </Button>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen min-h-screen-ios bg-background flex items-center justify-center p-4 py-6 sm:py-8 overflow-y-auto safe-bottom">
        <Card className="w-full max-w-lg my-auto mb-[max(1rem,env(safe-area-inset-bottom))]">
          {/* Progress bar */}
          {currentStep > 0 && currentStep < 5 && (
            <div className="px-4 sm:px-6 pt-4 sm:pt-6">
              <div className="flex items-center justify-between mb-2 gap-2">
                <span className="text-xs sm:text-sm font-medium text-foreground">
                  {getProgress()}% completo
                </span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  Etapa {currentStep} de 4
                </span>
              </div>
              <Progress value={getProgress()} className="h-2" />
            </div>
          )}

          <CardContent className="p-4 sm:p-6">
            <div className="space-y-4 sm:space-y-6">
              {renderStep()}
            </div>

            {/* Navigation buttons */}
            {currentStep > 0 && currentStep < 5 && (
              <div className="flex flex-col gap-3 mt-6 sm:mt-8 pt-4 sm:pt-6 border-t">
                {/* Main action button first on mobile for better UX */}
                <Button 
                  onClick={handleNext}
                  disabled={loading || !canProceed()}
                  className="w-full order-first sm:order-last"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      {currentStep === 4 ? 'Concluir e ver resumo' : 'Continuar'}
                      <ArrowRight className="ml-2 w-4 h-4" />
                    </>
                  )}
                </Button>

                <div className="flex flex-wrap gap-2 justify-between">
                  {currentStep > 1 && (
                    <Button 
                      variant="outline" 
                      onClick={() => setCurrentStep(prev => prev - 1)}
                      disabled={loading}
                      size="sm"
                      className="flex-shrink-0"
                    >
                      <ArrowLeft className="mr-1 w-4 h-4" />
                      Voltar
                    </Button>
                  )}
                  
                  {currentStep === 4 && (
                    <Button 
                      variant="ghost"
                      onClick={handleSkipProperty}
                      disabled={loading}
                      size="sm"
                      className="flex-shrink-0 text-muted-foreground"
                    >
                      Pular por enquanto
                    </Button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bio Versions Dialog */}
        <Dialog open={showBioVersions} onOpenChange={setShowBioVersions}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-primary" />
                Escolha sua versão preferida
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
                    {bioVersions.storytelling && (
                      <TabsTrigger value="storytelling" className="flex-1 text-xs">✨ Storytelling</TabsTrigger>
                    )}
                  </TabsList>

                  <TabsContent value="profissional" className="space-y-3 mt-3">
                    <p className="text-xs text-muted-foreground">Tom confiante e formal, destaca autoridade</p>
                    <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed">
                      {bioVersions.profissional}
                    </div>
                    <Button onClick={() => useBioVersion('profissional')} className="w-full">
                      Usar esta versão
                    </Button>
                  </TabsContent>

                  <TabsContent value="humana" className="space-y-3 mt-3">
                    <p className="text-xs text-muted-foreground">Tom empático e natural, mostra acolhimento</p>
                    <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed">
                      {bioVersions.humana}
                    </div>
                    <Button onClick={() => useBioVersion('humana')} className="w-full">
                      Usar esta versão
                    </Button>
                  </TabsContent>

                  {bioVersions.storytelling && (
                    <TabsContent value="storytelling" className="space-y-3 mt-3">
                      <p className="text-xs text-muted-foreground">Narrativa envolvente, conta sua história</p>
                      <div className="bg-muted/50 p-4 rounded-lg text-sm leading-relaxed">
                        {bioVersions.storytelling}
                      </div>
                      <Button onClick={() => useBioVersion('storytelling')} className="w-full">
                        Usar esta versão
                      </Button>
                    </TabsContent>
                  )}
                </Tabs>

                <div className="flex justify-center">
                  <Button 
                    variant="ghost" 
                    className="w-full"
                    onClick={() => useBioVersion('original')}
                  >
                    Manter minha versão original
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
};

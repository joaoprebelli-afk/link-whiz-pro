import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { normalizeSocialLinks } from "@/lib/socialUtils";
import { PremiumFeatureReminder } from "./PremiumFeatureReminder";
import { toast as sonnerToast } from "sonner";

interface BioEditorProps {
  userId: string;
  userPlan: string;
}

export const BioEditor = ({ userId, userPlan }: BioEditorProps) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    creci: "",
    cidade: "",
    bio_text: "",
    areas_atuacao: [] as string[],
    segmentos: [] as string[],
    redes: {
      instagram: "",
      linkedin: "",
      facebook: "",
      website: ""
    }
  });

  const [newArea, setNewArea] = useState("");
  const [newSegmento, setNewSegmento] = useState("");

  // BETA: All features temporarily unlocked
  const isBetaMode = true;
  const isPlanFree = !isBetaMode && (userPlan === 'free' || userPlan === 'gratuito');

  useEffect(() => {
    loadBioData();
  }, [userId]);

  const loadBioData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('creci, cidade, bio_text, areas_atuacao, segmentos, redes')
        .eq('id', userId)
        .single();

      if (error) throw error;

      if (data) {
        const redesData = data.redes as any;
        setFormData({
          creci: data.creci || "",
          cidade: data.cidade || "",
          bio_text: data.bio_text || "",
          areas_atuacao: data.areas_atuacao || [],
          segmentos: data.segmentos || [],
          redes: redesData && typeof redesData === 'object' ? {
            instagram: redesData.instagram || "",
            linkedin: redesData.linkedin || "",
            facebook: redesData.facebook || "",
            website: redesData.website || ""
          } : { instagram: "", linkedin: "", facebook: "", website: "" }
        });
      }
    } catch (error) {
      console.error('Error loading bio:', error);
      toast({
        title: "Erro ao carregar bio",
        description: "Não foi possível carregar seus dados.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (isPlanFree) {
      toast({
        title: "Recurso bloqueado",
        description: "A bio profissional está disponível no plano Corretor Autônomo.",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    try {
      // Normalizar URLs de redes sociais antes de salvar
      const normalizedRedes = normalizeSocialLinks(formData.redes);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          creci: formData.creci,
          cidade: formData.cidade,
          bio_text: formData.bio_text,
          areas_atuacao: formData.areas_atuacao,
          segmentos: formData.segmentos,
          redes: normalizedRedes
        })
        .eq('id', userId);

      if (error) throw error;

      // Atualizar formData com URLs normalizadas
      setFormData(prev => ({ ...prev, redes: normalizedRedes }));

      toast({
        title: "Bio atualizada!",
        description: "Suas informações foram salvas com sucesso."
      });

      // Toast adicional para recursos premium no Beta
      if (userPlan === 'free' || userPlan === 'gratuito') {
        setTimeout(() => {
          sonnerToast.success("Você acabou de usar um recurso do plano Corretor Autônomo — aproveite o acesso gratuito durante o Beta!", {
            duration: 4000,
            style: {
              background: 'rgba(0, 0, 0, 0.9)',
              color: 'hsl(var(--primary))',
              border: '1px solid hsl(var(--primary))'
            }
          });
        }, 500);
      }
    } catch (error) {
      console.error('Error saving bio:', error);
      toast({
        title: "Erro ao salvar",
        description: "Não foi possível salvar suas informações.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const addArea = () => {
    if (newArea.trim() && !formData.areas_atuacao.includes(newArea.trim())) {
      setFormData(prev => ({
        ...prev,
        areas_atuacao: [...prev.areas_atuacao, newArea.trim()]
      }));
      setNewArea("");
    }
  };

  const removeArea = (area: string) => {
    setFormData(prev => ({
      ...prev,
      areas_atuacao: prev.areas_atuacao.filter(a => a !== area)
    }));
  };

  const addSegmento = () => {
    if (newSegmento.trim() && !formData.segmentos.includes(newSegmento.trim())) {
      setFormData(prev => ({
        ...prev,
        segmentos: [...prev.segmentos, newSegmento.trim()]
      }));
      setNewSegmento("");
    }
  };

  const removeSegmento = (seg: string) => {
    setFormData(prev => ({
      ...prev,
      segmentos: prev.segmentos.filter(s => s !== seg)
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Premium Feature Reminder */}
      <PremiumFeatureReminder feature="bio" userPlan={userPlan} />

      {/* Beta Mode Info Banner */}
      {isBetaMode && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="p-4">
            <p className="text-sm text-center">
              💡 <strong>Durante o período de testes</strong>, todos os campos da bio estão liberados. 
              Sua página pública exibirá essas informações automaticamente.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Free Plan Warning (Post-Beta) */}
      {!isBetaMode && isPlanFree && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="p-4">
            <p className="text-sm text-center">
              <strong>Sua bio profissional está disponível no plano Corretor Autônomo.</strong> Faça upgrade para liberar novamente.
            </p>
            <Button 
              onClick={() => navigate('/planos#starter')}
              className="w-full mt-3"
            >
              Ativar Corretor Autônomo
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Informações Básicas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="creci">CRECI</Label>
            <Input
              id="creci"
              value={formData.creci}
              onChange={(e) => setFormData(prev => ({ ...prev, creci: e.target.value }))}
              disabled={isPlanFree}
              placeholder="Ex: CRECI 12345-F"
            />
          </div>

          <div>
            <Label htmlFor="cidade">Cidade</Label>
            <Input
              id="cidade"
              value={formData.cidade}
              onChange={(e) => setFormData(prev => ({ ...prev, cidade: e.target.value }))}
              disabled={isPlanFree}
              placeholder="Ex: São Paulo - SP"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Áreas de Atuação</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addArea()}
              disabled={isPlanFree}
              placeholder="Ex: Zona Sul"
            />
            <Button onClick={addArea} disabled={isPlanFree} size="icon">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {formData.areas_atuacao.map((area, idx) => (
              <Badge key={idx} variant="secondary" className="flex items-center gap-1">
                {area}
                {!isPlanFree && (
                  <X 
                    className="w-3 h-3 cursor-pointer" 
                    onClick={() => removeArea(area)}
                  />
                )}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Especialidades / Segmentos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={newSegmento}
              onChange={(e) => setNewSegmento(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addSegmento()}
              disabled={isPlanFree}
              placeholder="Ex: Minha Casa Minha Vida"
            />
            <Button onClick={addSegmento} disabled={isPlanFree} size="icon">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {formData.segmentos.map((seg, idx) => (
              <Badge key={idx} variant="default" className="flex items-center gap-1">
                {seg}
                {!isPlanFree && (
                  <X 
                    className="w-3 h-3 cursor-pointer" 
                    onClick={() => removeSegmento(seg)}
                  />
                )}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sobre Mim</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={formData.bio_text}
            onChange={(e) => setFormData(prev => ({ ...prev, bio_text: e.target.value }))}
            disabled={isPlanFree}
            placeholder="Conte um pouco sobre sua experiência e expertise..."
            rows={6}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Redes Sociais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="instagram">Instagram</Label>
            <Input
              id="instagram"
              value={formData.redes.instagram}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                redes: { ...prev.redes, instagram: e.target.value }
              }))}
              disabled={isPlanFree}
              placeholder="https://instagram.com/seuperfil"
            />
          </div>

          <div>
            <Label htmlFor="linkedin">LinkedIn</Label>
            <Input
              id="linkedin"
              value={formData.redes.linkedin}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                redes: { ...prev.redes, linkedin: e.target.value }
              }))}
              disabled={isPlanFree}
              placeholder="https://linkedin.com/in/seuperfil"
            />
          </div>

          <div>
            <Label htmlFor="facebook">Facebook</Label>
            <Input
              id="facebook"
              value={formData.redes.facebook}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                redes: { ...prev.redes, facebook: e.target.value }
              }))}
              disabled={isPlanFree}
              placeholder="https://facebook.com/seuperfil"
            />
          </div>

          <div>
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              value={formData.redes.website}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                redes: { ...prev.redes, website: e.target.value }
              }))}
              disabled={isPlanFree}
              placeholder="https://seusite.com.br"
            />
          </div>
        </CardContent>
      </Card>

      <Button 
        onClick={handleSave} 
        disabled={saving || isPlanFree}
        className="w-full"
      >
        {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        Salvar Bio
      </Button>
    </div>
  );
};

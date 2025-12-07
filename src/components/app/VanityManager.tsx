import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface Vanity {
  id: string;
  slug: string;
  target_path: string;
}

interface VanityManagerProps {
  userId: string;
  userPlan: string;
  primarySlug: string;
  aliases: string[];
}

export const VanityManager = ({ userId, userPlan, primarySlug, aliases }: VanityManagerProps) => {
  const [vanities, setVanities] = useState<Vanity[]>([]);
  const [newSlug, setNewSlug] = useState("");
  const [targetPath, setTargetPath] = useState("");
  const [loading, setLoading] = useState(false);
  const [limits, setLimits] = useState({ aliases: 0, vanity: 0 });

  useEffect(() => {
    fetchVanities();
    fetchLimits();
  }, [userId, userPlan]);

  const fetchLimits = async () => {
    const { data, error } = await supabase.rpc('get_plan_limits', { user_plan: userPlan });
    if (!error && data) {
      setLimits(data as { aliases: number; vanity: number });
    }
  };

  const fetchVanities = async () => {
    const { data, error } = await supabase
      .from('links')
      .select('id, slug, target_path')
      .eq('corretor_id', userId)
      .eq('type', 'vanity')
      .order('created_at', { ascending: true });

    if (!error && data) {
      setVanities(data);
    }
  };

  const canCreateMore = () => {
    if (limits.vanity === 0) return false;
    if (limits.vanity === -1) return true; // unlimited
    return vanities.length < limits.vanity;
  };

  const handleCreateVanity = async () => {
    if (!newSlug.trim()) {
      toast.error("Digite um slug para o vanity link");
      return;
    }

    if (!targetPath) {
      toast.error("Selecione um destino para o vanity link");
      return;
    }

    // Normalize slug
    const normalizedSlug = newSlug.toLowerCase().replace(/\s+/g, '-');

    // Check if can create
    const { data: canCreate } = await supabase.rpc('can_create_link', {
      p_user_id: userId,
      p_type: 'vanity'
    });

    if (!canCreate) {
      toast.error("Você atingiu o limite do seu plano. Faça upgrade para criar novos vanity links.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('links')
        .insert({
          corretor_id: userId,
          type: 'vanity',
          slug: normalizedSlug,
          target_path: targetPath,
          whatsapp_number: '', // Not used for vanity
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          // Suggest alternative
          const { data: suggestion } = await supabase.rpc('suggest_unique_slug', {
            p_base_slug: normalizedSlug,
            p_first_name: primarySlug.split('-')[0] || 'user'
          });
          toast.error(`Este slug já existe. Que tal: ${suggestion}`);
        } else {
          throw error;
        }
      } else {
        toast.success("Vanity link criado com sucesso!");
        setNewSlug("");
        setTargetPath("");
        fetchVanities();
      }
    } catch (err: any) {
      console.error('Error creating vanity:', err);
      toast.error("Erro ao criar vanity link");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVanity = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este vanity link?")) return;

    try {
      const { error } = await supabase
        .from('links')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success("Vanity link excluído com sucesso!");
      fetchVanities();
    } catch (err: any) {
      console.error('Error deleting vanity:', err);
      toast.error("Erro ao excluir vanity link");
    }
  };

  const getLimitText = () => {
    if (limits.vanity === 0) {
      return "Seu plano não permite vanity links. Faça upgrade para Pro ou Master!";
    }
    if (limits.vanity === -1) {
      return `Vanity links: ilimitados (${vanities.length} criados)`;
    }
    return `${vanities.length} de ${limits.vanity} vanity links usados`;
  };

  const getTargetOptions = () => {
    const options = [
      { value: `/${primarySlug}`, label: `/${primarySlug} (página principal)` }
    ];
    aliases.forEach(alias => {
      options.push({
        value: `/${primarySlug}/${alias}`,
        label: `/${primarySlug}/${alias}`
      });
    });
    return options;
  };

  // Don't show if plan doesn't allow
  if (limits.vanity === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Atalhos (Vanity Links)</CardTitle>
        <CardDescription>
          Vanity é um link curto global que redireciona para uma página canônica sua
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-muted-foreground">
          {getLimitText()}
        </div>

        {canCreateMore() && (
          <div className="space-y-3">
            <div>
              <Label htmlFor="vanity-slug">Slug Único</Label>
              <Input
                id="vanity-slug"
                placeholder="corretor-joao"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                imobizap.app/{newSlug || '...'}
              </p>
            </div>

            <div>
              <Label htmlFor="target">Redireciona para</Label>
              <Select value={targetPath} onValueChange={setTargetPath}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o destino" />
                </SelectTrigger>
                <SelectContent>
                  {getTargetOptions().map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button 
              onClick={handleCreateVanity} 
              disabled={loading || !newSlug.trim() || !targetPath}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Criar Vanity Link
            </Button>
          </div>
        )}

        <div className="space-y-2">
          {vanities.map((vanity) => (
            <div key={vanity.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex-1">
                <p className="font-medium">/{vanity.slug}</p>
                <p className="text-xs text-muted-foreground">
                  → {vanity.target_path}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`/${vanity.slug}`, '_blank')}
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteVanity(vanity.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}

          {vanities.length === 0 && canCreateMore() && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhum vanity link criado ainda
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

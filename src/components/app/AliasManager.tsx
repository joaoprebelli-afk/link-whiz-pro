import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface Alias {
  id: string;
  alias: string;
  slug: string;
}

interface AliasManagerProps {
  userId: string;
  userPlan: string;
  primarySlug: string;
  onAliasesChange?: () => void;
}

export const AliasManager = ({ userId, userPlan, primarySlug, onAliasesChange }: AliasManagerProps) => {
  const [aliases, setAliases] = useState<Alias[]>([]);
  const [newAlias, setNewAlias] = useState("");
  const [loading, setLoading] = useState(false);
  const [limits, setLimits] = useState({ aliases: 0, vanity: 0 });

  useEffect(() => {
    fetchAliases();
    fetchLimits();
  }, [userId, userPlan]);

  const fetchLimits = async () => {
    const { data, error } = await supabase.rpc('get_plan_limits', { user_plan: userPlan });
    if (!error && data) {
      setLimits(data as { aliases: number; vanity: number });
    }
  };

  const fetchAliases = async () => {
    const { data, error } = await supabase
      .from('links')
      .select('id, alias, slug')
      .eq('corretor_id', userId)
      .eq('type', 'alias')
      .order('created_at', { ascending: true });

    if (!error && data) {
      setAliases(data);
    }
  };

  const canCreateMore = () => {
    if (limits.aliases === -1) return true; // unlimited
    return aliases.length < limits.aliases;
  };

  const handleCreateAlias = async () => {
    if (!newAlias.trim()) {
      toast.error("Digite um nome para o alias");
      return;
    }

    // Normalize alias (lowercase, no spaces)
    const normalizedAlias = newAlias.toLowerCase().replace(/\s+/g, '-');

    // Check if can create
    const { data: canCreate } = await supabase.rpc('can_create_link', {
      p_user_id: userId,
      p_type: 'alias'
    });

    if (!canCreate) {
      toast.error("Você atingiu o limite do seu plano. Faça upgrade para criar novos aliases.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('links')
        .insert({
          corretor_id: userId,
          type: 'alias',
          slug: primarySlug,
          alias: normalizedAlias,
          whatsapp_number: '', // Will be set later if needed
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          toast.error("Este alias já existe. Escolha outro nome.");
        } else {
          throw error;
        }
      } else {
        toast.success("Alias criado com sucesso!");
        setNewAlias("");
        fetchAliases();
        onAliasesChange?.();
      }
    } catch (err: any) {
      console.error('Error creating alias:', err);
      toast.error("Erro ao criar alias");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAlias = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este alias?")) return;

    try {
      const { error } = await supabase
        .from('links')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success("Alias excluído com sucesso!");
      fetchAliases();
      onAliasesChange?.();
    } catch (err: any) {
      console.error('Error deleting alias:', err);
      toast.error("Erro ao excluir alias");
    }
  };

  const getLimitText = () => {
    if (limits.aliases === 0) {
      return "Seu plano não permite aliases. Faça upgrade!";
    }
    if (limits.aliases === -1) {
      return `Aliases: ilimitados (${aliases.length} criados)`;
    }
    return `${aliases.length} de ${limits.aliases} aliases usados`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Suas Páginas (Aliases)</CardTitle>
        <CardDescription>
          Aliases são páginas dentro do seu perfil, ex.: /financiamento, /luxo
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-muted-foreground">
          {getLimitText()}
        </div>

        {canCreateMore() && (
          <div className="flex gap-2">
            <div className="flex-1">
              <Label htmlFor="new-alias">Novo Alias</Label>
              <Input
                id="new-alias"
                placeholder="financiamento"
                value={newAlias}
                onChange={(e) => setNewAlias(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleCreateAlias()}
              />
              <p className="text-xs text-muted-foreground mt-1">
                imobizap.app/{primarySlug}/{newAlias || '...'}
              </p>
            </div>
            <Button 
              onClick={handleCreateAlias} 
              disabled={loading || !newAlias.trim()}
              className="self-end"
            >
              <Plus className="w-4 h-4 mr-2" />
              Criar
            </Button>
          </div>
        )}

        <div className="space-y-2">
          {aliases.map((alias) => (
            <div key={alias.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex-1">
                <p className="font-medium">/{alias.alias}</p>
                <p className="text-xs text-muted-foreground">
                  imobizap.app/{primarySlug}/{alias.alias}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`/${primarySlug}/${alias.alias}`, '_blank')}
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteAlias(alias.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}

          {aliases.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhum alias criado ainda
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

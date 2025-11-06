import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Upload, X, Image as ImageIcon } from "lucide-react";

interface ClientPhoto {
  id: string;
  photo_url: string;
  client_name: string | null;
  description: string | null;
  display_order: number;
  is_active: boolean;
}

export const ClientPhotosManager = () => {
  const [photos, setPhotos] = useState<ClientPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPhotos();
  }, []);

  const loadPhotos = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("client_photos")
      .select("*")
      .eq("corretor_id", user.id)
      .order("display_order", { ascending: true });

    setPhotos(data || []);
    setLoading(false);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Check limit of 3 active photos
    const activePhotos = photos.filter((p) => p.is_active);
    if (activePhotos.length >= 3) {
      toast.error("Você pode ter no máximo 3 fotos ativas");
      return;
    }

    setUploading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    try {
      const file = files[0];

      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("A foto deve ter no máximo 5MB");
        setUploading(false);
        return;
      }

      // Upload to storage
      const fileExt = file.name.split(".").pop();
      const fileName = `${crypto.randomUUID()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("review-photos")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("review-photos").getPublicUrl(fileName);

      // Insert into database
      const { error: insertError } = await supabase.from("client_photos").insert({
        corretor_id: user.id,
        photo_url: publicUrl,
        display_order: activePhotos.length,
      });

      if (insertError) throw insertError;

      toast.success("Foto adicionada com sucesso! 📸");
      loadPhotos();
    } catch (error: any) {
      console.error("Error uploading photo:", error);
      toast.error("Erro ao fazer upload da foto");
    } finally {
      setUploading(false);
    }
  };

  const updatePhoto = async (
    id: string,
    field: "client_name" | "description",
    value: string
  ) => {
    const { error } = await supabase
      .from("client_photos")
      .update({ [field]: value })
      .eq("id", id);

    if (error) {
      toast.error("Erro ao atualizar foto");
    } else {
      toast.success("Foto atualizada!");
      loadPhotos();
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from("client_photos")
      .update({ is_active: !isActive })
      .eq("id", id);

    if (error) {
      toast.error("Erro ao atualizar foto");
    } else {
      toast.success(isActive ? "Foto ocultada" : "Foto ativada");
      loadPhotos();
    }
  };

  const deletePhoto = async (id: string) => {
    const { error } = await supabase.from("client_photos").delete().eq("id", id);

    if (error) {
      toast.error("Erro ao deletar foto");
    } else {
      toast.success("Foto removida!");
      loadPhotos();
    }
  };

  if (loading) {
    return <div className="text-center p-4">Carregando...</div>;
  }

  const activePhotos = photos.filter((p) => p.is_active);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              Fotos com Clientes ({activePhotos.length}/3)
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Adicione até 3 fotos com seus clientes para exibir no perfil público
            </p>
          </div>
          <Button
            onClick={() => document.getElementById("client-photo-upload")?.click()}
            disabled={uploading || activePhotos.length >= 3}
          >
            <Upload className="h-4 w-4 mr-2" />
            {uploading ? "Enviando..." : "Adicionar Foto"}
          </Button>
          <input
            id="client-photo-upload"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUpload}
          />
        </div>

        {photos.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Nenhuma foto adicionada ainda
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {photos.map((photo) => (
              <Card key={photo.id} className={`p-4 ${!photo.is_active ? "opacity-50" : ""}`}>
                <div className="relative mb-3">
                  <img
                    src={photo.photo_url}
                    alt="Foto com cliente"
                    className="w-full h-48 object-cover rounded-md"
                  />
                  <Button
                    size="icon"
                    variant="destructive"
                    className="absolute top-2 right-2"
                    onClick={() => deletePhoto(photo.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-3">
                  <div>
                    <Label>Nome do Cliente (opcional)</Label>
                    <Input
                      value={photo.client_name || ""}
                      onChange={(e) => updatePhoto(photo.id, "client_name", e.target.value)}
                      placeholder="João Silva"
                    />
                  </div>
                  <div>
                    <Label>Descrição (opcional)</Label>
                    <Input
                      value={photo.description || ""}
                      onChange={(e) => updatePhoto(photo.id, "description", e.target.value)}
                      placeholder="Entrega das chaves, apartamento 101"
                    />
                  </div>
                  <Button
                    variant={photo.is_active ? "outline" : "default"}
                    className="w-full"
                    onClick={() => toggleActive(photo.id, photo.is_active)}
                  >
                    {photo.is_active ? "Ocultar do Perfil" : "Mostrar no Perfil"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

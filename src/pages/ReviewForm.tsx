import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Star, Upload, Check } from "lucide-react";
import { toast } from "sonner";

export default function ReviewForm() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [linkData, setLinkData] = useState<any>(null);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [formData, setFormData] = useState({
    reviewer_name: "",
    reviewer_email: "",
    reviewer_phone: "",
    comment: "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");

  useEffect(() => {
    checkLinkValidity();
  }, [token]);

  const checkLinkValidity = async () => {
    if (!token) {
      toast.error("Link inválido");
      navigate("/");
      return;
    }

    const { data, error } = await supabase
      .from("review_links")
      .select("*")
      .eq("token", token)
      .single();

    if (error || !data) {
      console.error("Error fetching review link:", error);
      toast.error("Link não encontrado");
      navigate("/");
      return;
    }

    // Fetch corretor profile separately
    const { data: profileData } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", data.corretor_id)
      .single();

    // Create enhanced link data object
    const enhancedData = {
      ...data,
      corretor_name: profileData?.full_name || null
    };

    if ((enhancedData.uses_count || 0) >= (enhancedData.max_uses || 5)) {
      toast.error("Este link atingiu o limite de avaliações");
      setSubmitted(true);
      setLoading(false);
      return;
    }

    if (new Date(enhancedData.expires_at) < new Date()) {
      toast.error("Este link expirou");
      navigate("/");
      return;
    }

    setLinkData(enhancedData);
    setLoading(false);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("A foto deve ter no máximo 5MB");
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (rating === 0) {
      toast.error("Por favor, selecione uma avaliação");
      return;
    }

    if (formData.comment.trim().length === 0) {
      toast.error("Por favor, escreva um comentário");
      return;
    }

    setSubmitting(true);

    try {
      let photoUrl = null;

      // Upload photo if provided
      if (photoFile) {
        const fileExt = photoFile.name.split(".").pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;
        const { error: uploadError, data: uploadData } = await supabase.storage
          .from("review-photos")
          .upload(fileName, photoFile);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("review-photos")
          .getPublicUrl(fileName);

        photoUrl = urlData.publicUrl;
      }

      // Create review
      const { error: reviewError } = await supabase.from("reviews").insert({
        corretor_id: linkData.corretor_id,
        review_link_id: linkData.id,
        reviewer_name: formData.reviewer_name,
        reviewer_email: formData.reviewer_email || null,
        reviewer_phone: formData.reviewer_phone || null,
        rating,
        comment: formData.comment,
        photo_url: photoUrl,
      });

      if (reviewError) throw reviewError;

      // Increment uses count
      const newCount = (linkData.uses_count || 0) + 1;
      await supabase
        .from("review_links")
        .update({
          uses_count: newCount,
          used: newCount >= (linkData.max_uses || 5),
        })
        .eq("id", linkData.id);

      // Update local linkData for the submitted screen
      setLinkData({ ...linkData, uses_count: newCount });

      setSubmitted(true);
      toast.success("Obrigado pelo seu depoimento! 🎉");
    } catch (error: any) {
      console.error("Error submitting review:", error);
      toast.error("Erro ao enviar depoimento");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center">
        <div className="animate-pulse text-emerald-600 font-semibold">
          Carregando...
        </div>
      </div>
    );
  }

  const remainingUses = linkData ? (linkData.max_uses || 5) - (linkData.uses_count || 0) : 0;

  const resetForm = () => {
    setRating(0);
    setHoveredRating(0);
    setFormData({ reviewer_name: "", reviewer_email: "", reviewer_phone: "", comment: "" });
    setPhotoFile(null);
    setPhotoPreview("");
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
            <Check className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Depoimento Enviado! 🎉
          </h1>
          <p className="text-slate-600">
            Obrigado por compartilhar sua experiência! Seu depoimento será publicado em breve.
          </p>
          {remainingUses > 0 && (
            <>
              <p className="text-sm text-emerald-600 font-medium">
                Este link ainda pode receber mais {remainingUses} avaliação{remainingUses > 1 ? "ões" : ""}
              </p>
              <Button
                onClick={resetForm}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                Enviar outro depoimento
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-slate-900">
              Deixe seu Depoimento
            </h1>
            <p className="text-slate-600">
              Sua opinião é muito importante para{" "}
              {linkData?.corretor_name || "nós"}!
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Rating */}
            <div className="space-y-2">
              <Label>Avaliação *</Label>
              <div className="flex gap-2 justify-center py-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-10 h-10 ${
                        star <= (hoveredRating || rating)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Seu Nome *</Label>
              <Input
                id="name"
                required
                value={formData.reviewer_name}
                onChange={(e) =>
                  setFormData({ ...formData, reviewer_name: e.target.value })
                }
                placeholder="João Silva"
              />
            </div>

            {/* Contact Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">E-mail (opcional)</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.reviewer_email}
                  onChange={(e) =>
                    setFormData({ ...formData, reviewer_email: e.target.value })
                  }
                  placeholder="joao@email.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">WhatsApp (opcional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.reviewer_phone}
                  onChange={(e) =>
                    setFormData({ ...formData, reviewer_phone: e.target.value })
                  }
                  placeholder="(11) 99999-9999"
                />
              </div>
            </div>

            {/* Comment */}
            <div className="space-y-2">
              <Label htmlFor="comment">
                Seu Depoimento * ({formData.comment.length}/280)
              </Label>
              <Textarea
                id="comment"
                required
                maxLength={280}
                value={formData.comment}
                onChange={(e) =>
                  setFormData({ ...formData, comment: e.target.value })
                }
                placeholder="Conte-nos sobre sua experiência..."
                className="min-h-[120px]"
              />
            </div>

            {/* Photo Upload */}
            <div className="space-y-2">
              <Label>Foto da Entrega das Chaves (opcional)</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="photo"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById("photo")?.click()}
                  className="w-full"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {photoFile ? "Trocar Foto" : "Adicionar Foto"}
                </Button>
              </div>
              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="w-full h-48 object-cover rounded-lg"
                />
              )}
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
              size="lg"
            >
              {submitting ? "Enviando..." : "Enviar Depoimento"}
            </Button>
          </form>

          <p className="text-xs text-center text-slate-500">
            Seu depoimento será revisado antes de ser publicado.
          </p>
        </div>
      </div>
    </div>
  );
}

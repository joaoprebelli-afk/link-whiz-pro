import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Copy, Check, X, Star, Calendar, Link as LinkIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const ReviewsManagerTab = () => {
  const [links, setLinks] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [reviewToApprove, setReviewToApprove] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Load review links
    const { data: linksData } = await supabase
      .from("review_links")
      .select("*")
      .eq("corretor_id", user.id)
      .order("created_at", { ascending: false });

    // Load reviews
    const { data: reviewsData } = await supabase
      .from("reviews")
      .select("*")
      .eq("corretor_id", user.id)
      .order("submitted_at", { ascending: false });

    setLinks(linksData || []);
    setReviews(reviewsData || []);
    setLoading(false);
  };

  const generateLink = async () => {
    setGenerating(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Check rate limit
    const { data: canGenerate } = await supabase.rpc(
      "check_review_link_rate_limit",
      { p_corretor_id: user.id }
    );

    if (!canGenerate) {
      toast.error("Limite de 5 links por dia atingido");
      setGenerating(false);
      return;
    }

    const { data, error } = await supabase
      .from("review_links")
      .insert({
        corretor_id: user.id,
      })
      .select()
      .single();

    if (error) {
      toast.error("Erro ao gerar link");
      console.error(error);
    } else {
      toast.success("Link gerado com sucesso!");
      setLinks([data, ...links]);
    }

    setGenerating(false);
  };

  const copyLink = (token: string) => {
    const link = `${window.location.origin}/review/${token}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(token);
    toast.success("Link copiado!");
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const approveReview = async (reviewId: string, approved: boolean) => {
    const { error } = await supabase
      .from("reviews")
      .update({ approved })
      .eq("id", reviewId);

    if (error) {
      toast.error("Erro ao atualizar review");
    } else {
      toast.success(approved ? "Review aprovado!" : "Review rejeitado");
      loadData();
    }
    setReviewToApprove(null);
  };

  if (loading) {
    return <div className="text-center py-8">Carregando...</div>;
  }

  const pendingReviews = reviews.filter((r) => !r.approved);
  const approvedReviews = reviews.filter((r) => r.approved);

  return (
    <div className="space-y-6">
      {/* Generate Link Section */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Links de Depoimentos</h3>
            <p className="text-sm text-slate-600">
              Gere links únicos para seus clientes deixarem depoimentos (máx. 5
              por dia)
            </p>
          </div>
          <Button onClick={generateLink} disabled={generating}>
            <LinkIcon className="w-4 h-4 mr-2" />
            Gerar Link
          </Button>
        </div>

        {/* Links List */}
        <div className="space-y-2">
          {links.slice(0, 5).map((link) => {
            const isExpired = new Date(link.expires_at) < new Date();
            return (
              <div
                key={link.id}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        link.used
                          ? "bg-green-100 text-green-700"
                          : isExpired
                          ? "bg-red-100 text-red-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {link.used ? "Usado" : isExpired ? "Expirado" : "Ativo"}
                    </span>
                    <span className="text-xs text-slate-500">
                      <Calendar className="w-3 h-3 inline mr-1" />
                      Expira: {new Date(link.expires_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-mono truncate">
                    {window.location.origin}/review/{link.token}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyLink(link.token)}
                  disabled={link.used || isExpired}
                >
                  {copiedLink === link.token ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Pending Reviews */}
      {pendingReviews.length > 0 && (
        <Card className="p-6 space-y-4">
          <h3 className="text-lg font-semibold">
            Depoimentos Pendentes ({pendingReviews.length})
          </h3>
          <div className="space-y-4">
            {pendingReviews.map((review) => (
              <div
                key={review.id}
                className="border border-slate-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="font-semibold">{review.reviewer_name}</p>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-slate-300"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">
                    {new Date(review.submitted_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-slate-600">{review.comment}</p>
                {review.photo_url && (
                  <img
                    src={review.photo_url}
                    alt="Review photo"
                    className="w-full h-48 object-cover rounded-lg"
                  />
                )}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => approveReview(review.id, true)}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Check className="w-4 h-4 mr-1" />
                    Aprovar
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setReviewToApprove(review)}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Rejeitar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Approved Reviews */}
      <Card className="p-6 space-y-4">
        <h3 className="text-lg font-semibold">
          Depoimentos Aprovados ({approvedReviews.length})
        </h3>
        {approvedReviews.length === 0 ? (
          <p className="text-center text-slate-500 py-8">
            Nenhum depoimento aprovado ainda
          </p>
        ) : (
          <div className="space-y-4">
            {approvedReviews.map((review) => (
              <div
                key={review.id}
                className="border border-emerald-200 bg-emerald-50 rounded-lg p-4 space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="font-semibold">{review.reviewer_name}</p>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-slate-300"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => approveReview(review.id, false)}
                  >
                    Remover
                  </Button>
                </div>
                <p className="text-slate-700">{review.comment}</p>
                {review.photo_url && (
                  <img
                    src={review.photo_url}
                    alt="Review photo"
                    className="w-full h-48 object-cover rounded-lg"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Reject Confirmation Dialog */}
      <AlertDialog
        open={!!reviewToApprove}
        onOpenChange={() => setReviewToApprove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rejeitar Depoimento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja rejeitar este depoimento? Esta ação não
              pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                reviewToApprove && approveReview(reviewToApprove.id, false)
              }
              className="bg-red-600 hover:bg-red-700"
            >
              Rejeitar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Copy, Check, X, Star, Calendar, Link as LinkIcon, MessageSquare, Bell, Share2 } from "lucide-react";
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
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [responseText, setResponseText] = useState("");
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    // Cleanup expired links on mount (temporary solution until CRON)
    const cleanupExpiredLinks = async () => {
      const { error } = await supabase.rpc('auto_delete_expired_review_links');
      if (error) console.error('Error cleaning up expired links:', error);
    };
    
    cleanupExpiredLinks();
    loadData();
    setupRealtimeSubscription();
  }, []);

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel("reviews-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "reviews",
        },
        (payload) => {
          toast.success("Novo depoimento recebido! 🎉", {
            description: `De ${payload.new.reviewer_name}`,
            action: {
              label: "Ver agora",
              onClick: () => loadData(),
            },
          });
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Load review links (excluding auto-deleted ones)
    const { data: linksData } = await supabase
      .from("review_links")
      .select("*")
      .eq("corretor_id", user.id)
      .is("auto_deleted_at", null) // Only show non-deleted links
      .order("created_at", { ascending: false });

    // Load reviews
    const { data: reviewsData } = await supabase
      .from("reviews")
      .select("*")
      .eq("corretor_id", user.id)
      .order("submitted_at", { ascending: false });

    setLinks(linksData || []);
    setReviews(reviewsData || []);
    setPendingCount(reviewsData?.filter((r) => !r.approved).length || 0);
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
    toast.success("✅ Link copiado com sucesso!");
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const shareLink = async (token: string) => {
    const link = `${window.location.origin}/review/${token}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Deixe seu depoimento',
          text: 'Gostaria de ouvir sua opinião sobre meu trabalho!',
          url: link
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    } else {
      copyLink(token);
    }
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

  const submitResponse = async (reviewId: string) => {
    if (!responseText.trim()) {
      toast.error("Digite uma resposta");
      return;
    }

    const { error } = await supabase
      .from("reviews")
      .update({ corretor_response: responseText })
      .eq("id", reviewId);

    if (error) {
      toast.error("Erro ao enviar resposta");
    } else {
      toast.success("Resposta enviada!");
      setRespondingTo(null);
      setResponseText("");
      loadData();
    }
  };

  if (loading) {
    return <div className="text-center py-8">Carregando...</div>;
  }

  const pendingReviews = reviews.filter((r) => !r.approved);
  const approvedReviews = reviews.filter((r) => r.approved);

  return (
    <div className="space-y-6">
      {/* Notification Badge */}
      {pendingCount > 0 && (
        <Card className="p-4 bg-emerald-50 dark:bg-emerald-950 border-emerald-200">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-emerald-600 animate-pulse" />
            <p className="text-sm font-medium">
              Você tem {pendingCount} depoimento{pendingCount > 1 ? "s" : ""} pendente
              {pendingCount > 1 ? "s" : ""} de aprovação
            </p>
          </div>
        </Card>
      )}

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
        <div className="space-y-3">
          {links.slice(0, 5).map((link) => {
            const isExpired = new Date(link.expires_at) < new Date();
            return (
              <div
                key={link.id}
                className="flex flex-col gap-3 p-3 bg-slate-50 rounded-lg"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        (link.uses_count || 0) >= (link.max_uses || 5)
                          ? "bg-green-100 text-green-700"
                          : isExpired
                          ? "bg-red-100 text-red-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {(link.uses_count || 0) >= (link.max_uses || 5)
                        ? `Esgotado (${link.uses_count || 0}/${link.max_uses || 5})`
                        : isExpired
                        ? "Expirado"
                        : `${link.uses_count || 0}/${link.max_uses || 5} avaliações`}
                    </span>
                    <span className="text-xs text-slate-500">
                      <Calendar className="w-3 h-3 inline mr-1" />
                      Expira: {new Date(link.expires_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-[0.85rem] text-emerald-600 dark:text-emerald-400 mt-2 font-mono overflow-hidden text-ellipsis whitespace-nowrap max-w-full">
                    {window.location.origin}/review/{link.token}
                  </p>
                </div>
                <div className="flex gap-2 justify-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyLink(link.token)}
                    disabled={(link.uses_count || 0) >= (link.max_uses || 5) || isExpired}
                    className="gap-1 flex-1 sm:flex-none"
                  >
                    {copiedLink === link.token ? (
                      <>
                        <Check className="w-4 h-4 text-green-600" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copiar
                      </>
                    )}
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={async () => {
                      const reviewLink = `${window.location.origin}/review/${link.token}`;
                      const shareText = `Oi! Você poderia deixar um depoimento sobre sua experiência comigo?\nLeva menos de 1 minuto ⭐ Obrigado! 👉 ${reviewLink}`;
                      
                      if (navigator.share) {
                        try {
                          await navigator.share({
                            title: 'Deixe seu depoimento',
                            text: shareText,
                          });
                          toast.success("Link compartilhado!");
                        } catch (err) {
                          if ((err as Error).name !== 'AbortError') {
                            navigator.clipboard.writeText(shareText);
                            toast.success("Link copiado!");
                          }
                        }
                      } else {
                        navigator.clipboard.writeText(shareText);
                        toast.success("Link copiado! Cole em WhatsApp, Instagram ou e-mail.");
                      }
                    }}
                    disabled={(link.uses_count || 0) >= (link.max_uses || 5) || isExpired}
                    className="gap-1 flex-1 sm:flex-none"
                  >
                    <Share2 className="w-4 h-4" />
                    Compartilhar
                  </Button>
                </div>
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

                {/* Response Section */}
                {review.corretor_response ? (
                  <div className="mt-3 p-3 bg-muted rounded-md">
                    <p className="text-sm font-medium flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Sua resposta:
                    </p>
                    <p className="text-sm mt-1">{review.corretor_response}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2"
                      onClick={() => {
                        setRespondingTo(review.id);
                        setResponseText(review.corretor_response);
                      }}
                    >
                      Editar resposta
                    </Button>
                  </div>
                ) : respondingTo === review.id ? (
                  <div className="mt-3 space-y-2">
                    <Textarea
                      placeholder="Digite sua resposta..."
                      value={responseText}
                      onChange={(e) => setResponseText(e.target.value)}
                      className="min-h-[80px]"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => submitResponse(review.id)}
                      >
                        Enviar Resposta
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRespondingTo(null);
                          setResponseText("");
                        }}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => setRespondingTo(review.id)}
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Responder
                  </Button>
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

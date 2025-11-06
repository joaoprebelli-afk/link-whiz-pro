import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";

interface ReviewsPublicSectionProps {
  slug: string;
}

export const ReviewsPublicSection = ({ slug }: ReviewsPublicSectionProps) => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [clientPhotos, setClientPhotos] = useState<any[]>([]);

  useEffect(() => {
    loadReviews();
    loadClientPhotos();
  }, [slug]);

  const loadReviews = async () => {
    // Get profile from slug
    const { data: linkData } = await supabase
      .from("links")
      .select("user_id")
      .eq("slug", slug)
      .eq("type", "primary")
      .single();

    if (!linkData) {
      setLoading(false);
      return;
    }

    // Get approved reviews
    const { data: reviewsData } = await supabase
      .from("reviews")
      .select("*")
      .eq("corretor_id", linkData.user_id)
      .eq("approved", true)
      .order("submitted_at", { ascending: false });

    if (reviewsData && reviewsData.length > 0) {
      setReviews(reviewsData);
      const avg =
        reviewsData.reduce((acc, r) => acc + r.rating, 0) / reviewsData.length;
      setAverageRating(avg);
    }

    setLoading(false);
  };

  const loadClientPhotos = async () => {
    // Get profile from slug
    const { data: linkData } = await supabase
      .from("links")
      .select("user_id")
      .eq("slug", slug)
      .eq("type", "primary")
      .single();

    if (!linkData) return;

    // Get active client photos
    const { data: photosData } = await supabase
      .from("client_photos")
      .select("*")
      .eq("corretor_id", linkData.user_id)
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .limit(3);

    if (photosData) {
      setClientPhotos(photosData);
    }
  };

  if (loading || (reviews.length === 0 && clientPhotos.length === 0)) return null;

  return (
    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl p-8 space-y-8">
      {/* Average Rating */}
      {reviews.length > 0 && (
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">
            Depoimentos de Clientes
          </h2>
          <div className="flex items-center justify-center gap-2">
            <span className="text-4xl font-bold text-emerald-700">
              {averageRating.toFixed(1)}
            </span>
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-6 h-6 ${
                    i < Math.round(averageRating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-slate-300"
                  }`}
                />
              ))}
            </div>
          </div>
          <p className="text-sm text-slate-600">
            Baseado em {reviews.length} avaliações
          </p>
        </div>
      )}

      {/* Reviews List */}
      {reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.slice(0, 5).map((review) => (
            <Card
              key={review.id}
              className="p-6 bg-white space-y-3 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900">
                    {review.anonymous ? "Cliente Anônimo" : review.reviewer_name}
                  </p>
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
                  {new Date(review.submitted_at).toLocaleDateString("pt-BR")}
                </span>
              </div>
              <p className="text-slate-700 leading-relaxed">{review.comment}</p>
              {review.photo_url && (
                <img
                  src={review.photo_url}
                  alt="Foto do cliente"
                  className="w-full h-64 object-cover rounded-lg"
                />
              )}
              {review.corretor_response && (
                <div className="mt-3 p-3 bg-emerald-50 dark:bg-emerald-950 rounded-md border border-emerald-200">
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-1">
                    Resposta do corretor:
                  </p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {review.corretor_response}
                  </p>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Photo Gallery - Fotos com Clientes (Direct Uploads) */}
      {clientPhotos.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-slate-900 text-center">
            Fotos com Clientes 📸
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {clientPhotos.map((photo) => (
              <div key={photo.id} className="relative overflow-hidden rounded-xl shadow-lg group">
                <img
                  src={photo.photo_url}
                  alt={photo.client_name || "Cliente"}
                  className="w-full h-64 object-cover transition-transform group-hover:scale-105"
                />
                {(photo.client_name || photo.description) && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
                    {photo.client_name && (
                      <p className="text-white font-semibold">{photo.client_name}</p>
                    )}
                    {photo.description && (
                      <p className="text-white text-sm opacity-90">{photo.description}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

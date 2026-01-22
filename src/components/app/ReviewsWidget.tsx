import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Star } from "lucide-react";

interface ReviewsWidgetProps {
  slug: string;
  maxReviews?: number;
  showAverage?: boolean;
}

export const ReviewsWidget = ({ slug, maxReviews = 3, showAverage = true }: ReviewsWidgetProps) => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReviews();
  }, [slug]);

  const loadReviews = async () => {
    // Get profile from slug
    const { data: linkData } = await supabase
      .from("links")
      .select("corretor_id")
      .eq("slug", slug)
      .eq("type", "primary")
      .single();

    if (!linkData) {
      setLoading(false);
      return;
    }

    // Get approved reviews - usando view pública que oculta dados sensíveis (email/phone)
    const { data: reviewsData } = await supabase
      .from("public_reviews")
      .select("*")
      .eq("corretor_id", linkData.corretor_id)
      .order("submitted_at", { ascending: false })
      .limit(maxReviews);

    if (reviewsData && reviewsData.length > 0) {
      setReviews(reviewsData);
      const avg =
        reviewsData.reduce((acc, r) => acc + r.rating, 0) / reviewsData.length;
      setAverageRating(avg);
    }

    setLoading(false);
  };

  if (loading || reviews.length === 0) return null;

  return (
    <div className="p-4 bg-white dark:bg-gray-900 rounded-lg shadow-md max-w-md">
      {showAverage && (
        <div className="flex items-center gap-2 mb-4">
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${
                  i < Math.round(averageRating)
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-gray-300"
                }`}
              />
            ))}
          </div>
          <span className="font-semibold">{averageRating.toFixed(1)}</span>
          <span className="text-sm text-gray-500">
            ({reviews.length} {reviews.length === 1 ? "avaliação" : "avaliações"})
          </span>
        </div>
      )}

      <div className="space-y-3">
        {reviews.map((review) => (
          <div key={review.id} className="border-b pb-3 last:border-0">
            <div className="flex items-center justify-between mb-1">
              <p className="font-medium text-sm">
                {review.anonymous ? "Cliente" : review.reviewer_name}
              </p>
              <div className="flex items-center">
                {[...Array(review.rating)].map((_, i) => (
                  <Star
                    key={i}
                    className="h-3 w-3 fill-yellow-400 text-yellow-400"
                  />
                ))}
              </div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
              {review.comment}
            </p>
            {review.corretor_response && (
              <div className="mt-2 pl-3 border-l-2 border-emerald-500">
                <p className="text-xs text-gray-500 mb-1">Resposta do corretor:</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {review.corretor_response}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="text-xs text-center text-gray-400 mt-3">
        Powered by Zappify
      </p>
    </div>
  );
};

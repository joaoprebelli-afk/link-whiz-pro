import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";

interface Review {
  id: string;
  reviewer_name: string;
  reviewer_photo?: string;
  rating: number;
  comment: string;
  created_at: string;
}

interface ReviewsSectionProps {
  reviews: Review[];
}

export const ReviewsSection = ({ reviews }: ReviewsSectionProps) => {
  if (!reviews || reviews.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-500">Ainda não há avaliações disponíveis.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <Card key={review.id} className="p-6 space-y-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start gap-4">
            {/* Avatar */}
            <div className="flex-shrink-0">
              {review.reviewer_photo ? (
                <img
                  src={review.reviewer_photo}
                  alt={review.reviewer_name}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-semibold">
                  {review.reviewer_name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-slate-900">{review.reviewer_name}</h4>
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
              <p className="text-slate-600 leading-relaxed">{review.comment}</p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

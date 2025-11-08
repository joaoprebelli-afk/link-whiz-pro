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
    try {
      console.log("🔍 [ReviewsPublicSection] Starting loadReviews for slug:", slug);
      
      // Get profile_id from RPC
      const { data: linkData, error: linkError } = await supabase.rpc('get_public_link_and_profile', {
        slug_text: slug,
        alias_text: null
      });

      console.log("📡 [ReviewsPublicSection] RPC response:", { linkData, linkError });

      if (linkError) {
        console.error("❌ [ReviewsPublicSection] Error fetching link data:", linkError);
        setLoading(false);
        return;
      }

      if (!linkData || linkData.length === 0) {
        console.log("⚠️ [ReviewsPublicSection] No link data found for slug:", slug);
        setLoading(false);
        return;
      }

      const profileId = linkData[0].profile_id;
      console.log("✅ [ReviewsPublicSection] Profile ID found:", profileId);

      // Get approved reviews - with detailed logging and multiple ID fallbacks
      console.log("🔎 [ReviewsPublicSection] Querying reviews for profile:", profileId);
      
      const { data: reviewsData, error: reviewsError } = await supabase
        .from("reviews")
        .select("*")
        .or(`corretor_id.eq.${profileId},profile_id.eq.${profileId}`)
        .eq("approved", true)
        .order("submitted_at", { ascending: false });

      console.log("📊 [ReviewsPublicSection] Reviews query result:", { 
        reviewsData, 
        reviewsError,
        count: reviewsData?.length || 0 
      });

      if (reviewsError) {
        console.error("❌ [ReviewsPublicSection] Error fetching reviews:", reviewsError);
      } else if (reviewsData && reviewsData.length > 0) {
        console.log("✅ [ReviewsPublicSection] Reviews found:", reviewsData.length, reviewsData);
        setReviews(reviewsData);
        const avg =
          reviewsData.reduce((acc, r) => acc + r.rating, 0) / reviewsData.length;
        setAverageRating(avg);
      } else {
        console.log("⚠️ [ReviewsPublicSection] No reviews found for profile:", profileId);
      }

      setLoading(false);
    } catch (error) {
      console.error("💥 [ReviewsPublicSection] Unexpected error loading reviews:", error);
      setLoading(false);
    }
  };

  const loadClientPhotos = async () => {
    try {
      // Get profile_id from RPC
      const { data: linkData, error: linkError } = await supabase.rpc('get_public_link_and_profile', {
        slug_text: slug,
        alias_text: null
      });

      if (linkError || !linkData || linkData.length === 0) return;

      const profileId = linkData[0].profile_id;

      // Get active client photos
      const { data: photosData, error: photosError } = await supabase
        .from("client_photos")
        .select("*")
        .eq("corretor_id", profileId)
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .limit(3);

      if (photosError) {
        console.error("Error fetching client photos:", photosError);
      } else if (photosData) {
        console.log("Client photos found:", photosData.length);
        setClientPhotos(photosData);
      }
    } catch (error) {
      console.error("Unexpected error loading client photos:", error);
    }
  };

  if (loading || (reviews.length === 0 && clientPhotos.length === 0)) return null;

  return (
    <div id="reviews" className="space-y-8 bg-[#E9FFF1] rounded-2xl shadow-inner p-6 md:p-8 mt-10">
      {/* Reviews List */}
      {reviews.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 space-y-4">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-6">
            ⭐ Depoimentos de Clientes
          </h2>
          {reviews.slice(0, 5).map((review) => (
            <Card
              key={review.id}
              className="p-6 bg-white space-y-3 shadow-md hover:shadow-lg transition-all duration-300 rounded-xl border border-gray-100"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  {/* Avatar placeholder */}
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-semibold text-sm flex-shrink-0">
                    {review.anonymous ? "?" : (review.reviewer_name?.charAt(0) || "C")}
                  </div>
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
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(review.submitted_at).toLocaleDateString("pt-BR")}
                </span>
              </div>
              <p className="text-slate-700 leading-relaxed">
                <span className="text-gray-400 mr-1">"</span>
                {review.comment}
                <span className="text-gray-400 ml-1">"</span>
              </p>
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
        <div className="bg-white rounded-2xl shadow-md p-6 md:p-8 space-y-4 border border-gray-100">
          <h3 className="text-xl font-bold text-slate-900 text-center">
            📸 Fotos com Clientes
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

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { getTermosGenero, type Gender } from "@/lib/genderUtils";

interface ReviewsPublicSectionProps {
  slug: string;
}

export const ReviewsPublicSection = ({ slug }: ReviewsPublicSectionProps) => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [clientPhotos, setClientPhotos] = useState<any[]>([]);
  const [realtorGender, setRealtorGender] = useState<"M" | "F" | null>(null);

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

      // Get realtor's gender
      const { data: profileData } = await supabase
        .from("profiles")
        .select("gender")
        .eq("id", profileId)
        .maybeSingle();
      
      if (profileData?.gender) {
        setRealtorGender(profileData.gender as "M" | "F");
      }

      // Get approved reviews - usando view pública que oculta dados sensíveis (email/phone)
      console.log("🔎 [ReviewsPublicSection] Querying public_reviews for profile:", profileId);
      
      const { data: reviewsData, error: reviewsError } = await supabase
        .from("public_reviews")
        .select("*")
        .eq("corretor_id", profileId)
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

  const termos = getTermosGenero(realtorGender);

  const getRecommendationText = () => {
    if (averageRating >= 4.8) {
      return `Mais de 95% dos clientes recomendam ${termos.artigoDemonstrativo} ${termos.profissao}.`;
    } else if (averageRating >= 4.5) {
      return `Mais de 90% dos clientes recomendam ${termos.artigoDemonstrativo} ${termos.profissao}.`;
    } else if (averageRating >= 4.0) {
      return `A maioria dos clientes recomenda ${termos.artigoDemonstrativo} ${termos.profissao}.`;
    } else if (averageRating >= 3.5) {
      return `Metade dos clientes recomenda ${termos.artigoDemonstrativo} ${termos.profissao}.`;
    }
    return null;
  };

  const recommendationText = getRecommendationText();

  return (
    <div id="reviews" className="space-y-8 mt-10">
      {/* Reviews List */}
      {reviews.length > 0 && (
        <div className="bg-white rounded-2xl shadow-md border border-[#E9F9EE] p-6 md:p-8 space-y-6">
          {/* Header */}
          <div className="text-center space-y-3">
            <h2 className="text-[22px] font-semibold text-slate-900" style={{ fontFamily: 'Playfair Display, serif' }}>
              ⭐ Depoimentos de Clientes
            </h2>
            {recommendationText && (
              <p className="text-[14px] text-[#666]">
                {recommendationText}
              </p>
            )}
            <div className="flex items-center justify-center gap-2 text-slate-700">
              <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
              <span className="font-semibold text-lg">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-sm text-slate-600">
                – com base em {reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'}
              </span>
            </div>
          </div>

          {/* Reviews Cards */}
          <div className="space-y-6">
            {reviews.slice(0, 10).map((review, index) => (
              <motion.div
                key={review.id}
                className="bg-white border border-[#E0E0E0] rounded-xl shadow-sm p-6 space-y-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.35, delay: index * 0.1, ease: "easeOut" }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {/* Avatar with gradient */}
                    <motion.div 
                      className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #00A86B 0%, #007A55 100%)' }}
                      initial={{ scale: 0.8, opacity: 0 }}
                      whileInView={{ scale: 1, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ type: "spring", stiffness: 120, damping: 12, delay: index * 0.1 + 0.1 }}
                    >
                      {review.anonymous ? "?" : (review.reviewer_name?.charAt(0).toUpperCase() || "C")}
                    </motion.div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-slate-900">
                          {review.anonymous ? "Cliente Anônimo" : review.reviewer_name}
                        </p>
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, scale: 0.5 }}
                              whileInView={{ opacity: 1, scale: 1 }}
                              viewport={{ once: true }}
                              transition={{ delay: index * 0.1 + i * 0.05 + 0.15, duration: 0.2 }}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  i < review.rating
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-slate-300"
                                }`}
                              />
                            </motion.div>
                          ))}
                        </div>
                      </div>
                      <span className="text-xs text-[#888]">
                        {new Date(review.submitted_at).toLocaleDateString("pt-BR", {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                </div>
                
                <p className="text-[15px] text-[#333] leading-[1.5]">
                  {review.comment}
                </p>
                
                {review.photo_url && (
                  <img
                    src={review.photo_url}
                    alt="Foto do cliente"
                    className="w-16 h-16 rounded-full object-cover border-2 border-[#E0E0E0]"
                  />
                )}
                
                {review.corretor_response && (
                  <motion.div 
                    className="bg-[#E9F9EE] rounded-lg p-3 border-l-[3px] border-[#00A86B]"
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.2, delay: index * 0.1 + 0.3 }}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-lg">💬</span>
                      <p className="text-sm font-semibold text-slate-900">
                        Resposta {termos.doProfissional}
                      </p>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {review.corretor_response}
                    </p>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Footer Note */}
          <p className="text-center text-xs text-slate-500 mt-6 pt-4 border-t border-slate-200">
            Os depoimentos exibidos foram verificados e aprovados {termos.peloProfissional}.
          </p>
        </div>
      )}

      {/* Photo Gallery - Fotos com Clientes (Direct Uploads) */}
      {clientPhotos.length > 0 && (
        <div className="bg-white rounded-2xl shadow-md border border-[#E9F9EE] p-6 md:p-8 space-y-4">
          <h3 className="text-[22px] font-semibold text-slate-900 text-center" style={{ fontFamily: 'Playfair Display, serif' }}>
            📸 Fotos com Clientes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {clientPhotos.map((photo, index) => (
              <motion.div 
                key={photo.id} 
                className="relative overflow-hidden rounded-xl shadow-lg group"
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.35, delay: index * 0.1, ease: "easeOut" }}
              >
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
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

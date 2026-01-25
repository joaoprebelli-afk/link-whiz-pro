import { Link } from "react-router-dom";
import { Star } from "lucide-react";

interface RealtorMiniBannerProps {
  avatarUrl?: string | null;
  fullName: string;
  creci?: string | null;
  averageRating?: number | null;
  reviewsCount?: number;
  slug: string;
}

export const RealtorMiniBanner = ({
  avatarUrl,
  fullName,
  creci,
  averageRating,
  reviewsCount = 0,
  slug,
}: RealtorMiniBannerProps) => {
  const initials = fullName
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';

  return (
    <Link 
      to={`/${slug}`}
      className="block bg-slate-50 hover:bg-slate-100 rounded-xl p-3 md:p-4 border border-slate-200 transition-colors"
    >
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div className="w-12 h-12 md:w-14 md:h-14 rounded-full overflow-hidden bg-slate-200 flex-shrink-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-500 font-semibold text-sm">
              {initials}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-900 text-sm md:text-base truncate">
            {fullName}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-slate-500">
            {creci && (
              <span className="text-slate-600">CRECI {creci}</span>
            )}
            {averageRating !== null && averageRating > 0 && reviewsCount > 0 && (
              <span className="flex items-center gap-1 text-amber-600">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {averageRating.toFixed(1)}
              </span>
            )}
          </div>
        </div>

        {/* Arrow indicator */}
        <div className="text-slate-400 text-sm">
          →
        </div>
      </div>
    </Link>
  );
};

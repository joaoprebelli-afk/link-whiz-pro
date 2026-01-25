import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface TruncatedBioProps {
  text: string;
  maxLines?: number;
  className?: string;
}

export const TruncatedBio = ({ 
  text, 
  maxLines = 3,
  className = "" 
}: TruncatedBioProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Rough character estimate: ~80 chars per line, 3 lines = ~240 chars
  const charLimit = maxLines * 80;
  const shouldTruncate = text.length > charLimit;
  
  // Get truncated text at a word boundary
  const getTruncatedText = () => {
    if (!shouldTruncate || isExpanded) return text;
    
    const truncated = text.slice(0, charLimit);
    const lastSpace = truncated.lastIndexOf(' ');
    return truncated.slice(0, lastSpace > 0 ? lastSpace : charLimit) + '...';
  };

  return (
    <div className={className}>
      <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
        {getTruncatedText()}
      </p>
      
      {shouldTruncate && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
        >
          {isExpanded ? (
            <>
              Ler menos
              <ChevronUp className="w-4 h-4" />
            </>
          ) : (
            <>
              Ler mais
              <ChevronDown className="w-4 h-4" />
            </>
          )}
        </button>
      )}
    </div>
  );
};

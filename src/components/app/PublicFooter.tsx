import { Link } from "react-router-dom";

interface PublicFooterProps {
  realtorName?: string;
  creci?: string;
  cidade?: string;
  onContactClick?: () => void;
}

export const PublicFooter = ({ 
  realtorName, 
  creci, 
  cidade,
  onContactClick 
}: PublicFooterProps) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-12 pt-8 border-t border-slate-200">
      <div className="space-y-4 text-center">
        {/* Realtor Info */}
        {(realtorName || creci || cidade) && (
          <div className="text-sm text-slate-600">
            {realtorName && <p className="font-medium">{realtorName}</p>}
            {creci && <p className="text-slate-500">CRECI {creci}</p>}
            {cidade && <p className="text-slate-500">{cidade}</p>}
          </div>
        )}

        {/* Legal Links */}
        <div className="flex items-center justify-center gap-4 text-sm">
          <Link 
            to="/termos" 
            className="text-slate-500 hover:text-slate-700 transition-colors"
          >
            Termos
          </Link>
          <span className="text-slate-300">|</span>
          <Link 
            to="/privacidade" 
            className="text-slate-500 hover:text-slate-700 transition-colors"
          >
            Privacidade
          </Link>
          {onContactClick && (
            <>
              <span className="text-slate-300">|</span>
              <button
                onClick={onContactClick}
                className="text-slate-500 hover:text-slate-700 transition-colors"
              >
                Contato
              </button>
            </>
          )}
        </div>

        {/* ImobiZap Branding */}
        <div className="pt-4">
          <p className="text-slate-400 text-xs">
            © {currentYear} Criado com{" "}
            <a 
              href="https://imobizap.app" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
            >
              ImobiZap
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

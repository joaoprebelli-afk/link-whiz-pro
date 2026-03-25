import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar, Calculator, MessageSquare, Search } from "lucide-react";
import { LeadIntent, LeadSource, PropertyContext } from "@/hooks/useLeadModal";

interface PropertyInterestModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyTitle?: string;
  onSelectAction: (action: InterestAction) => void;
}

export type InterestAction = 'visit' | 'financing' | 'whatsapp' | 'similar';

const actions = [
  {
    key: 'visit' as const,
    icon: Calendar,
    label: 'Agendar visita',
    description: 'Quero conhecer o imóvel pessoalmente',
    color: 'text-blue-600 bg-blue-50',
  },
  {
    key: 'financing' as const,
    icon: Calculator,
    label: 'Simular financiamento',
    description: 'Quero saber as condições de pagamento',
    color: 'text-emerald-600 bg-emerald-50',
  },
  {
    key: 'whatsapp' as const,
    icon: MessageSquare,
    label: 'Falar no WhatsApp',
    description: 'Quero tirar dúvidas rapidamente',
    color: 'text-green-600 bg-green-50',
  },
  {
    key: 'similar' as const,
    icon: Search,
    label: 'Buscar imóveis parecidos',
    description: 'Gostei desse estilo, quero ver mais opções',
    color: 'text-violet-600 bg-violet-50',
  },
];

export const PropertyInterestModal = ({
  isOpen,
  onClose,
  propertyTitle,
  onSelectAction,
}: PropertyInterestModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="
        fixed z-50 w-full bg-background border shadow-lg
        bottom-0 left-0 right-0 top-auto translate-y-0 translate-x-0
        rounded-t-2xl rounded-b-none
        max-h-[85vh] max-h-[85dvh]
        m-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]
        md:bottom-auto md:left-[50%] md:right-auto md:top-[50%]
        md:translate-x-[-50%] md:translate-y-[-50%]
        md:rounded-lg md:max-w-sm md:m-0 md:p-6
        overflow-y-auto overscroll-contain
        data-[state=open]:animate-in data-[state=closed]:animate-out
        data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0
        data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom
        md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=closed]:slide-out-to-bottom-0
        md:data-[state=open]:slide-in-from-left-1/2 md:data-[state=closed]:slide-out-to-left-1/2
        md:data-[state=open]:slide-in-from-top-[48%] md:data-[state=closed]:slide-out-to-top-[48%]
        md:data-[state=closed]:zoom-out-95 md:data-[state=open]:zoom-in-95
      ">
        {/* Drag handle */}
        <div className="mx-auto w-12 h-1.5 bg-muted-foreground/30 rounded-full mb-3 md:hidden" />

        <DialogHeader className="text-left space-y-1 mb-4">
          <DialogTitle className="text-lg font-semibold">
            Tenho interesse! 🎯
          </DialogTitle>
          {propertyTitle && (
            <DialogDescription className="text-sm text-muted-foreground line-clamp-1">
              {propertyTitle}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-2.5">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.key}
                onClick={() => {
                  onSelectAction(action.key);
                  onClose();
                }}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-border hover:border-primary/30 hover:bg-muted/30 transition-all active:scale-[0.97] text-left"
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${action.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{action.label}</p>
                  <p className="text-xs text-muted-foreground">{action.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};

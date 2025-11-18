import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  phoneNumber: string;
  leadName: string;
}

export const WhatsAppModal = ({ isOpen, onClose, phoneNumber, leadName }: WhatsAppModalProps) => {
  const defaultMessage = `Olá ${leadName}, tudo bem? Estou entrando em contato sobre seu interesse em nossos imóveis.`;
  const [message, setMessage] = useState(defaultMessage);

  const handleSendWhatsApp = () => {
    // Sanitiza mantendo "+" e remove para o parâmetro da URL
    const sanitized = phoneNumber.replace(/[^0-9+]/g, "");
    const normalized = sanitized.replace(/^\+/, "");

    // Encode message
    const encodedMessage = encodeURIComponent(message);
    
    // Abrir WhatsApp usando o endpoint oficial
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${normalized}&text=${encodedMessage}`;
    window.open(whatsappUrl, "_blank");
    
    toast.success("✅ Abrindo WhatsApp...");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            Enviar mensagem no WhatsApp
          </DialogTitle>
          <DialogDescription>
            Personalize a mensagem antes de enviar para {leadName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="whatsapp-message">Mensagem</Label>
            <Textarea
              id="whatsapp-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              className="mt-2"
              placeholder="Digite sua mensagem..."
            />
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleSendWhatsApp}
              className="flex-1 bg-[#25D366] hover:bg-[#20BA5A] text-white"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Enviar pelo WhatsApp
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
            >
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

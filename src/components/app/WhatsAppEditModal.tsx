import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, ExternalLink } from "lucide-react";

interface WhatsAppEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  currentNumber: string;
  onSuccess: (newNumber: string) => void;
}

const countries = [
  { code: "+55", name: "Brasil", flag: "🇧🇷" },
  { code: "+1", name: "EUA/Canadá", flag: "🇺🇸" },
  { code: "+351", name: "Portugal", flag: "🇵🇹" },
  { code: "+34", name: "Espanha", flag: "🇪🇸" },
  { code: "+44", name: "Reino Unido", flag: "🇬🇧" },
  { code: "+33", name: "França", flag: "🇫🇷" },
  { code: "+49", name: "Alemanha", flag: "🇩🇪" },
  { code: "+39", name: "Itália", flag: "🇮🇹" },
  { code: "+52", name: "México", flag: "🇲🇽" },
  { code: "+54", name: "Argentina", flag: "🇦🇷" },
];

export const WhatsAppEditModal = ({ 
  isOpen, 
  onClose, 
  userId, 
  currentNumber, 
  onSuccess 
}: WhatsAppEditModalProps) => {
  const [countryCode, setCountryCode] = useState("+55");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Parse current number when modal opens
  useEffect(() => {
    if (isOpen && currentNumber) {
      // Try to extract country code from current number
      const cleanNumber = currentNumber.replace(/\D/g, '');
      
      // Check known country codes
      for (const country of countries) {
        const codeWithoutPlus = country.code.replace('+', '');
        if (cleanNumber.startsWith(codeWithoutPlus)) {
          setCountryCode(country.code);
          setPhoneNumber(cleanNumber.slice(codeWithoutPlus.length));
          return;
        }
      }
      
      // Default: assume Brazil +55 if starts with 55
      if (cleanNumber.startsWith('55') && cleanNumber.length > 10) {
        setCountryCode('+55');
        setPhoneNumber(cleanNumber.slice(2));
      } else {
        setCountryCode('+55');
        setPhoneNumber(cleanNumber);
      }
    }
  }, [isOpen, currentNumber]);

  const getFullNumber = () => {
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    const codeWithoutPlus = countryCode.replace('+', '');
    return `+${codeWithoutPlus}${cleanPhone}`;
  };

  const getWhatsAppLink = () => {
    const fullNumber = getFullNumber();
    const numberForLink = fullNumber.replace('+', '');
    return `https://wa.me/${numberForLink}`;
  };

  const validatePhone = (): boolean => {
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    
    if (cleanPhone.length < 8) {
      setError("O número deve ter pelo menos 8 dígitos");
      return false;
    }
    
    if (cleanPhone.length > 15) {
      setError("O número não pode ter mais de 15 dígitos");
      return false;
    }
    
    setError(null);
    return true;
  };

  const handleSave = async () => {
    if (!validatePhone()) return;
    
    setIsSaving(true);
    setError(null);
    
    try {
      const fullNumber = getFullNumber();
      
      // Update profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ whatsapp_number: fullNumber })
        .eq('id', userId);
      
      if (profileError) {
        console.error("Error updating profile:", profileError);
        throw new Error("Erro ao atualizar perfil");
      }
      
      // Update primary link
      const { error: linkError } = await supabase
        .from('links')
        .update({ whatsapp_number: fullNumber })
        .eq('corretor_id', userId)
        .eq('type', 'primary');
      
      if (linkError) {
        console.error("Error updating link:", linkError);
        throw new Error("Erro ao atualizar link");
      }
      
      toast.success("Número de WhatsApp atualizado com sucesso!");
      onSuccess(fullNumber);
      onClose();
      
    } catch (err) {
      console.error("Error saving WhatsApp:", err);
      toast.error("Erro ao atualizar número. Tente novamente.");
      setError("Erro ao salvar. Tente novamente.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhoneChange = (value: string) => {
    // Only allow digits
    const cleaned = value.replace(/\D/g, '');
    setPhoneNumber(cleaned);
    setError(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Editar número de WhatsApp</DialogTitle>
          <DialogDescription>
            Este é o número que aparece no seu perfil público e para onde os leads são enviados.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="whatsapp">Número de WhatsApp</Label>
            <div className="flex gap-2">
              <Select value={countryCode} onValueChange={setCountryCode}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      <span className="flex items-center gap-2">
                        <span>{country.flag}</span>
                        <span className="font-mono">{country.code}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="whatsapp"
                type="tel"
                inputMode="tel"
                value={phoneNumber}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="Ex: 11999998888"
                className="flex-1"
                maxLength={15}
              />
            </div>
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
          </div>
          
          {/* Preview link */}
          {phoneNumber.length >= 8 && (
            <div className="p-3 bg-muted/50 rounded-lg border border-border">
              <p className="text-xs text-muted-foreground mb-1">Link de teste:</p>
              <a 
                href={getWhatsAppLink()} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline flex items-center gap-1 break-all"
              >
                {getWhatsAppLink()}
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            </div>
          )}
        </div>
        
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button 
            variant="outline" 
            onClick={onClose}
            disabled={isSaving}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isSaving || phoneNumber.length < 8}
            className="w-full sm:w-auto"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar número"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

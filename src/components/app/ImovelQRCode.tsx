import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QRCodeCanvas } from "qrcode.react";
import { Download, Copy, QrCode } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface ImovelQRCodeProps {
  slug: string;
  imovelSlug: string;
  imovelTitle: string;
  triggerVariant?: "icon" | "button" | "external";
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
}

export const ImovelQRCode = ({ slug, imovelSlug, imovelTitle, triggerVariant = "icon", externalOpen, onExternalOpenChange }: ImovelQRCodeProps) => {
  const qrRef = useRef<HTMLDivElement>(null);
  const [internalOpen, setInternalOpen] = useState(false);

  const isExternal = triggerVariant === "external";
  const open = isExternal ? (externalOpen ?? false) : internalOpen;
  const setOpen = isExternal ? (onExternalOpenChange ?? (() => {})) : setInternalOpen;

  const fullUrl = `https://imobizap.app/${slug}/${imovelSlug}`;

  const downloadQR = () => {
    try {
      const canvas = qrRef.current?.querySelector('canvas');
      if (!canvas) {
        toast.error("Erro ao gerar QR Code");
        return;
      }
      canvas.toBlob((blob) => {
        if (!blob) {
          toast.error("Erro ao gerar imagem");
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `qrcode-${imovelSlug}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success("QR Code baixado!");
      });
    } catch (error) {
      console.error("Erro ao baixar QR:", error);
      toast.error("Erro ao baixar QR Code");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      toast.success("Link copiado!");
    } catch {
      toast.error("Erro ao copiar link");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isExternal && (
        <DialogTrigger asChild>
          {triggerVariant === "icon" ? (
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <QrCode className="w-4 h-4" />
            </Button>
          ) : (
            <Button variant="outline" size="sm">
              <QrCode className="w-4 h-4 mr-2" />
              QR Code
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center text-base">QR Code do Imóvel</DialogTitle>
        </DialogHeader>

        {/* Hidden high-res QR for download */}
        <div ref={qrRef} className="hidden">
          <QRCodeCanvas value={fullUrl} size={512} level="H" includeMargin />
        </div>

        <div className="flex flex-col items-center gap-4">
          <p className="text-sm font-medium text-center line-clamp-2">{imovelTitle}</p>

          <QRCodeCanvas value={fullUrl} size={200} level="H" includeMargin />

          <p className="text-xs text-muted-foreground text-center break-all select-all">{fullUrl}</p>

          <div className="flex gap-2 w-full">
            <Button onClick={downloadQR} variant="outline" className="flex-1">
              <Download className="w-4 h-4 mr-2" />
              Baixar PNG
            </Button>
            <Button onClick={copyLink} variant="outline" className="flex-1">
              <Copy className="w-4 h-4 mr-2" />
              Copiar Link
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

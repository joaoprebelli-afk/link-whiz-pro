import { Button } from "@/components/ui/button";
import { QRCodeCanvas } from "qrcode.react";
import { Download } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

interface QRCodeDownloadProps {
  slug: string;
  fullName?: string;
}

export const QRCodeDownload = ({ slug, fullName }: QRCodeDownloadProps) => {
  const qrRef = useRef<HTMLDivElement>(null);
  
  const downloadQR = () => {
    try {
      const canvas = qrRef.current?.querySelector('canvas');
      if (!canvas) {
        toast.error("Erro ao gerar QR Code");
        return;
      }

      // Converte canvas para blob e baixa
      canvas.toBlob((blob) => {
        if (!blob) {
          toast.error("Erro ao gerar imagem");
          return;
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `qrcode-${slug}.png`;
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

  const fullUrl = `${window.location.origin}/${slug}`;

  return (
    <div className="space-y-4">
      {/* QR Code oculto para geração */}
      <div ref={qrRef} className="hidden">
        <QRCodeCanvas
          value={fullUrl}
          size={512}
          level="H"
          includeMargin={true}
        />
      </div>

      {/* QR Code visível */}
      <div className="flex flex-col items-center gap-4 p-6 bg-card rounded-lg border">
        <QRCodeCanvas
          value={fullUrl}
          size={200}
          level="H"
          includeMargin={true}
        />
        
        <div className="text-center space-y-2">
          <p className="text-sm font-medium">
            {fullName ? `QR Code de ${fullName}` : 'Seu QR Code'}
          </p>
          <p className="text-xs text-muted-foreground">
            Aponte a câmera para acessar o perfil
          </p>
        </div>

        <Button
          onClick={downloadQR}
          variant="outline"
          className="w-full"
        >
          <Download className="w-4 h-4 mr-2" />
          Baixar QR Code (PNG)
        </Button>
      </div>
    </div>
  );
};

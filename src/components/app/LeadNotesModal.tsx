import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface LeadNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  leadName: string;
  notes: string | null;
}

export const LeadNotesModal = ({ isOpen, onClose, leadName, notes }: LeadNotesModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Notas - {leadName}</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          {notes ? (
            <p className="text-sm whitespace-pre-wrap">{notes}</p>
          ) : (
            <p className="text-sm text-muted-foreground italic">Nenhuma observação registrada</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

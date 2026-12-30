import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface UnsavedChangesDialogProps {
  open: boolean;
  onStay: () => void;
  onDiscard: () => void;
  onSave?: () => void;
  saving?: boolean;
  title?: string;
  description?: string;
}

const UnsavedChangesDialog = ({
  open,
  onStay,
  onDiscard,
  onSave,
  saving = false,
  title = "Unsaved changes",
  description = "You have unsaved changes that will be lost if you leave. Do you want to save them first?",
}: UnsavedChangesDialogProps) => {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onStay();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="ghost" onClick={onStay} disabled={saving}>
            Keep editing
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onDiscard}
            disabled={saving}
          >
            Discard changes
          </Button>
          {onSave && (
            <Button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="bg-brand text-white hover:bg-brand-hover"
            >
              {saving ? "Saving..." : "Save changes"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default UnsavedChangesDialog;

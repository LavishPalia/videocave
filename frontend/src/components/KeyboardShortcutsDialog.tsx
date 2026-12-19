import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SHORTCUT_GROUPS } from "@/lib/keyboardShortcuts";

interface KeyboardShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Puts focus back where it was; the dialog has no trigger to return to. */
  onCloseAutoFocus: () => void;
}

const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-flex items-center justify-center min-w-[1.75rem] h-7 px-1.5 text-xs font-semibold font-mono border rounded-md border-border bg-muted text-foreground shadow-sm">
    {children}
  </kbd>
);

const KeyboardShortcutsDialog = ({
  open,
  onOpenChange,
  onCloseAutoFocus,
}: KeyboardShortcutsDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent
      className="max-w-2xl max-h-[85vh] overflow-y-auto"
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        onCloseAutoFocus();
      }}
    >
      <DialogHeader>
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <DialogDescription>
          Shortcuts work when you're not typing in a text field. Press ? at any
          time to open this list.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-6 sm:grid-cols-2">
        {SHORTCUT_GROUPS.map((group) => (
          <section
            key={group.title}
            className={group.title === "Video player" ? "sm:col-span-2" : ""}
          >
            <h3 className="mb-2 text-sm font-semibold tracking-wide uppercase text-muted-foreground">
              {group.title}
            </h3>
            <ul
              className={`grid gap-x-6 gap-y-2 ${
                group.title === "Video player" ? "sm:grid-cols-2" : ""
              }`}
            >
              {group.shortcuts.map((shortcut) => (
                <li
                  key={`${group.title}-${shortcut.keys.join("+")}`}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <span>{shortcut.description}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    {shortcut.keys.map((key, index) => (
                      <Kbd key={`${key}-${index}`}>{key}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </DialogContent>
  </Dialog>
);

export default KeyboardShortcutsDialog;

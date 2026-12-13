import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  onRename: (name: string) => Promise<void>;
}

export function RenameDialog({ open, onOpenChange, name, onRename }: Props) {
  const [value, setValue] = useState(name);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setValue(name);
  }, [open, name]);
  const trimmed = value.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form
          className="grid gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!trimmed || trimmed === name) return onOpenChange(false);
            setSaving(true);
            try {
              await onRename(trimmed);
              onOpenChange(false);
            } finally {
              setSaving(false);
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Rename artwork</DialogTitle>
            <DialogDescription>The name appears in your library and on exported files.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="artwork-name">Name</FieldLabel>
            <Input
              id="artwork-name"
              value={value}
              maxLength={100}
              autoFocus
              onChange={(e) => setValue(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!trimmed || saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

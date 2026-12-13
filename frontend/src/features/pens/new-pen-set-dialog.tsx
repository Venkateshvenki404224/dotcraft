import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberField } from "@/components/form-fields";

export interface NewPenSetState {
  name: string;
  count: number;
  /** Smallest circle for these pens, when known from a suggestion. */
  circle?: number;
}

/** Name the set and say how many pens it has; the editor opens with that many starter colours. */
export function NewPenSetDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [count, setCount] = useState(24);
  useEffect(() => {
    if (open) {
      setName("");
      setCount(24);
    }
  }, [open]);
  const valid = name.trim() !== "" && count >= 2 && count <= 24;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            onOpenChange(false);
            navigate("/pens/new", { state: { name: name.trim(), count: Math.round(count) } satisfies NewPenSetState });
          }}
        >
          <DialogHeader>
            <DialogTitle>New pen set</DialogTitle>
            <DialogDescription>
              Name it after the box, such as “Camel 24”. You will set the real colours on the next page.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="pen-set-name">Name</FieldLabel>
            <Input
              id="pen-set-name"
              value={name}
              maxLength={60}
              autoFocus
              placeholder="Camel 24"
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <NumberField
            label="Pens in the set"
            min={2}
            max={24}
            value={count}
            onChange={setCount}
            description="Up to 24. Leave out pens you do not want on your sheets."
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid}>
              Continue
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

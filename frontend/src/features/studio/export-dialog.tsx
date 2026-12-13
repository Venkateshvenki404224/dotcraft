import { useState } from "react";
import { Download, Info } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { SegmentedField, SelectField } from "@/components/form-fields";
import { download, errorMessage } from "@/lib/api";
import { fileStem } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

const CHOICES = [
  { id: "template", title: "Colouring sheet", text: "White numbered circles with the colour key", fmt: "PDF" },
  { id: "completed", title: "Answer page", text: "The finished mosaic in full colour", fmt: "PDF" },
  { id: "legend", title: "Colour key", text: "Codes, swatches and circle counts", fmt: "PDF" },
  { id: "image", title: "Image", text: "SVG for editing, or PNG at 300 or 600 DPI", fmt: "SVG, PNG" },
  { id: "data", title: "Data", text: "The palette as CSV, or the whole project as JSON", fmt: "CSV, JSON" },
] as const;
type Choice = (typeof CHOICES)[number]["id"];

export function ExportDialog({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [choice, setChoice] = useState<Choice>("template");
  const [imageFormat, setImageFormat] = useState<"svg" | "png">("png");
  const [appearance, setAppearance] = useState<"completed" | "template">("completed");
  const [dpi, setDpi] = useState<"300" | "600">("300");
  const [dataFormat, setDataFormat] = useState<"csv" | "json">("csv");
  const [busy, setBusy] = useState(false);

  const target = (): [string, string, string] => {
    const stem = fileStem(project.name);
    if (choice === "image")
      return imageFormat === "svg"
        ? [`artwork.svg?mode=${appearance}`, `${stem}-${appearance}.svg`, "SVG"]
        : [`preview.png?mode=${appearance}&dpi=${dpi}`, `${stem}-${appearance}-${dpi}dpi.png`, "PNG"];
    if (choice === "data")
      return dataFormat === "csv"
        ? ["palette.csv", `${stem}-palette.csv`, "CSV"]
        : ["project.json", `${stem}.json`, "JSON"];
    const names = { template: "colouring-sheet", completed: "answer", legend: "colour-key" };
    return [`${choice}.pdf`, `${stem}-${names[choice]}.pdf`, "PDF"];
  };
  const [path, filename, kind] = target();

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Export</DialogTitle>
          <DialogDescription>
            PDFs keep every circle at exactly {project.config.diameter} mm. Print at actual size.
          </DialogDescription>
        </DialogHeader>

        <RadioGroup value={choice} onValueChange={(v) => setChoice(v as Choice)} className="gap-2" aria-label="What to export">
          {CHOICES.map((c) => (
            <Label
              key={c.id}
              htmlFor={`export-${c.id}`}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl border p-3 font-normal transition-colors hover:bg-muted/60",
                choice === c.id && "border-primary bg-accent/50 hover:bg-accent/50",
              )}
            >
              <RadioGroupItem value={c.id} id={`export-${c.id}`} />
              <span className="grid flex-1 gap-0.5">
                <span className="font-medium">{c.title}</span>
                <span className="text-sm text-muted-foreground">{c.text}</span>
              </span>
              <span className="text-xs text-muted-foreground">{c.fmt}</span>
            </Label>
          ))}
        </RadioGroup>

        {choice === "image" && (
          <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
            <SegmentedField
              label="Format"
              value={imageFormat}
              onChange={setImageFormat}
              options={[
                { value: "png", label: "PNG" },
                { value: "svg", label: "SVG" },
              ]}
            />
            <SegmentedField
              label="Appearance"
              value={appearance}
              onChange={setAppearance}
              options={[
                { value: "completed", label: "Coloured" },
                { value: "template", label: "Blank" },
              ]}
            />
            {imageFormat === "png" && (
              <SelectField
                label="Resolution"
                value={dpi}
                onChange={setDpi}
                options={[
                  { value: "300", label: "300 DPI" },
                  { value: "600", label: "600 DPI" },
                ]}
              />
            )}
          </div>
        )}
        {choice === "data" && (
          <div className="rounded-xl border p-4">
            <SegmentedField
              label="Format"
              value={dataFormat}
              onChange={setDataFormat}
              options={[
                { value: "csv", label: "Palette CSV" },
                { value: "json", label: "Project JSON" },
              ]}
            />
          </div>
        )}

        <div className="flex gap-3 rounded-xl bg-muted p-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <p>
            New printer? Print the{" "}
            <button
              type="button"
              className="text-primary underline underline-offset-2"
              disabled={busy}
              onClick={() => run(() => download("/calibration.pdf", "dotcraft-calibration.pdf"))}
            >
              calibration sheet
            </button>{" "}
            first and check its 50 mm line with a ruler.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={busy}
            onClick={() => run(() => download(`/projects/${project.id}/export/${path}`, filename))}
          >
            <Download />
            {busy ? "Preparing…" : `Download ${kind}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

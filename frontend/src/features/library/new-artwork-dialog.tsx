import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { LoaderCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLibrary } from "@/app/library-context";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Config, Project } from "@/types";
import { newArtworkConfig } from "@/features/pens/pen-config";

const ACCEPT = ["image/png", "image/jpeg", "image/webp"];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Settings to carry over, when starting from an artwork already open in the studio. */
  config?: Config;
}

export function NewArtworkDialog({ open, onOpenChange, config }: Props) {
  const { samples, penSets, refresh } = useLibrary();
  // Without carried-over settings, new artworks use the default pen set, if there is one.
  const defaultPens = config ? undefined : penSets.find((s) => s.default);
  const settings = config ?? (defaultPens ? newArtworkConfig(defaultPens) : undefined);
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const create = async (key: string, imageId: () => Promise<string>, name: string) => {
    setBusy(key);
    try {
      const project = await api<Project>("/generate", "POST", {
        image_id: await imageId(),
        name,
        ...(settings ? { config: settings } : {}),
      });
      await refresh();
      onOpenChange(false);
      navigate(`/studio/${project.id}`, { state: { settingsUsed: !!config } });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const upload = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPT.includes(file.type)) {
      toast.error("Use a PNG, JPEG or WebP picture.");
      return;
    }
    const data = new FormData();
    data.append("file", file);
    create(
      "upload",
      async () => (await api<{ id: string }>("/images", "POST", data)).id,
      file.name.replace(/\.[^.]+$/, ""),
    );
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New artwork</DialogTitle>
          <DialogDescription>
            {config
              ? "Start from another picture. Your current page, dot and colour settings carry over."
              : defaultPens
                ? `Start from your own picture or a sample. It will be numbered for your “${defaultPens.name}” pens.`
                : "Start from your own picture or one of the built-in samples."}
          </DialogDescription>
        </DialogHeader>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            upload(e.dataTransfer.files[0]);
          }}
          className={cn(
            "flex flex-col items-center gap-2 rounded-xl border border-dashed border-input bg-card px-6 py-8 text-center transition-colors",
            dragging && "border-primary bg-accent/50",
          )}
        >
          {busy === "upload" ? (
            <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
          ) : (
            <Upload className="size-6 text-muted-foreground" aria-hidden="true" />
          )}
          <p className="font-medium">{busy === "upload" ? "Making your mosaic…" : "Drop a picture here"}</p>
          <p className="text-sm text-muted-foreground">PNG, JPEG or WebP, up to 40 MB. It stays on this computer.</p>
          <Button variant="outline" size="sm" className="mt-1" disabled={!!busy} onClick={() => input.current?.click()}>
            Choose a file
          </Button>
          <input
            ref={input}
            type="file"
            accept={ACCEPT.join(",")}
            className="sr-only"
            aria-label="Upload a picture"
            data-testid="upload-input"
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        <section className="grid gap-3">
          <h3 className="text-sm font-medium">Samples</h3>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {samples.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => create(s.id, async () => s.id, s.name)}
                  className="group grid w-full gap-1.5 rounded-xl border p-1.5 text-left text-xs transition-colors hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="relative block">
                    <img src={s.url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                    {busy === s.id && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/70">
                        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <span className="px-0.5 pb-0.5">{s.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </DialogContent>
    </Dialog>
  );
}

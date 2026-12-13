import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SwitchField } from "@/components/form-fields";
import { correctForPaper, rgbToHex, sampleArea, type Rgb } from "@/lib/colour";

/** Longest side the photo is reduced to. Plenty for reading swatches, and quick to sample. */
const MAX_SIDE = 1600;

interface Marker {
  x: number;
  y: number;
  label: string;
}

interface Props {
  /** Zero-based pen that the next click sets. */
  target: number;
  onPick: (hex: string) => void;
}

/**
 * Read pen colours from a photo of the coloured swatch sheet. The photo is
 * drawn on a canvas in this browser and is never uploaded.
 */
export function PhotoPicker({ target, onPick }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const pixels = useRef<ImageData | null>(null);
  const [paper, setPaper] = useState<Rgb | null>(null);
  const [correct, setCorrect] = useState(true);
  const [pickPaper, setPickPaper] = useState(true);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [hover, setHover] = useState<string | null>(null);

  const open = async (file: File | undefined) => {
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      const w = Math.round(bitmap.width * scale);
      const h = Math.round(bitmap.height * scale);
      const scaled = await createImageBitmap(bitmap, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" });
      bitmap.close();
      photo?.close();
      setPhoto(scaled);
      setMarkers([]);
      setPaper(null);
      setPickPaper(true);
    } catch {
      toast.error("That file could not be opened as a picture. Use a PNG, JPEG or WebP photo.");
    }
  };

  // Draw the photo with a numbered ring where each colour was read.
  useEffect(() => {
    const el = canvas.current;
    if (!el || !photo) return;
    el.width = photo.width;
    el.height = photo.height;
    const ctx = el.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(photo, 0, 0);
    pixels.current = ctx.getImageData(0, 0, el.width, el.height);
    // About 12 screen pixels at the size the photo is shown, whatever its resolution.
    const shown = el.clientWidth || el.width;
    const r = Math.max(8, Math.round((12 * el.width) / shown));
    ctx.font = `600 ${Math.round(r * 1.1)}px Geist, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const m of markers) {
      ctx.lineWidth = Math.max(2, r / 4);
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.beginPath();
      ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(m.label, m.x, m.y + 1);
    }
  }, [photo, markers]);

  useEffect(() => () => photo?.close(), [photo]);

  const readAt = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const el = canvas.current;
    const data = pixels.current;
    if (!el || !data) return null;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * el.width) / rect.width;
    const y = ((e.clientY - rect.top) * el.height) / rect.height;
    const radius = Math.max(2, Math.round(Math.min(el.width, el.height) * 0.006));
    return { x, y, rgb: sampleArea(data.data, data.width, data.height, x, y, radius) };
  };

  const finish = (rgb: Rgb) => rgbToHex(paper && correct ? correctForPaper(rgb, paper) : rgb);

  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const read = readAt(e);
    if (!read) return;
    if (pickPaper) {
      setPaper(read.rgb);
      setPickPaper(false);
      setMarkers((m) => [...m.filter((k) => k.label !== "P"), { x: read.x, y: read.y, label: "P" }]);
      return;
    }
    const label = String(target + 1);
    setMarkers((m) => [...m.filter((k) => k.label !== label), { x: read.x, y: read.y, label }]);
    onPick(finish(read.rgb));
  };

  if (!photo)
    return (
      <div className="grid justify-items-start gap-3">
        <p className="text-sm text-muted-foreground">
          Colour the swatch sheet with your pens, take a photo of it, and open the photo here. It stays in this browser.
        </p>
        <Button variant="outline" onClick={() => input.current?.click()}>
          <ImagePlus />
          Open a photo
        </Button>
        <FileInput input={input} onFile={open} />
      </div>
    );

  return (
    <div className="grid gap-3">
      <div className="flex min-h-9 items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm" role="status">
        <span className="flex-1">
          {pickPaper ? (
            <>
              <span className="font-medium">Click blank paper</span> so DotCraft can correct for the light.
            </>
          ) : (
            <>
              Click the box for <span className="font-medium">pen {target + 1}</span>.
            </>
          )}
        </span>
        {hover && (
          <span
            className="size-5 shrink-0 rounded-full ring-1 ring-foreground/15 ring-inset"
            style={{ background: hover }}
            aria-hidden="true"
          />
        )}
        {pickPaper && (
          <Button variant="ghost" size="sm" onClick={() => setPickPaper(false)}>
            Skip
          </Button>
        )}
      </div>
      <canvas
        ref={canvas}
        // Auto width and height keep the photo's shape, so a click maps straight to its pixels.
        className="mx-auto block h-auto max-h-[60dvh] w-auto max-w-full cursor-crosshair rounded-lg border"
        aria-label="Photo of your swatch sheet. Click a box to read its colour."
        onClick={click}
        onMouseMove={(e) => {
          const read = readAt(e);
          setHover(read ? (pickPaper ? rgbToHex(read.rgb) : finish(read.rgb)) : null);
        }}
        onMouseLeave={() => setHover(null)}
      />
      <SwitchField
        label="Correct for paper colour"
        description={
          paper ? "Makes the photographed paper pure white and shifts the ink colours to match." : "Click blank paper first to use this."
        }
        checked={!!paper && correct}
        onChange={setCorrect}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setPickPaper(true)}>
          <RotateCcw />
          Read the paper again
        </Button>
        <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
          <Camera />
          Another photo
        </Button>
      </div>
      <FileInput input={input} onFile={open} />
    </div>
  );
}

function FileInput({ input, onFile }: { input: React.RefObject<HTMLInputElement | null>; onFile: (f: File | undefined) => void }) {
  return (
    <input
      ref={input}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      className="sr-only"
      aria-label="Photo of your swatch sheet"
      data-testid="swatch-photo-input"
      onChange={(e) => {
        onFile(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );
}

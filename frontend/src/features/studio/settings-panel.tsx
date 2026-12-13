import { Link } from "react-router";
import { Grid2x2, Hexagon, ImagePlus, RotateCw } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { NumberField, SegmentedField, SelectField, SliderField, SwitchField } from "@/components/form-fields";
import { useLibrary } from "@/app/library-context";
import { imageUrl } from "@/lib/api";
import { maxCodeSize } from "@/lib/colour";
import type { Config } from "@/types";
import { applyCustomColours, applyPaletteMode, applyPenSet, penSetStatus, penSetValue } from "@/features/pens/pen-config";

const PRESETS = [
  { value: "2,24", label: "Photo detail: 2 mm, 24 colours" },
  { value: "3,20", label: "Expert: 3 mm, 20 colours" },
  { value: "4,12", label: "Advanced: 4 mm, 12 colours" },
  { value: "6,8", label: "Intermediate: 6 mm, 8 colours" },
  { value: "10,6", label: "Beginner: 10 mm, 6 colours" },
] as const;

export { maxCodeSize };

const PALETTE_MODES = [
  { value: "6", label: "Generic 6 colours" },
  { value: "12", label: "Generic 12 colours" },
  { value: "24", label: "Generic 24 colours" },
  { value: "custom", label: "Type HEX colours" },
];

export function applyPreset(c: Config, value: string): Config {
  const [d, colours] = value.split(",").map(Number);
  return {
    ...c,
    diameter: d,
    colours,
    code_size: Math.min(c.code_size, d === 2 ? 3 : d === 3 ? 4 : 6),
    ...(d === 2 ? { spacing: 0.2, palette_mode: "auto", sampling: "area" as const, grid: "square" } : {}),
  };
}

/** The preset this config matches, or "" for custom settings. */
export function presetFor(c: Config): string {
  // A preset shows as selected only when every field it sets still matches.
  const { code_size: _, ...current } = c;
  return (
    PRESETS.find((p) => {
      const { code_size: __, ...applied } = applyPreset(c, p.value);
      return JSON.stringify(applied) === JSON.stringify(current);
    })?.value ?? ""
  );
}

interface Props {
  config: Config;
  setConfig: (c: Config) => void;
  imageId: string;
  dirty: boolean;
  busy: boolean;
  onApply: () => void;
  onDiscard: () => void;
  onNewArtwork: () => void;
}

export function SettingsPanel({ config: c, setConfig, imageId, dirty, busy, onApply, onDiscard, onNewArtwork }: Props) {
  const set = <K extends keyof Config>(key: K, value: Config[K]) => {
    if (key === "diameter") {
      const d = value as number;
      setConfig({ ...c, diameter: d, code_size: Math.max(3, Math.min(c.code_size, maxCodeSize(d))) });
    } else setConfig({ ...c, [key]: value });
  };
  const preset = presetFor(c);
  const { penSets } = useLibrary();
  const pens = penSetStatus(c, penSets);
  const paletteValue = pens.set ? penSetValue(pens.set.id!) : c.palette_mode;
  const choosePalette = (value: string) => {
    const set = penSets.find((s) => penSetValue(s.id!) === value);
    setConfig(set ? applyPenSet(c, set) : applyPaletteMode(c, value));
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <Accordion type="multiple" defaultValue={["source", "page", "dots"]} className="px-4">
          <AccordionItem value="source">
            <AccordionTrigger>Source image</AccordionTrigger>
            <AccordionContent>
              <div className="flex items-center gap-3">
                <img
                  src={imageUrl(imageId)}
                  alt="Source picture"
                  className="h-16 w-12 shrink-0 rounded-md border object-cover"
                />
                <div className="grid gap-2">
                  <p className="text-sm text-muted-foreground">Start a new artwork from another picture with these settings.</p>
                  <Button variant="outline" size="sm" className="w-fit" onClick={onNewArtwork}>
                    <ImagePlus />
                    Use another picture
                  </Button>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="page">
            <AccordionTrigger>Page</AccordionTrigger>
            <AccordionContent>
              <FieldGroup className="gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <SelectField
                    label="Paper size"
                    value={c.paper}
                    onChange={(v) => set("paper", v)}
                    options={[
                      { value: "A5", label: "A5" },
                      { value: "A4", label: "A4" },
                      { value: "A3", label: "A3" },
                      { value: "custom", label: "Custom" },
                    ]}
                  />
                  <NumberField label="Margin" unit="mm" min={2} max={50} step={0.5} value={c.margin} onChange={(v) => set("margin", v)} />
                </div>
                {c.paper === "custom" && (
                  <div className="grid grid-cols-2 gap-3">
                    <NumberField label="Width" unit="mm" min={60} max={600} value={c.custom_width} onChange={(v) => set("custom_width", v)} />
                    <NumberField label="Height" unit="mm" min={60} max={600} value={c.custom_height} onChange={(v) => set("custom_height", v)} />
                  </div>
                )}
                <SegmentedField
                  label="Orientation"
                  value={c.orientation}
                  onChange={(v) => set("orientation", v)}
                  options={[
                    { value: "portrait", label: "Portrait" },
                    { value: "landscape", label: "Landscape" },
                  ]}
                />
                <SegmentedField
                  label="Page background"
                  value={c.background}
                  onChange={(v) => set("background", v)}
                  options={[
                    { value: "#000000", label: "Black" },
                    { value: "#ffffff", label: "White" },
                  ]}
                />
              </FieldGroup>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="dots">
            <AccordionTrigger>Dots</AccordionTrigger>
            <AccordionContent>
              <FieldGroup className="gap-4">
                <SelectField
                  label="Preset"
                  placeholder="Custom settings"
                  value={preset}
                  onChange={(v) => setConfig(applyPreset(c, v))}
                  options={PRESETS}
                />
                <div className="grid grid-cols-2 gap-3">
                  <NumberField label="Circle diameter" unit="mm" min={2} max={15} step={0.5} value={c.diameter} onChange={(v) => set("diameter", v)} />
                  <NumberField label="Gap" unit="mm" min={0} max={10} step={0.1} value={c.spacing} onChange={(v) => set("spacing", v)} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {c.diameter <= 2.5
                    ? "Photo detail works best with 24 extracted colours, a 0.2 mm gap and a close crop on the face."
                    : "Diameter is the size of each circle. The gap is the empty space between circles."}
                </p>
                <SegmentedField
                  label="Grid"
                  value={c.grid}
                  onChange={(v) => set("grid", v)}
                  options={[
                    { value: "square", label: "Square", icon: <Grid2x2 /> },
                    { value: "hex", label: "Hexagonal", icon: <Hexagon /> },
                  ]}
                />
              </FieldGroup>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="colours">
            <AccordionTrigger>Colours and codes</AccordionTrigger>
            <AccordionContent>
              <FieldGroup className="gap-4">
                <SelectField
                  label="Palette"
                  value={paletteValue}
                  onChange={choosePalette}
                  options={[
                    { value: "auto", label: "Extract from the picture" },
                    ...penSets.map((s) => ({ value: penSetValue(s.id!), label: `${s.name} (${s.pens.length} pens)` })),
                    ...PALETTE_MODES,
                  ]}
                  description={
                    pens.set ? (
                      <>
                        Code 5 is pen 5 in “{pens.set.name}”. <Link to={`/pens/${pens.set.id}`} className="underline underline-offset-2">Edit these pens</Link>
                      </>
                    ) : c.palette_mode === "auto" ? (
                      <>
                        To number sheets for pens you own, <Link to="/pens" className="underline underline-offset-2">save them in My pens</Link>.
                      </>
                    ) : pens.deleted ? (
                      `Made with the pen set “${c.pen_set}”, which has been deleted. The colours are kept.`
                    ) : (
                      "Generic colours are digital approximations, not a brand. Test your pens on paper."
                    )
                  }
                />
                {pens.set && pens.stale && (
                  <div className="grid gap-2 rounded-lg bg-muted p-3 text-sm">
                    <p>“{pens.set.name}” has changed since this artwork was made.</p>
                    <Button variant="outline" size="sm" className="w-fit" onClick={() => setConfig(applyPenSet(c, pens.set!))}>
                      Use the latest colours
                    </Button>
                  </div>
                )}
                {pens.set && c.diameter < pens.set.circle && (
                  <div className="grid gap-2 rounded-lg bg-muted p-3 text-sm">
                    <p>
                      These pens need circles of at least {pens.set.circle} mm. At {c.diameter} mm the ink will spill into the next circle.
                    </p>
                    <Button variant="outline" size="sm" className="w-fit" onClick={() => set("diameter", pens.set!.circle)}>
                      Use {pens.set.circle} mm circles
                    </Button>
                  </div>
                )}
                {c.palette_mode === "auto" && (
                  <SliderField label="Number of colours" min={2} max={24} value={c.colours} onChange={(v) => set("colours", v)} />
                )}
                {c.palette_mode === "custom" && !pens.set && (
                  <Field>
                    <FieldLabel htmlFor="custom-palette">Pen colours</FieldLabel>
                    <Textarea
                      id="custom-palette"
                      rows={3}
                      className="font-mono text-sm"
                      value={c.custom_palette.join(", ")}
                      onChange={(e) => setConfig(applyCustomColours(c, e.target.value.split(",").map((v) => v.trim())))}
                    />
                    <FieldDescription>HEX colours separated by commas, for example #1F6FB2, #E94F37.</FieldDescription>
                  </Field>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <SelectField
                    label="Codes"
                    value={c.codes}
                    onChange={(v) => set("codes", v)}
                    options={[
                      { value: "numbers", label: "1, 2, 3" },
                      { value: "letters", label: "A, B, C" },
                    ]}
                  />
                  <NumberField label="Code size" unit="pt" min={3} max={14} step={0.5} value={c.code_size} onChange={(v) => set("code_size", v)} />
                </div>
                <SelectField
                  label="Colour key"
                  value={c.legend}
                  onChange={(v) => set("legend", v)}
                  options={[
                    { value: "separate", label: "On its own page" },
                    { value: "below", label: "Below the artwork" },
                  ]}
                />
                <NumberField label="Outline thickness" unit="mm" min={0} max={0.8} step={0.05} value={c.outline} onChange={(v) => set("outline", v)} />
                <SliderField
                  label="Code grey level"
                  min={40}
                  max={190}
                  value={c.code_darkness}
                  onChange={(v) => set("code_darkness", v)}
                  description="Higher values print lighter grey codes."
                />
                <SelectField
                  label="Code position"
                  value={c.code_position}
                  onChange={(v) => set("code_position", v)}
                  options={[
                    { value: "center", label: "Centre" },
                    { value: "top", label: "Near the top" },
                    { value: "bottom", label: "Near the bottom" },
                  ]}
                />
                <SwitchField
                  label="Error diffusion"
                  description="Spreads colour differences to keep gradients smooth."
                  checked={c.dithering}
                  onChange={(v) => set("dithering", v)}
                />
                <SwitchField
                  label="Skip transparent areas"
                  checked={c.exclude_transparent}
                  onChange={(v) => set("exclude_transparent", v)}
                />
              </FieldGroup>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="image">
            <AccordionTrigger>Image adjustments</AccordionTrigger>
            <AccordionContent>
              <FieldGroup className="gap-4">
                <Button variant="outline" className="justify-between" onClick={() => set("rotation", (c.rotation + 90) % 360)}>
                  <span className="flex items-center gap-2">
                    <RotateCw />
                    Rotate 90°
                  </span>
                  <span className="text-muted-foreground tabular-nums">{c.rotation}°</span>
                </Button>
                <SelectField
                  label="Image fitting"
                  value={c.fit ?? "cover"}
                  onChange={(v) => set("fit", v)}
                  options={[
                    { value: "cover", label: "Fill the page, crop the edges" },
                    { value: "contain", label: "Show the whole picture" },
                  ]}
                />
                <SelectField
                  label="Detail sampling"
                  value={c.sampling ?? "area"}
                  onChange={(v) => set("sampling", v)}
                  options={[
                    { value: "area", label: "Smooth photo detail" },
                    { value: "point", label: "Single-pixel sampling" },
                  ]}
                />
                <SliderField label="Crop zoom" min={1} max={4} step={0.1} value={c.crop_zoom} onChange={(v) => set("crop_zoom", v)} format={(v) => `${v.toFixed(1)}×`} />
                <SliderField label="Horizontal position" min={0} max={1} step={0.05} value={c.crop_x} onChange={(v) => set("crop_x", v)} format={(v) => `${Math.round(v * 100)}%`} />
                <SliderField label="Vertical position" min={0} max={1} step={0.05} value={c.crop_y} onChange={(v) => set("crop_y", v)} format={(v) => `${Math.round(v * 100)}%`} />
                <SliderField label="Brightness" min={0.2} max={2} step={0.1} value={c.brightness} onChange={(v) => set("brightness", v)} />
                <SliderField label="Contrast" min={0.2} max={2} step={0.1} value={c.contrast} onChange={(v) => set("contrast", v)} />
                <SliderField label="Saturation" min={0} max={2} step={0.1} value={c.saturation} onChange={(v) => set("saturation", v)} />
              </FieldGroup>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </ScrollArea>

      {dirty && (
        <div className="grid gap-3 border-t bg-muted/60 p-4" role="region" aria-label="Unapplied changes">
          <p className="text-sm text-muted-foreground">Changes are not applied yet. Regenerating clears digital colouring progress.</p>
          <div className="flex gap-2">
            <Button className="flex-1" disabled={busy} onClick={onApply}>
              {busy ? "Generating…" : "Apply changes"}
            </Button>
            <Button variant="outline" disabled={busy} onClick={onDiscard}>
              Discard
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

import {
  ChevronDown,
  SlidersHorizontal,
  Grid2X2,
  Hexagon,
  Upload,
  ImagePlus,
  RotateCw,
} from "lucide-react";
import type { Config } from "../types";
interface Props {
  config: Config;
  setConfig: (config: Config) => void;
  onUpload: (file: File) => void;
  onSamples: () => void;
  busy: boolean;
}
export function Settings({
  config: c,
  setConfig,
  onUpload,
  onSamples,
  busy,
}: Props) {
  const set = (key: keyof Config, value: unknown) => {
    if (key === "diameter") {
      const maxCode =
        Math.floor(((Number(value) * 0.78) / (0.352778 * 1.25)) * 2) / 2;
      setConfig({
        ...c,
        diameter: Number(value),
        code_size: Math.max(3, Math.min(c.code_size, maxCode)),
      });
    } else setConfig({ ...c, [key]: value });
  };
  const number = (
    label: string,
    key: keyof Config,
    min: number,
    max: number,
    step = 1,
    suffix = "",
  ) => (
    <label className="field">
      {label}
      <div className="number-input">
        <input
          aria-label={label}
          type="number"
          min={min}
          max={max}
          step={step}
          value={c[key] as number}
          onChange={(e) => set(key, Number(e.target.value))}
        />
        {suffix && <span>{suffix}</span>}
      </div>
    </label>
  );
  const slider = (
    label: string,
    key: keyof Config,
    min: number,
    max: number,
    step: number,
  ) => (
    <label className="slider-field">
      <span>
        {label}
        <b>{Number(c[key]).toFixed(step < 1 ? 1 : 0)}</b>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={Number(c[key])}
        onChange={(e) => set(key, Number(e.target.value))}
      />
    </label>
  );
  return (
    <aside className="settings panel">
      <div className="panel-title">
        <SlidersHorizontal size={15} />
        <h2>Artwork settings</h2>
        <span className="tiny-pill">mm</span>
      </div>
      <section>
        <div className="section-heading">SOURCE IMAGE</div>
        <div className="source-actions">
          <label className="upload-button">
            <Upload size={15} /> Upload image
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={(e) => {
                if (e.target.files?.[0]) onUpload(e.target.files[0]);
                e.target.value = "";
              }}
            />
          </label>
          <button
            className="icon-button"
            title="Choose sample artwork"
            aria-label="Choose sample artwork"
            onClick={onSamples}
          >
            <ImagePlus size={17} />
          </button>
        </div>
        <p className="hint">PNG, JPG or WebP · Up to 40 MB</p>
      </section>
      <section>
        <div className="section-heading">PAGE SETUP</div>
        <div className="two-fields">
          <label className="field">
            Paper size
            <select
              value={c.paper}
              onChange={(e) => set("paper", e.target.value)}
            >
              <option>A5</option>
              <option>A4</option>
              <option>A3</option>
              <option value="custom">Custom</option>
            </select>
          </label>
          <label className="field">
            Orientation
            <select
              value={c.orientation}
              onChange={(e) => set("orientation", e.target.value)}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </label>
        </div>
        {c.paper === "custom" && (
          <div className="two-fields">
            {number("Width", "custom_width", 60, 600, 1, "mm")}
            {number("Height", "custom_height", 60, 600, 1, "mm")}
          </div>
        )}
        {number("Page margins", "margin", 2, 50, 0.5, "mm")}
        <label className="field">Page background</label>
        <div className="segmented">
          <button
            className={c.background === "#000000" ? "active" : ""}
            onClick={() => set("background", "#000000")}
          >
            <i className="bg-dot black" />
            Black
          </button>
          <button
            className={c.background === "#ffffff" ? "active" : ""}
            onClick={() => set("background", "#ffffff")}
          >
            <i className="bg-dot white" />
            White
          </button>
        </div>
      </section>
      <section>
        <div className="section-heading">DOT GEOMETRY</div>
        <label className="field">
          Difficulty preset
          <select
            aria-label="Difficulty preset"
            value=""
            onChange={(e) => {
              const [d, col] = e.target.value.split(",").map(Number);
              setConfig({
                ...c,
                diameter: d,
                colours: col,
                code_size: Math.min(c.code_size, d === 2 ? 3 : d === 3 ? 4 : 6),
                ...(d === 2
                  ? {
                      spacing: 0.2,
                      palette_mode: "auto",
                      sampling: "area",
                      grid: "square",
                    }
                  : {}),
              });
            }}
          >
            <option value="" disabled>
              Custom settings
            </option>
            <option value="2,24">Photo detail · 2 mm / 24 colours</option>
            <option value="10,6">Beginner · 10 mm / 6 colours</option>
            <option value="6,8">Intermediate · 6 mm / 8 colours</option>
            <option value="4,12">Advanced · 4 mm / 12 colours</option>
            <option value="3,20">Expert · 3 mm / 20 colours</option>
          </select>
        </label>
        <div className="two-fields">
          {number("Circle diameter", "diameter", 2, 15, 0.5, "mm")}
          {number("Circle spacing", "spacing", 0, 10, 0.1, "mm")}
        </div>
        <p className="hint">
          Diameter is the size of each circle. Spacing is the empty gap between
          circles.
        </p>
        {c.diameter <= 2.5 && (
          <p className="hint">
            Photo detail: use 24 extracted colours and a 0.2 mm gap. Crop close
            to the face. These tiny circles and codes are intended for
            fine-detail colouring.
          </p>
        )}
        <label className="field">Grid arrangement</label>
        <div className="segmented">
          <button
            className={c.grid === "square" ? "active" : ""}
            onClick={() => set("grid", "square")}
          >
            <Grid2X2 size={14} />
            Square
          </button>
          <button
            className={c.grid === "hex" ? "active" : ""}
            onClick={() => set("grid", "hex")}
          >
            <Hexagon size={14} />
            Hexagonal
          </button>
        </div>
      </section>
      <section>
        <div className="section-heading">COLOUR & CODES</div>
        <label className="field">
          Colour palette
          <select
            value={c.palette_mode}
            onChange={(e) => set("palette_mode", e.target.value)}
          >
            <option value="auto">Extract from image</option>
            <option value="6">Generic 6-colour pen set</option>
            <option value="12">Generic 12-colour pen set</option>
            <option value="24">Generic 24-colour pen set</option>
            <option value="custom">Custom pen colours</option>
          </select>
        </label>
        {c.palette_mode === "auto" ? (
          slider("Number of colours", "colours", 2, 24, 1)
        ) : (
          <p className="hint">
            Digital approximations, not a specific pen brand. Test your actual
            pens on paper.
          </p>
        )}
        {c.palette_mode === "custom" && (
          <label className="field">
            HEX colours, separated by commas
            <textarea
              aria-label="Custom pen colours"
              value={c.custom_palette.join(", ")}
              rows={4}
              onChange={(e) =>
                set(
                  "custom_palette",
                  e.target.value.split(",").map((v) => v.trim()),
                )
              }
            />
          </label>
        )}
        <div className="two-fields">
          <label className="field">
            Colour codes
            <select
              value={c.codes}
              onChange={(e) => set("codes", e.target.value)}
            >
              <option value="numbers">1, 2, 3…</option>
              <option value="letters">A, B, C…</option>
            </select>
          </label>
          {number("Code size", "code_size", 3, 14, 0.5, "pt")}
        </div>
        <label className="field">
          Colour key placement
          <select
            value={c.legend}
            onChange={(e) => set("legend", e.target.value)}
          >
            <option value="separate">Separate page</option>
            <option value="below">Below artwork</option>
          </select>
        </label>
        <details>
          <summary>
            Fine-tune the template <ChevronDown size={14} />
          </summary>
          {number("Outline thickness", "outline", 0, 0.8, 0.05, "mm")}
          {slider("Code grey level", "code_darkness", 40, 190, 1)}
          <p className="hint">Higher values produce lighter grey codes.</p>
          <label className="field">
            Code position
            <select
              value={c.code_position}
              onChange={(e) => set("code_position", e.target.value)}
            >
              <option value="center">Centre</option>
              <option value="top">Near top</option>
              <option value="bottom">Near bottom</option>
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={c.dithering}
              onChange={(e) => set("dithering", e.target.checked)}
            />
            Perceptual error diffusion
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={c.exclude_transparent}
              onChange={(e) => set("exclude_transparent", e.target.checked)}
            />
            Skip transparent regions
          </label>
        </details>
      </section>
      <section>
        <details>
          <summary>
            Image adjustments <ChevronDown size={14} />
          </summary>
          <button
            className="secondary full"
            onClick={() => set("rotation", (c.rotation + 90) % 360)}
          >
            <RotateCw size={14} />
            Rotate 90° <span>{c.rotation}°</span>
          </button>
          <label className="field">
            Image fitting
            <select
              value={c.fit ?? "cover"}
              onChange={(e) => set("fit", e.target.value)}
            >
              <option value="cover">Fill page (crop edges)</option>
              <option value="contain">Show whole image</option>
            </select>
          </label>
          <label className="field">
            Detail sampling
            <select
              value={c.sampling ?? "area"}
              onChange={(e) => set("sampling", e.target.value)}
            >
              <option value="area">Smooth photo detail</option>
              <option value="point">Single-pixel sampling</option>
            </select>
          </label>
          {slider("Crop zoom", "crop_zoom", 1, 4, 0.1)}
          {slider("Horizontal position", "crop_x", 0, 1, 0.05)}
          {slider("Vertical position", "crop_y", 0, 1, 0.05)}
          {slider("Brightness", "brightness", 0.2, 2, 0.1)}
          {slider("Contrast", "contrast", 0.2, 2, 0.1)}
          {slider("Saturation", "saturation", 0, 2, 0.1)}
          <p className="hint">Apply changes to update all previews.</p>
        </details>
      </section>
    </aside>
  );
}

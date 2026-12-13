import { useCallback, useEffect, useRef, useState } from "react";
import type { Dot, Mode, Project } from "@/types";
import { cn } from "@/lib/utils";
import { paperLabel } from "@/lib/format";
import { previewUrl } from "@/lib/api";

/** Printed in the bottom margin of every page, image and PDF DotCraft makes. */
export const BRAND = "Built by DotCraft";
const PT = 72 / 25.4;

// Print colours, not UI colours: the canvas draws exactly what the PDF prints.
const PRINT = {
  circle: "#ffffff",
  outline: "#747474",
  legendPaper: "#ffffff",
  legendTitle: "#192b36",
  legendText: "#263440",
};

interface Props {
  project: Project;
  mode: Mode;
  zoom: number;
  pan: boolean;
  filled: Set<number>;
  selected: number;
  onStroke: (ids: number[]) => void;
  onWrong: () => void;
}

/** Draws the mosaic from saved circle geometry and handles click-and-drag colouring. */
export function ArtworkCanvas({ project, mode, zoom, pan, filled, selected, onStroke, onWrong }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [bounds, setBounds] = useState({ width: 700, height: 700 });
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const active = useRef(false);
  const stroke = useRef<Set<number>>(new Set());
  const pointer = useRef({ x: 0, y: 0 });
  const frame = useRef<number | null>(null);
  const latestDraw = useRef<() => void>(() => {});
  const index = useRef(new Map<string, Dot[]>());
  const { mosaic: m, config: c } = project;

  useEffect(() => {
    const el = container.current!;
    const ro = new ResizeObserver(([e]) =>
      setBounds({ width: e.contentRect.width, height: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Spatial index so pointer hit-testing only checks nearby circles.
  useEffect(() => {
    const cells = new Map<string, Dot[]>();
    for (const d of m.circles) {
      const key = `${Math.floor(d.x / c.diameter)},${Math.floor(d.y / c.diameter)}`;
      const cell = cells.get(key);
      if (cell) cell.push(d);
      else cells.set(key, [d]);
    }
    index.current = cells;
    stroke.current.clear();
  }, [m, c.diameter]);

  useEffect(() => {
    setSource(null);
    if (mode !== "original" && mode !== "quantized") return;
    const im = new Image();
    im.onload = () => setSource(im);
    im.src = previewUrl(project.id, mode, project.updated);
    return () => {
      im.onload = null;
    };
  }, [mode, project.id, project.updated]);

  const pad = bounds.width < 640 ? 24 : 64;
  const scale =
    Math.max(0.2, Math.min((bounds.width - pad) / m.width, (bounds.height - pad - 24) / m.height)) * zoom;
  const width = m.width * scale;
  const height = m.height * scale;

  const draw = useCallback(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.fillStyle = c.background;
    ctx.fillRect(0, 0, m.width, m.height);
    const colourCount =
      c.palette_mode === "auto"
        ? c.colours
        : c.palette_mode === "custom"
          ? c.custom_palette.length
          : Number(c.palette_mode);
    const legendHeight = c.legend === "below" ? 12 + Math.ceil(colourCount / 2) * 7 : 0;

    if (mode === "original" || mode === "quantized") {
      if (source)
        ctx.drawImage(source, c.margin, c.margin, m.width - 2 * c.margin, m.height - 2 * c.margin - legendHeight);
    } else {
      const fs = (c.code_size * 25.4) / 72;
      const offset =
        c.code_position === "top" ? -c.diameter * 0.2 : c.code_position === "bottom" ? c.diameter * 0.2 : 0;
      for (const d of m.circles) {
        const coloured =
          mode === "completed" || (mode === "play" && (filled.has(d.id) || stroke.current.has(d.id)));
        ctx.fillStyle = coloured ? m.palette[d.colour].hex : PRINT.circle;
        ctx.beginPath();
        ctx.arc(d.x, d.y, c.diameter / 2, 0, Math.PI * 2);
        ctx.fill();
        if (coloured) continue;
        if (c.outline) {
          ctx.strokeStyle = PRINT.outline;
          ctx.lineWidth = c.outline;
          ctx.beginPath();
          ctx.arc(d.x, d.y, (c.diameter - c.outline) / 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = `rgb(${c.code_darkness},${c.code_darkness},${c.code_darkness})`;
        ctx.font = `${fs}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.fillText(m.palette[d.colour].code, d.x, d.y + offset + fs * 0.34);
      }
    }

    if (legendHeight) {
      const top = m.height - c.margin - legendHeight;
      ctx.fillStyle = PRINT.legendPaper;
      ctx.fillRect(c.margin, top, m.width - 2 * c.margin, legendHeight);
      ctx.fillStyle = PRINT.legendTitle;
      ctx.font = "bold 3.5px Arial";
      ctx.textAlign = "left";
      ctx.fillText("Your colour key", c.margin + 3, top + 6);
      const rows = Math.ceil(m.palette.length / 2);
      const cw = (m.width - 2 * c.margin) / 2;
      m.palette.forEach((p, i) => {
        const x = c.margin + 3 + Math.floor(i / rows) * cw;
        const y = top + 12 + (i % rows) * Math.min(9, (legendHeight - 14) / rows);
        ctx.fillStyle = p.hex;
        ctx.beginPath();
        ctx.arc(x + 2, y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PRINT.legendText;
        ctx.font = "2.4px Arial";
        ctx.textAlign = "left";
        ctx.fillText(`${p.code} ${p.name}`, x + 6, y + 0.8);
        ctx.textAlign = "right";
        ctx.fillText(String(p.count), x + cw - 6, y + 0.8);
      });
    }

    // The credit line, sized and placed exactly as in the PDF footer (backend/app/branding.py).
    // A 1-unit font's width is the text's width-to-size ratio, as stringWidth(text, font, 1) in ReportLab.
    ctx.font = "1px Arial";
    const ratio = Math.max(ctx.measureText(BRAND).width, 1e-3);
    const sizePt = Math.min(4.5, ((m.width / 3) * PT) / ratio);
    const sizeMm = sizePt / PT; // canvas units are millimetres
    ctx.fillStyle = c.background === "#000000" ? "#8c8c8c" : "#9a9a9a";
    ctx.font = `${sizeMm}px Arial`;
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(BRAND, m.width - Math.max(c.margin, 3), m.height - Math.max(0.6, c.margin / 2 - sizeMm * 0.36));
  }, [width, height, scale, m, c, mode, filled, source]);

  latestDraw.current = draw;
  useEffect(draw, [draw]);
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const scheduleDraw = () => {
    if (frame.current === null)
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        latestDraw.current();
      });
  };

  const colourAt = (clientX: number, clientY: number) => {
    const rect = canvas.current!.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * m.width;
    const y = ((clientY - rect.top) / rect.height) * m.height;
    const cx = Math.floor(x / c.diameter);
    const cy = Math.floor(y / c.diameter);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const dot of index.current.get(`${cx + dx},${cy + dy}`) || []) {
          if (Math.hypot(dot.x - x, dot.y - y) > c.diameter / 2) continue;
          if (filled.has(dot.id)) return;
          if (dot.colour === selected) {
            stroke.current.add(dot.id);
            scheduleDraw();
          } else onWrong();
          return;
        }
  };

  const finish = () => {
    if (!active.current) return;
    active.current = false;
    if (stroke.current.size) {
      onStroke([...stroke.current]);
      stroke.current.clear();
    }
  };

  return (
    <div
      ref={container}
      className={cn("relative min-h-0 w-full flex-1 overflow-auto", pan && "cursor-grab active:cursor-grabbing")}
    >
      <div
        className="flex flex-col items-center justify-center gap-3"
        style={{ width: Math.max(width + pad, bounds.width), minHeight: Math.max(height + pad + 24, bounds.height) }}
      >
        <canvas
          ref={canvas}
          data-testid="artwork-canvas"
          aria-label={`${mode === "play" ? "Colouring" : mode} view of ${project.name}, ${m.total} circles`}
          className="rounded-[2px] shadow-[0_1px_2px_var(--paper-shadow),0_12px_32px_var(--paper-shadow)]"
          style={{
            width,
            height,
            cursor: pan ? "grab" : mode === "play" ? "crosshair" : "default",
            touchAction: pan ? "auto" : mode === "play" ? "none" : "auto",
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            active.current = true;
            pointer.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
            if (!pan && mode === "play") colourAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!active.current) return;
            if (pan) {
              container.current!.scrollLeft -= e.clientX - pointer.current.x;
              container.current!.scrollTop -= e.clientY - pointer.current.y;
              pointer.current = { x: e.clientX, y: e.clientY };
            } else if (mode === "play") {
              const dx = e.clientX - pointer.current.x;
              const dy = e.clientY - pointer.current.y;
              const steps = Math.ceil(Math.hypot(dx, dy) / Math.max(2, (c.diameter * scale) / 3));
              for (let i = 1; i <= steps; i++)
                colourAt(pointer.current.x + (dx * i) / steps, pointer.current.y + (dy * i) / steps);
              pointer.current = { x: e.clientX, y: e.clientY };
            }
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        />
        <p className="text-xs text-muted-foreground">
          {paperLabel(c.paper)}, {m.width} × {m.height} mm. Print at actual size.
        </p>
      </div>
    </div>
  );
}

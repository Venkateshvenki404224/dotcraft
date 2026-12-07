import { useEffect, useRef, useState, useCallback } from "react";
import type { Project, Mode, Dot } from "../types";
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
export function ArtworkCanvas({
  project,
  mode,
  zoom,
  pan,
  filled,
  selected,
  onStroke,
  onWrong,
}: Props) {
  const container = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [bounds, setBounds] = useState({ width: 700, height: 700 });
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const active = useRef(false),
    stroke = useRef<Set<number>>(new Set()),
    pointer = useRef({ x: 0, y: 0 });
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
  useEffect(() => {
    const cells = new Map<string, Dot[]>();
    m.circles.forEach((d) => {
      const key = `${Math.floor(d.x / c.diameter)},${Math.floor(d.y / c.diameter)}`;
      cells.set(key, [...(cells.get(key) || []), d]);
    });
    index.current = cells;
    stroke.current.clear();
  }, [m, c.diameter]);
  useEffect(() => {
    setSource(null);
    if (mode === "original" || mode === "quantized") {
      const im = new Image();
      im.onload = () => setSource(im);
      im.src = `/api/projects/${project.id}/preview/${mode}?v=${encodeURIComponent(project.updated)}`;
      return () => {
        im.onload = null;
      };
    }
  }, [mode, project.id, project.updated]);
  const scale =
    Math.max(
      0.2,
      Math.min((bounds.width - 100) / m.width, (bounds.height - 70) / m.height),
    ) * zoom;
  const width = m.width * scale,
    height = m.height * scale;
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
    const legendHeight =
      c.legend === "below"
        ? 12 +
          Math.ceil(
            (c.palette_mode === "auto"
              ? c.colours
              : c.palette_mode === "custom"
                ? c.custom_palette.length
                : Number(c.palette_mode)) / 2,
          ) *
            7
        : 0;
    if ((mode === "original" || mode === "quantized") && source)
      ctx.drawImage(
        source,
        c.margin,
        c.margin,
        m.width - 2 * c.margin,
        m.height - 2 * c.margin - legendHeight,
      );
    else if (mode !== "original" && mode !== "quantized") {
      for (const d of m.circles) {
        const isColour =
          mode === "completed" ||
          (mode === "play" && (filled.has(d.id) || stroke.current.has(d.id)));
        ctx.fillStyle = isColour ? m.palette[d.colour].hex : "#ffffff";
        ctx.beginPath();
        ctx.arc(d.x, d.y, c.diameter / 2, 0, Math.PI * 2);
        ctx.fill();
        if (!isColour) {
          if (c.outline) {
            ctx.strokeStyle = "#747474";
            ctx.lineWidth = c.outline;
            ctx.beginPath();
            ctx.arc(d.x, d.y, (c.diameter - c.outline) / 2, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = `rgb(${c.code_darkness},${c.code_darkness},${c.code_darkness})`;
          const fs = (c.code_size * 25.4) / 72;
          ctx.font = `${fs}px Arial`;
          ctx.textAlign = "center";
          ctx.textBaseline = "alphabetic";
          const offset =
            c.code_position === "top"
              ? -c.diameter * 0.2
              : c.code_position === "bottom"
                ? c.diameter * 0.2
                : 0;
          ctx.fillText(m.palette[d.colour].code, d.x, d.y + offset + fs * 0.34);
        }
      }
    }
    if (legendHeight) {
      const top = m.height - c.margin - legendHeight;
      ctx.fillStyle = "white";
      ctx.fillRect(c.margin, top, m.width - 2 * c.margin, legendHeight);
      ctx.fillStyle = "#192b36";
      ctx.font = "bold 3.5px Arial";
      ctx.textAlign = "left";
      ctx.fillText("Your colour key", c.margin + 3, top + 6);
      const rows = Math.ceil(m.palette.length / 2),
        cw = (m.width - 2 * c.margin) / 2;
      m.palette.forEach((p, i) => {
        const x = c.margin + 3 + Math.floor(i / rows) * cw,
          y = top + 12 + (i % rows) * Math.min(9, (legendHeight - 14) / rows);
        ctx.fillStyle = p.hex;
        ctx.beginPath();
        ctx.arc(x + 2, y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#263440";
        ctx.font = "2.4px Arial";
        ctx.textAlign = "left";
        ctx.fillText(`${p.code} ${p.name}`, x + 6, y + 0.8);
        ctx.textAlign = "right";
        ctx.fillText(String(p.count), x + cw - 6, y + 0.8);
      });
    }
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
    const x = ((clientX - rect.left) / rect.width) * m.width,
      y = ((clientY - rect.top) / rect.height) * m.height;
    const cx = Math.floor(x / c.diameter),
      cy = Math.floor(y / c.diameter);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (const dot of index.current.get(`${cx + dx},${cy + dy}`) || []) {
          if (Math.hypot(dot.x - x, dot.y - y) <= c.diameter / 2) {
            if (dot.colour === selected) {
              if (!filled.has(dot.id)) {
                stroke.current.add(dot.id);
                scheduleDraw();
              }
            } else if (!filled.has(dot.id)) onWrong();
            return;
          }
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
    <div className={`canvas-viewport ${pan ? "panning" : ""}`} ref={container}>
      <div
        className="page-wrap"
        style={{
          width: Math.max(width + 100, bounds.width),
          height: Math.max(height + 70, bounds.height),
        }}
      >
        <div className="paper" style={{ width, height }}>
          <canvas
            ref={canvas}
            aria-label={`${mode} preview of ${project.name}, ${m.total} circles`}
            style={{
              width,
              height,
              cursor: pan ? "grab" : mode === "play" ? "crosshair" : "default",
              touchAction: "none",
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
                const dx = e.clientX - pointer.current.x,
                  dy = e.clientY - pointer.current.y;
                const steps = Math.ceil(
                  Math.hypot(dx, dy) / Math.max(2, (c.diameter * scale) / 3),
                );
                for (let i = 1; i <= steps; i++)
                  colourAt(
                    pointer.current.x + (dx * i) / steps,
                    pointer.current.y + (dy * i) / steps,
                  );
                pointer.current = { x: e.clientX, y: e.clientY };
              }
            }}
            onPointerUp={finish}
            onPointerCancel={finish}
            onLostPointerCapture={finish}
          />
        </div>
        <span className="page-caption">
          {c.paper === "custom" ? "Custom" : c.paper} · {m.width} × {m.height}{" "}
          mm <span>PRINT AT 100%</span>
        </span>
      </div>
    </div>
  );
}

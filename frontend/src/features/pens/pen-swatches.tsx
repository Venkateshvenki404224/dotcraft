import { hexToRgb } from "@/lib/colour";
import { inkFor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Pen } from "@/types";

/** The pens of a set as numbered circles, as they appear in a colour key. */
export function PenSwatches({ pens, className }: { pens: Pen[]; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-8 gap-1.5", className)} aria-label={`${pens.length} pens`}>
      {pens.map((p, i) => (
        <li
          key={i}
          title={`${i + 1}${p.name ? ` ${p.name}` : ""} ${p.hex}`}
          className="flex aspect-square items-center justify-center rounded-full text-[10px] font-medium tabular-nums ring-1 ring-foreground/10 ring-inset"
          style={{ background: p.hex, color: inkFor(hexToRgb(p.hex)) }}
        >
          {i + 1}
        </li>
      ))}
    </ul>
  );
}

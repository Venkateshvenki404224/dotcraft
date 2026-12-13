import { cn } from "@/lib/utils";

const tones = ["1", "1", "2", "1", "1", "2", "1", "3", "2"];

/** The DotCraft mark: a slightly turned 3 × 3 grid of dots. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <g transform="rotate(-8 48 48) translate(3 3)">
        {tones.map((tone, i) => (
          <circle
            key={i}
            cx={18 + (i % 3) * 27}
            cy={18 + Math.floor(i / 3) * 27}
            r={12}
            className={
              tone === "1" ? "fill-brand-1" : tone === "2" ? "fill-brand-2" : "fill-brand-3"
            }
          />
        ))}
      </g>
    </svg>
  );
}

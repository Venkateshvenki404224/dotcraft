import { useMemo } from "react";
import { Calculator, Check, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatCount, inkFor, paperLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

interface Props {
  project: Project;
  colouring: boolean;
  filled: Set<number>;
  selected: number;
  onSelect: (index: number) => void;
  onEstimateCost: () => void;
  onRevealArtwork: () => void;
  onClearProgress: () => void;
}

export function ColourKeyPanel({
  project,
  colouring,
  filled,
  selected,
  onSelect,
  onEstimateCost,
  onRevealArtwork,
  onClearProgress,
}: Props) {
  const { mosaic: m, config: c } = project;
  const remaining = useMemo(() => {
    const left = new Array(m.palette.length).fill(0);
    for (const d of m.circles) if (!filled.has(d.id)) left[d.colour]++;
    return left;
  }, [m, filled]);
  const used = m.palette.filter((p) => p.count > 0);
  const percent = Math.round((filled.size / m.total) * 100);

  const details: [string, React.ReactNode][] = [
    ["Paper", `${paperLabel(c.paper, c.orientation)}, ${m.width} × ${m.height} mm`],
    ["Circle diameter", `${c.diameter} mm`],
    ["Gap", `${c.spacing} mm`],
    ["Grid", `${m.columns} × ${m.rows}, ${c.grid === "hex" ? "hexagonal" : "square"}`],
    ["Colours used", used.length],
    ["Circles", formatCount(m.total)],
    ["Difficulty", m.difficulty],
    [
      "Detail score",
      <span className="inline-flex items-center gap-1">
        {formatCount(m.complexity)}
        <Tooltip>
          <TooltipTrigger aria-label="How the detail score is worked out" className="text-muted-foreground">
            <Info className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent className="max-w-60">
            Circle count × (0.8 + palette colours ÷ 16). A rough guide, not a tested age or time rating.
          </TooltipContent>
        </Tooltip>
      </span>,
    ],
  ];

  return (
    <Tabs defaultValue="key" className="flex h-full min-h-0 flex-col gap-0">
      <div className="px-4 pt-4">
        <TabsList className="w-full">
          <TabsTrigger value="key">Colour key</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="key" className="flex min-h-0 flex-1 flex-col">
        {colouring ? (
          <div className="grid gap-2 px-4 pt-4 pb-2">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">Your progress</span>
              <span className="text-muted-foreground tabular-nums">{percent}%</span>
            </div>
            <Progress value={percent} aria-label="Colouring progress" />
            <p className="text-sm text-muted-foreground tabular-nums" data-testid="colouring-progress">
              {formatCount(filled.size)} of {formatCount(m.total)} circles coloured
            </p>
            <p className="text-sm text-muted-foreground">Pick a colour, then click or drag over its numbered circles.</p>
          </div>
        ) : (
          <p className="px-4 pt-4 pb-2 text-sm text-muted-foreground" data-testid="palette-summary">
            {used.length} colours, {formatCount(m.total)} circles
          </p>
        )}

        <ScrollArea className="min-h-0 flex-1">
          <ul className="grid gap-0.5 px-2 pb-2" aria-label="Colours">
            {used.map((p) => {
              const left = remaining[p.index];
              const done = colouring && left === 0;
              return (
                <li key={p.index}>
                  <button
                    type="button"
                    aria-pressed={selected === p.index}
                    onClick={() => onSelect(p.index)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border border-transparent p-2 text-left transition-colors hover:bg-muted",
                      "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      selected === p.index && "border-border bg-accent/60",
                    )}
                  >
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums"
                      style={{ background: p.hex, color: inkFor(p.rgb) }}
                    >
                      {done ? <Check className="size-4" /> : p.code}
                    </span>
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate font-medium">{p.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{p.hex.toUpperCase()}</span>
                    </span>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {colouring ? (done ? "Done" : `${formatCount(left)} left`) : formatCount(p.count)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </ScrollArea>

        <div className="grid gap-2 border-t p-3">
          {colouring ? (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={onRevealArtwork}>
                Show answer
              </Button>
              <Button variant="outline" disabled={!filled.size} onClick={onClearProgress}>
                Clear progress
              </Button>
            </div>
          ) : (
            <Button variant="ghost" className="text-primary" onClick={onEstimateCost}>
              <Calculator />
              Estimate print cost
            </Button>
          )}
        </div>
      </TabsContent>

      <TabsContent value="details" className="min-h-0 flex-1 overflow-auto px-4 pt-4">
        <dl className="grid gap-3 text-sm">
          {details.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 border-b pb-3 last:border-0">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </TabsContent>
    </Tabs>
  );
}

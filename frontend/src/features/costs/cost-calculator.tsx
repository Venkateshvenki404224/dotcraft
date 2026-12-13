import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { NumberField, SegmentedField } from "@/components/form-fields";
import { api, errorMessage } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { Costs } from "@/types";

interface Result {
  cost_per_book: number;
  total_cost: number;
  revenue: number;
  gross_profit: number;
  margin: number;
  break_even_price: number;
  sheets_per_book: number;
  black: { cost_per_book: number };
  white: { cost_per_book: number };
  assumption: string;
}

type Key = Exclude<keyof Costs, "background">;
const GROUPS: { legend: string; unit: string; fields: [Key, string][] }[] = [
  {
    legend: "Printing, per page or item",
    unit: "₹",
    fields: [
      ["paper", "Paper, per sheet"],
      ["bw_print", "White-background page"],
      ["black_print", "Black-background page"],
      ["colour_print", "Colour page"],
      ["cover_print", "Cover"],
      ["binding", "Spiral binding"],
    ],
  },
  {
    legend: "Other costs, per book",
    unit: "₹",
    fields: [
      ["packaging", "Packaging"],
      ["pens", "Pen set (optional)"],
      ["labour", "Labour"],
      ["shipping", "Shipping"],
      ["selling_price", "Selling price"],
    ],
  },
  {
    legend: "Rates",
    unit: "%",
    fields: [
      ["wastage", "Wastage"],
      ["gst", "GST"],
    ],
  },
  {
    legend: "Quantities",
    unit: "",
    fields: [
      ["quantity", "Books ordered"],
      ["activity_pages", "Colouring pages"],
      ["colour_pages", "Colour and answer pages"],
      ["instruction_pages", "Instruction pages"],
    ],
  },
];
const WHOLE = new Set<Key>(["quantity", "activity_pages", "colour_pages", "instruction_pages"]);

export function CostCalculator({ initial, onSave }: { initial: Costs; onSave: (costs: Costs) => Promise<void> }) {
  const [cost, setCost] = useState(initial);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      api<Result>("/costs", "POST", cost)
        .then((r) => alive && (setResult(r), setError("")))
        .catch((e) => alive && setError(errorMessage(e)));
    }, 180);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [cost]);

  const update = (next: Costs) => {
    setSaved(false);
    setCost(next);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <div className="grid gap-6">
        <p className="text-sm text-muted-foreground">
          Planning figures in Indian rupees. Replace them with your own printer and supplier rates.
        </p>
        {GROUPS.map((g) => (
          <FieldSet key={g.legend}>
            <FieldLegend variant="label">{g.legend}</FieldLegend>
            <FieldGroup className="grid gap-3 sm:grid-cols-2">
              {g.fields.map(([key, label]) => (
                <NumberField
                  key={key}
                  label={label}
                  unit={g.unit === "%" ? "%" : undefined}
                  prefix={g.unit === "₹" ? "₹" : undefined}
                  min={0}
                  max={1_000_000}
                  step={WHOLE.has(key) ? 1 : 0.5}
                  value={cost[key]}
                  onChange={(v) => update({ ...cost, [key]: v })}
                />
              ))}
            </FieldGroup>
          </FieldSet>
        ))}
        <SegmentedField
          label="Colouring page background"
          value={cost.background}
          onChange={(v) => update({ ...cost, background: v })}
          options={[
            { value: "black", label: "Black" },
            { value: "white", label: "White" },
          ]}
        />
        <div className="flex items-center gap-3">
          <Button
            disabled={!!error || saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave(cost);
                setSaved(true);
              } catch (e) {
                setError(errorMessage(e));
              } finally {
                setSaving(false);
              }
            }}
          >
            {saved ? "Saved" : saving ? "Saving…" : "Save figures"}
          </Button>
          {error && (
            <FieldDescription role="alert" className="text-destructive">
              {error}
            </FieldDescription>
          )}
        </div>
      </div>

      <Card className="h-fit lg:sticky lg:top-20" data-testid="cost-estimate">
        <CardHeader>
          <CardDescription>Production cost per book</CardDescription>
          <CardTitle className="text-3xl tabular-nums">{result ? formatMoney(result.cost_per_book) : "…"}</CardTitle>
          {result && (
            <CardDescription>
              {result.sheets_per_book} single-sided sheets per book
            </CardDescription>
          )}
        </CardHeader>
        {result && (
          <CardContent className="grid gap-5 text-sm">
            <dl className="grid gap-2">
              {(
                [
                  ["Total production", formatMoney(result.total_cost)],
                  ["Revenue", formatMoney(result.revenue)],
                  ["Gross profit", formatMoney(result.gross_profit)],
                  ["Profit margin", `${result.margin}%`],
                  ["Break-even price", formatMoney(result.break_even_price)],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="grid gap-2 border-t pt-4">
              <p className="font-medium">Background comparison</p>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Black background</span>
                <span className="tabular-nums">{formatMoney(result.black.cost_per_book)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">White background</span>
                <span className="tabular-nums">{formatMoney(result.white.cost_per_book)}</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{result.assumption}</p>
          </CardContent>
        )}
      </Card>
    </div>
  );
}

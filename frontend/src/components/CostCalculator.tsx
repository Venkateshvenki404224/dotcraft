import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { Costs } from "../types";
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
const fields: [keyof Costs, string][] = [
  ["paper", "Paper / sheet"],
  ["bw_print", "White-background print / page"],
  ["black_print", "Black-background print / page"],
  ["colour_print", "Colour print / page"],
  ["cover_print", "Cover printing"],
  ["binding", "Spiral binding"],
  ["packaging", "Packaging"],
  ["pens", "Optional pen set"],
  ["labour", "Labour"],
  ["shipping", "Shipping"],
  ["wastage", "Wastage %"],
  ["gst", "GST %"],
  ["selling_price", "Selling price"],
  ["quantity", "Order quantity"],
  ["activity_pages", "Activity pages"],
  ["colour_pages", "Colour / answer pages"],
  ["instruction_pages", "Instructions pages"],
];
const money = (v: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(v);
export function CostCalculator({
  initial,
  onSave,
}: {
  initial: Costs;
  onSave: (cost: Costs) => Promise<void>;
}) {
  const [cost, setCost] = useState(initial),
    [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      api<Result>("/costs", "POST", cost)
        .then((r) => {
          if (alive) {
            setResult(r);
            setError("");
          }
        })
        .catch((e) => {
          if (alive) setError(e.message);
        });
    }, 180);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [cost]);
  return (
    <div className="cost-layout">
      <div>
        <p className="muted">
          Editable planning assumptions in INR. Enter your own printer and
          supplier rates.
        </p>
        <div className="cost-fields">
          {fields.map(([key, label]) => (
            <label className="field" key={key}>
              {label}
              <input
                type="number"
                min="0"
                step={
                  [
                    "quantity",
                    "activity_pages",
                    "colour_pages",
                    "instruction_pages",
                  ].includes(key)
                    ? 1
                    : 0.5
                }
                value={cost[key]}
                onChange={(e) => {
                  setSaved(false);
                  setCost({ ...cost, [key]: Number(e.target.value) });
                }}
              />
            </label>
          ))}
        </div>
        <label className="field">
          Activity background
          <select
            value={cost.background}
            onChange={(e) => setCost({ ...cost, background: e.target.value })}
          >
            <option value="black">Black</option>
            <option value="white">White</option>
          </select>
        </label>
        <button
          className="primary"
          disabled={!!error}
          onClick={() =>
            onSave(cost)
              .then(() => setSaved(true))
              .catch((e) => setError(e.message))
          }
        >
          {saved ? "Assumptions saved" : "Save assumptions"}
        </button>
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
      </div>
      {result && (
        <div className="cost-results">
          <div className="eyebrow">PRODUCTION ESTIMATE</div>
          <div className="big-price">{money(result.cost_per_book)}</div>
          <p>per book · {result.sheets_per_book} single-sided sheets</p>
          <dl>
            {[
              ["Total production", money(result.total_cost)],
              ["Revenue", money(result.revenue)],
              ["Gross profit", money(result.gross_profit)],
              ["Profit margin", `${result.margin}%`],
              ["Break-even price", money(result.break_even_price)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="comparison">
            <h3>Background comparison</h3>
            <div>
              <span>Black background</span>
              <strong>{money(result.black.cost_per_book)}</strong>
            </div>
            <div>
              <span>White background</span>
              <strong>{money(result.white.cost_per_book)}</strong>
            </div>
          </div>
          <p className="hint">{result.assumption}</p>
        </div>
      )}
    </div>
  );
}

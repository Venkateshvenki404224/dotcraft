import { useEffect, useId, useState, type ReactNode } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

interface Base {
  label: string;
  description?: ReactNode;
  className?: string;
}

export function NumberField({
  label,
  description,
  className,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  prefix,
}: Base & {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Shown after the number, such as mm or %. */
  unit?: string;
  /** Shown before the number, such as a currency sign. */
  prefix?: string;
}) {
  const id = useId();
  // Keep the typed text locally so the field can be cleared while typing;
  // only finite numbers reach the settings.
  const [text, setText] = useState(String(value));
  useEffect(() => {
    if (Number(text) !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        {prefix && (
          <InputGroupAddon>
            <InputGroupText>{prefix}</InputGroupText>
          </InputGroupAddon>
        )}
        <InputGroupInput
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={text}
          className="tabular-nums"
          onChange={(e) => {
            setText(e.target.value);
            if (e.target.value !== "" && Number.isFinite(e.target.valueAsNumber)) onChange(e.target.valueAsNumber);
          }}
          onBlur={() => setText(String(value))}
        />
        {unit && (
          <InputGroupAddon align="inline-end">
            <InputGroupText>{unit}</InputGroupText>
          </InputGroupAddon>
        )}
      </InputGroup>
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

export function SliderField({
  label,
  description,
  className,
  value,
  onChange,
  min,
  max,
  step = 1,
  format = (v: number) => (step < 1 ? v.toFixed(1) : String(v)),
}: Base & {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <Field className={className}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <span className="text-sm text-muted-foreground tabular-nums">{format(value)}</span>
      </div>
      <Slider
        id={id}
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

export function SelectField<T extends string>({
  label,
  description,
  className,
  value,
  onChange,
  options,
  placeholder,
}: Base & {
  value: T | "";
  onChange: (v: T) => void;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  placeholder?: string;
}) {
  const id = useId();
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

/** A one-of-N choice drawn as a segmented control. */
export function SegmentedField<T extends string>({
  label,
  description,
  className,
  value,
  onChange,
  options,
}: Base & {
  value: T;
  onChange: (v: T) => void;
  options: readonly { value: T; label: string; icon?: ReactNode }[];
}) {
  const id = useId();
  return (
    <Field className={className}>
      <FieldLabel id={id}>{label}</FieldLabel>
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={0}
        aria-labelledby={id}
        value={value}
        onValueChange={(v) => v && onChange(v as T)}
        className="w-full"
      >
        {options.map((o) => (
          <ToggleGroupItem
            key={o.value}
            value={o.value}
            className={cn("flex-1 data-[state=on]:bg-accent data-[state=on]:font-medium")}
          >
            {o.icon}
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}

export function SwitchField({
  label,
  description,
  className,
  checked,
  onChange,
}: Base & { checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <Field orientation="horizontal" className={cn("justify-between", className)}>
      <div className="grid gap-0.5">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {description && <FieldDescription>{description}</FieldDescription>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </Field>
  );
}

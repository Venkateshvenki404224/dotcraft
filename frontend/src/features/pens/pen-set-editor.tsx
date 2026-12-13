import { useEffect, useMemo, useState } from "react";
import { Link, useBlocker, useLocation, useNavigate, useParams } from "react-router";
import { ArrowDown, ArrowUp, FileDown, MoreHorizontal, Pipette, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { NumberField, SwitchField } from "@/components/form-fields";
import { PageHeader } from "@/components/page-header";
import { useConfirm } from "@/components/confirm-dialog";
import { useLibrary } from "@/app/library-context";
import { api, ApiError, download, errorMessage } from "@/lib/api";
import { duplicateOf, hexToRgb, normaliseHex } from "@/lib/colour";
import { fileStem, inkFor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Pen, PenSet } from "@/types";
import { PhotoPicker } from "./photo-picker";
import type { NewPenSetState } from "./new-pen-set-dialog";

const MAX_PENS = 24;

export function PenSetEditor() {
  const { id = "new" } = useParams();
  const isNew = id === "new";
  const location = useLocation();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { penSets, refresh } = useLibrary();
  const [draft, setDraft] = useState<PenSet | null>(null);
  const [saved, setSaved] = useState("");
  const [missing, setMissing] = useState(false);
  const [target, setTarget] = useState(0);
  const [saving, setSaving] = useState(false);

  // Load the saved set, or start a new one from DotCraft's generic colours.
  useEffect(() => {
    let alive = true;
    setMissing(false);
    setDraft(null);
    const load = isNew
      ? api<Pen[]>("/pens/starter").then((starter) => {
          const { name = "My pens", count = 24, circle = 5 } = (location.state as NewPenSetState | null) ?? {};
          return {
            name,
            pens: starter.slice(0, count),
            default: penSets.length === 0,
            circle,
            measured: false,
          } satisfies PenSet;
        })
      : api<PenSet>(`/pens/${id}`);
    load
      .then((set) => {
        if (!alive) return;
        setDraft(set);
        // A new set is unsaved from the start.
        setSaved(isNew ? "" : JSON.stringify(set));
        setTarget(0);
      })
      .catch((e) => {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 404) setMissing(true);
        else toast.error(errorMessage(e));
      });
    return () => {
      alive = false;
    };
    // penSets only decides the default for a brand-new set; do not reload when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew, location.key]);

  const dirty = !!draft && JSON.stringify(draft) !== saved;
  const duplicates = useMemo(() => duplicateOf(draft?.pens.map((p) => p.hex) ?? []), [draft]);
  const problem = !draft
    ? ""
    : !draft.name.trim()
      ? "Give the pen set a name."
      : duplicates.some((d) => d >= 0)
        ? "Two pens have the same colour. Each pen needs its own colour."
        : "";

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      currentLocation.pathname !== nextLocation.pathname &&
      !(nextLocation.state as { saved?: boolean } | null)?.saved,
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    confirm({
      title: "Leave without saving?",
      description: "Your changes to these pens will be lost.",
      action: "Leave",
      destructive: true,
    }).then((ok) => (ok ? blocker.proceed() : blocker.reset()));
  }, [blocker, confirm]);

  if (missing)
    return (
      <>
        <PageHeader>
          <Link to="/pens" className="font-medium hover:underline">
            My pens
          </Link>
        </PageHeader>
        <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>This pen set no longer exists</EmptyTitle>
              <EmptyDescription>It may have been deleted. Artworks made with it keep their colours.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild>
                <Link to="/pens">Back to My pens</Link>
              </Button>
            </EmptyContent>
          </Empty>
        </main>
      </>
    );

  if (!draft)
    return (
      <>
        <PageHeader>
          <span className="font-medium">My pens</span>
        </PageHeader>
        <Skeleton className="m-6 h-[calc(100dvh-8rem)] rounded-xl" />
      </>
    );

  const update = (fields: Partial<PenSet>) => setDraft({ ...draft, ...fields });
  const setPen = (i: number, pen: Partial<Pen>) =>
    update({
      pens: draft.pens.map((p, j) => (j === i ? { ...p, ...pen } : p)),
      // Choosing or reading a colour means the set no longer relies on starter colours.
      ...(pen.hex ? { measured: true } : {}),
    });
  const move = (i: number, by: number) => {
    const pens = [...draft.pens];
    [pens[i], pens[i + by]] = [pens[i + by], pens[i]];
    update({ pens });
    setTarget(i + by);
  };
  const remove = (i: number) => {
    update({ pens: draft.pens.filter((_, j) => j !== i) });
    setTarget((t) => Math.max(0, Math.min(t > i ? t - 1 : t, draft.pens.length - 2)));
  };
  const add = () => {
    // A light grey that is not already in the set, ready to be read from the photo.
    let n = 0xcc;
    const taken = new Set(draft.pens.map((p) => p.hex));
    while (taken.has(`#${n.toString(16).repeat(3)}`)) n--;
    update({ pens: [...draft.pens, { hex: `#${n.toString(16).repeat(3)}`, name: "" }] });
    setTarget(draft.pens.length);
  };

  const save = async () => {
    if (problem) return toast.error(problem);
    setSaving(true);
    try {
      const body = { ...draft, name: draft.name.trim() };
      const result = isNew ? await api<PenSet>("/pens", "POST", body) : await api<PenSet>(`/pens/${id}`, "PUT", body);
      await refresh();
      toast.success(`Saved “${result.name}”.`);
      setDraft(result);
      setSaved(JSON.stringify(result));
      if (isNew) navigate(`/pens/${result.id}`, { replace: true, state: { saved: true } });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const deleteSet = async () => {
    const ok = await confirm({
      title: `Delete “${draft.name}”?`,
      description: "Artworks already made with these pens keep their colours.",
      action: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api(`/pens/${id}`, "DELETE");
      await refresh();
      navigate("/pens", { state: { saved: true } });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const sheet = () =>
    (isNew || dirty
      ? download(`/pens/swatch-sheet.pdf?count=${draft.pens.length}`, "swatch-sheet.pdf")
      : download(`/pens/${id}/swatch-sheet.pdf`, `${fileStem(draft.name)}-swatch-sheet.pdf`)
    ).catch((e) => toast.error(errorMessage(e)));

  return (
    <>
      <PageHeader
        actions={
          <>
            {!isNew && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="More actions">
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem variant="destructive" onSelect={deleteSet}>
                    <Trash2 />
                    Delete pen set
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button onClick={save} disabled={saving || (!dirty && !isNew)}>
              {saving ? "Saving…" : isNew ? "Save pen set" : dirty ? "Save changes" : "Saved"}
            </Button>
          </>
        }
      >
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
          <Link to="/pens" className="shrink-0 text-muted-foreground hover:text-foreground">
            My pens
          </Link>
          <span className="text-muted-foreground" aria-hidden="true">
            /
          </span>
          <h1 className="truncate font-medium">{draft.name.trim() || "New pen set"}</h1>
        </nav>
      </PageHeader>

      <main className="mx-auto grid w-full max-w-6xl items-start gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="grid gap-8">
          <section className="grid gap-4 sm:grid-cols-2" aria-label="Pen set details">
            <Field>
              <FieldLabel htmlFor="pen-set-name">Name</FieldLabel>
              <Input id="pen-set-name" value={draft.name} maxLength={60} onChange={(e) => update({ name: e.target.value })} />
            </Field>
            <NumberField
              label="Smallest circle"
              unit="mm"
              min={2}
              max={15}
              step={0.5}
              value={draft.circle}
              onChange={(circle) => update({ circle })}
              description="Bold sketch-pen tips need about 5 mm. Fine tips manage 3 mm."
            />
            <SwitchField
              className="sm:col-span-2"
              label="Use for new artworks"
              description="New artworks take these colours and this circle size instead of colours from the picture."
              checked={draft.default}
              onChange={(v) => update({ default: v })}
            />
          </section>

          <section className="grid gap-3" aria-labelledby="pens-heading">
            <div className="flex items-center gap-3">
              <h2 id="pens-heading" className="flex-1 text-lg font-semibold tracking-tight">
                Pens <span className="text-sm font-normal text-muted-foreground tabular-nums">{draft.pens.length} of {MAX_PENS}</span>
              </h2>
              <Button variant="outline" size="sm" onClick={add} disabled={draft.pens.length >= MAX_PENS}>
                <Plus />
                Add pen
              </Button>
            </div>
            {!draft.measured && (
              <p className="rounded-lg bg-muted p-3 text-sm" role="note">
                These are DotCraft’s approximate colours, not the maker’s. When you have the pens, download the swatch sheet,
                colour it in, and read the real colours from a photo.
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              Order the pens as they sit in the box. Pen 1 prints as code 1, pen 2 as code 2, and so on.
            </p>
            <ol className="grid gap-2" aria-label="Pens">
              {draft.pens.map((pen, i) => (
                <PenRow
                  key={i}
                  pen={pen}
                  index={i}
                  count={draft.pens.length}
                  selected={target === i}
                  duplicate={duplicates[i]}
                  onSelect={() => setTarget(i)}
                  onChange={(p) => setPen(i, p)}
                  onMove={(by) => move(i, by)}
                  onRemove={() => remove(i)}
                />
              ))}
            </ol>
          </section>
        </div>

        <Card className="lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle>Pick colours from a photo</CardTitle>
            <CardDescription>The real ink colour, read from a photo of the swatch sheet.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Button variant="outline" className="w-fit" onClick={sheet}>
              <FileDown />
              Download swatch sheet
            </Button>
            <PhotoPicker
              target={target}
              onPick={(hex) => {
                setPen(target, { hex });
                setTarget((t) => Math.min(t + 1, draft.pens.length - 1));
              }}
            />
          </CardContent>
        </Card>
      </main>
    </>
  );
}

interface RowProps {
  pen: Pen;
  index: number;
  count: number;
  selected: boolean;
  duplicate: number;
  onSelect: () => void;
  onChange: (pen: Partial<Pen>) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
}

function PenRow({ pen, index: i, count, selected, duplicate, onSelect, onChange, onMove, onRemove }: RowProps) {
  const n = i + 1;
  return (
    <li
      className={cn(
        "grid gap-1 rounded-lg border bg-card p-2 transition-colors",
        selected && "border-primary ring-1 ring-primary",
      )}
      aria-current={selected ? "step" : undefined}
      onFocus={onSelect}
    >
      <div className="flex flex-wrap items-center gap-2">
        <label
          className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-sm font-medium tabular-nums ring-1 ring-foreground/15 ring-inset focus-within:ring-3 focus-within:ring-ring/50"
          style={{ background: pen.hex, color: inkFor(hexToRgb(pen.hex)) }}
          title="Choose a colour"
        >
          {n}
          <input
            type="color"
            className="absolute inset-0 cursor-pointer opacity-0"
            value={pen.hex}
            aria-label={`Colour of pen ${n}`}
            onChange={(e) => onChange({ hex: e.target.value })}
          />
        </label>
        <HexInput value={pen.hex} label={`HEX colour of pen ${n}`} onChange={(hex) => onChange({ hex })} />
        <Input
          className="min-w-32 flex-1"
          value={pen.name}
          maxLength={40}
          placeholder="Name on the pen, optional"
          aria-label={`Name of pen ${n}`}
          onChange={(e) => onChange({ name: e.target.value })}
        />
        <div className="flex items-center">
          <Button
            variant={selected ? "default" : "ghost"}
            size="icon-sm"
            aria-pressed={selected}
            aria-label={`Read pen ${n} from the photo next`}
            title="Read this pen from the photo next"
            onClick={onSelect}
          >
            <Pipette />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Move pen ${n} up`} disabled={i === 0} onClick={() => onMove(-1)}>
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Move pen ${n} down`} disabled={i === count - 1} onClick={() => onMove(1)}>
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Remove pen ${n}`} disabled={count <= 2} onClick={onRemove}>
            <X />
          </Button>
        </div>
      </div>
      {duplicate >= 0 && <p className="pl-11 text-sm text-destructive">Same colour as pen {duplicate + 1}. Read it again or pick another colour.</p>}
    </li>
  );
}

/** HEX text box that only passes on complete colours, so typing never breaks the swatch. */
function HexInput({ value, label, onChange }: { value: string; label: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const valid = normaliseHex(text) !== null;
  return (
    <Input
      className="w-24 font-mono text-sm"
      value={text}
      maxLength={7}
      spellCheck={false}
      aria-label={label}
      aria-invalid={!valid}
      onChange={(e) => {
        setText(e.target.value);
        const hex = normaliseHex(e.target.value);
        if (hex) onChange(hex);
      }}
      onBlur={() => setText(value)}
    />
  );
}

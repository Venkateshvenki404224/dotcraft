import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ExternalLink, FileDown, MoreHorizontal, Palette, Pencil, Plus, Star, StarOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/page-header";
import { useConfirm } from "@/components/confirm-dialog";
import { useLibrary } from "@/app/library-context";
import { api, download, errorMessage } from "@/lib/api";
import { fileStem } from "@/lib/format";
import { PenSwatches } from "./pen-swatches";
import { NewPenSetDialog, type NewPenSetState } from "./new-pen-set-dialog";
import { SUGGESTIONS } from "./suggestions";
import type { PenSet } from "@/types";

const STEPS = [
  ["Print the swatch sheet", "One numbered box for each pen in your set."],
  ["Colour and photograph it", "Fill each box with its pen, then take a photo in daylight."],
  ["Click each box", "DotCraft reads the real ink colours. Code 5 on every sheet is then pen 5."],
] as const;

export function PensPage() {
  const { penSets, loading, error, refresh } = useLibrary();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);

  const act = (fn: () => Promise<void>) => fn().catch((e) => toast.error(errorMessage(e)));

  const setDefault = (s: PenSet, value: boolean) =>
    act(async () => {
      await api(`/pens/${s.id}`, "PUT", { ...s, default: value });
      await refresh();
      toast.success(value ? `New artworks will use “${s.name}”.` : "New artworks will extract colours from the picture.");
    });

  const remove = (s: PenSet) =>
    act(async () => {
      const ok = await confirm({
        title: `Delete “${s.name}”?`,
        description: "Artworks already made with these pens keep their colours.",
        action: "Delete",
        destructive: true,
      });
      if (!ok) return;
      await api(`/pens/${s.id}`, "DELETE");
      await refresh();
    });

  const sheet = (s?: PenSet) =>
    act(() =>
      s
        ? download(`/pens/${s.id}/swatch-sheet.pdf`, `${fileStem(s.name)}-swatch-sheet.pdf`)
        : download("/pens/swatch-sheet.pdf?count=24", "swatch-sheet.pdf"),
    );

  return (
    <>
      <PageHeader>
        <h1 className="font-medium">My pens</h1>
      </PageHeader>
      <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-60 flex-1">
            <h2 className="text-2xl font-semibold tracking-tight">Your pen sets</h2>
            <p className="mt-1 max-w-prose text-muted-foreground">
              Save the pens you own, and every sheet is numbered for them: code 5 is always pen 5.
            </p>
          </div>
          <Button onClick={() => setCreating(true)}>
            <Plus />
            New pen set
          </Button>
        </div>

        <ol className="grid gap-4 sm:grid-cols-3" aria-label="How pen sets work">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium tabular-nums">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        {loading ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-6">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>The local engine is not responding</EmptyTitle>
              <EmptyDescription>{error}. Start DotCraft with “make dev” and reload this page.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : penSets.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Palette />
              </EmptyMedia>
              <EmptyTitle>No pen sets yet</EmptyTitle>
              <EmptyDescription>
                Buy any set of sketch pens or markers, then save its colours here. Until then, artworks use colours taken from the
                picture.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row flex-wrap justify-center">
              <Button onClick={() => setCreating(true)}>
                <Plus />
                New pen set
              </Button>
              <Button variant="outline" onClick={() => sheet()}>
                <FileDown />
                Swatch sheet for 24 pens
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-6" aria-label="Pen sets">
            {penSets.map((s) => (
              <li key={s.id} className="grid content-start gap-3 rounded-xl border bg-card p-4">
                <Link
                  to={`/pens/${s.id}`}
                  className="rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  aria-label={`Edit ${s.name}`}
                >
                  <PenSwatches pens={s.pens} />
                </Link>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="flex items-center gap-2 font-medium">
                      <span className="truncate">{s.name}</span>
                      {s.default && <Badge variant="secondary">Default</Badge>}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {s.pens.length} pens, circles from {s.circle} mm
                    </p>
                    {!s.measured && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        Approximate colours.{" "}
                        <Link to={`/pens/${s.id}`} className="underline underline-offset-2">
                          Read the real ones
                        </Link>
                      </p>
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Actions for ${s.name}`}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem onSelect={() => navigate(`/pens/${s.id}`)}>
                        <Pencil />
                        Edit colours
                      </DropdownMenuItem>
                      {s.default ? (
                        <DropdownMenuItem onSelect={() => setDefault(s, false)}>
                          <StarOff />
                          Stop using for new artworks
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onSelect={() => setDefault(s, true)}>
                          <Star />
                          Use for new artworks
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onSelect={() => sheet(s)}>
                        <FileDown />
                        Download swatch sheet
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => remove(s)}>
                        <Trash2 />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            ))}
          </ul>
        )}

        <section className="grid gap-4" aria-labelledby="suggested-heading">
          <div>
            <h2 id="suggested-heading" className="text-lg font-semibold tracking-tight">
              Suggested pens
            </h2>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">
              Not sure what to buy? Any of these works well. Start a pen set now and print sheets straight away, then read the
              real colours once the box arrives.
            </p>
          </div>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4" aria-label="Suggested pens">
            {SUGGESTIONS.map((s) => {
              const owned = penSets.some((p) => p.name === s.name);
              return (
                <li key={s.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium">{s.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {s.box ?? `${s.count} ${s.kind === "Colour pencils" ? "pencils" : "pens"}`}, {s.tip.toLowerCase()}
                      </p>
                    </div>
                    <Badge variant="outline">{s.kind}</Badge>
                  </div>
                  <p className="flex-1 text-sm">{s.why}</p>
                  <p className="text-sm text-muted-foreground">Circles from {s.circle} mm</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant={owned ? "outline" : "default"}
                      onClick={() =>
                        navigate("/pens/new", { state: { name: s.name, count: s.count, circle: s.circle } satisfies NewPenSetState })
                      }
                    >
                      <Plus />
                      {owned ? "Start another" : "Start with this set"}
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <a href={s.url} target="_blank" rel="noreferrer">
                        Buy on {s.store}
                        <ExternalLink />
                      </a>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted-foreground">
            Store links open in your browser. Prices and stock change. DotCraft is not connected to these brands or stores.
          </p>
        </section>
      </main>
      <NewPenSetDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}

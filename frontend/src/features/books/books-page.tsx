import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ArrowDown, ArrowUp, BookOpen, Copy, Download, FileJson, Info, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SwitchField } from "@/components/form-fields";
import { PageHeader } from "@/components/page-header";
import { useConfirm } from "@/components/confirm-dialog";
import { useLibrary } from "@/app/library-context";
import { NotFoundPage } from "@/app/not-found-page";
import { CostCalculator } from "@/features/costs/cost-calculator";
import { api, download, errorMessage, previewUrl } from "@/lib/api";
import { fileStem, paperLabel, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { defaultCosts, type Book, type ProjectSummary } from "@/types";

const blankBook = (): Book => ({
  name: "Untitled colouring book",
  branding: "",
  project_ids: [],
  answers: true,
  costs: defaultCosts,
});

const PAPER: Record<string, [number, number]> = { A3: [297, 420], A4: [210, 297], A5: [148, 210] };

/** Physical page size in mm, worked out as the backend does (Config.size), so books mix only what prints alike. */
const sizeKey = ({ config: c }: ProjectSummary) => {
  const [a, b] = PAPER[c.paper] ?? [c.custom_width, c.custom_height];
  const [short, long] = [Math.min(a, b), Math.max(a, b)];
  return c.orientation === "portrait" ? `${short}x${long}` : `${long}x${short}`;
};

export function BooksPage() {
  const { id } = useParams();
  const location = useLocation();
  const { books, projects, loading, refresh } = useLibrary();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const saved = id ? books.find((b) => b.id === id) : undefined;
  const [book, setBook] = useState<Book>(blankBook);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setBook(saved ? structuredClone(saved) : blankBook());
    // Reset the draft when switching books or clicking "New book" (a new location key),
    // not when the list refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, !!saved, location.key]);

  const pages = book.project_ids.map((pid) => projects.find((p) => p.id === pid));
  const separateKeys = pages.filter((p) => p?.config.legend === "separate").length;
  const totalPages = 2 + pages.length + separateKeys + (book.answers ? pages.length : 0);
  const size = pages.find(Boolean);
  const changed = JSON.stringify(book) !== JSON.stringify(saved ?? blankBook());
  const canSave = !!book.name.trim() && book.project_ids.length > 0 && !pages.some((p) => !p);

  const sortedBooks = useMemo(
    () => [...books].sort((a, b) => (b.updated ?? "").localeCompare(a.updated ?? "")),
    [books],
  );

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const persist = async (next = book) => {
    const result = await api<Book>(next.id ? `/books/${next.id}` : "/books", next.id ? "PUT" : "POST", next);
    setBook(result);
    await refresh();
    if (!next.id) navigate(`/books/${result.id}`, { replace: true });
    return result;
  };

  const move = (i: number, by: number) => {
    const ids = [...book.project_ids];
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    setBook({ ...book, project_ids: ids });
  };

  if (id && !loading && !saved) return <NotFoundPage title="Book not found" description="It may have been deleted." />;

  return (
    <>
      <PageHeader
        actions={
          <Button variant="outline" asChild>
            <Link to="/books">
              <Plus />
              New book
            </Link>
          </Button>
        }
      >
        <h1 className="font-medium">Books</h1>
      </PageHeader>

      <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-8 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_18rem]">
        <nav aria-label="Saved books" className="grid h-fit gap-1 rounded-xl border bg-card p-1.5">
          <p className="px-2.5 pt-1.5 pb-1 text-sm font-medium">Saved books</p>
          {loading ? (
            <Skeleton className="h-12" />
          ) : sortedBooks.length === 0 ? (
            <p className="px-2.5 pb-2 text-sm text-muted-foreground">None yet. Your first book appears here once saved.</p>
          ) : (
            sortedBooks.map((b) => (
              <Link
                key={b.id}
                to={`/books/${b.id}`}
                aria-current={b.id === id ? "page" : undefined}
                className={cn(
                  "grid rounded-lg px-2.5 py-2 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  b.id === id && "bg-accent hover:bg-accent",
                )}
              >
                <span className="truncate font-medium">{b.name}</span>
                <span className="text-xs text-muted-foreground">{plural(b.project_ids.length, "artwork")}</span>
              </Link>
            ))
          )}
        </nav>

        <section aria-label="Book contents" className="grid h-fit gap-6 rounded-xl border bg-card p-4 sm:p-6">
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="book-title">Book title</FieldLabel>
              <Input id="book-title" maxLength={100} value={book.name} onChange={(e) => setBook({ ...book, name: e.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="book-imprint">Imprint</FieldLabel>
              <Input
                id="book-imprint"
                maxLength={100}
                placeholder="Your studio or shop name"
                value={book.branding}
                onChange={(e) => setBook({ ...book, branding: e.target.value })}
              />
            </Field>
          </FieldGroup>

          <Tabs defaultValue="pages" className="gap-4">
            <TabsList className="w-full sm:w-72">
              <TabsTrigger value="pages">Pages</TabsTrigger>
              <TabsTrigger value="cost">Print cost</TabsTrigger>
            </TabsList>

            <TabsContent value="pages" className="grid gap-4">
              <ol className="grid gap-2" aria-label="Page order">
                <FixedPage n={1} title="Cover" text="Title and imprint" />
                <FixedPage n={2} title="How to colour" text="Instructions" />
                {pages.map((p, i) => (
                  <li key={`${book.project_ids[i]}-${i}`} className="flex items-center gap-3 rounded-xl border bg-background p-2">
                    <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">{i + 3}</span>
                    {p ? (
                      <img src={previewUrl(p.id, "completed", p.updated)} alt="" className="h-12 w-9 shrink-0 rounded object-cover" />
                    ) : (
                      <span className="h-12 w-9 shrink-0 rounded bg-muted" />
                    )}
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate font-medium">{p?.name ?? "Deleted artwork"}</span>
                      <span className="text-xs text-muted-foreground">
                        {!p
                          ? "Remove this page to save the book"
                          : p.config.legend === "separate"
                            ? "Colouring page and colour key"
                            : "Colouring page, key below"}
                      </span>
                    </span>
                    <span className="flex">
                      <Button variant="ghost" size="icon" aria-label={`Move artwork ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                        <ArrowUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Move artwork ${i + 1} down`}
                        disabled={i === pages.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove artwork ${i + 1}`}
                        onClick={() => setBook({ ...book, project_ids: book.project_ids.filter((_, j) => j !== i) })}
                      >
                        <Trash2 />
                      </Button>
                    </span>
                  </li>
                ))}
              </ol>
              {pages.length === 0 && (
                <Empty className="border border-dashed py-8">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <BookOpen />
                    </EmptyMedia>
                    <EmptyTitle>Add your first artwork</EmptyTitle>
                    <EmptyDescription>Each artwork becomes a colouring page with its colour key.</EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button onClick={() => setAdding(true)} disabled={!projects.length}>
                      <Plus />
                      Add artworks
                    </Button>
                  </EmptyContent>
                </Empty>
              )}
              {pages.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="outline" onClick={() => setAdding(true)}>
                    <Plus />
                    Add artworks
                  </Button>
                  <p className="text-sm text-muted-foreground">Every artwork in a book uses the same paper size.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="cost">
              <CostCalculator
                key={book.id ?? "new"}
                initial={{
                  ...book.costs,
                  activity_pages: Math.max(1, pages.length),
                  colour_pages: separateKeys + (book.answers ? pages.length : 0),
                }}
                onSave={async (costs) => {
                  if (!canSave) throw new Error("Add at least one artwork before saving the book.");
                  await persist({ ...book, costs });
                }}
              />
            </TabsContent>
          </Tabs>
        </section>

        <Card className="h-fit lg:col-start-2 xl:col-start-auto xl:sticky xl:top-20">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Summary</CardTitle>
            {changed && <Badge variant="secondary">Not saved</Badge>}
          </CardHeader>
          <CardContent className="grid gap-5">
            <dl className="grid gap-2 text-sm">
              {(
                [
                  ["Cover and instructions", 2],
                  ["Colouring pages", pages.length],
                  ["Colour keys", separateKeys],
                  ["Answer pages", book.answers ? pages.length : 0],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="tabular-nums">{v}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t pt-2 font-medium">
                <dt>PDF pages</dt>
                <dd className="tabular-nums" data-testid="book-page-count">
                  {totalPages}
                </dd>
              </div>
            </dl>
            {size && (
              <p className="flex gap-2 text-sm text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {paperLabel(size.config.paper, size.config.orientation)} pages
              </p>
            )}
            <SwitchField
              label="Answer pages"
              description="Full-colour pages at the back"
              checked={book.answers}
              onChange={(answers) => setBook({ ...book, answers })}
            />
            <div className="grid gap-2">
              <Button
                disabled={busy || !canSave}
                onClick={() =>
                  run(async () => {
                    const b = await persist();
                    await download(`/books/${b.id}/export.pdf`, `${fileStem(b.name)}.pdf`);
                  })
                }
              >
                <Download />
                {busy ? "Preparing…" : "Export book PDF"}
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" disabled={busy || !canSave || (!changed && !!book.id)} onClick={() => run(async () => void (await persist()))}>
                  Save book
                </Button>
                {book.id && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="icon" aria-label="More book actions">
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem
                        onSelect={() =>
                          run(async () => {
                            const copy = await api<Book>(`/books/${book.id}/duplicate`, "POST");
                            await refresh();
                            navigate(`/books/${copy.id}`);
                          })
                        }
                      >
                        <Copy />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => run(() => download(`/books/${book.id}/export.json`, `${fileStem(book.name)}.json`))}
                      >
                        <FileJson />
                        Download JSON
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={async () => {
                          const ok = await confirm({
                            title: `Delete “${book.name}”?`,
                            description: "The book is removed. Its artworks stay in your library.",
                            action: "Delete book",
                            destructive: true,
                          });
                          if (!ok) return;
                          run(async () => {
                            await api(`/books/${book.id}`, "DELETE");
                            await refresh();
                            navigate("/books", { replace: true });
                          });
                        }}
                      >
                        <Trash2 />
                        Delete book
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <AddArtworksDialog
        open={adding}
        onOpenChange={setAdding}
        projects={projects}
        inBook={book.project_ids}
        sizeKey={size ? sizeKey(size) : null}
        onAdd={(pid) => setBook((b) => ({ ...b, project_ids: [...b.project_ids, pid] }))}
      />
    </>
  );
}

function FixedPage({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-dashed bg-muted/50 p-2">
      <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">{n}</span>
      <span className="flex h-12 w-9 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
        <BookOpen className="size-4" aria-hidden="true" />
      </span>
      <span className="grid">
        <span className="font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">{text}</span>
      </span>
    </li>
  );
}

function AddArtworksDialog({
  open,
  onOpenChange,
  projects,
  inBook,
  sizeKey: current,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectSummary[];
  inBook: string[];
  sizeKey: string | null;
  onAdd: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add artworks</DialogTitle>
          <DialogDescription>
            Add an artwork more than once to repeat its page. Artworks on a different paper size cannot share a book.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-1" aria-label="Saved artworks">
          {projects.map((p) => {
            const count = inBook.filter((x) => x === p.id).length;
            const fits = !current || sizeKey(p) === current;
            return (
              <li key={p.id} className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-muted/60">
                <img src={previewUrl(p.id, "completed", p.updated)} alt="" className="h-12 w-9 shrink-0 rounded object-cover" />
                <span className="grid min-w-0 flex-1">
                  <span className="truncate font-medium">{p.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {paperLabel(p.config.paper, p.config.orientation)}
                    {count > 0 && `, in this book ${count === 1 ? "once" : `${count} times`}`}
                  </span>
                </span>
                <Button size="sm" variant="outline" disabled={!fits} onClick={() => onAdd(p.id)} aria-label={`Add ${p.name}`}>
                  {fits ? "Add" : "Other size"}
                </Button>
              </li>
            );
          })}
        </ul>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

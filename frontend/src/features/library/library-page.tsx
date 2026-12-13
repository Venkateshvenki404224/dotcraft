import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Copy, ImagePlus, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/page-header";
import { RenameDialog } from "@/components/rename-dialog";
import { useConfirm } from "@/components/confirm-dialog";
import { useLibrary } from "@/app/library-context";
import { api, errorMessage, previewUrl } from "@/lib/api";
import { formatCount, paperLabel } from "@/lib/format";
import type { Project, ProjectSummary } from "@/types";
import { clearSavedProgress } from "@/features/studio/use-colouring";
import { NewArtworkDialog } from "./new-artwork-dialog";

export function LibraryPage() {
  const { projects, books, loading, error, refresh } = useLibrary();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<ProjectSummary | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...projects]
      .sort((a, b) => b.updated.localeCompare(a.updated))
      .filter((p) => !q || p.name.toLowerCase().includes(q));
  }, [projects, query]);

  const act = (fn: () => Promise<void>) => fn().catch((e) => toast.error(errorMessage(e)));

  const remove = (p: ProjectSummary) =>
    act(async () => {
      const inBook = books.find((b) => b.project_ids.includes(p.id));
      if (inBook) {
        toast.error(`“${p.name}” is in the book “${inBook.name}”. Remove it from the book first.`);
        return;
      }
      const ok = await confirm({
        title: `Delete “${p.name}”?`,
        description: "This removes the artwork and its colouring progress from this computer.",
        action: "Delete",
        destructive: true,
      });
      if (!ok) return;
      await api(`/projects/${p.id}`, "DELETE");
      clearSavedProgress(p.id);
      await refresh();
    });

  return (
    <>
      <PageHeader>
        <h1 className="font-medium">Library</h1>
      </PageHeader>
      <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-60 flex-1">
            <h2 className="text-2xl font-semibold tracking-tight">Your artworks</h2>
            <p className="mt-1 text-muted-foreground">Everything you make is saved on this computer.</p>
          </div>
          {projects.length > 0 && (
            <InputGroup className="w-full sm:w-64">
              <InputGroupInput
                placeholder="Search artworks"
                aria-label="Search artworks"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
            </InputGroup>
          )}
          <Button onClick={() => setCreating(true)}>
            <Plus />
            New artwork
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-6">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>The local engine is not responding</EmptyTitle>
              <EmptyDescription>{error}. Start DotCraft with “make dev” and reload this page.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : projects.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ImagePlus />
              </EmptyMedia>
              <EmptyTitle>No artworks yet</EmptyTitle>
              <EmptyDescription>Upload a picture or start from one of the ten built-in samples.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={() => setCreating(true)}>
                <Plus />
                New artwork
              </Button>
            </EmptyContent>
          </Empty>
        ) : shown.length === 0 ? (
          <p className="text-muted-foreground">No artworks match “{query}”.</p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-x-6 gap-y-8" aria-label="Artworks">
            {shown.map((p, i) => (
              <li key={p.id} className="grid content-start gap-3">
                <Link
                  to={`/studio/${p.id}`}
                  className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border bg-canvas transition-colors hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <img
                    loading={i < 8 ? "eager" : "lazy"}
                    src={previewUrl(p.id, "completed", p.updated)}
                    alt={p.name}
                    className="max-h-[86%] max-w-[82%] shadow-[0_1px_2px_var(--paper-shadow),0_6px_16px_var(--paper-shadow)]"
                  />
                </Link>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium">{p.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {paperLabel(p.config.paper, p.config.orientation)}, {formatCount(p.total)} circles, {p.colours} colours
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Actions for ${p.name}`}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onSelect={() => navigate(`/studio/${p.id}`)}>Open in studio</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setRenaming(p)}>
                        <Pencil />
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          act(async () => {
                            const copy = await api<Project>(`/projects/${p.id}/duplicate`, "POST");
                            await refresh();
                            toast.success(`Made a copy: ${copy.name}`);
                          })
                        }
                      >
                        <Copy />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => remove(p)}>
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
      </main>

      <NewArtworkDialog open={creating} onOpenChange={setCreating} />
      <RenameDialog
        open={!!renaming}
        onOpenChange={(o) => !o && setRenaming(null)}
        name={renaming?.name ?? ""}
        onRename={async (name) => {
          if (!renaming) return;
          try {
            await api(`/projects/${renaming.id}`, "PATCH", { name });
            await refresh();
          } catch (e) {
            toast.error(errorMessage(e));
            throw e;
          }
        }}
      />
    </>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useBlocker, useParams } from "react-router";
import { Brush, Check, Download, LoaderCircle, Palette, Pencil, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/page-header";
import { RenameDialog } from "@/components/rename-dialog";
import { useConfirm } from "@/components/confirm-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMediaQuery } from "@/hooks/use-media-query";
import { rememberProject, useLibrary } from "@/app/library-context";
import { NotFoundPage } from "@/app/not-found-page";
import { NewArtworkDialog } from "@/features/library/new-artwork-dialog";
import { CostCalculator } from "@/features/costs/cost-calculator";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { Config, Mode, Project } from "@/types";
import { ArtworkCanvas } from "./artwork-canvas";
import { CanvasToolbar } from "./canvas-toolbar";
import { ColourKeyPanel } from "./colour-key-panel";
import { ExportDialog } from "./export-dialog";
import { SettingsPanel } from "./settings-panel";
import { clearSavedProgress, useColouring } from "./use-colouring";

const VIEWS: { value: Exclude<Mode, "play">; label: string; short: string }[] = [
  { value: "original", label: "Original", short: "Original" },
  { value: "quantized", label: "Simplified", short: "Simple" },
  { value: "completed", label: "Dot artwork", short: "Dots" },
  { value: "template", label: "Colouring sheet", short: "Sheet" },
];

type Panel = "settings" | "key" | "export" | "cost" | "rename" | "new" | null;

export function StudioPage() {
  const { id = "" } = useParams();
  const { refresh } = useLibrary();
  const confirm = useConfirm();
  const isMobile = useIsMobile();
  // Side panels sit beside the canvas on wide screens and open as sheets otherwise.
  const settingsDocked = useMediaQuery("(min-width: 1024px)");
  const keyDocked = useMediaQuery("(min-width: 1280px)");

  const [project, setProject] = useState<Project | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>("completed");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState(false);
  const [selected, setSelected] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const lastWrong = useRef(0);
  const colouring = useColouring(project);

  const dirty = !!(project && config && JSON.stringify(config) !== JSON.stringify(project.config));
  const playing = mode === "play";

  const load = useCallback((p: Project) => {
    setProject(p);
    setConfig(p.config);
    setSelected(p.mosaic.palette.find((c) => c.count > 0)?.index ?? 0);
    setZoom(1);
  }, []);

  useEffect(() => {
    let alive = true;
    setProject(null);
    setMissing(false);
    api<Project>(`/projects/${id}`)
      .then((p) => {
        if (!alive) return;
        load(p);
        rememberProject(p.id);
      })
      .catch((e) => {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 404) setMissing(true);
        else toast.error(errorMessage(e));
      });
    return () => {
      alive = false;
    };
  }, [id, load]);

  // Ask before leaving the studio with settings that were never applied.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      currentLocation.pathname !== nextLocation.pathname &&
      // "Use another picture" already used these settings for the new artwork.
      !(nextLocation.state as { settingsUsed?: boolean } | null)?.settingsUsed,
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    confirm({
      title: "Leave without applying?",
      description: "Your changed settings have not been applied to this artwork and will be lost.",
      action: "Leave",
      destructive: true,
    }).then((ok) => (ok ? blocker.proceed() : blocker.reset()));
  }, [blocker, confirm]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (!playing || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable) return;
      e.preventDefault();
      if (e.shiftKey) colouring.redo();
      else colouring.undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, colouring]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const apply = () =>
    run(async () => {
      if (!project || !config) return;
      const p = await api<Project>(`/projects/${project.id}`, "PUT", {
        name: project.name,
        image_id: project.image_id,
        config,
      });
      clearSavedProgress(p.id);
      load(p);
      await refresh();
    });

  if (missing)
    return <NotFoundPage title="Artwork not found" description="It may have been deleted. Your other artworks are in the library." />;

  const status = busy ? (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <LoaderCircle className="animate-spin" aria-hidden="true" />
      Working
    </Badge>
  ) : dirty ? (
    <Badge variant="secondary">Not applied</Badge>
  ) : (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <Check aria-hidden="true" />
      Saved
    </Badge>
  );

  const settings =
    project && config ? (
      <SettingsPanel
        config={config}
        setConfig={setConfig}
        imageId={project.image_id}
        dirty={dirty}
        busy={busy}
        onApply={apply}
        onDiscard={() => setConfig(project.config)}
        onNewArtwork={() => setPanel("new")}
      />
    ) : null;

  const colourKey = project ? (
    <ColourKeyPanel
      project={project}
      colouring={playing}
      filled={colouring.filled}
      selected={selected}
      onSelect={setSelected}
      onEstimateCost={() => setPanel("cost")}
      onRevealArtwork={() => setMode("completed")}
      onClearProgress={async () => {
        if (
          await confirm({
            title: "Clear colouring progress?",
            description: "Every circle you have coloured on screen will be cleared. Printed pages are not affected.",
            action: "Clear progress",
            destructive: true,
          })
        )
          colouring.reset();
      }}
    />
  ) : null;

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
      <PageHeader
        actions={
          <>
            {!settingsDocked && (
              <Button variant="outline" size="icon" aria-label="Settings" onClick={() => setPanel("settings")}>
                <SlidersHorizontal />
              </Button>
            )}
            {!keyDocked && (
              <Button variant="outline" size="icon" aria-label="Colour key" onClick={() => setPanel("key")}>
                <Palette />
              </Button>
            )}
            <Button
              variant={playing ? "secondary" : "outline"}
              disabled={!project}
              aria-pressed={playing}
              onClick={() => setMode(playing ? "template" : "play")}
            >
              <Brush />
              <span className="max-sm:sr-only">{playing ? "Stop colouring" : "Colour it in"}</span>
            </Button>
            <Button
              disabled={!project || busy || dirty}
              title={dirty ? "Apply your changes before exporting" : undefined}
              onClick={() => setPanel("export")}
            >
              <Download />
              <span className="max-sm:sr-only">Export</span>
            </Button>
          </>
        }
      >
        <Breadcrumb className="min-w-0 overflow-hidden">
          <BreadcrumbList className="min-w-0 flex-nowrap">
            <BreadcrumbItem className="max-md:hidden">
              <BreadcrumbLink asChild>
                <Link to="/library">Library</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="max-md:hidden" />
            <BreadcrumbItem className="min-w-0">
              {project ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="max-w-full min-w-0 px-1.5 font-medium text-foreground"
                  onClick={() => setPanel("rename")}
                  aria-label={`Rename ${project.name}`}
                  data-testid="artwork-name"
                >
                  <span className="truncate">{project.name}</span>
                  <Pencil className="text-muted-foreground" />
                </Button>
              ) : (
                <Skeleton className="h-5 w-40" />
              )}
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <span className="max-sm:hidden">{project && status}</span>
      </PageHeader>

      <div className="flex min-h-0 flex-1">
        {settingsDocked && (
          <aside aria-label="Artwork settings" className="w-76 shrink-0 border-r bg-card">
            {settings ?? <PanelSkeleton />}
          </aside>
        )}

        <main className="flex min-w-0 flex-1 flex-col items-center gap-3 bg-canvas px-2 pt-3 pb-4 sm:px-6">
          <Tabs
            value={playing ? "" : mode}
            onValueChange={(v) => setMode(v as Mode)}
            aria-label="View"
          >
            <TabsList>
              {VIEWS.map((v) => (
                <TabsTrigger key={v.value} value={v.value} className="px-2.5 sm:px-3">
                  <span className="sm:hidden">{v.short}</span>
                  <span className="max-sm:hidden">{v.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {project ? (
            <ArtworkCanvas
              project={project}
              mode={mode}
              zoom={zoom}
              pan={pan}
              filled={colouring.filled}
              selected={selected}
              onStroke={colouring.addStroke}
              onWrong={() => {
                if (Date.now() - lastWrong.current < 2500) return;
                lastWrong.current = Date.now();
                toast(`Colour ${project.mosaic.palette[selected].code} goes in circles marked ${project.mosaic.palette[selected].code}.`);
              }}
            />
          ) : (
            <Skeleton className="aspect-[1/1.414] h-[70%] rounded-[2px]" />
          )}

          {project && (
            <CanvasToolbar
              zoom={zoom}
              setZoom={setZoom}
              pan={pan}
              setPan={setPan}
              colouring={playing}
              canUndo={colouring.canUndo}
              canRedo={colouring.canRedo}
              onUndo={colouring.undo}
              onRedo={colouring.redo}
            />
          )}
        </main>

        {keyDocked && (
          <aside aria-label="Colour key" className="w-80 shrink-0 border-l bg-card">
            {colourKey ?? <PanelSkeleton />}
          </aside>
        )}
      </div>

      <Sheet open={panel === "settings" && !settingsDocked} onOpenChange={(o) => setPanel(o ? "settings" : null)}>
        <SheetContent side="left" className="w-[min(22rem,100vw)] gap-0 p-0 sm:max-w-none">
          <SheetHeader className="border-b">
            <SheetTitle>Artwork settings</SheetTitle>
            <SheetDescription className="sr-only">Page, dot and colour settings for this artwork.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1">{settings}</div>
        </SheetContent>
      </Sheet>

      <Sheet open={panel === "key" && !keyDocked} onOpenChange={(o) => setPanel(o ? "key" : null)}>
        <SheetContent
          side={isMobile ? "bottom" : "right"}
          className={isMobile ? "h-[75dvh]! gap-0 p-0" : "w-80 gap-0 p-0"}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Colour key</SheetTitle>
            <SheetDescription>Colours, codes and circle counts.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 pt-8">{colourKey}</div>
        </SheetContent>
      </Sheet>

      {project && (
        <>
          <ExportDialog project={project} open={panel === "export"} onOpenChange={(o) => setPanel(o ? "export" : null)} />
          <RenameDialog
            open={panel === "rename"}
            onOpenChange={(o) => setPanel(o ? "rename" : null)}
            name={project.name}
            onRename={async (name) => {
              try {
                const p = await api<Project>(`/projects/${project.id}`, "PATCH", { name });
                setProject({ ...project, name: p.name, updated: p.updated });
                await refresh();
              } catch (e) {
                toast.error(errorMessage(e));
                throw e;
              }
            }}
          />
          <NewArtworkDialog open={panel === "new"} onOpenChange={(o) => setPanel(o ? "new" : null)} config={config ?? undefined} />
          <Dialog open={panel === "cost"} onOpenChange={(o) => setPanel(o ? "cost" : null)}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-4xl">
              <DialogHeader>
                <DialogTitle>Print cost</DialogTitle>
                <DialogDescription>Estimate what a printed book of this artwork costs to make and sell.</DialogDescription>
              </DialogHeader>
              <CostCalculator
                initial={project.costs}
                onSave={async (costs) => {
                  await api(`/projects/${project.id}/costs`, "PUT", costs);
                  setProject({ ...project, costs });
                }}
              />
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="grid gap-4 p-4">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-9" />
      ))}
    </div>
  );
}

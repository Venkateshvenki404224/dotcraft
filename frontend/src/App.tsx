import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  Download,
  Expand,
  FolderOpen,
  Hand,
  Image as ImageIcon,
  Info,
  Layers,
  LoaderCircle,
  Minus,
  Moon,
  MousePointer2,
  Palette,
  PenTool,
  Plus,
  Redo2,
  RefreshCw,
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
  Calculator,
  Grid2X2,
} from "lucide-react";
import type {
  Book,
  Config,
  Mode,
  Project,
  ProjectSummary,
  Sample,
} from "./types";
import { api, download } from "./services/api";
import { ArtworkCanvas } from "./canvas/ArtworkCanvas";
import { Settings } from "./components/Settings";
import { CostCalculator } from "./components/CostCalculator";
import { BookBuilder } from "./components/BookBuilder";

type Modal = "samples" | "projects" | "books" | "export" | "costs" | null;
const modes: { id: Mode; label: string; icon: typeof ImageIcon }[] = [
  { id: "original", label: "Original", icon: ImageIcon },
  { id: "quantized", label: "Quantized", icon: Layers },
  { id: "completed", label: "Dot artwork", icon: Grid2X2 },
  { id: "template", label: "Colouring sheet", icon: PenTool },
];
function Logo() {
  return (
    <div className="brand-mark" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}
export default function App() {
  const [project, setProject] = useState<Project | null>(null),
    [config, setConfig] = useState<Config | null>(null),
    [projects, setProjects] = useState<ProjectSummary[]>([]),
    [samples, setSamples] = useState<Sample[]>([]),
    [books, setBooks] = useState<Book[]>([]);
  const [mode, setMode] = useState<Mode>("completed"),
    [modal, setModal] = useState<Modal>(null),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState(false),
    [selected, setSelected] = useState(0),
    [filled, setFilled] = useState<Set<number>>(new Set()),
    [history, setHistory] = useState<number[][]>([]),
    [future, setFuture] = useState<number[][]>([]);
  const [theme, setTheme] = useState(
      localStorage.getItem("dotcraft-theme") || "light",
    ),
    [dpi, setDpi] = useState(300),
    [exportMode, setExportMode] = useState("completed");
  const wrongTime = useRef(0);
  const refresh = useCallback(async () => {
    const [p, b] = await Promise.all([
      api<ProjectSummary[]>("/projects"),
      api<Book[]>("/books"),
    ]);
    setProjects(p);
    setBooks(b);
  }, []);
  const load = useCallback((p: Project) => {
    setProject(p);
    setConfig(p.config);
    setSelected(
      p.mosaic.palette.find((colour) => colour.count > 0)?.index ?? 0,
    );
    setZoom(1);
    setHistory([]);
    setFuture([]);
    let saved = p.progress;
    try {
      const local = JSON.parse(
        localStorage.getItem(`dotcraft-progress-${p.id}`) || "null",
      );
      if (
        local?.config === JSON.stringify(p.config) &&
        local?.revision === p.revision
      )
        saved = local.filled.filter(
          (id: number) => id >= 0 && id < p.mosaic.total,
        );
    } catch {}
    setFilled(new Set(saved));
    setError("");
  }, []);
  useEffect(() => {
    async function init() {
      try {
        const [p, s, b] = await Promise.all([
          api<ProjectSummary[]>("/projects"),
          api<Sample[]>("/samples"),
          api<Book[]>("/books"),
        ]);
        setProjects(p);
        setSamples(s);
        setBooks(b);
        if (p.length) load(await api<Project>(`/projects/${p[0].id}`));
        else setModal("samples");
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [load]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("dotcraft-theme", theme);
  }, [theme]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!project) return;
    const id = project.id;
    try {
      localStorage.setItem(
        `dotcraft-progress-${id}`,
        JSON.stringify({
          config: JSON.stringify(project.config),
          revision: project.revision,
          filled: [...filled],
        }),
      );
    } catch {
      setToast(
        "Browser storage is full; progress will be saved in the local database.",
      );
    }
    const timer = setTimeout(
      () =>
        api(`/projects/${id}/progress`, "PUT", {
          filled: [...filled],
          revision: project.revision,
        }).catch(() =>
          setToast(
            "Database save unavailable. Progress remains in this browser.",
          ),
        ),
      500,
    );
    return () => clearTimeout(timer);
  }, [filled, project?.id, project?.revision]);
  const undo = useCallback(() => {
    if (!history.length) return;
    const last = history[history.length - 1];
    setFilled((old) => {
      const next = new Set(old);
      last.forEach((id) => next.delete(id));
      return next;
    });
    setHistory(history.slice(0, -1));
    setFuture([...future, last]);
  }, [history, future]);
  const redo = useCallback(() => {
    if (!future.length) return;
    const last = future[future.length - 1];
    setFilled((old) => new Set([...old, ...last]));
    setFuture(future.slice(0, -1));
    setHistory([...history, last]);
  }, [history, future]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModal(null);
      if (
        mode === "play" &&
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        )
      ) {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [mode, undo, redo]);
  const dirty = !!(
    project &&
    config &&
    JSON.stringify(config) !== JSON.stringify(project.config)
  );
  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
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
      localStorage.removeItem(`dotcraft-progress-${p.id}`);
      load(p);
      await refresh();
      setToast("Artwork updated and saved locally");
    });
  const create = async (image_id: string, name: string) => {
    const p = await api<Project>("/generate", "POST", {
      image_id,
      name,
      ...(config ? { config } : {}),
    });
    load(p);
    setModal(null);
    await refresh();
    setToast("New artwork saved locally");
  };
  const upload = (file: File) =>
    run(async () => {
      const data = new FormData();
      data.append("file", file);
      const im = await api<{ id: string }>("/images", "POST", data);
      await create(im.id, file.name.replace(/\.[^.]+$/, ""));
    });
  const openProject = (id: string) =>
    run(async () => {
      if (
        dirty &&
        !confirm("Open another project and discard unapplied settings?")
      )
        return;
      load(await api<Project>(`/projects/${id}`));
      setModal(null);
    });
  const rename = () => {
    if (!project) return;
    const name = prompt("Artwork name", project.name);
    if (name?.trim())
      run(async () => {
        const p = await api<Project>(`/projects/${project.id}`, "PATCH", {
          name: name.trim(),
        });
        setProject(p);
        await refresh();
      });
  };
  const exportFile = (format: string) =>
    run(async () => {
      if (!project) return;
      await download(
        `/projects/${project.id}/export/${format}?dpi=${dpi}&mode=${exportMode}`,
        `${project.name}-${format}`,
      );
      setToast("Export ready. Print at Actual size / 100%.");
    });
  const completion = project
    ? Math.round((filled.size / project.mosaic.total) * 100)
    : 0;
  const used = project?.mosaic.palette.filter((p) => p.count > 0).length || 0;
  const remaining = (colour: number) =>
    project?.mosaic.circles.reduce(
      (n, d) => n + (d.colour === colour && !filled.has(d.id) ? 1 : 0),
      0,
    ) || 0;
  const zoomTo = (value: number) => setZoom(Math.max(0.5, Math.min(4, value)));
  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="/" aria-label="DotCraft home">
          <Logo />
          <span>
            DotCraft<span className="brand-period">.</span>
          </span>
        </a>
        <div className="header-separator" />
        <button
          className="project-name"
          onClick={rename}
          title="Rename artwork"
        >
          {project?.name || "Your colouring studio"}
          <ChevronDown size={13} />
        </button>
        <span className="saved-state">
          <span />
          {busy ? "Working…" : dirty ? "Unapplied changes" : "Saved locally"}
        </span>
        <div className="header-actions">
          <button
            className="header-link"
            onClick={() => {
              refresh().catch((e) => setError(e.message));
              setModal("projects");
            }}
          >
            <FolderOpen size={16} />
            Projects
          </button>
          <button
            className="header-link"
            onClick={() => {
              refresh().catch((e) => setError(e.message));
              setModal("books");
            }}
          >
            <BookOpen size={16} />
            Book builder
          </button>
          <button
            className="icon-button"
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <button
            className="primary export-button"
            disabled={!project || busy || dirty}
            onClick={() => setModal("export")}
          >
            <Download size={16} />
            Export
            <ChevronDown size={13} />
          </button>
        </div>
      </header>
      <div className="workspace-toolbar">
        <div className="workspace-label">
          <span className="eyebrow">CREATE</span>
          <span>Colour-by-number studio</span>
        </div>
        <nav className="preview-tabs" aria-label="Preview modes">
          {modes.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={mode === id ? "active" : ""}
              onClick={() => setMode(id)}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </nav>
        <button
          className={`play-button ${mode === "play" ? "active" : ""}`}
          onClick={() => setMode(mode === "play" ? "template" : "play")}
        >
          <PenTool size={15} />
          {mode === "play" ? "Leave colouring mode" : "Try colouring"}
        </button>
      </div>
      {error && (
        <div className="error-banner" role="alert">
          <Info size={16} />
          <span>{error}</span>
          <button
            className="icon-button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}
      <main className="studio-layout">
        {config ? (
          <Settings
            config={config}
            setConfig={setConfig}
            onUpload={upload}
            onSamples={() => setModal("samples")}
            busy={busy}
          />
        ) : (
          <aside className="settings panel" />
        )}
        <section className="canvas-area">
          <div className="canvas-heading">
            <div>
              <span className="eyebrow">
                {mode === "play" ? "MAKE IT YOURS" : "YOUR ARTWORK"}
              </span>
              <h1>
                {mode === "play"
                  ? "One circle at a time."
                  : mode === "template"
                    ? "Ready for a little colour."
                    : mode === "original"
                      ? "Every picture has a starting point."
                      : mode === "quantized"
                        ? "A palette, perfectly simplified."
                        : "Small dots. Beautiful possibilities."}
              </h1>
            </div>
            <button className="text-button" onClick={() => setModal("samples")}>
              Sample library
              <ArrowRight size={14} />
            </button>
          </div>
          {loading ? (
            <div className="empty-state">
              <LoaderCircle className="spin" />
              <h2>Opening your studio…</h2>
            </div>
          ) : project ? (
            <ArtworkCanvas
              project={project}
              mode={mode}
              zoom={zoom}
              pan={pan}
              filled={filled}
              selected={selected}
              onStroke={(ids) => {
                setFilled((prev) => new Set([...prev, ...ids]));
                setHistory((h) => [...h, ids]);
                setFuture([]);
              }}
              onWrong={() => {
                if (Date.now() - wrongTime.current > 2500) {
                  wrongTime.current = Date.now();
                  setToast(
                    `Choose circles marked ${project.mosaic.palette[selected].code} for this colour.`,
                  );
                }
              }}
            />
          ) : (
            <div className="empty-state">
              <Palette size={36} />
              <h2>Your next artwork starts here.</h2>
              <p>Choose an original sample or upload your own image.</p>
              <button className="primary" onClick={() => setModal("samples")}>
                Browse sample artwork
              </button>
            </div>
          )}
          {project && (
            <div className="canvas-tools">
              <div className="tool-group">
                <button
                  className={!pan ? "active" : ""}
                  aria-label="Select and colour"
                  title="Select / colour"
                  onClick={() => setPan(false)}
                >
                  <MousePointer2 size={16} />
                </button>
                <button
                  className={pan ? "active" : ""}
                  aria-label="Pan artwork"
                  title="Pan artwork"
                  onClick={() => setPan(true)}
                >
                  <Hand size={16} />
                </button>
              </div>
              <span className="tool-divider" />
              <button aria-label="Zoom out" onClick={() => zoomTo(zoom - 0.25)}>
                <Minus size={16} />
              </button>
              <button
                className="zoom-value"
                onClick={() => setZoom(1)}
                title="Reset to fit"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button aria-label="Zoom in" onClick={() => zoomTo(zoom + 0.25)}>
                <Plus size={16} />
              </button>
              <span className="tool-divider" />
              <button
                title="Fit artwork"
                aria-label="Fit artwork"
                onClick={() => setZoom(1)}
              >
                <Expand size={16} />
              </button>
              {mode === "play" && (
                <>
                  <span className="tool-divider" />
                  <button
                    aria-label="Undo colouring"
                    disabled={!history.length}
                    onClick={undo}
                  >
                    <Undo2 size={16} />
                  </button>
                  <button
                    aria-label="Redo colouring"
                    disabled={!future.length}
                    onClick={redo}
                  >
                    <Redo2 size={16} />
                  </button>
                </>
              )}
            </div>
          )}
          {dirty && (
            <div className="apply-bar">
              <span>
                Settings changed
                <span>Regeneration resets digital colouring progress.</span>
              </span>
              <button className="primary" disabled={busy} onClick={apply}>
                <RefreshCw size={14} />
                {busy ? "Generating…" : "Apply changes"}
              </button>
            </div>
          )}
        </section>
        <aside className="inspector panel">
          <div className="panel-title">
            <Palette size={16} />
            <h2>Colour palette</h2>
            <span className="tiny-pill">
              {project?.mosaic.palette.length || 0}
            </span>
          </div>
          {project && (
            <>
              <section className="palette-section">
                <div className="palette-description">
                  {mode === "play"
                    ? "Choose a colour, then fill its numbered circles."
                    : "Your colour key, from the first dot to the last."}
                </div>
                <div className="palette-table-label">
                  <span>COLOUR / CODE</span>
                  <span>{mode === "play" ? "LEFT" : "CIRCLES"}</span>
                </div>
                <div className="palette-list">
                  {project.mosaic.palette.map((p) => (
                    <button
                      key={p.index}
                      className={`palette-row ${selected === p.index ? "selected" : ""}`}
                      onClick={() => setSelected(p.index)}
                      title={`${p.hex} · ${p.count} circles`}
                    >
                      <span
                        className="colour-swatch"
                        style={{ background: p.hex }}
                      >
                        <span
                          style={{
                            color:
                              p.rgb[0] * 0.299 +
                                p.rgb[1] * 0.587 +
                                p.rgb[2] * 0.114 >
                              150
                                ? "#26343b"
                                : "white",
                          }}
                        >
                          {p.code}
                        </span>
                      </span>
                      <span className="colour-description">
                        <strong>{p.name}</strong>
                        <small>{p.hex.toUpperCase()}</small>
                      </span>
                      <span className="colour-count">
                        {mode === "play" ? remaining(p.index) : p.count}
                      </span>
                      {mode === "play" && remaining(p.index) === 0 && (
                        <Check size={12} />
                      )}
                    </button>
                  ))}
                </div>
                <div className="palette-total">
                  <span>Total circles</span>
                  <strong>{project.mosaic.total.toLocaleString()}</strong>
                </div>
              </section>
              {mode === "play" && (
                <section>
                  <div className="section-heading">
                    YOUR PROGRESS <span>{completion}%</span>
                  </div>
                  <div className="progress-track">
                    <i style={{ width: `${completion}%` }} />
                  </div>
                  <p className="hint">
                    {filled.size} of {project.mosaic.total} circles coloured ·
                    Progress saved locally
                  </p>
                  <div className="two-fields">
                    <button
                      className="secondary"
                      onClick={() => setMode("completed")}
                    >
                      Reveal artwork
                    </button>
                    <button
                      className="secondary"
                      disabled={!filled.size}
                      onClick={() => {
                        if (confirm("Clear your digital colouring progress?")) {
                          setFilled(new Set());
                          setHistory([]);
                          setFuture([]);
                        }
                      }}
                    >
                      Reset
                    </button>
                  </div>
                </section>
              )}
              <section className="artwork-summary">
                <div className="section-heading">AT A GLANCE</div>
                <dl>
                  <div>
                    <dt>Paper size</dt>
                    <dd>
                      {project.config.paper} · {project.mosaic.width} ×{" "}
                      {project.mosaic.height}
                    </dd>
                  </div>
                  <div>
                    <dt>Circle diameter</dt>
                    <dd>{project.config.diameter} mm</dd>
                  </div>
                  <div>
                    <dt>Grid</dt>
                    <dd>
                      {project.mosaic.columns} × {project.mosaic.rows} ·{" "}
                      {project.config.grid}
                    </dd>
                  </div>
                  <div>
                    <dt>Colours used</dt>
                    <dd>{used}</dd>
                  </div>
                  <div>
                    <dt>Difficulty</dt>
                    <dd className="difficulty-badge">
                      {project.mosaic.difficulty}
                    </dd>
                  </div>
                  <div>
                    <dt>Detail score</dt>
                    <dd>
                      {project.mosaic.complexity.toLocaleString()}{" "}
                      <span title="Heuristic: circle count × (0.8 + palette colours / 16). Not a tested age or time rating.">
                        ⓘ
                      </span>
                    </dd>
                  </div>
                </dl>
              </section>
              <section>
                <div className="print-tip">
                  <div className="tip-icon">
                    <CheckCheck size={18} />
                  </div>
                  <div>
                    <strong>Made for paper.</strong>
                    <p>
                      White circles. Gentle grey codes. Ready for pens, pencils
                      and a quiet moment.
                    </p>
                  </div>
                </div>
                <button
                  className="text-button full"
                  onClick={() => setModal("costs")}
                >
                  <Calculator size={14} />
                  Estimate production cost
                  <ArrowRight size={13} />
                </button>
              </section>
            </>
          )}
        </aside>
      </main>
      <footer className="status-bar">
        <span>
          <i className="connection-dot" />
          Local workspace <span className="status-divider">/</span> Your images
          stay on this computer
        </span>
        <span>
          {project &&
            `${project.mosaic.width} × ${project.mosaic.height} mm · ${project.mosaic.total.toLocaleString()} circles · ${project.config.diameter} mm diameter`}
          <span className="status-divider">/</span>Print at actual size
        </span>
      </footer>
      {toast && (
        <div className="toast" role="status">
          <Check size={15} />
          {toast}
        </div>
      )}
      {busy && (
        <div className="working-indicator" role="status">
          <LoaderCircle size={14} className="spin" />
          Processing locally…
        </div>
      )}
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setModal(null);
          }}
        >
          <div
            className={`modal ${modal === "books" || modal === "costs" ? "wide" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">DOTCRAFT STUDIO</div>
                <h2 id="modal-title">
                  {
                    {
                      samples: "A little inspiration.",
                      projects: "Your artwork library",
                      books: "Build a colouring book",
                      export: "From your screen to paper.",
                      costs: "Plan your production",
                    }[modal]
                  }
                </h2>
              </div>
              <button
                autoFocus
                className="icon-button"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            {modal === "samples" && (
              <>
                <p className="muted">
                  Ten original designs, created here. Choose one to make it your
                  own.
                </p>
                <div className="sample-grid">
                  {samples.map((s) => (
                    <button
                      key={s.id}
                      className="sample-card"
                      disabled={busy}
                      onClick={() => run(() => create(s.id, s.name))}
                    >
                      <img src={s.url} alt={s.name} />
                      <strong>{s.name}</strong>
                      <span>
                        Create artwork
                        <ArrowRight size={13} />
                      </span>
                    </button>
                  ))}
                </div>
                <label className="upload-button modal-upload">
                  <Upload size={16} />
                  Or upload your own image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      if (e.target.files?.[0]) upload(e.target.files[0]);
                    }}
                  />
                </label>
              </>
            )}
            {modal === "projects" && (
              <>
                <div className="modal-intro">
                  <p className="muted">
                    Saved on this computer. Ready whenever you are.
                  </p>
                  <button
                    className="primary"
                    onClick={() => setModal("samples")}
                  >
                    <Plus size={15} />
                    New artwork
                  </button>
                </div>
                <div className="project-grid">
                  {projects.map((p) => (
                    <div key={p.id} className="project-card">
                      <button
                        className="project-open"
                        disabled={busy}
                        onClick={() => openProject(p.id)}
                      >
                        <img
                          loading="lazy"
                          src={`/api/projects/${p.id}/preview/completed?v=${encodeURIComponent(p.updated)}`}
                          alt={p.name}
                        />
                        <strong>{p.name}</strong>
                        <small>
                          {p.config.paper} · {p.total.toLocaleString()} circles
                          · {p.colours} colours
                        </small>
                      </button>
                      <div className="project-card-actions">
                        <button
                          className="text-button"
                          onClick={() =>
                            run(async () => {
                              const n = await api<Project>(
                                `/projects/${p.id}/duplicate`,
                                "POST",
                              );
                              await refresh();
                              setToast(`Created ${n.name}`);
                            })
                          }
                        >
                          <Copy size={13} />
                          Duplicate
                        </button>
                        <button
                          className="icon-button"
                          aria-label={`Rename ${p.name}`}
                          title="Rename project"
                          onClick={() => {
                            const name = prompt("Artwork name", p.name);
                            if (name?.trim())
                              run(async () => {
                                const updated = await api<Project>(
                                  `/projects/${p.id}`,
                                  "PATCH",
                                  { name },
                                );
                                if (project?.id === p.id) setProject(updated);
                                await refresh();
                              });
                          }}
                        >
                          <PenTool size={13} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => {
                            if (
                              confirm(
                                `Delete “${p.name}”? This removes its saved artwork and progress.`,
                              )
                            )
                              run(async () => {
                                await api(`/projects/${p.id}`, "DELETE");
                                localStorage.removeItem(
                                  `dotcraft-progress-${p.id}`,
                                );
                                await refresh();
                                if (project?.id === p.id) {
                                  setProject(null);
                                  setConfig(null);
                                }
                              });
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {!projects.length && (
                  <p className="muted">
                    No artworks yet. Create one from the sample library.
                  </p>
                )}
              </>
            )}
            {modal === "books" && (
              <BookBuilder
                projects={projects}
                books={books}
                onRefresh={refresh}
                onError={setError}
              />
            )}
            {modal === "costs" && project && (
              <CostCalculator
                initial={project.costs}
                onSave={async (costs) => {
                  await api(`/projects/${project.id}/costs`, "PUT", costs);
                  setProject({ ...project, costs });
                  setToast("Cost assumptions saved");
                }}
              />
            )}
            {modal === "export" && project && (
              <>
                <p className="muted">
                  Vector PDFs keep every circle exactly{" "}
                  {project.config.diameter} mm. Always print at 100% / Actual
                  size.
                </p>
                <div className="export-list">
                  {[
                    [
                      "template.pdf",
                      "Colouring sheet",
                      "White numbered circles, with your colour key",
                    ],
                    [
                      "completed.pdf",
                      "Completed artwork",
                      "A full-colour reference of the final mosaic",
                    ],
                    [
                      "legend.pdf",
                      "Colour reference chart",
                      "Colour codes, swatches and circle counts",
                    ],
                  ].map(([format, title, desc]) => (
                    <button
                      disabled={busy}
                      key={format}
                      onClick={() => exportFile(format)}
                    >
                      <span className="file-badge">PDF</span>
                      <span>
                        <strong>{title}</strong>
                        <small>{desc}</small>
                      </span>
                      <Download size={17} />
                    </button>
                  ))}
                </div>
                <div className="export-options">
                  <label className="field">
                    SVG / PNG appearance
                    <select
                      value={exportMode}
                      onChange={(e) => setExportMode(e.target.value)}
                    >
                      <option value="completed">Completed artwork</option>
                      <option value="template">Uncoloured template</option>
                    </select>
                  </label>
                  <label className="field">
                    PNG resolution
                    <select
                      value={dpi}
                      onChange={(e) => setDpi(Number(e.target.value))}
                    >
                      <option value={300}>300 DPI</option>
                      <option value={600}>600 DPI</option>
                    </select>
                  </label>
                </div>
                <div className="export-small">
                  {[
                    ["artwork.svg", "Editable SVG"],
                    ["preview.png", "High-resolution PNG"],
                    ["palette.csv", "Palette CSV"],
                    ["project.json", "Project JSON"],
                  ].map(([f, label]) => (
                    <button
                      disabled={busy}
                      className="secondary"
                      key={f}
                      onClick={() => exportFile(f)}
                    >
                      <Download size={14} />
                      {label}
                    </button>
                  ))}
                </div>
                <div className="calibration-callout">
                  <Info size={18} />
                  <div>
                    <strong>Check your printer first.</strong>
                    <p>
                      Measure a 50 mm reference and sample circles before
                      printing a batch.
                    </p>
                  </div>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      run(() =>
                        download(
                          "/calibration.pdf",
                          "dotcraft-calibration.pdf",
                        ),
                      )
                    }
                  >
                    Calibration PDF
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

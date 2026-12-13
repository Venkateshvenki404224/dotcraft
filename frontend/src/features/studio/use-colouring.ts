import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Project } from "@/types";

const storageKey = (id: string) => `dotcraft-progress-${id}`;

export const clearSavedProgress = (id: string) => localStorage.removeItem(storageKey(id));

/** Read progress: the browser copy wins when it belongs to the same generation of the mosaic. */
function initialFilled(p: Project) {
  try {
    const local = JSON.parse(localStorage.getItem(storageKey(p.id)) || "null");
    if (local?.config === JSON.stringify(p.config) && local?.revision === p.revision)
      return new Set<number>(
        local.filled.filter((id: number) => id >= 0 && id < p.mosaic.total),
      );
  } catch {
    /* unreadable browser copy: fall back to the database */
  }
  return new Set(p.progress);
}

/**
 * Digital colouring state for one project: filled circles, per-stroke undo and redo.
 * Progress is written to the browser at once and to the local database after a short pause.
 */
export function useColouring(project: Project | null) {
  const [filled, setFilled] = useState<Set<number>>(new Set());
  const [history, setHistory] = useState<number[][]>([]);
  const [future, setFuture] = useState<number[][]>([]);
  const id = project?.id,
    revision = project?.revision;
  // The set loaded from storage; saving it back unchanged would only bump the timestamp.
  const loaded = useRef<Set<number> | null>(null);
  // Set when a project (re)loads: in that commit `filled` still holds the previous state.
  const stale = useRef(false);
  // The database save waiting out its 500 ms pause. Sent early, not dropped,
  // when the artwork changes or the studio closes, so a last stroke is kept.
  const pending = useRef<(() => void) | null>(null);
  useEffect(() => () => pending.current?.(), []);

  useEffect(() => {
    if (!project) return;
    pending.current?.();
    const initial = initialFilled(project);
    // Skip the first save only when the database already holds exactly this progress.
    const inDatabase = initial.size === project.progress.length && project.progress.every((d) => initial.has(d));
    loaded.current = inDatabase ? initial : null;
    stale.current = true;
    setFilled(initial);
    setHistory([]);
    setFuture([]);
    // Only a new project or a regenerated mosaic resets progress.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, revision]);

  useEffect(() => {
    if (stale.current) {
      // Saving now would write the previous project's (or an empty) set over this one's.
      stale.current = false;
      return;
    }
    if (!project || filled === loaded.current) return;
    try {
      localStorage.setItem(
        storageKey(project.id),
        JSON.stringify({
          config: JSON.stringify(project.config),
          revision: project.revision,
          filled: [...filled],
        }),
      );
    } catch {
      toast.warning("Browser storage is full. Progress is still saved in the local database.");
    }
    const save = () => {
      pending.current = null;
      api(`/projects/${project.id}/progress`, "PUT", {
        filled: [...filled],
        revision: project.revision,
      }).catch(() =>
        toast.warning("Could not reach the local database. Progress is kept in this browser."),
      );
    };
    pending.current = save;
    const timer = setTimeout(save, 500);
    // A newer change replaces this save; the latest one is always the pending one.
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filled, id, revision]);

  const addStroke = useCallback((ids: number[]) => {
    setFilled((prev) => new Set([...prev, ...ids]));
    setHistory((h) => [...h, ids]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    const last = history.at(-1);
    if (!last) return;
    setFilled((prev) => {
      const next = new Set(prev);
      last.forEach((d) => next.delete(d));
      return next;
    });
    setHistory(history.slice(0, -1));
    setFuture([...future, last]);
  }, [history, future]);

  const redo = useCallback(() => {
    const last = future.at(-1);
    if (!last) return;
    setFilled((prev) => new Set([...prev, ...last]));
    setFuture(future.slice(0, -1));
    setHistory([...history, last]);
  }, [history, future]);

  const reset = useCallback(() => {
    setFilled(new Set());
    setHistory([]);
    setFuture([]);
  }, []);

  return {
    filled,
    addStroke,
    undo,
    redo,
    reset,
    canUndo: history.length > 0,
    canRedo: future.length > 0,
  };
}

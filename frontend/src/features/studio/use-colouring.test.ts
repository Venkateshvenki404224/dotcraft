import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { makeProject } from "@/test/fixtures";
import type { Project } from "@/types";
import { useColouring } from "./use-colouring";

vi.mock("@/lib/api", () => ({ api: vi.fn(() => Promise.resolve({})) }));
vi.mock("sonner", () => ({ toast: { warning: vi.fn() } }));

const apiMock = vi.mocked(api);
const key = (id = "p1") => `dotcraft-progress-${id}`;
const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);

const storeLocal = (p: Project, filled: number[], revision = p.revision) =>
  localStorage.setItem(
    key(p.id),
    JSON.stringify({ config: JSON.stringify(p.config), revision, filled }),
  );
const readLocal = (id = "p1") => JSON.parse(localStorage.getItem(key(id)) || "null");

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  apiMock.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("strokes, undo and redo", () => {
  it("adds strokes and undoes and redoes them one stroke at a time", () => {
    const { result } = renderHook(() => useColouring(makeProject()));
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);

    act(() => result.current.addStroke([1, 2]));
    act(() => result.current.addStroke([3]));
    expect(sorted(result.current.filled)).toEqual([1, 2, 3]);
    expect(result.current.canUndo).toBe(true);

    act(() => result.current.undo());
    expect(sorted(result.current.filled)).toEqual([1, 2]);
    expect(result.current.canRedo).toBe(true);

    act(() => result.current.undo());
    expect(sorted(result.current.filled)).toEqual([]);
    expect(result.current.canUndo).toBe(false);

    act(() => result.current.redo());
    expect(sorted(result.current.filled)).toEqual([1, 2]);
    act(() => result.current.redo());
    expect(sorted(result.current.filled)).toEqual([1, 2, 3]);
    expect(result.current.canRedo).toBe(false);
  });

  it("does nothing when there is nothing to undo or redo", () => {
    const { result } = renderHook(() => useColouring(makeProject({ progress: [5] })));
    act(() => result.current.undo());
    act(() => result.current.redo());
    expect(sorted(result.current.filled)).toEqual([5]);
  });

  it("clears the redo stack when a new stroke is drawn", () => {
    const { result } = renderHook(() => useColouring(makeProject()));
    act(() => result.current.addStroke([1]));
    act(() => result.current.undo());
    expect(result.current.canRedo).toBe(true);
    act(() => result.current.addStroke([2]));
    expect(result.current.canRedo).toBe(false);
    expect(sorted(result.current.filled)).toEqual([2]);
  });

  it("reset empties the page and both stacks", () => {
    const { result } = renderHook(() => useColouring(makeProject({ progress: [7] })));
    act(() => result.current.addStroke([1]));
    act(() => result.current.addStroke([2]));
    act(() => result.current.undo());
    act(() => result.current.reset());
    expect(result.current.filled.size).toBe(0);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });
});

describe("loading saved progress", () => {
  it("prefers the browser copy for the same config and revision", () => {
    const p = makeProject({ progress: [1] });
    storeLocal(p, [1, 2, 3]);
    const { result } = renderHook(() => useColouring(p));
    expect(sorted(result.current.filled)).toEqual([1, 2, 3]);
  });

  it("drops browser ids that are outside the mosaic", () => {
    const p = makeProject({ progress: [] });
    storeLocal(p, [-1, 0, 99, 100, 250]);
    const { result } = renderHook(() => useColouring(p));
    expect(sorted(result.current.filled)).toEqual([0, 99]);
  });

  it("falls back to the database when the revision differs", () => {
    const p = makeProject({ progress: [4, 5] });
    storeLocal(p, [1, 2, 3], "old-revision");
    const { result } = renderHook(() => useColouring(p));
    expect(sorted(result.current.filled)).toEqual([4, 5]);
  });

  it("falls back to the database when the config differs", () => {
    const p = makeProject({ progress: [4] });
    storeLocal({ ...p, config: { ...p.config, diameter: 6 } }, [1, 2, 3]);
    const { result } = renderHook(() => useColouring(p));
    expect(sorted(result.current.filled)).toEqual([4]);
  });

  it("falls back to the database when the browser copy is unreadable", () => {
    localStorage.setItem(key(), "{not json");
    const { result } = renderHook(() => useColouring(makeProject({ progress: [8] })));
    expect(sorted(result.current.filled)).toEqual([8]);
  });
});

describe("saving progress", () => {
  it("does not save on load when the browser copy equals the database", () => {
    const p = makeProject({ progress: [1, 2] });
    storeLocal(p, [2, 1]);
    renderHook(() => useColouring(p));
    act(() => vi.advanceTimersByTime(2000));
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("keeps the browser copy intact on load", () => {
    const p = makeProject({ progress: [1, 2] });
    storeLocal(p, [1, 2]);
    renderHook(() => useColouring(p));
    act(() => vi.advanceTimersByTime(2000));
    expect(readLocal().filled.sort()).toEqual([1, 2]);
  });

  it("keeps progress across a reload when the hook first sees no project", () => {
    // The studio page renders before the project is fetched.
    const p = makeProject({ progress: [1, 2] });
    storeLocal(p, [1, 2]);
    const first = renderHook(({ project }) => useColouring(project), {
      initialProps: { project: null as Project | null },
    });
    first.rerender({ project: p });
    act(() => vi.advanceTimersByTime(2000));
    first.unmount();

    const second = renderHook(() => useColouring(p));
    act(() => vi.advanceTimersByTime(2000));
    expect(sorted(second.result.current.filled)).toEqual([1, 2]);
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("behaves the same under StrictMode double effects", () => {
    const p = makeProject({ progress: [1, 2] });
    storeLocal(p, [1, 2]);
    const { result } = renderHook(() => useColouring(p), { reactStrictMode: true });
    act(() => vi.advanceTimersByTime(2000));
    expect(sorted(result.current.filled)).toEqual([1, 2]);
    expect(readLocal().filled.sort()).toEqual([1, 2]);
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("does not write one project's progress into the next one", () => {
    const a = makeProject({ id: "a", progress: [1, 2, 3] });
    const b = makeProject({ id: "b", progress: [9] });
    storeLocal(b, [9]);
    const { rerender } = renderHook(({ project }) => useColouring(project), {
      initialProps: { project: a },
    });
    rerender({ project: b });
    act(() => vi.advanceTimersByTime(2000));
    expect(readLocal("b").filled).toEqual([9]);
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("saves the browser copy at once and the database after 500 ms", () => {
    const p = makeProject({ progress: [] });
    const { result } = renderHook(() => useColouring(p));
    act(() => result.current.addStroke([3, 4]));

    expect(readLocal()).toEqual({
      config: JSON.stringify(p.config),
      revision: "r1",
      filled: [3, 4],
    });
    act(() => vi.advanceTimersByTime(499));
    expect(apiMock).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(apiMock).toHaveBeenCalledTimes(1);
    expect(apiMock).toHaveBeenCalledWith("/projects/p1/progress", "PUT", {
      filled: [3, 4],
      revision: "r1",
    });
  });

  it("debounces quick strokes into one database save", () => {
    const { result } = renderHook(() => useColouring(makeProject()));
    act(() => result.current.addStroke([1]));
    act(() => vi.advanceTimersByTime(300));
    act(() => result.current.addStroke([2]));
    act(() => vi.advanceTimersByTime(300));
    expect(apiMock).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(apiMock).toHaveBeenCalledTimes(1);
    expect(apiMock.mock.calls[0][2]).toEqual({ filled: [1, 2], revision: "r1" });
  });

  it("saves a newer browser copy to the database on load", () => {
    const p = makeProject({ progress: [1] });
    storeLocal(p, [1, 2]);
    renderHook(() => useColouring(p));
    act(() => vi.advanceTimersByTime(500));
    expect(apiMock).toHaveBeenCalledTimes(1);
    expect(apiMock.mock.calls[0][2]).toEqual({ filled: [1, 2], revision: "r1" });
  });

  it("sends a waiting save at once when the studio closes", () => {
    const { result, unmount } = renderHook(() => useColouring(makeProject()));
    act(() => result.current.addStroke([4]));
    unmount(); // e.g. clicking Library within 500 ms of the stroke
    expect(apiMock).toHaveBeenCalledWith("/projects/p1/progress", "PUT", expect.objectContaining({ filled: [4] }));
  });

  it("sends a waiting save before switching to another artwork", () => {
    const first = makeProject();
    const second = makeProject({ id: "p2", revision: "r2" });
    const { result, rerender } = renderHook(({ p }) => useColouring(p), { initialProps: { p: first } });
    act(() => result.current.addStroke([6]));
    rerender({ p: second });
    expect(apiMock).toHaveBeenCalledWith("/projects/p1/progress", "PUT", expect.objectContaining({ filled: [6] }));
    expect(apiMock).not.toHaveBeenCalledWith("/projects/p2/progress", expect.anything(), expect.anything());
  });
});

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, errorMessage } from "@/lib/api";
import type { Book, ProjectSummary, Sample } from "@/types";

interface LibraryState {
  projects: ProjectSummary[];
  books: Book[];
  samples: Sample[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
}

const LibraryContext = createContext<LibraryState | null>(null);

const LAST_PROJECT = "dotcraft-last-project";
export const rememberProject = (id: string) => localStorage.setItem(LAST_PROJECT, id);
export const lastProjectId = () => localStorage.getItem(LAST_PROJECT);

/** Projects, books and samples, shared by the sidebar and every page. */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [samples, setSamples] = useState<Sample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const [p, b] = await Promise.all([
      api<ProjectSummary[]>("/projects"),
      api<Book[]>("/books"),
    ]);
    setProjects(p);
    setBooks(b);
  }, []);

  useEffect(() => {
    Promise.all([refresh(), api<Sample[]>("/samples").then(setSamples)])
      .then(() => setError(""))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [refresh]);

  const value = useMemo(
    () => ({ projects, books, samples, loading, error, refresh }),
    [projects, books, samples, loading, error, refresh],
  );
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside LibraryProvider");
  return ctx;
}

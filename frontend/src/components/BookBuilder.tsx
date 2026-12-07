import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Trash2,
  Download,
  Copy,
  Save,
} from "lucide-react";
import type { Book, ProjectSummary } from "../types";
import { defaultCosts } from "../types";
import { api, download } from "../services/api";
import { CostCalculator } from "./CostCalculator";
export function BookBuilder({
  projects,
  books,
  onRefresh,
  onError,
}: {
  projects: ProjectSummary[];
  books: Book[];
  onRefresh: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const [book, setBook] = useState<Book>({
    name: "My colour-by-number collection",
    branding: "",
    project_ids: [],
    answers: true,
    costs: defaultCosts,
  });
  const [busy, setBusy] = useState(false),
    [tab, setTab] = useState<"pages" | "cost">("pages");
  const move = (index: number, by: number) => {
    const ids = [...book.project_ids];
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    setBook({ ...book, project_ids: ids });
  };
  const save = async (exportPDF = false) => {
    setBusy(true);
    try {
      const b = await api<Book>(
        book.id ? `/books/${book.id}` : "/books",
        book.id ? "PUT" : "POST",
        book,
      );
      setBook(b);
      await onRefresh();
      if (exportPDF)
        await download(`/books/${b.id}/export.pdf`, `${book.name}.pdf`);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const selected = book.project_ids.map((id) =>
    projects.find((p) => p.id === id),
  );
  const separate = selected.filter(
    (p) => p?.config.legend === "separate",
  ).length;
  const total =
    2 +
    book.project_ids.length +
    separate +
    (book.answers ? book.project_ids.length : 0);
  return (
    <div className="book-builder">
      <aside>
        <div className="section-heading">SAVED BOOKS</div>
        <button
          className="secondary full"
          onClick={() =>
            setBook({
              name: "Untitled colouring book",
              branding: "",
              project_ids: [],
              answers: true,
              costs: defaultCosts,
            })
          }
        >
          <Plus size={14} />
          New book
        </button>
        {books.map((b) => (
          <div
            key={b.id}
            className={`book-item ${b.id === book.id ? "selected" : ""}`}
          >
            <button onClick={() => setBook(b)}>
              <strong>{b.name}</strong>
              <small>{b.project_ids.length} artworks</small>
            </button>
            <button
              className="icon-button"
              aria-label={`Duplicate ${b.name}`}
              onClick={() =>
                api<Book>(`/books/${b.id}/duplicate`, "POST")
                  .then((n) => {
                    setBook(n);
                    onRefresh();
                  })
                  .catch((e) => onError(e.message))
              }
            >
              <Copy size={13} />
            </button>
            <button
              className="icon-button"
              aria-label={`Delete ${b.name}`}
              onClick={() => {
                if (
                  confirm(
                    `Delete book “${b.name}”? Artwork projects will remain.`,
                  )
                )
                  api(`/books/${b.id}`, "DELETE")
                    .then(() => {
                      onRefresh();
                      if (book.id === b.id) setBook({ ...book, id: undefined });
                    })
                    .catch((e) => onError(e.message));
              }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </aside>
      <div className="book-main">
        <div className="two-fields">
          <label className="field">
            Book title
            <input
              value={book.name}
              maxLength={100}
              onChange={(e) => setBook({ ...book, name: e.target.value })}
            />
          </label>
          <label className="field">
            Branding / imprint
            <input
              placeholder="Your studio name"
              value={book.branding}
              maxLength={100}
              onChange={(e) => setBook({ ...book, branding: e.target.value })}
            />
          </label>
        </div>
        <div className="book-tabs">
          <button
            className={tab === "pages" ? "active" : ""}
            onClick={() => setTab("pages")}
          >
            Page order
          </button>
          <button
            className={tab === "cost" ? "active" : ""}
            onClick={() => setTab("cost")}
          >
            Production cost
          </button>
          <span>{total} PDF pages</span>
        </div>
        {tab === "pages" ? (
          <>
            <p className="muted">
              Cover and instructions come first, followed by your artwork and
              colour keys. All artworks must share the same paper size.
            </p>
            <div className="book-pages">
              <div className="fixed-page">
                <span>01</span>
                <strong>Cover</strong>
                <small>Your title & branding</small>
              </div>
              <div className="fixed-page">
                <span>02</span>
                <strong>How to colour</strong>
                <small>Instructions</small>
              </div>
              {selected.map((p, i) => (
                <div className="book-page" key={`${p?.id}-${i}`}>
                  <img src={`/api/images/${p?.image_id}`} alt="" />
                  <div>
                    <strong>{p?.name || "Missing artwork"}</strong>
                    <small>
                      {p?.config.paper} ·{" "}
                      {p?.config.legend === "separate"
                        ? "Artwork + colour key"
                        : "Colour key below artwork"}
                    </small>
                  </div>
                  <button
                    className="icon-button"
                    aria-label={`Move page ${i + 1} up`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Move page ${i + 1} down`}
                    disabled={i === selected.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Remove page ${i + 1}`}
                    onClick={() =>
                      setBook({
                        ...book,
                        project_ids: book.project_ids.filter((_, j) => j !== i),
                      })
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <label className="field">
              Add artwork
              <select
                value=""
                onChange={(e) =>
                  setBook({
                    ...book,
                    project_ids: [...book.project_ids, e.target.value],
                  })
                }
              >
                <option value="" disabled>
                  Select a saved artwork…
                </option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.config.paper}
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={book.answers}
                onChange={(e) =>
                  setBook({ ...book, answers: e.target.checked })
                }
              />
              Include completed artwork answer pages at the end
            </label>
          </>
        ) : (
          <CostCalculator
            key={book.id || "new"}
            initial={{
              ...book.costs,
              activity_pages: Math.max(1, selected.length),
              colour_pages: separate + (book.answers ? selected.length : 0),
            }}
            onSave={async (costs) => {
              const next = { ...book, costs };
              const b = await api<Book>(
                book.id ? `/books/${book.id}` : "/books",
                book.id ? "PUT" : "POST",
                next,
              );
              setBook(b);
              await onRefresh();
            }}
          />
        )}
        <div className="modal-footer">
          <button
            className="secondary"
            disabled={busy || !book.project_ids.length || !book.name.trim()}
            onClick={() => save()}
          >
            <Save size={15} />
            Save book
          </button>
          <button
            className="primary"
            disabled={busy || !book.project_ids.length || !book.name.trim()}
            onClick={() => save(true)}
          >
            <Download size={15} />
            {busy ? "Preparing…" : "Export colouring book"}
          </button>
          {book.id && (
            <button
              className="text-button"
              onClick={() =>
                download(`/books/${book.id}/export.json`, "book.json").catch(
                  (e) => onError(e.message),
                )
              }
            >
              Project JSON
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { createBrowserRouter, Navigate } from "react-router";
import { AppLayout } from "@/app/app-layout";
import { lastProjectId, useLibrary } from "@/app/library-context";
import { NotFoundPage } from "@/app/not-found-page";
import { Skeleton } from "@/components/ui/skeleton";

/** "/" resumes the last artwork, or opens the library when there is none. */
function Home() {
  const { projects, loading } = useLibrary();
  if (loading) return <Skeleton className="m-6 h-[calc(100dvh-3rem)] rounded-xl" />;
  const last = lastProjectId();
  const id = projects.some((p) => p.id === last) ? last : projects[0]?.id;
  return <Navigate replace to={id ? `/studio/${id}` : "/library"} />;
}

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      // Each page loads on first visit, so the studio's code is only fetched when it opens.
      { path: "library", lazy: () => import("@/features/library/library-page").then((m) => ({ Component: m.LibraryPage })) },
      { path: "studio/:id", lazy: () => import("@/features/studio/studio-page").then((m) => ({ Component: m.StudioPage })) },
      { path: "pens", lazy: () => import("@/features/pens/pens-page").then((m) => ({ Component: m.PensPage })) },
      { path: "pens/:id", lazy: () => import("@/features/pens/pen-set-editor").then((m) => ({ Component: m.PenSetEditor })) },
      { path: "books/:id?", lazy: () => import("@/features/books/books-page").then((m) => ({ Component: m.BooksPage })) },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

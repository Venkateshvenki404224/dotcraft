import { Outlet, useLocation } from "react-router";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";

/**
 * The one layout every page renders inside (the "base template").
 * Pages fill the <Outlet /> and bring their own PageHeader.
 * The studio starts with the sidebar collapsed to icons to give the canvas room.
 */
export function AppLayout() {
  const { pathname } = useLocation();
  const studio = pathname.startsWith("/studio");
  return (
    <SidebarProvider key={studio ? "studio" : "pages"} defaultOpen={!studio}>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}

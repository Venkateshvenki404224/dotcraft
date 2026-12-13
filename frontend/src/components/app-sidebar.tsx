import { Link, useLocation } from "react-router";
import { BookOpen, Brush, LayoutGrid, Laptop, Moon, Palette, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { LogoMark } from "@/components/logo";
import { lastProjectId, useLibrary } from "@/app/library-context";
import { previewUrl } from "@/lib/api";

export function AppSidebar() {
  const { pathname } = useLocation();
  const { projects } = useLibrary();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const last = lastProjectId();
  const studioId = projects.some((p) => p.id === last) ? last : projects[0]?.id;
  const recent = [...projects]
    .sort((a, b) => b.updated.localeCompare(a.updated))
    .slice(0, 5);

  const nav = [
    {
      label: "Studio",
      icon: Brush,
      to: studioId ? `/studio/${studioId}` : "/library",
      active: pathname.startsWith("/studio"),
    },
    { label: "Library", icon: LayoutGrid, to: "/library", active: pathname === "/library", badge: projects.length },
    { label: "Books", icon: BookOpen, to: "/books", active: pathname.startsWith("/books") },
    { label: "My pens", icon: Palette, to: "/pens", active: pathname.startsWith("/pens") },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="DotCraft" className="group-data-[collapsible=icon]:justify-center">
              <Link to="/library">
                <LogoMark className="group-data-[collapsible=icon]:size-6" />
                <span className="text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden">DotCraft</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton asChild isActive={item.active} tooltip={item.label}>
                    <Link to={item.to}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {!!item.badge && <SidebarMenuBadge className="tabular-nums">{item.badge}</SidebarMenuBadge>}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {recent.length > 0 && (
          <SidebarGroup className="group-data-[collapsible=icon]:hidden">
            <SidebarGroupLabel>Recent</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {recent.map((p) => (
                  <SidebarMenuItem key={p.id}>
                    <SidebarMenuButton
                      asChild
                      size="sm"
                      isActive={pathname === `/studio/${p.id}`}
                    >
                      <Link to={`/studio/${p.id}`}>
                        <img
                          src={previewUrl(p.id, "completed", p.updated)}
                          alt=""
                          className="h-5 w-4 shrink-0 rounded-[3px] object-cover"
                        />
                        <span>{p.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={dark ? "Light theme" : "Dark theme"}
              onClick={() => setTheme(dark ? "light" : "dark")}
            >
              {dark ? <Sun /> : <Moon />}
              <span>{dark ? "Light theme" : "Dark theme"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
              <Laptop className="size-3.5" aria-hidden="true" />
              Everything stays on this computer
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

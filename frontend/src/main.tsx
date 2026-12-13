import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConfirmProvider } from "@/components/confirm-dialog";
import { LibraryProvider } from "@/app/library-context";
import { router } from "@/app/router";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <TooltipProvider delayDuration={600}>
        <ConfirmProvider>
          <LibraryProvider>
            <RouterProvider router={router} />
          </LibraryProvider>
        </ConfirmProvider>
        <Toaster position="top-center" offset={68} mobileOffset={{ top: 64 }} />
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>,
);

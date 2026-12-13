import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  // The app is served from 127.0.0.1, so a ~160 kB (gzip) shell is fine; pages are split per route.
  build: { chunkSizeWarningLimit: 600 },
  server: {
    proxy: { "/api": "http://127.0.0.1:8765" },
    port: 5173,
    strictPort: true,
  },
});

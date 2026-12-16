import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/demo/",
  plugins: [react()],
  build: { outDir: "../public/demo", emptyOutDir: true, chunkSizeWarningLimit: 1200 }
});

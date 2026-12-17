import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  base: "/demo/",
  plugins: [react()],
  build: {
    outDir: "../public/demo", emptyOutDir: true, chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { transporte: resolve(__dirname, "index.html"), restaurante: resolve(__dirname, "restaurante/index.html"), condominios: resolve(__dirname, "condominios/index.html") } }
  }
});

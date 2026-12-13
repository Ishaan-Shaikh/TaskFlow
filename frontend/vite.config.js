import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In GitHub Actions, set VITE_BASE_PATH to "/<repository-name>/".
// The relative default also allows the built app to be hosted in a subfolder.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || "./",
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});

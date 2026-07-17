import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves this app from a /-fraud-ai-system/ subpath; Netlify serves it from the domain root.
  base: process.env.GITHUB_ACTIONS ? "/-fraud-ai-system/" : "/",
});

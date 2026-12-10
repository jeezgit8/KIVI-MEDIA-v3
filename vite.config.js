import { defineConfig } from "vite";

export default defineConfig({
  // Relative paths so the build works from any folder (e.g. GitHub Pages project sites).
  base: "./",
  build: {
    // public/assets holds the site images; keep Vite's hashed bundles apart from them.
    assetsDir: "static",
  },
});

// The product site and its guides, built to static HTML for GitHub Pages (.publish/overlay/.github/workflows/pages.yml).
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://jellymeme.armanckeser.com",
  build: { format: "directory", inlineStylesheets: "always" },
  trailingSlash: "ignore",
});

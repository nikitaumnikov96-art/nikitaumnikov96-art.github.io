import { defineConfig } from "astro/config";

const site = process.env.SITE_URL || "https://nikitaumnikov.ru";

export default defineConfig({
  site,
  trailingSlash: "always",
  build: {
    format: "directory",
  },
  compressHTML: true,
});

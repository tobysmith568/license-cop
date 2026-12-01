import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import webmanifest, { type WebmanifestOptions } from "astro-webmanifest";
import { defineConfig } from "astro/config";
import { dirname } from "path";
import directive from "remark-directive";
import { fileURLToPath } from "url";
import admonitionsPlugin from "./plugins/admonitions";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectory = dirname(currentFilePath);

const webmanifestOptions: WebmanifestOptions = {
  name: "License-Cop",
  icon: currentDirectory + "/src/images/favicon.svg",
  short_name: "License-Cop",
  description: "Yet another license checker tool for your dependencies; focused on simplicity.",
  start_url: "/",
  theme_color: "#2666d5",
  background_color: "#2666d5",
  display: "standalone"
};

export default defineConfig({
  site: "https://license-cop.js.org",

  build: {
    format: "file"
  },

  integrations: [mdx(), sitemap(), webmanifest(webmanifestOptions)],

  markdown: {
    processor: unified({
      remarkPlugins: [directive, admonitionsPlugin]
    }),
    shikiConfig: {
      theme: "light-plus",
      wrap: true
    }
  }
});

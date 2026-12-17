// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

const onCloudflarePages = process.env.CF_PAGES === "1";
const cloudflareSite = process.env.CF_PAGES_URL?.replace(/\/$/, "");

export default defineConfig({
  site: onCloudflarePages
    ? cloudflareSite || "https://spacers.pages.dev"
    : "https://agressiva86.github.io",
  base: onCloudflarePages ? "/" : "/spacers/",
  vite: {
    plugins: [tailwindcss()],
  },
});
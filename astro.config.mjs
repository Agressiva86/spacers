// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

const onGithubPages = process.env.DEPLOY_TARGET === "github-pages";
const cloudflareSite = process.env.CF_PAGES_URL?.replace(/\/$/, "");

export default defineConfig({
  site: onGithubPages
    ? "https://agressiva86.github.io"
    : cloudflareSite || "https://spacers.pages.dev",
  base: onGithubPages ? "/spacers/" : "/",
  vite: {
    plugins: [tailwindcss()],
  },
});
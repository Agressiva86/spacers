// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

/** @type {"github-pages" | "cloudflare"} */
const deployTarget = process.env.DEPLOY_TARGET === "github-pages"
  ? "github-pages"
  : "cloudflare";

const onGithubPages = deployTarget === "github-pages";
const cloudflareSite =
  process.env.CF_PAGES_URL?.replace(/\/$/, "") ||
  process.env.CLOUDFLARE_URL?.replace(/\/$/, "");

export default defineConfig({
  site: onGithubPages
    ? "https://agressiva86.github.io"
    : cloudflareSite || "https://spacers.workers.dev",
  base: onGithubPages ? "/spacers/" : "/",
  vite: {
    plugins: [tailwindcss()],
  },
});
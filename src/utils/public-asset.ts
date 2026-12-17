/** Path from site root with Astro `base` (`/` on Cloudflare, `/spacers/` on GitHub Pages). */
export function withBase(path = "") {
  const normalized = path.replace(/^\//, "");
  return `${import.meta.env.BASE_URL}${normalized}`;
}

/** File from `public/` (images, favicons, video). */
export const publicAsset = withBase;
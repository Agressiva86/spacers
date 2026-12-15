/** Path from site root with Astro `base` (e.g. `/spacers/` on GitHub Pages). */
export function withBase(path = "") {
  const normalized = path.replace(/^\//, "");
  return `${import.meta.env.BASE_URL}${normalized}`;
}

/** File from `public/` (images, favicons, video). */
export const publicAsset = withBase;
/** Public-folder path respecting Astro `base` (e.g. GitHub Pages /spacers/). */
export function publicAsset(path: string) {
  const normalized = path.replace(/^\//, "");
  return `${import.meta.env.BASE_URL}${normalized}`;
}
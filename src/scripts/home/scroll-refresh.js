import { ScrollTrigger } from "gsap/ScrollTrigger";

export function initScrollTriggerRefresh() {
  const refreshTriggers = () => ScrollTrigger.refresh();
  window.addEventListener("load", refreshTriggers);
  window.addEventListener("resize", refreshTriggers);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refreshTriggers);
  }
}
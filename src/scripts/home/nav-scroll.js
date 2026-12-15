import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let navScrollTween = null;

export function navScrollTarget(key) {
  if (key === "contact") {
    const root = document.documentElement;
    return Math.max(0, root.scrollHeight - window.innerHeight);
  }

  const index = key === "service-astro" ? 1 : 0;
  const stack = ScrollTrigger.getById("services-stack");
  const desktop = window.matchMedia("(min-width: 768px)").matches;
  if (stack && desktop && stack.end > stack.start) {
    const count = document.querySelectorAll("[data-service-item]").length;
    const steps = Math.max(1, count - 1);
    return stack.start + (stack.end - stack.start) * (index / steps);
  }

  const el = document.getElementById(key);
  if (!el) return window.scrollY;
  const header = document.querySelector("[data-site-header]");
  const offset = header ? header.getBoundingClientRect().bottom + 12 : 0;
  return el.getBoundingClientRect().top + window.scrollY - offset;
}

export function animateScrollTo(targetY) {
  const root = document.documentElement;
  const max = Math.max(0, root.scrollHeight - window.innerHeight);
  const target = gsap.utils.clamp(0, max, targetY);
  const from = window.scrollY;
  if (Math.abs(target - from) < 4) return;

  if (navScrollTween) navScrollTween.kill();

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, target);
    root.style.scrollBehavior = "";
    return;
  }

  const proxy = { y: from };
  const distance = Math.abs(target - from);
  root.style.scrollBehavior = "auto";

  const stopForUser = () => {
    navScrollTween?.kill();
  };
  window.addEventListener("wheel", stopForUser, { passive: true });
  window.addEventListener("touchstart", stopForUser, { passive: true });
  window.addEventListener("keydown", stopForUser);

  const cleanup = () => {
    window.removeEventListener("wheel", stopForUser);
    window.removeEventListener("touchstart", stopForUser);
    window.removeEventListener("keydown", stopForUser);
    root.style.scrollBehavior = "";
    navScrollTween = null;
  };

  navScrollTween = gsap.to(proxy, {
    y: target,
    duration: gsap.utils.clamp(0.72, 1.15, distance / 2200),
    ease: "power2.inOut",
    overwrite: true,
    onUpdate: () => window.scrollTo(0, proxy.y),
    onComplete: cleanup,
    onInterrupt: cleanup,
  });
}

export function initNavScroll() {
  document.querySelectorAll("[data-nav-scroll]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return;
      }
      const key = link.getAttribute("data-nav-scroll");
      if (!key) return;
      event.preventDefault();
      const hash = link.getAttribute("href");
      if (hash && location.hash !== hash) history.pushState(null, "", hash);
      animateScrollTo(navScrollTarget(key));
    });
  });
}
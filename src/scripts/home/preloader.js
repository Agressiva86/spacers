import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  TEXT_REVEAL,
  blurRevealStagger,
} from "./text-reveal.js";
import { animateScrollTo, navScrollTarget } from "./nav-scroll.js";

export function initPreloader({
  playHeroScaleIn,
  startHeroOrbit,
  updateSlider,
  syncFooterHeight,
}) {
  function dismissPreloader() {
    const preload = document.querySelector("[data-preload]");
    document.documentElement.classList.remove("is-preloading", "is-preload-exit");
    if (window.__spacersScrollLock) window.__spacersScrollLock.unlock();
    if (preload) preload.remove();
    startHeroOrbit?.();
    playHeroScaleIn();
    requestAnimationFrame(() => {
      updateSlider();
      syncFooterHeight();
      ScrollTrigger.refresh();
      const key = location.hash.replace("#", "");
      if (key === "service-uiux" || key === "service-astro" || key === "contact") {
        animateScrollTo(navScrollTarget(key));
      }
    });
  }

  const preload = document.querySelector("[data-preload]");
  const logo = document.querySelector("[data-preload-logo]");
  const logoParts = gsap.utils.toArray("[data-preload-logo-part]");
  const stairs = gsap.utils.toArray("[data-preload-stairs] span");
  const headerMark = document.querySelector(".site-header--blend .site-logo-mark");
  const reducePreload = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!preload || !logo || !stairs.length || reducePreload) {
    dismissPreloader();
    return;
  }

  const ease = "cubic-bezier(0.215, 0.61, 0.355, 1)";
  const fill = document.querySelector("[data-preload-fill]");
  const fly = { x: 0, y: 0, scale: 1 };
  gsap.set(logoParts, {
    autoAlpha: 0,
    scale: TEXT_REVEAL.scale,
    filter: `blur(${TEXT_REVEAL.blur}px)`,
    transformOrigin: "50% 55%",
  });
  gsap.set(stairs, { height: "100%" });

  gsap
    .timeline({
      onComplete: dismissPreloader,
    })
    .to(logoParts, {
      autoAlpha: 1,
      scale: 1,
      filter: "blur(0px)",
      duration: TEXT_REVEAL.duration,
      stagger: blurRevealStagger(),
      ease: TEXT_REVEAL.ease,
      onComplete: () => gsap.set(logoParts, { clearProps: "filter" }),
    })
    .add(() => {
      document.documentElement.classList.add("is-preload-exit");
      if (!headerMark) return;
      const from = logo.getBoundingClientRect();
      const to = headerMark.getBoundingClientRect();
      fly.x = to.left + to.width / 2 - (from.left + from.width / 2);
      fly.y = to.top + to.height / 2 - (from.top + from.height / 2);
      fly.scale = to.width / Math.max(from.width, 1);
    }, "+=0.5")
    .addLabel("exit")
    .set(fill, { autoAlpha: 0 }, "exit")
    .to(
      logo,
      {
        x: () => fly.x,
        y: () => fly.y,
        scale: () => fly.scale,
        duration: 0.95,
        ease: "power3.inOut",
      },
      "exit"
    )
    .to(
      stairs,
      {
        height: 0,
        duration: 0.45,
        ease,
        stagger: { each: 0.05, from: "end" },
      },
      "exit+=0.06"
    )
    .add(() => {
      playHeroScaleIn({ overlap: true });
    }, "exit+=0.12");
}
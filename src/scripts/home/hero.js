import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initHeroOrbit } from "./hero-orbit.js";
import {
  blurRevealTimeline,
  setBlurHidden,
  splitLinesToChars,
} from "./text-reveal.js";

export function initHero() {
  const heroTitle = document.querySelector("[data-hero-title]");
  const heroIntro = document.querySelector("[data-hero-intro]");
  const heroShell = document.querySelector(".hero-shell");
  const heroScaleTargets = gsap.utils.toArray("[data-hero-scale]");
  let heroTitleTl = null;
  let heroTitleChars = [];

  if (heroTitle) {
    heroTitleChars = splitLinesToChars(heroTitle, [
      "Make space for",
      "better digital",
      "experiences.",
    ]);
    if (heroTitleChars.length) {
      heroTitleTl = blurRevealTimeline(heroTitleChars);
    }
  }

  function resetHeroTitleReveal() {
    if (!heroTitleTl || !heroTitleChars.length) return;
    heroTitleTl.pause(0);
    setBlurHidden(heroTitleChars);
  }

  function playHeroTitleReveal() {
    if (!heroTitleTl || !heroTitleChars.length) return;
    if (heroTitleTl.isActive()) return;
    setBlurHidden(heroTitleChars);
    heroTitleTl.restart();
  }

  function isHeroIntroInView() {
    if (!heroIntro) return false;
    const rect = heroIntro.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.92 && rect.bottom > 0;
  }

  function playHeroTitleRevealIfVisible() {
    if (isHeroIntroInView()) playHeroTitleReveal();
  }

  resetHeroTitleReveal();

  let heroScaleFirst = true;
  let heroScaleState = "out";

  function playHeroScaleIn(options = {}) {
    const preloading = document.documentElement.classList.contains("is-preloading");
    const exiting = document.documentElement.classList.contains("is-preload-exit");
    if (preloading && !exiting && !options.force) return;
    if (heroScaleState === "in") {
      playHeroTitleRevealIfVisible();
      return;
    }
    heroScaleState = "in";
    const delay = options.overlap ? 0 : heroScaleFirst ? 0.28 : 0;
    heroScaleFirst = false;
    if (!heroScaleTargets.length) {
      gsap.delayedCall(delay, playHeroTitleRevealIfVisible);
      return;
    }
    gsap.to(heroScaleTargets, {
      scale: 1,
      duration: options.overlap ? 1.15 : 1.25,
      delay,
      ease: "power3.out",
      overwrite: true,
      transformOrigin: "50% 0%",
      onComplete: playHeroTitleRevealIfVisible,
    });
  }

  function playHeroScaleOut() {
    if (!heroScaleTargets.length) return;
    if (heroScaleState === "out") return;
    heroScaleState = "out";
    resetHeroTitleReveal();
    gsap.to(heroScaleTargets, {
      scale: 0.86,
      duration: 1.05,
      ease: "power3.inOut",
      overwrite: true,
      transformOrigin: "50% 0%",
    });
  }

  if (heroScaleTargets.length) {
    gsap.set(heroScaleTargets, {
      scale: 0.86,
      transformOrigin: "50% 0%",
    });
  }

  if (heroShell) {
    ScrollTrigger.create({
      trigger: heroShell,
      start: "top bottom",
      once: true,
      onEnter: playHeroScaleIn,
    });
  }

  let orbit = { connectSlider() {} };
  let orbitStarted = false;
  let pendingSlider = null;

  function startOrbit() {
    if (orbitStarted) return;
    orbitStarted = true;
    try {
      orbit = initHeroOrbit() || orbit;
      if (pendingSlider) orbit.connectSlider(pendingSlider);
    } catch (err) {
      console.error("Hero orbit failed", err);
    }
  }

  if (heroIntro && heroTitleTl) {
    ScrollTrigger.create({
      trigger: heroIntro,
      start: "top 92%",
      end: "bottom top",
      onEnterBack: () => {
        if (heroScaleState === "in") playHeroTitleReveal();
      },
      onLeave: resetHeroTitleReveal,
      onLeaveBack: resetHeroTitleReveal,
    });
  }

  return {
    playHeroScaleIn,
    playHeroScaleOut,
    startOrbit,
    connectSlider(api) {
      pendingSlider = api;
      orbit.connectSlider?.(api);
    },
  };
}
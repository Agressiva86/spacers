import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  TEXT_REVEAL,
  blurRevealStagger,
  setBlurHidden,
  setBlurVisible,
  splitLinesToChars,
} from "./text-reveal.js";

export function initFooter() {
  const siteFooter = document.querySelector("[data-site-footer]");
  const footerSpace = document.querySelector("[data-footer-space]");
  const footerHeadline = document.querySelector("[data-footer-headline]");

  function syncFooterHeight() {
    if (!siteFooter || !footerSpace) return;
    const scale = Number(gsap.getProperty(siteFooter, "scale")) || 1;
    gsap.set(siteFooter, { scale: 1 });
    const h = Math.ceil(siteFooter.offsetHeight);
    gsap.set(siteFooter, { scale });
    document.documentElement.style.setProperty("--footer-h", `${h}px`);
  }

  if (!siteFooter || !footerSpace) {
    return { syncFooterHeight };
  }

  const headlineChars = footerHeadline
    ? splitLinesToChars(footerHeadline, ["Ready to build", "your space?"])
    : [];

  syncFooterHeight();
  window.addEventListener("resize", () => {
    syncFooterHeight();
    ScrollTrigger.refresh();
  });

  const left = siteFooter.querySelector("[data-footer-left]");
  const eyebrow = siteFooter.querySelector("[data-footer-eyebrow]");
  const aside = siteFooter.querySelector("[data-footer-aside]");
  const sygnet = siteFooter.querySelector("[data-footer-sygnet]");

  gsap.set(siteFooter, {
    scale: 0.86,
    transformOrigin: "50% 100%",
  });

  gsap.to(siteFooter, {
    scale: 1,
    ease: "none",
    scrollTrigger: {
      trigger: footerSpace,
      start: "top bottom",
      end: "top 28%",
      scrub: true,
      refreshPriority: -1,
    },
  });

  const footerCopy = left?.querySelector(".footer-copy");
  const footerBlurTargets = [sygnet, eyebrow].filter(Boolean);
  const footerFadeTargets = [footerCopy, aside].filter(Boolean);

  if (headlineChars.length) setBlurHidden(headlineChars);
  if (footerBlurTargets.length) {
    gsap.set(footerBlurTargets, { autoAlpha: 0, y: 24 });
  }
  if (footerFadeTargets.length) {
    gsap.set(footerFadeTargets, { autoAlpha: 0, y: 24 });
  }

  const footerTl = gsap.timeline({ paused: true });
  if (footerBlurTargets.length) {
    footerTl.fromTo(
      footerBlurTargets,
      { autoAlpha: 0, y: 24 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: "power3.out",
      }
    );
  }

  if (headlineChars.length) {
    footerTl.fromTo(
      headlineChars,
      {
        autoAlpha: 0,
        scale: TEXT_REVEAL.scale,
        filter: `blur(${TEXT_REVEAL.blur}px)`,
      },
      {
        autoAlpha: 1,
        scale: 1,
        filter: "blur(0px)",
        duration: TEXT_REVEAL.duration,
        stagger: blurRevealStagger(),
        ease: TEXT_REVEAL.ease,
        force3D: true,
        immediateRender: false,
        onComplete: () => setBlurVisible(headlineChars),
      },
      footerBlurTargets.length ? "-=0.35" : 0
    );
  }

  if (footerFadeTargets.length) {
    footerTl.fromTo(
      footerFadeTargets,
      { autoAlpha: 0, y: 24 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: "power3.out",
      },
      "-=0.5"
    );
  }

  function playFooterIntro() {
    footerTl.pause(0);
    if (headlineChars.length) setBlurHidden(headlineChars);
    if (footerBlurTargets.length) {
      gsap.set(footerBlurTargets, { autoAlpha: 0, y: 24 });
    }
    if (footerFadeTargets.length) {
      gsap.set(footerFadeTargets, { autoAlpha: 0, y: 24 });
    }
    footerTl.restart();
  }

  function resetFooterIntro() {
    footerTl.pause(0);
    if (headlineChars.length) setBlurHidden(headlineChars);
    if (footerBlurTargets.length) {
      gsap.set(footerBlurTargets, { autoAlpha: 0, y: 24 });
    }
    if (footerFadeTargets.length) {
      gsap.set(footerFadeTargets, { autoAlpha: 0, y: 24 });
    }
  }

  resetFooterIntro();

  const footerIntroST = ScrollTrigger.create({
    trigger: footerSpace,
    start: "top 72%",
    end: "bottom top",
    refreshPriority: -1,
    onEnter: playFooterIntro,
    onEnterBack: playFooterIntro,
    onLeave: resetFooterIntro,
    onLeaveBack: resetFooterIntro,
  });

  requestAnimationFrame(() => {
    if (footerIntroST.isActive) playFooterIntro();
  });

  return { syncFooterHeight };
}
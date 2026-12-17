import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { bindScrollBlurReveal } from "./text-reveal.js";
import {
  applySvgDrawMask,
  clearSvgDrawMask,
  setSvgDrawProgress,
  setupSvgLineDraw,
} from "./what-slide-draw.js";

export function initProcess() {
  const section = document.querySelector("[data-process]");
  const pin = document.querySelector("[data-process-pin]");
  const line = document.querySelector("[data-process-line]");
  if (!section || !pin || !line) return;

  const cards = gsap.utils.toArray("[data-process-card]", section);
  const visuals = cards.map((card) => card.querySelector("[data-process-visual]"));
  const badges = cards.map((card) => card.querySelector("[data-process-badge]"));
  const copies = cards.map((card) => card.querySelector("[data-process-copy]"));
  if (!cards.length || visuals.some((el) => !el) || badges.some((el) => !el)) return;

  const processLead = document.querySelector("[data-process-lead]");
  if (processLead) {
    bindScrollBlurReveal(processLead, {
      lines: ["Three passes. Each one", "makes the next one simpler."],
    });
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const draws = visuals.map((visual, i) => {
    const svg = visual.querySelector("svg");
    return setupSvgLineDraw(svg, `process-mask-${i}`);
  });

  if (reduced) {
    draws.forEach((draw) => clearSvgDrawMask(draw));
    return;
  }

  draws.forEach((draw) => {
    if (!draw) return;
    applySvgDrawMask(draw);
    setSvgDrawProgress(draw.drawable, 0);
  });

  const mm = gsap.matchMedia();

  mm.add("(min-width: 900px)", () => {
    const n = cards.length;
    gsap.set(visuals, { y: 0, autoAlpha: 1 });
    gsap.set(badges, { scale: 0, transformOrigin: "50% 50%" });
    gsap.set(copies, { y: 50, autoAlpha: 0 });
    gsap.set(line, { scaleX: 0, scaleY: 0, transformOrigin: "left center" });
    draws.forEach((draw) => {
      if (!draw) return;
      applySvgDrawMask(draw);
      setSvgDrawProgress(draw.drawable, 0);
    });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: pin,
        start: "top top",
        end: "+=300%",
        pin: true,
        scrub: 0.45,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    cards.forEach((_, i) => {
      const draw = draws[i];
      const state = { p: 0 };
      tl.to(
        state,
        {
          p: 1,
          duration: 1,
          onUpdate: () => {
            if (draw) setSvgDrawProgress(draw.drawable, state.p);
          },
        },
        i
      );
      tl.to(badges[i], { scale: 1, duration: 1 }, i);
      tl.to(copies[i], { y: 0, autoAlpha: 1, duration: 1 }, i);
    });
    tl.to(line, { scaleX: 1, duration: n }, 0);
    tl.to(line, { scaleY: 1, duration: 1 }, 0);

    return () => {
      if (tl.scrollTrigger) tl.scrollTrigger.kill();
      tl.kill();
      gsap.set([...visuals, ...badges, ...copies, line], {
        clearProps: "all",
      });
      draws.forEach((draw) => {
        if (!draw) return;
        applySvgDrawMask(draw);
        setSvgDrawProgress(draw.drawable, 0);
      });
    };
  });

  mm.add("(max-width: 899px)", () => {
    const tweens = cards.map((card, i) => {
      const draw = draws[i];
      if (!draw) return null;
      const state = { p: 0 };
      applySvgDrawMask(draw);
      setSvgDrawProgress(draw.drawable, 0);
      return gsap.to(state, {
        p: 1,
        ease: "none",
        scrollTrigger: {
          trigger: card,
          start: "top 82%",
          end: "top 42%",
          scrub: 0.45,
        },
        onUpdate: () => setSvgDrawProgress(draw.drawable, state.p),
      });
    });

    return () => {
      tweens.forEach((tw) => {
        if (!tw) return;
        tw.scrollTrigger?.kill();
        tw.kill();
      });
      draws.forEach((draw) => {
        if (!draw) return;
        applySvgDrawMask(draw);
        setSvgDrawProgress(draw.drawable, 0);
      });
    };
  });
}
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  blurRevealTimeline,
  setBlurHidden,
  setBlurVisible,
  splitPlainToChars,
} from "./text-reveal.js";

export function initServices() {
  const list = document.querySelector("[data-services-list]");
  const items = gsap.utils.toArray("[data-service-item]");
  if (!list || items.length < 2) return;

  const titleReveals = items.map((item) => {
    const titleEl = item.querySelector("[data-service-title]");
    if (!titleEl) return null;
    const chars = splitPlainToChars(titleEl);
    if (!chars.length) return null;
    const revealTl = blurRevealTimeline(chars);
    setBlurHidden(chars);
    return {
      show() {
        setBlurHidden(chars);
        revealTl.restart();
      },
      hide() {
        revealTl.pause(0);
        setBlurHidden(chars);
      },
      finish() {
        revealTl.pause();
        setBlurVisible(chars);
      },
    };
  });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    titleReveals.forEach((reveal) => reveal?.finish());
    return;
  }

  const mm = gsap.matchMedia();
  mm.add("(min-width: 768px)", () => {
    gsap.set(items, {
      yPercent: (i) => (i === 0 ? 0 : 100),
      force3D: true,
    });

    let activeTitle = -1;
    function setTitle(index) {
      if (index === activeTitle) return;
      activeTitle = index;
      titleReveals[index]?.show();
    }

    const approachST = ScrollTrigger.create({
      trigger: list,
      start: "top 82%",
      end: "top top",
      onEnter: () => setTitle(0),
      onEnterBack: () => setTitle(0),
      onLeaveBack: () => {
        activeTitle = -1;
        titleReveals[0]?.hide();
      },
    });

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        id: "services-stack",
        trigger: list,
        start: "top top",
        end: () => `+=${Math.round(window.innerHeight * (items.length - 1))}`,
        pin: true,
        scrub: 0.45,
        anticipatePin: 1,
        refreshPriority: 1,
        invalidateOnRefresh: true,
        onEnter: () => setTitle(0),
        onEnterBack: () => setTitle(items.length - 1),
        onLeave: () => titleReveals.forEach((reveal) => reveal?.finish()),
        onLeaveBack: () => {
          activeTitle = -1;
          titleReveals.forEach((reveal) => reveal?.hide());
        },
        onUpdate: (self) => {
          const n = items.length;
          const index = Math.min(n - 1, Math.floor(self.progress * (n - 1) + 0.28));
          setTitle(index);
        },
      },
    });

    items.forEach((item, i) => {
      if (i === 0) return;
      tl.to(item, { yPercent: 0, duration: 1 }, i - 1);
    });

    requestAnimationFrame(() => {
      const pinST = tl.scrollTrigger;
      const rect = list.getBoundingClientRect();
      if (
        pinST?.isActive ||
        approachST.isActive ||
        (rect.top < window.innerHeight * 0.82 && rect.bottom > 0)
      ) {
        setTitle(0);
      }
    });

    return () => {
      approachST.kill();
      if (tl.scrollTrigger) tl.scrollTrigger.kill();
      tl.kill();
      gsap.set(items, { clearProps: "transform" });
    };
  });

  mm.add("(max-width: 767px)", () => {
    const triggers = items.map((item, i) => {
      const reveal = titleReveals[i];
      if (!reveal) return null;
      return ScrollTrigger.create({
        trigger: item,
        start: "top 82%",
        end: "bottom top",
        onEnter: () => reveal.show(),
        onEnterBack: () => reveal.show(),
        onLeave: () => reveal.finish(),
        onLeaveBack: () => reveal.hide(),
      });
    });
    return () => triggers.forEach((st) => st?.kill());
  });
}
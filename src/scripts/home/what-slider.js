import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TEXT_REVEAL, splitWrapToChars } from "./text-reveal.js";

export function initWhatSlider({ playHeroScaleIn, playHeroScaleOut }) {
  const slides = gsap.utils.toArray(".what-slide");
  const counter = document.getElementById("what-counter");
  const progressFill = document.getElementById("what-progress-fill");
  const total = slides.length;

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  const slideCharSets = slides.map((slide) =>
    splitWrapToChars(slide, "char slide-char blur-text-unit")
  );
  let lastSliderActive = -1;
  const sliderLetterEase = gsap.parseEase(TEXT_REVEAL.ease);
  const sliderLetterSpread = Math.max(8, TEXT_REVEAL.duration / TEXT_REVEAL.stagger);

  function paintLetters(chars, reveal) {
    const n = chars.length;
    if (!n) return;

    if (reveal <= 0) {
      gsap.set(chars, {
        autoAlpha: 0,
        scale: TEXT_REVEAL.scale,
        filter: `blur(${TEXT_REVEAL.blur}px)`,
        force3D: true,
      });
      return;
    }

    if (reveal >= 1) {
      gsap.set(chars, {
        autoAlpha: 1,
        scale: 1,
        filter: "blur(0px)",
        force3D: true,
      });
      return;
    }

    const span = n + sliderLetterSpread;
    chars.forEach((ch, i) => {
      const raw = gsap.utils.clamp(0, 1, (reveal * span - i) / sliderLetterSpread);
      const t = sliderLetterEase(raw);
      gsap.set(ch, {
        autoAlpha: t,
        scale: TEXT_REVEAL.scale + (1 - TEXT_REVEAL.scale) * t,
        filter: t >= 0.995 ? "blur(0px)" : `blur(${TEXT_REVEAL.blur * (1 - t)}px)`,
        force3D: true,
      });
    });
  }

  function hideAllSlides() {
    slides.forEach((slide, i) => {
      slide.classList.remove("is-visible");
      paintLetters(slideCharSets[i], 0);
    });
    lastSliderActive = -1;
    setActive(0);
    if (progressFill) {
      gsap.set(progressFill, { scaleX: 0, transformOrigin: "left center" });
    }
  }

  function setActive(activeIndex) {
    if (counter) counter.textContent = `${pad(activeIndex + 1)} / ${pad(total)}`;
  }

  slideCharSets.forEach((chars) => paintLetters(chars, 0));
  setActive(0);
  if (progressFill) gsap.set(progressFill, { scaleX: 0, transformOrigin: "left center" });

  const whatTrack = document.querySelector(".what-track");
  const whatSticky = document.querySelector(".what-sticky");
  const SLIDER_PIN_VH = 2.6;
  const SLIDER_APPROACH_VH = 1;

  let sliderLetterST = null;

  function sliderOverallProgress() {
    if (!sliderLetterST) return 0;
    const p = sliderLetterST.progress;
    if (p <= 0 && !sliderLetterST.isActive) return 0;
    if (p <= 0) return 0;

    const approachRatio = SLIDER_APPROACH_VH / (SLIDER_APPROACH_VH + SLIDER_PIN_VH);
    const lead = 0.22 / total;

    if (p <= approachRatio) {
      return (p / approachRatio) * lead;
    }

    const pinP = (p - approachRatio) / (1 - approachRatio);
    return lead + pinP * (1 - lead);
  }

  function updateSlider() {
    const overall = sliderOverallProgress();

    if (progressFill) {
      gsap.set(progressFill, {
        scaleX: overall,
        transformOrigin: "left center",
      });
    }

    if (overall <= 0) {
      hideAllSlides();
      return;
    }

    const slideP = overall * total;
    let active;
    let local;

    if (overall >= 0.999) {
      active = total - 1;
      local = 1;
    } else {
      active = Math.min(total - 1, Math.floor(slideP));
      local = slideP - active;
      if (local < 0.001 && active > 0) {
        active -= 1;
        local = 1;
      }
    }

    slides.forEach((slide, i) => {
      slide.classList.toggle("is-visible", i === active);
      paintLetters(slideCharSets[i], i === active ? local : 0);
    });

    if (active !== lastSliderActive) {
      lastSliderActive = active;
      setActive(active);
    }
  }

  if (whatTrack) {
    sliderLetterST = ScrollTrigger.create({
      trigger: whatTrack,
      start: "top bottom",
      end: () =>
        `+=${Math.round(window.innerHeight * (SLIDER_PIN_VH + SLIDER_APPROACH_VH))}`,
      invalidateOnRefresh: true,
      onUpdate: updateSlider,
      onEnter: updateSlider,
      onEnterBack: updateSlider,
      onLeaveBack: hideAllSlides,
    });

    ScrollTrigger.create({
      trigger: whatTrack,
      start: "top top",
      end: () => `+=${Math.round(window.innerHeight * SLIDER_PIN_VH)}`,
      pin: whatSticky,
      scrub: 0.35,
      anticipatePin: 0,
      refreshPriority: 1,
      invalidateOnRefresh: true,
      onLeave: () => playHeroScaleOut(),
      onEnterBack: () => playHeroScaleIn(),
    });

    const heroOverlay = document.querySelector(".hero-overlay");
    if (heroOverlay) {
      gsap.set(heroOverlay, { autoAlpha: 0 });
      gsap.to(heroOverlay, {
        autoAlpha: 1,
        ease: "none",
        scrollTrigger: {
          trigger: whatTrack,
          start: "top bottom",
          end: "top top",
          scrub: 0.6,
        },
      });
    }
  }

  return { updateSlider };
}
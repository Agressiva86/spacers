import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TEXT_REVEAL, splitWrapToChars } from "./text-reveal.js";
import { prepareWhatSlideDraw } from "./what-slide-draw.js";

export function initWhatSlider({ playHeroScaleIn, playHeroScaleOut }) {
  const slides = gsap.utils.toArray(".what-slide");
  const counter = document.getElementById("what-counter");
  const progressFill = document.getElementById("what-progress-fill");
  const total = slides.length;

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  const slideCharSets = slides.map((slide) =>
    splitWrapToChars(
      slide.querySelector(".what-slide-heading"),
      "char slide-char blur-text-unit"
    )
  );
  const slideDraws = prepareWhatSlideDraw(slides);
  const slideEnterEase = gsap.parseEase("power3.out");
  const slideParts = slides.map((slide) => ({
    icon: slide.querySelector(".what-slide-visual"),
    copy: slide.querySelector(".what-slide-text-block"),
  }));
  const motionReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SLIDE_ICON_X = 56;
  const SLIDE_COPY_X = 48;

  slideParts.forEach(({ icon, copy }) => {
    if (motionReduce) {
      gsap.set([icon, copy], { x: 0, autoAlpha: 1, force3D: true });
      return;
    }
    gsap.set(icon, { x: -SLIDE_ICON_X, autoAlpha: 0, force3D: true });
    gsap.set(copy, { x: -SLIDE_COPY_X, autoAlpha: 0, force3D: true });
  });

  let lastSliderActive = -1;
  const sliderLetterEase = gsap.parseEase(TEXT_REVEAL.ease);
  const sliderLetterSpread = Math.max(8, TEXT_REVEAL.duration / TEXT_REVEAL.stagger);

  function paintSlideEnter(parts, local, drawCtl) {
    if (motionReduce) {
      gsap.set([parts.icon, parts.copy], { x: 0, autoAlpha: 1 });
      drawCtl?.applyProgress?.(1);
      return 1;
    }

    const iconPhase = gsap.utils.clamp(0, 1, local / 0.42);
    const copyPhase = gsap.utils.clamp(0, 1, (local - 0.2) / 0.42);
    const iconT = slideEnterEase(iconPhase);
    const copyT = slideEnterEase(copyPhase);

    gsap.set(parts.icon, {
      x: -SLIDE_ICON_X * (1 - iconT),
      autoAlpha: iconT,
      force3D: true,
    });
    gsap.set(parts.copy, {
      x: -SLIDE_COPY_X * (1 - copyT),
      autoAlpha: copyT,
      force3D: true,
    });
    drawCtl?.applyProgress?.(iconPhase);

    return gsap.utils.clamp(0, 1, (local - 0.34) / 0.66);
  }

  function resetSlideEnter(parts) {
    if (motionReduce) return;
    gsap.set(parts.icon, { x: -SLIDE_ICON_X, autoAlpha: 0, force3D: true });
    gsap.set(parts.copy, { x: -SLIDE_COPY_X, autoAlpha: 0, force3D: true });
  }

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
      resetSlideEnter(slideParts[i]);
      slideDraws[i]?.showStatic();
    });
    lastSliderActive = -1;
    setActive(0);
    if (progressFill) {
      gsap.set(progressFill, { scaleX: 0, transformOrigin: "left center" });
    }
  }

  function setActive(activeIndex) {
    if (!counter) return;
    const slide = slides[activeIndex];
    const label = slide?.dataset.slideLabel;
    counter.textContent =
      label || `${pad(activeIndex + 1)} / ${pad(total)}`;
  }

  slideCharSets.forEach((chars) => paintLetters(chars, 0));
  setActive(0);
  if (progressFill) gsap.set(progressFill, { scaleX: 0, transformOrigin: "left center" });

  const whatTrack = document.querySelector(".what-track");
  const whatSticky = document.querySelector(".what-sticky");
  const whatSlidesEl = document.querySelector(".hero-reveal .what-slides");
  const DESKTOP_SLIDER_MQ = "(min-width: 1024px)";
  const SLIDER_PIN_VH = 2.6;
  const SLIDER_APPROACH_VH = 1;

  function syncWhatSlidesHeight() {
    if (!whatSlidesEl) return;
    if (!window.matchMedia(DESKTOP_SLIDER_MQ).matches) {
      whatSlidesEl.style.removeProperty("min-height");
      document.documentElement.style.removeProperty("--what-slides-h");
      return;
    }

    const width = whatSlidesEl.getBoundingClientRect().width;
    if (width < 1) return;

    const sandbox = document.createElement("div");
    sandbox.className = "what-slides-measure";
    sandbox.setAttribute("aria-hidden", "true");
    sandbox.style.cssText = `position:absolute;width:${width}px;left:0;top:0;visibility:hidden;pointer-events:none;z-index:-1;`;

    whatSlidesEl.appendChild(sandbox);

    let maxH = 0;
    slides.forEach((slide) => {
      const probe = slide.cloneNode(true);
      probe.classList.add("is-visible", "what-slide--measure");
      probe.style.position = "relative";
      probe.style.opacity = "1";
      probe.style.visibility = "visible";
      sandbox.appendChild(probe);
      maxH = Math.max(maxH, probe.getBoundingClientRect().height);
    });

    sandbox.remove();

    const height = Math.ceil(maxH);
    document.documentElement.style.setProperty("--what-slides-h", `${height}px`);
    whatSlidesEl.style.minHeight = `${height}px`;
  }

  function scheduleSlidesHeightSync() {
    requestAnimationFrame(syncWhatSlidesHeight);
  }

  scheduleSlidesHeightSync();
  window.addEventListener("resize", scheduleSlidesHeightSync);
  document.fonts?.ready?.then(scheduleSlidesHeightSync);
  ScrollTrigger.addEventListener("refresh", scheduleSlidesHeightSync);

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

  function applySliderProgress(overall) {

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
      const isActive = i === active;
      slide.classList.toggle("is-visible", isActive);
      if (!isActive) {
        paintLetters(slideCharSets[i], 0);
        resetSlideEnter(slideParts[i]);
        slideDraws[i]?.showStatic();
        return;
      }
      const letterLocal = paintSlideEnter(
        slideParts[i],
        local,
        slideDraws[i]
      );
      paintLetters(slideCharSets[i], letterLocal);
    });

    if (active !== lastSliderActive) {
      lastSliderActive = active;
      setActive(active);
    }
  }

  function updateSlider() {
    applySliderProgress(sliderOverallProgress());
  }

  const heroScene = document.querySelector("[data-hero-scene]");

  if (heroScene) {
    return {
      updateSlider,
      applySliderProgress,
      syncSlidesHeight: syncWhatSlidesHeight,
      onLeave: () => playHeroScaleOut(),
      onEnterBack: () => playHeroScaleIn(),
    };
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

  return { updateSlider, applySliderProgress, syncSlidesHeight: syncWhatSlidesHeight };
}
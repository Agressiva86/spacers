import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { publicAsset } from "../../utils/public-asset";

const PHRASES = [
  "UI DESIGN",
  "ASTRO",
  "CREATIVE DEVELOPMENT",
  "FIGMA",
  "USER EXPERIENCE",
  "WEB PERFORMANCE",
  "AI-ASSISTED CODING",
  "DESIGN SYSTEMS",
  "MODERN WEB",
  "INTERACTION DESIGN",
  "LIGHTNING FAST",
  "VISUAL DESIGN",
  "CLEAN CODE",
  "RESPONSIVE DESIGN",
  "DIGITAL EXPERIENCES",
  "PROTOTYPING",
  "SEO OPTIMIZATION",
  "FRONTEND DEVELOPMENT",
  "PRODUCT DESIGN",
  "STATIC SITES",
  "VIBE CODING",
  "CUSTOM WEBSITES",
  "DESIGN TOKENS",
  "WEB DESIGN",
  "CORE WEB VITALS",
  "CREATIVE DIRECTION",
  "AUTO LAYOUT",
  "AI DEVELOPMENT",
  "ACCESSIBILITY",
  "LANDING PAGES",
  "WIREFRAMING",
  "SPEED OPTIMIZATION",
  "COMPONENT LIBRARIES",
  "UX DESIGN",
  "PROMPT ENGINEERING",
  "HUMAN-CENTERED DESIGN",
  "DESIGN THINKING",
  "AI-POWERED WORKFLOW",
  "USER INTERFACE",
  "WEB DEVELOPMENT",
];

const ORBIT_FONT_FAMILY = '"Geist Mono", ui-monospace, monospace';
const RING_COUNT = 28;
const DESKTOP_MIN_WIDTH = 768;
const DESKTOP_FONT_SCALE = 0.84;
const EXPAND_VH = 1.65;
const SLIDER_VH = 2.6;
const STAR_PATH =
  "M2.85,20.16c-.16,0-.32-.05-.46-.16-.29-.22-.37-.63-.2-.95l4.63-8.56L.2,3.36c-.25-.27-.27-.68-.04-.97.22-.29.62-.37.95-.2l8.56,4.63L16.8.2c.27-.25.68-.27.97-.04.29.22.37.62.2.95l-4.63,8.56,6.62,7.13c.25.27.27.68.04.97-.22.29-.62.37-.95.2l-8.56-4.63-7.13,6.62C3.22,20.09,3.04,20.16,2.85,20.16ZM4.4,5.68l3.89,4.19c.22.23.26.58.11.86l-2.72,5.03,4.19-3.89c.23-.22.58-.26.86-.11l5.03,2.72-3.89-4.19c-.22-.23-.26-.58-.11-.87l2.72-5.02-4.19,3.89c-.23.22-.58.26-.86.11L4.4,5.68Z";

function remap(value, a, b) {
  if (b === a) return 0;
  return gsap.utils.clamp(0, 1, (value - a) / (b - a));
}

const ORBIT_BLINK_TICK = 0.12;

function hash01(...parts) {
  let n = 2166136261;
  for (const part of parts) {
    n ^= Math.imul(Math.floor(part * 1000), 16777619);
    n = Math.imul(n, 16777619);
  }
  return ((n >>> 0) % 10000) / 10000;
}

function setPhraseTarget(steps, alpha) {
  for (const step of steps) step.blinkTarget = alpha;
}

function tickOrbitBlink(state, time) {
  const groups = state.blinkGroups;
  if (!state.blinkEnabled || !groups.length) return;
  if (time - state.blinkClock < ORBIT_BLINK_TICK) return;
  state.blinkClock = time;

  const hidden = new Set();
  const picks = 1 + (Math.random() < 0.4 ? 1 : 0);
  for (let i = 0; i < picks; i++) {
    hidden.add((Math.random() * groups.length) | 0);
  }

  for (let i = 0; i < groups.length; i++) {
    const steps = groups[i];
    if (!steps?.length) continue;
    setPhraseTarget(steps, hidden.has(i) ? (Math.random() < 0.2 ? 0.045 : 0) : 1);
  }
}

function lerpBlink(state, dt) {
  const k = 1 - Math.exp(-dt * 16);
  const pool = state.blinkPool;
  for (let i = 0; i < pool.length; i++) {
    const step = pool[i];
    step.blinkAlpha += (step.blinkTarget - step.blinkAlpha) * k;
  }
}

function starAfterPhrase(ringIndex, phraseIndex) {
  if (phraseIndex <= 0) return false;
  const n = ringIndex * 37 + phraseIndex * 91 + (phraseIndex % 3) * 17;
  const mod = n % 11;
  if (mod === 0 || mod === 4 || mod === 7) return true;
  if (phraseIndex % 5 === 2 && (n % 5) > 1) return true;
  return false;
}

function layoutRingItems(ringIndex, radius, fontSize, measureChar) {
  const circ = Math.PI * 2 * Math.max(radius, 1);
  const phrasePad = fontSize * 0.35;
  const items = [];
  let used = 0;
  let phraseIndex = 0;
  let pi = (ringIndex * 7 + 3) % PHRASES.length;

  for (let n = 0; n < PHRASES.length; n++) {
    const text = PHRASES[pi];
    let textW = phrasePad * 2;
    for (const ch of text) textW += measureChar(ch, fontSize);
    const skipSlots = 1 + Math.floor(hash01(ringIndex, phraseIndex, 9) * 3);
    const gap = fontSize * (0.85 + skipSlots * 0.7);
    const withStar = starAfterPhrase(ringIndex, phraseIndex + 1);
    const starW = withStar ? fontSize * 0.95 + gap * 0.65 : 0;
    if (textW + gap > circ) break;
    if (used + textW + gap > circ) break;

    items.push({ type: "phrase", text, w: textW });
    items.push({ type: "gap", w: gap });
    used += textW + gap;

    if (withStar && used + starW <= circ) {
      items.push({ type: "star", w: fontSize * 0.95 });
      items.push({ type: "gap", w: gap * 0.65 });
      used += starW;
    }

    phraseIndex++;
    pi = (pi + 1) % PHRASES.length;
  }

  return items;
}

function loadStarImage() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20.16 20.16"><path fill="rgba(214,211,206,0.88)" d="${STAR_PATH}"/></svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      fetch(publicAsset("assets/star.svg"))
        .then((r) => r.text())
        .then((raw) => {
          const tinted = raw
            .replace(/#292960/gi, "rgba(214,211,206,0.88)")
            .replace(/\.cls-1\s*\{[^}]*\}/, "");
          const fallback = new Image();
          fallback.onload = () => resolve(fallback);
          fallback.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(tinted)}`;
        })
        .catch(() => resolve(null));
    };
    img.src = url;
  });
}

function createSpiral(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
  if (!ctx) return null;

  const state = {
    dpr: 1,
    width: 0,
    height: 0,
    time: 0,
    lastNow: 0,
    zoom: 1,
    twist: 0,
    cx: 0,
    cy: 0,
    visible: true,
    inView: true,
    pageVisible: true,
    fontReady: false,
    starImg: null,
    raf: 0,
    ringCaches: [],
    blinkPool: [],
    blinkGroups: [],
    blinkClock: 0,
    blinkEnabled: true,
  };

  const speeds = Array.from({ length: RING_COUNT }, (_, i) => {
    const t = i / Math.max(RING_COUNT - 1, 1);
    const mag = 0.01 + (1 - t) * 0.028;
    return (i % 2 === 0 ? 1 : -1) * mag;
  });

  loadStarImage().then((img) => {
    state.starImg = img;
    rebuildCaches();
    paint();
    syncLoop();
  });

  function shouldAnimate() {
    return state.visible && state.inView && state.pageVisible;
  }

  function syncLoop() {
    if (shouldAnimate()) {
      if (!state.raf) state.raf = requestAnimationFrame(loop);
      return;
    }
    if (state.raf) {
      cancelAnimationFrame(state.raf);
      state.raf = 0;
    }
  }

  function measureChar(ch, fontSize) {
    const w = ctx.measureText(ch).width;
    if (ch === " ") return Math.max(w, fontSize * 0.55);
    return w;
  }

  function rebuildCaches() {
    const { width, height } = state;
    if (width < 1 || height < 1) {
      state.ringCaches = [];
      state.blinkGroups = [];
      return;
    }

    state.blinkGroups = [];

    ctx.font = `400 10px ${ORBIT_FONT_FAMILY}`;
    const span = Math.hypot(width, height) * 0.54;
    const innerR = span * 0.055;
    const outerR = span;
    const ringGap = (outerR - innerR) / Math.max(RING_COUNT - 1, 1);
    const fontScale = width >= DESKTOP_MIN_WIDTH ? DESKTOP_FONT_SCALE : 1;
    const caches = [];

    for (let i = 0; i < RING_COUNT; i++) {
      const t = i / Math.max(RING_COUNT - 1, 1);
      const radius = innerR + (outerR - innerR) * t;
      const fontSize =
        Math.round(
          Math.max(5.5, ringGap * 0.66) * fontScale * (0.8 + 0.4 * t) * 10
        ) / 10;
      if (radius < fontSize * 3.4) {
        caches.push(null);
        continue;
      }

      ctx.font = `400 ${fontSize}px ${ORBIT_FONT_FAMILY}`;
      const phrasePad = fontSize * 0.35;
      const items = layoutRingItems(i, radius, fontSize, measureChar);
      const steps = [];
      let angle = hash01(i, 8) * Math.PI * 2;
      let charN = 0;

      for (const item of items) {
        const arc = item.w / radius;

        if (item.type === "gap") {
          angle += arc;
          continue;
        }

        if (item.type === "phrase") {
          const phraseSteps = [];
          angle += phrasePad / radius;
          for (const ch of item.text) {
            const charArc = measureChar(ch, fontSize) / radius;
            angle += charArc * 0.5;
            if (ch !== " ") {
              const step = {
                kind: "char",
                ch,
                angle,
                blinkAlpha: 1,
                blinkTarget: 1,
              };
              steps.push(step);
              phraseSteps.push(step);
              charN++;
            }
            angle += charArc * 0.5;
          }
          if (phraseSteps.length) state.blinkGroups.push(phraseSteps);
          angle += phrasePad / radius;
          continue;
        }

        if (item.type === "star") {
          angle += arc * 0.5;
          steps.push({
            kind: "star",
            angle,
            size: fontSize * 0.82,
          });
          angle += arc * 0.5;
        }
      }

      caches.push({
        ringIndex: i,
        radius,
        fontSize,
        font: `400 ${fontSize}px ${ORBIT_FONT_FAMILY}`,
        fade: 0.82 + 0.16 * t,
        speed: speeds[i],
        steps,
      });
    }

    state.ringCaches = caches;
    state.blinkPool = caches.flatMap(
      (ring) => ring?.steps?.filter((step) => step.kind === "char") ?? []
    );
  }

  function resize(cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(cssW));
    const height = Math.max(1, Math.round(cssH));
    if (width === state.width && height === state.height && dpr === state.dpr) {
      return;
    }
    state.dpr = dpr;
    state.width = width;
    state.height = height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    rebuildCaches();
  }

  function isOnCanvas(wx, wy) {
    const { zoom, twist, cx, cy, width, height } = state;
    const c = Math.cos(twist);
    const s = Math.sin(twist);
    const x = cx + zoom * (c * wx - s * wy);
    const y = cy + zoom * (s * wx + c * wy);
    const pad = 72;
    return x > -pad && x < width + pad && y > -pad && y < height + pad;
  }

  function drawCachedRing(ring, spin, color) {
    const { radius, fade, steps, font } = ring;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;

    const blinkOn = state.blinkEnabled;
    const starImg = state.starImg;

    for (const step of steps) {
      const angle = step.angle + spin;
      const wx = Math.sin(angle) * radius;
      const wy = -Math.cos(angle) * radius;
      if (!isOnCanvas(wx, wy)) continue;

      if (step.kind === "char") {
        const blinkA = blinkOn ? step.blinkAlpha : 1;
        if (blinkA < 0.02) continue;
        ctx.globalAlpha = fade * blinkA;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(angle);
        ctx.fillText(step.ch, 0, 0);
        ctx.restore();
        continue;
      }

      if (step.kind === "star" && starImg) {
        ctx.globalAlpha = fade;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(angle);
        ctx.drawImage(starImg, -step.size / 2, -step.size / 2, step.size, step.size);
        ctx.restore();
      }
    }
  }

  function paint() {
    const { width, height, dpr, zoom, twist, cx, cy, time } = state;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#060e1b";
    ctx.fillRect(0, 0, width, height);

    const color = "rgba(246,245,244,0.94)";

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(twist);
    ctx.scale(zoom, zoom);

    for (let i = state.ringCaches.length - 1; i >= 0; i--) {
      const ring = state.ringCaches[i];
      if (!ring) continue;
      const spin = time * ring.speed;
      drawCachedRing(ring, spin, color);
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    state.raf = 0;
    if (!shouldAnimate()) {
      state.lastNow = 0;
      return;
    }
    if (!state.lastNow) state.lastNow = now;
    const dt = Math.min(0.05, (now - state.lastNow) * 0.001);
    state.lastNow = now;
    state.time += dt;
    tickOrbitBlink(state, state.time);
    lerpBlink(state, dt);
    paint();
    state.raf = requestAnimationFrame(loop);
  }

  function start() {
    syncLoop();
  }

  function stop() {
    if (state.raf) {
      cancelAnimationFrame(state.raf);
      state.raf = 0;
    }
  }

  const refreshFont = () => {
    state.fontReady = true;
    rebuildCaches();
    paint();
    syncLoop();
  };
  document.fonts.ready.then(refreshFont);
  document.fonts.load(`400 16px ${ORBIT_FONT_FAMILY}`).then(refreshFont);

  return {
    state,
    resize,
    rebuildCaches,
    paint,
    start,
    stop,
    syncLoop,
    setVisible(v) {
      state.visible = v;
      if (!v) paint();
      syncLoop();
    },
    setInView(v) {
      state.inView = v;
      syncLoop();
    },
    setPageVisible(v) {
      state.pageVisible = v;
      syncLoop();
    },
  };
}

export function initHeroOrbit() {
  const scene = document.querySelector("[data-hero-scene]");
  const sticky = document.querySelector("[data-hero-sticky]");
  const stage = document.querySelector("[data-hero-stage]");
  const copy = document.querySelector("[data-hero-copy]");
  const art = document.querySelector("[data-hero-art]");
  const inner = document.querySelector("[data-hero-art-inner]");
  const canvas = document.querySelector("[data-hero-spiral]");
  const reveal = document.querySelector("[data-hero-reveal]");

  if (!scene || !sticky || !canvas || !art || !inner) {
    return { connectSlider() {} };
  }

  const spiral = createSpiral(canvas);
  if (!spiral) return { connectSlider() {} };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  spiral.state.blinkEnabled = !reduceMotion;
  const expandVh = reduceMotion ? 0.2 : EXPAND_VH;
  let sliderApi = null;

  let layout = null;

  scene.style.setProperty("--hero-expand-vh", String(expandVh));
  scene.style.setProperty("--hero-slider-vh", String(SLIDER_VH));

  function readLayout() {
    const stickyR = sticky.getBoundingClientRect();
    const innerR = inner.getBoundingClientRect();
    const artR = art.getBoundingClientRect();

    layout = {
      stickyW: stickyR.width,
      stickyH: stickyR.height,
      artCenterInnerX: (artR.left + artR.right) / 2 - innerR.left,
      artCenterInnerY: (artR.top + artR.bottom) / 2 - innerR.top,
      endInnerX: stickyR.width / 2 - (innerR.left - stickyR.left),
      endInnerY: stickyR.height / 2 - (innerR.top - stickyR.top),
      coverStartX: (artR.left + artR.right) / 2 - stickyR.left,
      coverStartY: (artR.top + artR.bottom) / 2 - stickyR.top,
      coverEndX: stickyR.width / 2,
      coverEndY: stickyR.height / 2,
    };
  }

  function sizeCanvas() {
    readLayout();
    const rect = inner.getBoundingClientRect();
    spiral.resize(rect.width, rect.height);
  }

  function setCoverOrigin(takeover) {
    if (!layout) return;
    const x =
      ((layout.coverStartX + (layout.coverEndX - layout.coverStartX) * takeover) /
        Math.max(layout.stickyW, 1)) *
      100;
    const y =
      ((layout.coverStartY + (layout.coverEndY - layout.coverStartY) * takeover) /
        Math.max(layout.stickyH, 1)) *
      100;
    sticky.style.setProperty("--cover-x", `${x}%`);
    sticky.style.setProperty("--cover-y", `${y}%`);
  }

  function applyCamera(takeover, zoomP) {
    if (!layout) return;
    const zoom = gsap.utils.interpolate(1, 4.6, gsap.parseEase("power2.in")(zoomP));

    spiral.state.cx =
      layout.artCenterInnerX +
      (layout.endInnerX - layout.artCenterInnerX) * takeover;
    spiral.state.cy =
      layout.artCenterInnerY +
      (layout.endInnerY - layout.artCenterInnerY) * takeover;
    spiral.state.zoom = reduceMotion ? 1 : zoom;
    spiral.state.twist = reduceMotion ? 0 : -1.05 * zoomP;
  }

  function applyExpand(p) {
    const takeover = Math.pow(remap(p, 0.02, 0.24), 1.05);
    const zoomP = Math.pow(remap(p, 0.06, 0.78), 1.2);
    const cover = Math.pow(remap(p, 0.72, 0.96), 1.05);

    stage?.style.setProperty("--takeover", String(takeover));
    if (copy) copy.style.opacity = String(gsap.utils.clamp(0, 1, 1 - takeover * 1.5));
    if (copy) {
      copy.style.transform = `translateX(${-96 * takeover}px)`;
    }

    setCoverOrigin(takeover);
    applyCamera(takeover, zoomP);

    if (reveal) {
      reveal.style.setProperty("--cover", `${cover * 160}%`);
      reveal.classList.toggle("is-active", cover > 0.02);
    }

    spiral.setVisible(cover < 0.98);
    if (cover >= 0.98) spiral.paint();
  }

  sizeCanvas();
  applyExpand(0);
  spiral.start();

  const viewObserver = new IntersectionObserver(
    ([entry]) => {
      spiral.setInView(entry.isIntersecting);
    },
    { root: null, threshold: 0, rootMargin: "80px 0px" }
  );
  viewObserver.observe(canvas);

  const ro = new ResizeObserver(() => {
    sizeCanvas();
    applyExpand(scrollP);
  });
  ro.observe(inner);
  ro.observe(sticky);

  let scrollP = 0;

  if (reduceMotion) {
    applyExpand(1);
    scene.style.setProperty("--hero-expand-vh", "0");
    return {
      connectSlider(api) {
        sliderApi = api;
        sliderApi?.applySliderProgress?.(0);
      },
    };
  }

  ScrollTrigger.create({
    trigger: scene,
    start: "top top",
    end: "bottom bottom",
    scrub: 0.45,
    invalidateOnRefresh: true,
    onRefresh: () => {
      sizeCanvas();
      applyExpand(scrollP);
    },
    onUpdate: (self) => {
      scrollP = self.progress;
      const expandRatio = expandVh / (expandVh + SLIDER_VH);
      const expandP = Math.min(1, scrollP / expandRatio);
      applyExpand(expandP);

      const sliderStart = expandRatio * 0.78;
      const sliderP =
        scrollP <= sliderStart ? 0 : (scrollP - sliderStart) / (1 - sliderStart);
      sliderApi?.applySliderProgress?.(gsap.utils.clamp(0, 1, sliderP));
    },
    onLeave: () => sliderApi?.onLeave?.(),
    onEnterBack: () => sliderApi?.onEnterBack?.(),
  });

  document.addEventListener("visibilitychange", () => {
    spiral.setPageVisible(document.visibilityState === "visible");
  });

  return {
    connectSlider(api) {
      sliderApi = api;
    },
  };
}
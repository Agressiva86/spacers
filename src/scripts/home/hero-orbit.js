import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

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
const RING_COUNT_DESKTOP = 30;
const RING_COUNT_MOBILE = 20;
const DESKTOP_MIN_WIDTH = 768;
const DESKTOP_FONT_SCALE = 0.84;
const ORBIT_MAX_DPR = 2;
const ATLAS_CELL = 256;
const ATLAS_COLS = 8;
const ATLAS_FONT_RATIO = 0.72;
const EXPAND_VH = 1.65;
const SLIDER_VH = 2.6;
const STAR_PATH =
  "M2.85,20.16c-.16,0-.32-.05-.46-.16-.29-.22-.37-.63-.2-.95l4.63-8.56L.2,3.36c-.25-.27-.27-.68-.04-.97.22-.29.62-.37.95-.2l8.56,4.63L16.8.2c.27-.25.68-.27.97-.04.29.22.37.62.2.95l-4.63,8.56,6.62,7.13c.25.27.27.68.04.97-.22.29-.62.37-.95.2l-8.56-4.63-7.13,6.62C3.22,20.09,3.04,20.16,2.85,20.16ZM4.4,5.68l3.89,4.19c.22.23.26.58.11.86l-2.72,5.03,4.19-3.89c.23-.22.58-.26.86-.11l5.03,2.72-3.89-4.19c-.22-.23-.26-.58-.11-.87l2.72-5.02-4.19,3.89c-.23.22-.58.26-.86.11L4.4,5.68Z";

function remap(value, a, b) {
  if (b === a) return 0;
  return gsap.utils.clamp(0, 1, (value - a) / (b - a));
}

function hash01(...parts) {
  let n = 2166136261;
  for (const part of parts) {
    n ^= Math.imul(Math.floor(part * 1000), 16777619);
    n = Math.imul(n, 16777619);
  }
  return ((n >>> 0) % 10000) / 10000;
}

function ringCountForWidth(width) {
  return width >= DESKTOP_MIN_WIDTH ? RING_COUNT_DESKTOP : RING_COUNT_MOBILE;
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

function buildGlyphAtlas() {
  const chars = [];
  const seen = new Set();
  for (const phrase of PHRASES) {
    for (const ch of phrase) {
      if (ch === " " || seen.has(ch)) continue;
      seen.add(ch);
      chars.push(ch);
    }
  }
  const starIndex = chars.length;
  chars.push("★");

  const cols = ATLAS_COLS;
  const rows = Math.ceil(chars.length / cols);
  const cell = ATLAS_CELL;
  const atlas = document.createElement("canvas");
  atlas.width = cols * cell;
  atlas.height = rows * cell;
  const ctx = atlas.getContext("2d", { alpha: true, willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, atlas.width, atlas.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `500 ${Math.round(cell * ATLAS_FONT_RATIO)}px ${ORBIT_FONT_FAMILY}`;

  const map = new Map();
  for (let i = 0; i < chars.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = (col + 0.5) * cell;
    const y = (row + 0.5) * cell;
    if (i === starIndex) {
      ctx.save();
      ctx.translate(x, y);
      const scale = (cell * 0.46) / 20.16;
      ctx.scale(scale, scale);
      ctx.translate(-10.08, -10.08);
      ctx.fill(new Path2D(STAR_PATH));
      ctx.restore();
    } else {
      ctx.fillText(chars[i], x, y);
      map.set(chars[i], i);
    }
  }

  const pixels = new Uint8Array(ctx.getImageData(0, 0, atlas.width, atlas.height).data);
  return {
    pixels,
    width: atlas.width,
    height: atlas.height,
    cols,
    rows,
    starIndex,
    map,
  };
}

function createSpiral(canvas, { blinkEnabled, motion }) {
  if (typeof canvas.transferControlToOffscreen !== "function") return null;
  if (typeof Worker === "undefined") return null;

  const measureCanvas = document.createElement("canvas");
  const measureCtx = measureCanvas.getContext("2d");
  if (!measureCtx) return null;

  const state = {
    dpr: 1,
    width: 0,
    height: 0,
    zoom: 1,
    twist: 0,
    cx: 0,
    cy: 0,
    visible: true,
    inView: true,
    pageVisible: true,
    fontReady: false,
    blinkEnabled,
    motion,
  };

  let worker = null;
  let offscreen = null;
  let atlas = null;
  let ready = false;
  let camRaf = 0;
  function shouldRun() {
    return state.visible && state.inView && state.pageVisible;
  }

  function measureChar(ch, fontSize) {
    measureCtx.font = `500 ${fontSize}px ${ORBIT_FONT_FAMILY}`;
    const w = measureCtx.measureText(ch).width;
    if (ch === " ") return Math.max(w, fontSize * 0.55);
    return w;
  }

  function buildGeometry() {
    const { width, height } = state;
    if (width < 1 || height < 1 || !atlas) return null;

    const ringCount = ringCountForWidth(width);
    const span = Math.hypot(width, height) * 0.54;
    const innerR = span * 0.055;
    const outerR = span;
    const gapWeights = [];
    let gapSum = 0;
    for (let i = 0; i < ringCount - 1; i++) {
      const weight = 0.52 + hash01(i, 19, 4) * 0.96;
      gapWeights.push(weight);
      gapSum += weight;
    }
    const radialSpan = outerR - innerR;
    const fontScale = width >= DESKTOP_MIN_WIDTH ? DESKTOP_FONT_SCALE : 1;
    const quads = [];
    const phrases = [];
    let radius = innerR;

    for (let i = 0; i < ringCount; i++) {
      const t = i / Math.max(ringCount - 1, 1);
      const gapHere = (gapWeights[Math.min(i, gapWeights.length - 1)] / gapSum) * radialSpan;
      const fontSize =
        Math.round(Math.max(5.5, gapHere * 0.72) * fontScale * (0.82 + 0.28 * t) * 10) / 10;
      const drawRing = radius >= fontSize * 3.4;
      const speed = (i % 2 === 0 ? 1 : -1) * (0.01 + (1 - t) * 0.028);
      const fade = 0.82 + 0.16 * t;
      const glyphSize = fontSize / ATLAS_FONT_RATIO;
      const items = drawRing ? layoutRingItems(i, radius, fontSize, measureChar) : [];
      const phrasePad = fontSize * 0.35;
      let angle = hash01(i, 8) * Math.PI * 2;

      for (const item of items) {
        const arc = item.w / radius;
        if (item.type === "gap") {
          angle += arc;
          continue;
        }

        if (item.type === "phrase") {
          const start = quads.length;
          angle += phrasePad / radius;
          for (const ch of item.text) {
            const charArc = measureChar(ch, fontSize) / radius;
            angle += charArc * 0.5;
            if (ch !== " ") {
              const glyph = atlas.map.get(ch);
              if (glyph != null) {
                quads.push({ radius, angle, speed, size: glyphSize, glyph, fade, ring: i });
              }
            }
            angle += charArc * 0.5;
          }
          if (quads.length > start) phrases.push(start, quads.length - start);
          angle += phrasePad / radius;
          continue;
        }

        if (item.type === "star") {
          angle += arc * 0.5;
          quads.push({
            radius,
            angle,
            speed,
            size: glyphSize,
            glyph: atlas.starIndex,
            fade,
            ring: i,
          });
          angle += arc * 0.5;
        }
      }
      if (i < ringCount - 1) radius += gapHere;
    }

    const staticData = new Float32Array(quads.length * 8);
    const blink = new Float32Array(quads.length);
    for (let i = 0; i < quads.length; i++) {
      const q = quads[i];
      const o = i * 8;
      staticData[o] = q.radius;
      staticData[o + 1] = q.angle;
      staticData[o + 2] = q.speed;
      staticData[o + 3] = q.size;
      staticData[o + 4] = q.glyph;
      staticData[o + 5] = q.fade;
      staticData[o + 6] = q.ring;
      staticData[o + 7] = hash01(i, q.angle, q.ring);
      blink[i] = 1;
    }

    return { staticData, blink, phrases: new Uint32Array(phrases) };
  }

  function postFlags() {
    const run = shouldRun();
    worker?.postMessage({
      type: "flags",
      visible: run,
      blinkEnabled: state.blinkEnabled,
      motion: state.motion,
    });
  }

  function syncCamera() {
    if (!worker || !ready) return;
    if (camRaf) return;
    camRaf = requestAnimationFrame(() => {
      camRaf = 0;
      worker.postMessage({
        type: "camera",
        cx: state.cx,
        cy: state.cy,
        zoom: state.zoom,
        twist: state.twist,
      });
    });
  }

  function publishGeometry() {
    if (!worker || !atlas) return;
    const geometry = buildGeometry();
    if (!geometry) return;
    const packet = {
      type: ready ? "geometry" : "init",
      width: state.width,
      height: state.height,
      dpr: state.dpr,
      cols: atlas.cols,
      rows: atlas.rows,
      atlasWidth: atlas.width,
      atlasHeight: atlas.height,
      staticData: geometry.staticData,
      blink: geometry.blink,
      phrases: geometry.phrases,
      blinkEnabled: state.blinkEnabled,
      motion: state.motion,
      visible: shouldRun(),
      cx: state.cx,
      cy: state.cy,
      zoom: state.zoom,
      twist: state.twist,
    };
    const transfer = [geometry.staticData.buffer, geometry.blink.buffer, geometry.phrases.buffer];
    if (!ready) {
      packet.canvas = offscreen;
      packet.pixels = atlas.pixels;
      transfer.push(offscreen, atlas.pixels.buffer);
    }
    worker.postMessage(packet, transfer);
    if (!ready) ready = true;
  }

  function boot() {
    if (worker || !state.fontReady || state.width < 1) return;
    atlas = buildGlyphAtlas();
    if (!atlas) return;
    offscreen = canvas.transferControlToOffscreen();
    worker = new Worker(new URL("./hero-orbit.worker.js", import.meta.url), { type: "module" });
    worker.onmessage = (event) => {
      if (event.data?.type === "failed") console.error("Hero orbit", event.data.message);
    };
    publishGeometry();
    const art = canvas.closest("[data-hero-art-inner]") || canvas;
    const sendPointer = (event, inside) => {
      const rect = canvas.getBoundingClientRect();
      worker?.postMessage({
        type: "pointer",
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        inside,
      });
    };
    art.addEventListener("pointermove", (event) => sendPointer(event, true));
    art.addEventListener("pointerleave", (event) => sendPointer(event, false));
  }

  function resize(cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, ORBIT_MAX_DPR);
    const width = Math.max(1, Math.round(cssW));
    const height = Math.max(1, Math.round(cssH));
    const same =
      width === state.width && height === state.height && dpr === state.dpr && worker;
    state.dpr = dpr;
    state.width = width;
    state.height = height;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    if (!worker) {
      boot();
      return;
    }
    if (same) return;
    worker.postMessage({ type: "resize", width, height, dpr });
    publishGeometry();
  }

  document.fonts
    .load(`500 16px ${ORBIT_FONT_FAMILY}`)
    .then(() => {
      state.fontReady = true;
      boot();
    })
    .catch(() => {
      state.fontReady = true;
      boot();
    });

  return {
    state,
    resize,
    syncCamera,
    paint: syncCamera,
    setVisible(v) {
      state.visible = v;
      postFlags();
    },
    setInView(v) {
      state.inView = v;
      postFlags();
    },
    setPageVisible(v) {
      state.pageVisible = v;
      postFlags();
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

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse =
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < DESKTOP_MIN_WIDTH;
  const motion = !reduceMotion;
  const spiral = createSpiral(canvas, {
    blinkEnabled: motion && !coarse,
    motion,
  });
  if (!spiral) return { connectSlider() {} };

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
      layout.artCenterInnerX + (layout.endInnerX - layout.artCenterInnerX) * takeover;
    spiral.state.cy =
      layout.artCenterInnerY + (layout.endInnerY - layout.artCenterInnerY) * takeover;
    spiral.state.zoom = reduceMotion ? 1 : zoom;
    spiral.state.twist = reduceMotion ? 0 : -1.05 * zoomP;
    spiral.syncCamera();
  }

  const mobileQuery = window.matchMedia("(max-width: 899px)");

  function applyExpand(p) {
    const takeover = Math.pow(remap(p, 0.02, 0.24), 1.05);
    const zoomP = Math.pow(remap(p, 0.06, 0.78), 1.2);
    const cover = Math.pow(remap(p, 0.72, 0.96), 1.05);

    stage?.style.setProperty("--takeover", String(takeover));
    if (copy) {
      if (mobileQuery.matches) {
        copy.style.opacity = "";
        copy.style.transform = "";
      } else {
        copy.style.opacity = String(gsap.utils.clamp(0, 1, 1 - takeover * 1.5));
        copy.style.transform = `translateX(${-96 * takeover}px)`;
      }
    }

    setCoverOrigin(takeover);
    applyCamera(takeover, zoomP);

    if (reveal) {
      const coverRadius = cover * 172;
      reveal.style.setProperty("--cover", `${coverRadius}%`);
      reveal.classList.toggle("is-active", cover > 0.02);
      const covered = cover >= 0.985;
      reveal.classList.toggle("is-full", covered);
      if (covered) {
        reveal.style.clipPath = "inset(-2px)";
      } else {
        reveal.style.removeProperty("clip-path");
      }
    }

    if (art) {
      const hideRings = cover >= 0.08;
      art.style.opacity = hideRings ? "0" : "1";
      art.style.visibility = hideRings ? "hidden" : "visible";
    }

    spiral.setVisible(cover < 0.88);
  }

  sizeCanvas();
  applyExpand(0);

  const viewObserver = new IntersectionObserver(
    ([entry]) => {
      spiral.setInView(entry.isIntersecting);
    },
    { root: null, threshold: 0, rootMargin: "80px 0px" }
  );
  viewObserver.observe(canvas);

  let resizeRaf = 0;
  const ro = new ResizeObserver(() => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      sizeCanvas();
      applyExpand(scrollP);
    });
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

  function bindHeroScroll(trigger) {
    return ScrollTrigger.create({
      trigger,
      start: "top top",
      endTrigger: scene,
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
  }

  const heroScroll = gsap.matchMedia();
  heroScroll.add("(max-width: 899px)", () => {
    const trigger = bindHeroScroll(sticky);
    return () => trigger.kill();
  });
  heroScroll.add("(min-width: 900px)", () => {
    const trigger = bindHeroScroll(scene);
    return () => trigger.kill();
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

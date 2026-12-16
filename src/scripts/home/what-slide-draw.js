import gsap from "gsap";

const NS = "http://www.w3.org/2000/svg";
const MASK_STROKE = 10;

function viewBoxRect(svg) {
  const raw = svg.getAttribute("viewBox");
  if (raw) {
    const p = raw.trim().split(/[\s,]+/).map(Number);
    if (p.length === 4 && p.every((n) => Number.isFinite(n))) {
      return { x: p[0], y: p[1], w: p[2], h: p[3] };
    }
  }
  return { x: 0, y: 0, w: 284, h: 295 };
}

function pathLength(path) {
  const stored = path.dataset.drawLen;
  if (stored) return Number(stored) || 0;
  const len = typeof path.getTotalLength === "function" ? path.getTotalLength() : 0;
  if (len > 0) path.dataset.drawLen = String(len);
  return len;
}

function slideSvg(slide) {
  return (
    slide.querySelector(".what-slide-svg") ||
    slide.querySelector(".what-slide-visual svg")
  );
}

export function setupSvgLineDraw(svg, id) {
  if (!svg) return null;

  if (svg.dataset.drawReady === "1") {
    const art = svg.querySelector(".svg-draw-art");
    const maskId = svg.dataset.maskId;
    const maskPaths = gsap.utils.toArray(".svg-draw-mask-path", svg);
    const drawable = maskPaths.filter((p) => pathLength(p) > 0);
    drawable.forEach((p) => pathLength(p));
    return { svg, art, maskId, drawable };
  }

  const maskId = id;
  const vb = viewBoxRect(svg);

  let defs = svg.querySelector("defs");
  if (!defs) {
    defs = document.createElementNS(NS, "defs");
    svg.insertBefore(defs, svg.firstChild);
  }

  const art = document.createElementNS(NS, "g");
  art.classList.add("svg-draw-art");
  [...svg.childNodes]
    .filter((node) => node !== defs)
    .forEach((node) => art.appendChild(node));
  svg.appendChild(art);

  const mask = document.createElementNS(NS, "mask");
  mask.setAttribute("id", maskId);
  mask.setAttribute("maskUnits", "userSpaceOnUse");
  mask.setAttribute("x", String(vb.x));
  mask.setAttribute("y", String(vb.y));
  mask.setAttribute("width", String(vb.w));
  mask.setAttribute("height", String(vb.h));

  const bg = document.createElementNS(NS, "rect");
  bg.setAttribute("x", String(vb.x));
  bg.setAttribute("y", String(vb.y));
  bg.setAttribute("width", String(vb.w));
  bg.setAttribute("height", String(vb.h));
  bg.setAttribute("fill", "#000");
  mask.appendChild(bg);

  const sourcePaths = gsap.utils.toArray("path", art);
  const drawable = [];
  sourcePaths.forEach((src) => {
    const clone = src.cloneNode();
    clone.removeAttribute("class");
    clone.removeAttribute("style");
    clone.setAttribute("class", "svg-draw-mask-path");
    clone.setAttribute("fill", "none");
    clone.setAttribute("stroke", "#fff");
    clone.setAttribute("stroke-width", String(MASK_STROKE));
    clone.setAttribute("stroke-linecap", "round");
    clone.setAttribute("stroke-linejoin", "round");
    clone.setAttribute("vector-effect", "non-scaling-stroke");
    mask.appendChild(clone);
    if (pathLength(clone) > 0) drawable.push(clone);
  });

  defs.appendChild(mask);
  svg.dataset.drawReady = "1";
  svg.dataset.maskId = maskId;

  drawable.forEach((p) => {
    const len = pathLength(p);
    p.style.strokeDasharray = String(len);
    p.style.strokeDashoffset = String(len);
  });

  return { svg, art, maskId, drawable };
}

export function applySvgDrawMask(draw) {
  if (!draw?.art || !draw.maskId) return;
  draw.art.setAttribute("mask", `url(#${draw.maskId})`);
}

export function clearSvgDrawMask(draw) {
  if (!draw?.art) return;
  draw.art.removeAttribute("mask");
}

export function setSvgDrawProgress(drawable, progress) {
  const n = drawable.length;
  if (!n) return;
  const p = gsap.utils.clamp(0, 1, progress);
  const spread = n === 1 ? 0 : 0.52;
  const span = 1 - spread;
  drawable.forEach((path, i) => {
    const start = n === 1 ? 0 : (i / (n - 1)) * spread;
    const local = gsap.utils.clamp(0, 1, (p - start) / span);
    const len = pathLength(path);
    path.style.strokeDashoffset = String(len * (1 - local));
  });
}

export function prepareWhatSlideDraw(slides) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return slides.map((slide, index) => {
    const svg = slideSvg(slide);
    const draw = setupSvgLineDraw(svg, `what-slide-mask-${index}`);
    if (!draw) {
      return {
        reset() {},
        play() {},
        showStatic() {},
      };
    }

    const { drawable } = draw;
    const state = { p: 0 };

    function reset() {
      gsap.killTweensOf(state);
      if (reduced) {
        clearSvgDrawMask(draw);
        return;
      }
      applySvgDrawMask(draw);
      state.p = 0;
      setSvgDrawProgress(drawable, 0);
    }

    function play() {
      if (!drawable.length || reduced) {
        clearSvgDrawMask(draw);
        return;
      }
      reset();
      gsap.to(state, {
        p: 1,
        duration: 1.7,
        ease: "power2.out",
        onUpdate: () => setSvgDrawProgress(drawable, state.p),
        onComplete: () => clearSvgDrawMask(draw),
      });
    }

    function showStatic() {
      gsap.killTweensOf(state);
      clearSvgDrawMask(draw);
    }

    function applyProgress(progress) {
      gsap.killTweensOf(state);
      if (reduced || !drawable.length) {
        clearSvgDrawMask(draw);
        return;
      }
      const p = gsap.utils.clamp(0, 1, progress);
      if (p <= 0) {
        applySvgDrawMask(draw);
        setSvgDrawProgress(drawable, 0);
        return;
      }
      if (p >= 1) {
        clearSvgDrawMask(draw);
        setSvgDrawProgress(drawable, 1);
        return;
      }
      applySvgDrawMask(draw);
      setSvgDrawProgress(drawable, p);
    }

    showStatic();

    return { reset, play, showStatic, applyProgress };
  });
}
import gsap from "gsap";

function parseRgb(value, fallback) {
  const v = (value || "").trim();
  if (!v) return fallback;
  if (v.startsWith("#")) {
    const hex = v.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((c) => c + c)
            .join("")
        : hex;
    if (full.length !== 6) return fallback;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
    ];
  }
  const m = v.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (!m) return fallback;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function initHeroWarp({ reduceMotion = false } = {}) {
  const layer = document.querySelector("[data-hero-warp]");
  const canvas = document.querySelector("[data-hero-warp-canvas]");
  const heroShell = document.querySelector(".hero-shell");
  if (!layer || !canvas || !heroShell) return;

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  const styles = getComputedStyle(layer);
  const ground = parseRgb(
    styles.getPropertyValue("--warp-ground"),
    [6, 14, 27]
  );
  const streak = parseRgb(
    styles.getPropertyValue("--warp-streak"),
    [243, 239, 230]
  );
  const accent = parseRgb(
    styles.getPropertyValue("--warp-accent"),
    [255, 178, 63]
  );
  const cool = [132, 176, 255];

  const touch = window.matchMedia("(pointer: coarse)").matches;
  const count = Math.round((touch ? 1400 : 2600) * (reduceMotion ? 0.7 : 1));
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const z = new Float32Array(count);
  const pz = new Float32Array(count);
  const seed = new Float32Array(count);

  const DRIFT = 0.0034;
  const WARP = 0.082;
  const Z_NEAR = 0.085;
  const Z_FAR = 1;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let fov = 1;
  let cx = 0;
  let cy = 0;
  let speed = DRIFT;
  let boost = 0;
  let scrollEnergy = 0;
  let lastScrollY = window.scrollY;
  let vanishX = 0;
  let vanishY = 0;
  let targetVanishX = 0;
  let targetVanishY = 0;
  let visible = true;
  let pageVisible = !document.hidden;
  let reveal = reduceMotion ? 1 : 0;
  let running = false;

  function spawn(i, randomZ) {
    const theta = Math.random() * Math.PI * 2;
    const radius = 0.12 + Math.pow(Math.random(), 0.55) * 1.15;
    x[i] = Math.cos(theta) * radius;
    y[i] = Math.sin(theta) * radius;
    z[i] = randomZ ? Z_NEAR + Math.random() * (Z_FAR - Z_NEAR) : Z_FAR;
    pz[i] = z[i];
    seed[i] = Math.random();
  }

  for (let i = 0; i < count; i++) spawn(i, true);

  function resize() {
    const rect = layer.getBoundingClientRect();
    const nextDpr = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === width && h === height && nextDpr === dpr) return;
    width = w;
    height = h;
    dpr = nextDpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fov = 0.52 * Math.min(w, h);
    cx = w * 0.5;
    cy = h * 0.5;
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(a, 0, 1)})`;
  }

  function drawFrame(dt) {
    resize();

    const scrollY = window.scrollY;
    scrollEnergy += Math.abs(scrollY - lastScrollY);
    lastScrollY = scrollY;
    scrollEnergy *= Math.pow(0.8, dt);
    boost = clamp(scrollEnergy / 240, 0, 1);

    const target = DRIFT + boost * (WARP - DRIFT);
    const ease = target > speed ? 0.24 : 0.038;
    speed += (target - speed) * (1 - Math.pow(1 - ease, dt));

    const steer = 1 - boost * 0.65;
    vanishX += (targetVanishX * steer - vanishX) * (1 - Math.pow(0.92, dt));
    vanishY += (targetVanishY * steer - vanishY) * (1 - Math.pow(0.92, dt));

    const vx = cx + vanishX * width * 0.08;
    const vy = cy + vanishY * height * 0.08;
    const tighten = 1 - boost * 0.2;
    const split = boost > 0.28 ? (boost - 0.28) * 2.2 : 0;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = rgba(ground, 1);
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "butt";

    for (let i = 0; i < count; i++) {
      pz[i] = z[i];
      if (!reduceMotion) z[i] -= speed * dt;

      if (z[i] < Z_NEAR) {
        spawn(i, false);
        continue;
      }

      const iz = 1 / z[i];
      const ipz = 1 / pz[i];
      const sx = vx + x[i] * iz * fov * tighten;
      const sy = vy + y[i] * iz * fov * tighten;
      const px = vx + x[i] * ipz * fov * tighten;
      const py = vy + y[i] * ipz * fov * tighten;

      if (
        (sx < -40 && px < -40) ||
        (sy < -40 && py < -40) ||
        (sx > width + 40 && px > width + 40) ||
        (sy > height + 40 && py > height + 40)
      ) {
        continue;
      }

      const near = clamp((Z_FAR - z[i]) / (Z_FAR - Z_NEAR), 0, 1);
      const dx = sx - px;
      const dy = sy - py;
      const len = Math.hypot(dx, dy);
      const amber = seed[i] > 0.8 && (near > 0.38 || boost > 0.28);
      const rgb = amber ? accent : streak;
      const alpha =
        (0.28 + near * 0.72) *
        reveal *
        (0.7 + boost * 0.3) *
        (0.75 + seed[i] * 0.25);
      const lineW = (amber ? 0.72 : 0.48) + near * (0.55 + boost * 0.65);

      if (len < 1.2) {
        ctx.fillStyle = rgba(rgb, alpha);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.4, lineW * 0.38), 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      if (split > 0.35 && near > 0.25) {
        const nx = dx / len;
        const ny = dy / len;
        ctx.lineWidth = Math.max(0.45, lineW * 0.55);
        ctx.strokeStyle = rgba(accent, alpha * 0.38 * boost);
        ctx.beginPath();
        ctx.moveTo(px + nx * split, py + ny * split);
        ctx.lineTo(sx + nx * split, sy + ny * split);
        ctx.stroke();
        ctx.strokeStyle = rgba(cool, alpha * 0.32 * boost);
        ctx.beginPath();
        ctx.moveTo(px - nx * split, py - ny * split);
        ctx.lineTo(sx - nx * split, sy - ny * split);
        ctx.stroke();
      }

      ctx.lineWidth = lineW;
      ctx.strokeStyle = rgba(rgb, alpha);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    ctx.globalCompositeOperation = "source-over";
  }

  function onPointerMove(event) {
    const rect = layer.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) {
      targetVanishX = 0;
      targetVanishY = 0;
      return;
    }
    targetVanishX = clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
    targetVanishY = clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
  }

  function onWheel(event) {
    const y = window.scrollY;
    const max = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const atEdge =
      (y <= 0 && event.deltaY < 0) || (y >= max - 1 && event.deltaY > 0);
    if (!atEdge) return;
    const dy = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    scrollEnergy += Math.abs(dy) * 0.7;
  }

  function tick() {
    if (!running) return;
    const dt = Math.min(gsap.ticker.deltaRatio(), 2.5);
    drawFrame(dt);
  }

  function setRunning(next) {
    if (next === running) return;
    running = next;
    if (running) gsap.ticker.add(tick);
    else gsap.ticker.remove(tick);
  }

  function syncRunning() {
    setRunning(pageVisible && visible && !reduceMotion);
  }

  const ro = new ResizeObserver(() => {
    const prevW = width;
    const prevH = height;
    resize();
    if (!running && (width !== prevW || height !== prevH)) drawFrame(0);
  });
  ro.observe(layer);
  resize();
  drawFrame(0);

  if (!reduceMotion) {
    const fade = { v: 0 };
    gsap.to(fade, {
      v: 1,
      duration: 1.2,
      ease: "power2.out",
      onUpdate() {
        reveal = fade.v;
      },
    });

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("wheel", onWheel, { passive: true });

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        syncRunning();
      },
      { threshold: 0.02 }
    );
    io.observe(heroShell);

    document.addEventListener("visibilitychange", () => {
      pageVisible = !document.hidden;
      syncRunning();
    });

    syncRunning();
  }
}

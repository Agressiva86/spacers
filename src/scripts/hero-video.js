import gsap from "gsap";

const VERT = `
attribute vec2 a;
varying vec2 vUv;
void main() {
  vec2 uv = a * 0.5 + 0.5;
  vUv = vec2(uv.x, 1.0 - uv.y);
  gl_Position = vec4(a, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform sampler2D uVideo;
uniform vec2 uMouse;
uniform vec2 uVel;
uniform float uStrength;
uniform float uVideoAspect;
uniform float uViewAspect;
varying vec2 vUv;

vec2 coverUv(vec2 uv) {
  float va = uViewAspect / max(uVideoAspect, 0.001);
  if (va > 1.0) {
    uv.y = (uv.y - 0.5) / va + 0.5;
  } else {
    uv.x = (uv.x - 0.5) * va + 0.5;
  }
  return uv;
}

void main() {
  vec2 uv = coverUv(vUv);
  vec2 m = uMouse;
  vec2 d = uv - m;
  d.x *= uViewAspect;
  float dist = length(d);
  float lens = exp(-dist * dist * 28.0) * uStrength;
  vec2 dir = dist > 0.0001 ? normalize(d) : vec2(0.0);
  dir.x /= max(uViewAspect, 0.001);
  vec2 swirl = vec2(-dir.y, dir.x) * length(uVel) * lens * 0.55;
  uv += dir * lens * 0.038 + swirl;
  uv += uVel * lens * 0.012;
  gl_FragColor = texture2D(uVideo, uv);
}
`;

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function createProgram(gl) {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, VERT);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(vs));
    return null;
  }
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, FRAG);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(fs));
    return null;
  }
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

export function initHeroVideo({ reduceMotion = false } = {}) {
  const layer = document.querySelector("[data-hero-media]");
  const canvas = document.querySelector("[data-hero-media-canvas]");
  const video = document.querySelector("[data-hero-video]");
  const heroShell = document.querySelector(".hero-shell");
  if (!layer || !video || !heroShell) return;

  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.preload = "auto";

  const tryPlay = () => {
    const p = video.play();
    if (p?.catch) p.catch(() => {});
  };

  function showVideoFallback() {
    if (canvas) canvas.remove();
    layer.classList.add("is-video-fallback");
    tryPlay();
  }

  if (reduceMotion || !canvas) {
    showVideoFallback();
    return;
  }

  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl) {
    showVideoFallback();
    return;
  }

  const program = createProgram(gl);
  if (!program) {
    showVideoFallback();
    return;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(program, "a");
  const uVideo = gl.getUniformLocation(program, "uVideo");
  const uMouse = gl.getUniformLocation(program, "uMouse");
  const uVel = gl.getUniformLocation(program, "uVel");
  const uStrength = gl.getUniformLocation(program, "uStrength");
  const uVideoAspect = gl.getUniformLocation(program, "uVideoAspect");
  const uViewAspect = gl.getUniformLocation(program, "uViewAspect");

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  video.classList.add("is-webgl-source");

  let width = 0;
  let height = 0;
  let ptrX = 0.5;
  let ptrY = 0.5;
  let targetX = 0.5;
  let targetY = 0.5;
  let velX = 0;
  let velY = 0;
  let lastPtrX = 0.5;
  let lastPtrY = 0.5;
  let visible = true;
  let pageVisible = !document.hidden;
  let running = false;
  let videoReady = false;

  function resize() {
    const rect = layer.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (w === width && h === height && canvas.width === bw) return;
    width = w;
    height = h;
    canvas.width = bw;
    canvas.height = bh;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    gl.viewport(0, 0, bw, bh);
  }

  function uploadFrame() {
    if (video.readyState < 2) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    videoReady = true;
  }

  function drawFrame(dt) {
    resize();
    if (!videoReady) {
      uploadFrame();
      if (!videoReady) return;
    }
    uploadFrame();

    const ease = 1 - Math.pow(0.82, dt);
    ptrX += (targetX - ptrX) * ease;
    ptrY += (targetY - ptrY) * ease;
    velX = (ptrX - lastPtrX) * 12;
    velY = (ptrY - lastPtrY) * 12;
    lastPtrX = ptrX;
    lastPtrY = ptrY;

    const strength = 0.35 + Math.min(Math.hypot(velX, velY) * 2.2, 0.45);
    const vAspect = video.videoWidth / Math.max(video.videoHeight, 1);
    const viewAspect = canvas.width / Math.max(canvas.height, 1);

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(uVideo, 0);
    gl.uniform2f(uMouse, ptrX, ptrY);
    gl.uniform2f(uVel, velX, velY);
    gl.uniform1f(uStrength, strength);
    gl.uniform1f(uVideoAspect, vAspect || 16 / 9);
    gl.uniform1f(uViewAspect, viewAspect);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function onPointerMove(event) {
    const rect = layer.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    targetX = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    targetY = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  }

  function tick() {
    if (!running) return;
    const dt = Math.min(gsap.ticker.deltaRatio(), 2.5);
    drawFrame(dt);
  }

  function setRunning(next) {
    if (next === running) return;
    running = next;
    if (running) {
      tryPlay();
      gsap.ticker.add(tick);
    } else {
      gsap.ticker.remove(tick);
      video.pause();
    }
  }

  function syncRunning() {
    setRunning(pageVisible && visible);
  }

  video.addEventListener("loadeddata", () => {
    tryPlay();
    drawFrame(0);
  });

  const ro = new ResizeObserver(() => {
    if (!running) drawFrame(0);
  });
  ro.observe(layer);
  resize();
  tryPlay();

  window.addEventListener("pointermove", onPointerMove, { passive: true });

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting);
      syncRunning();
    },
    { threshold: 0.05 }
  );
  io.observe(heroShell);

  document.addEventListener("visibilitychange", () => {
    pageVisible = !document.hidden;
    syncRunning();
  });

  syncRunning();
}
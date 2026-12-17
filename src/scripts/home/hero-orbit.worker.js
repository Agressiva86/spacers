const VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in float aRadius;
layout(location = 3) in float aTheta;
layout(location = 4) in float aSpeed;
layout(location = 5) in float aSize;
layout(location = 6) in float aGlyph;
layout(location = 7) in float aFade;
layout(location = 8) in float aRing;
layout(location = 9) in float aPhase;

uniform float uTime;
uniform vec2 uCenter;
uniform float uZoom;
uniform float uTwist;
uniform vec2 uResolution;
uniform vec2 uAtlasGrid;
uniform vec2 uMouse;
uniform float uHover;
uniform float uHoverRadius;
uniform float uEntrance;
uniform float uRingSpan;
uniform float uTwinkle;

out vec2 vUv;
out float vAlpha;

void main() {
  float theta = aTheta + uTime * aSpeed;
  float c = cos(theta);
  float s = sin(theta);
  vec2 radial = vec2(s, -c) * aRadius;
  vec2 tangent = vec2(c, s);
  vec2 outward = vec2(s, -c);
  vec2 world = radial + (tangent * aPos.x + outward * aPos.y) * aSize;

  float ct = cos(uTwist);
  float st = sin(uTwist);
  vec2 spun = vec2(ct * world.x - st * world.y, st * world.x + ct * world.y);
  vec2 screen = spun * uZoom + uCenter;

  vec2 fromMouse = screen - uMouse;
  float md = length(fromMouse);
  float hover = (1.0 - smoothstep(10.0, uHoverRadius, md)) * uHover;
  vec2 dir = md > 0.5 ? fromMouse / md : vec2(0.0);
  screen += dir * hover * 5.5;

  vec2 ndc = vec2(
    (screen.x / uResolution.x) * 2.0 - 1.0,
    1.0 - (screen.y / uResolution.y) * 2.0
  );
  gl_Position = vec4(ndc, 0.0, 1.0);

  float col = mod(aGlyph, uAtlasGrid.x);
  float row = floor(aGlyph / uAtlasGrid.x);
  vUv = vec2((col + aUv.x) / uAtlasGrid.x, (row + (1.0 - aUv.y)) / uAtlasGrid.y);

  float ringT = aRing / max(uRingSpan, 1.0);
  float arrival = ringT * 1.35;
  float reveal = clamp((uEntrance - arrival) / 0.45, 0.0, 1.0);
  reveal = reveal * reveal * (3.0 - 2.0 * reveal);
  float osc = sin(uTime * 0.85 + aPhase * 6.2831853) * 0.5 + 0.5;
  float eligible = step(0.86, fract(aPhase * 17.13));
  float twinkle = step(0.9975, osc) * eligible;
  vAlpha = aFade * mix(1.0, 0.05, twinkle * uTwinkle) * reveal;
}
`;

const FRAG = `#version 300 es
precision highp float;

uniform sampler2D uAtlas;

in vec2 vUv;
in float vAlpha;

out vec4 fragColor;

void main() {
  float coverage = texture(uAtlas, vUv).a;
  if (coverage < 0.02 || vAlpha < 0.02) discard;
  fragColor = vec4(0.9647, 0.9608, 0.9569, coverage * vAlpha);
}
`;

const QUAD_POS = new Float32Array([
  -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5,
]);
const QUAD_UV = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
const NAVY = [6 / 255, 14 / 255, 27 / 255, 1];
const TEX_ATLAS = 0;

let gl = null;
let program = null;
let vao = null;
let staticBuf = null;
let atlasTex = null;
let ringSpan = 29;
let instanceCount = 0;
let blinkEnabled = true;
let motion = true;
let visible = true;
let running = false;
let raf = 0;
let time = 0;
let lastNow = 0;
const camera = { cx: 0, cy: 0, zoom: 1, twist: 0 };
const mouse = { x: 0, y: 0, inside: false };
let hover = 0;
let entrance = 0;
let cssW = 1;
let cssH = 1;
let dpr = 1;

const uniforms = {};

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || "shader compile failed");
  }
  return shader;
}

function linkProgram(vsSource, fsSource) {
  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) || "program link failed");
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

function initGl(canvas) {
  gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    desynchronized: true,
    powerPreference: "high-performance",
  });
  if (!gl) throw new Error("webgl2 unavailable");

  program = linkProgram(VERT, FRAG);
  gl.useProgram(program);

  for (const name of [
    "uTime",
    "uCenter",
    "uZoom",
    "uTwist",
    "uResolution",
    "uAtlasGrid",
    "uAtlas",
    "uMouse",
    "uHover",
    "uHoverRadius",
    "uEntrance",
    "uRingSpan",
    "uTwinkle",
  ]) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST);
  gl.clearColor(NAVY[0], NAVY[1], NAVY[2], 1);
}

function uploadAtlas(pixels, width, height, cols, rows) {
  if (!atlasTex) atlasTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, atlasTex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    width,
    height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    pixels
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso) {
    const max = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
    gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max));
  }
  gl.uniform2f(uniforms.uAtlasGrid, cols, rows);
  gl.uniform1i(uniforms.uAtlas, 0);
}

function bindGeometry(staticData) {
  instanceCount = staticData.length / 8;
  ringSpan = 1;
  for (let i = 6; i < staticData.length; i += 8) {
    if (staticData[i] > ringSpan) ringSpan = staticData[i];
  }

  if (vao) gl.deleteVertexArray(vao);
  if (staticBuf) gl.deleteBuffer(staticBuf);

  vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const quadPos = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadPos);
  gl.bufferData(gl.ARRAY_BUFFER, QUAD_POS, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const quadUv = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadUv);
  gl.bufferData(gl.ARRAY_BUFFER, QUAD_UV, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

  staticBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, staticBuf);
  gl.bufferData(gl.ARRAY_BUFFER, staticData, gl.STATIC_DRAW);
  const stride = 8 * 4;
  const specs = [
    [2, 1, 0],
    [3, 1, 4],
    [4, 1, 8],
    [5, 1, 12],
    [6, 1, 16],
    [7, 1, 20],
    [8, 1, 24],
    [9, 1, 28],
  ];
  for (const [loc, size, offset] of specs) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(loc, 1);
  }

  gl.bindVertexArray(null);
}

function resize(width, height, nextDpr) {
  cssW = Math.max(1, width);
  cssH = Math.max(1, height);
  dpr = nextDpr;
  const bufW = Math.max(1, Math.round(cssW * dpr));
  const bufH = Math.max(1, Math.round(cssH * dpr));
  if (gl.canvas.width !== bufW || gl.canvas.height !== bufH) {
    gl.canvas.width = bufW;
    gl.canvas.height = bufH;
  }
  gl.viewport(0, 0, bufW, bufH);
}

function stepHover(dt) {
  const targetHover = mouse.inside && motion ? 1 : 0;
  hover += (targetHover - hover) * (1 - Math.exp(-dt * 14));
}

function draw() {
  if (!gl || !program || !vao || !instanceCount) return;
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program);
  gl.activeTexture(gl.TEXTURE0 + TEX_ATLAS);
  gl.bindTexture(gl.TEXTURE_2D, atlasTex);
  gl.uniform1i(uniforms.uAtlas, TEX_ATLAS);
  gl.uniform1f(uniforms.uTime, time);
  gl.uniform2f(uniforms.uCenter, camera.cx, camera.cy);
  gl.uniform1f(uniforms.uZoom, camera.zoom);
  gl.uniform1f(uniforms.uTwist, camera.twist);
  gl.uniform2f(uniforms.uResolution, cssW, cssH);
  gl.uniform2f(uniforms.uMouse, mouse.x, mouse.y);
  gl.uniform1f(uniforms.uHover, motion ? hover : 0);
  gl.uniform1f(uniforms.uHoverRadius, 56);
  gl.uniform1f(uniforms.uEntrance, motion ? entrance : 8);
  gl.uniform1f(uniforms.uRingSpan, Math.max(ringSpan, 1));
  gl.uniform1f(uniforms.uTwinkle, blinkEnabled ? 1 : 0);
  gl.bindVertexArray(vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instanceCount);
  gl.bindVertexArray(null);
}

function loop(now) {
  raf = requestAnimationFrame(loop);
  if (!lastNow) lastNow = now;
  const dt = Math.min(0.05, (now - lastNow) * 0.001);
  lastNow = now;
  if (motion) {
    time += dt;
    entrance += dt;
    stepHover(dt);
  }
  draw();
}

function startLoop() {
  if (running) return;
  running = true;
  lastNow = 0;
  raf = requestAnimationFrame(loop);
}

function stopLoop() {
  running = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  lastNow = 0;
}

addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === "init") {
    try {
      initGl(msg.canvas);
      resize(msg.width, msg.height, msg.dpr);
      uploadAtlas(msg.pixels, msg.atlasWidth, msg.atlasHeight, msg.cols, msg.rows);
      bindGeometry(msg.staticData);
      blinkEnabled = msg.blinkEnabled;
      motion = msg.motion;
      visible = msg.visible;
      camera.cx = msg.cx;
      camera.cy = msg.cy;
      camera.zoom = msg.zoom;
      camera.twist = msg.twist;
      draw();
      if (visible && motion) startLoop();
      postMessage({ type: "ready" });
    } catch (error) {
      postMessage({ type: "failed", message: String(error) });
    }
    return;
  }

  if (!gl) return;

  if (msg.type === "geometry") {
    if (msg.pixels) {
      uploadAtlas(msg.pixels, msg.atlasWidth, msg.atlasHeight, msg.cols, msg.rows);
    }
    bindGeometry(msg.staticData);
    draw();
    return;
  }

  if (msg.type === "resize") {
    resize(msg.width, msg.height, msg.dpr);
    draw();
    return;
  }

  if (msg.type === "camera") {
    camera.cx = msg.cx;
    camera.cy = msg.cy;
    camera.zoom = msg.zoom;
    camera.twist = msg.twist;
    if (visible && !running) draw();
    return;
  }

  if (msg.type === "pointer") {
    if (msg.inside) {
      mouse.x = msg.x;
      mouse.y = msg.y;
      mouse.inside = true;
    } else {
      mouse.inside = false;
    }
    if (visible && !running) draw();
    return;
  }

  if (msg.type === "flags") {
    blinkEnabled = msg.blinkEnabled;
    motion = msg.motion;
    visible = msg.visible;
    if (visible && motion) startLoop();
    else stopLoop();
    if (visible) draw();
  }
});
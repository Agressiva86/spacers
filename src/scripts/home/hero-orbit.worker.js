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
layout(location = 8) in float aBlink;

uniform float uTime;
uniform vec2 uCenter;
uniform float uZoom;
uniform float uTwist;
uniform vec2 uResolution;
uniform vec2 uAtlasGrid;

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

  vec2 ndc = vec2(
    (screen.x / uResolution.x) * 2.0 - 1.0,
    1.0 - (screen.y / uResolution.y) * 2.0
  );
  gl_Position = vec4(ndc, 0.0, 1.0);

  float col = mod(aGlyph, uAtlasGrid.x);
  float row = floor(aGlyph / uAtlasGrid.x);
  vUv = vec2((col + aUv.x) / uAtlasGrid.x, (row + (1.0 - aUv.y)) / uAtlasGrid.y);
  vAlpha = aFade * aBlink;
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
let blinkBuf = null;
let atlasTex = null;
let instanceCount = 0;
let blinkData = null;
let phrases = [];
let blinkEnabled = true;
let motion = true;
let visible = true;
let running = false;
let raf = 0;
let time = 0;
let lastNow = 0;
let blinkClock = 0;
const camera = { cx: 0, cy: 0, zoom: 1, twist: 0 };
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

function bindGeometry(staticData, blink, phrasePairs) {
  instanceCount = blink.length;
  blinkData = blink;
  phrases = [];
  for (let i = 0; i < phrasePairs.length; i += 2) {
    phrases.push({ start: phrasePairs[i], count: phrasePairs[i + 1] });
  }

  if (vao) gl.deleteVertexArray(vao);
  if (staticBuf) gl.deleteBuffer(staticBuf);
  if (blinkBuf) gl.deleteBuffer(blinkBuf);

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
  const stride = 6 * 4;
  const specs = [
    [2, 1, 0],
    [3, 1, 4],
    [4, 1, 8],
    [5, 1, 12],
    [6, 1, 16],
    [7, 1, 20],
  ];
  for (const [loc, size, offset] of specs) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(loc, 1);
  }

  blinkBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, blinkBuf);
  gl.bufferData(gl.ARRAY_BUFFER, blinkData, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(8);
  gl.vertexAttribPointer(8, 1, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(8, 1);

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

function tickBlink(nowTime) {
  if (!blinkEnabled || !phrases.length || !blinkData) return;
  if (nowTime - blinkClock < 0.4) return;
  blinkClock = nowTime;
  blinkData.fill(1);
  const picks = 1 + (Math.random() < 0.35 ? 1 : 0);
  for (let n = 0; n < picks; n++) {
    const phrase = phrases[(Math.random() * phrases.length) | 0];
    if (!phrase) continue;
    const alpha = Math.random() < 0.2 ? 0.045 : 0;
    blinkData.fill(alpha, phrase.start, phrase.start + phrase.count);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, blinkBuf);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, blinkData);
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
  gl.bindVertexArray(vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instanceCount);
  gl.bindVertexArray(null);
}

function loop(now) {
  raf = requestAnimationFrame(loop);
  if (!lastNow) lastNow = now;
  const dt = Math.min(0.05, (now - lastNow) * 0.001);
  lastNow = now;
  if (motion) time += dt;
  tickBlink(time);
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
      bindGeometry(msg.staticData, msg.blink, msg.phrases);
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
    bindGeometry(msg.staticData, msg.blink, msg.phrases);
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

  if (msg.type === "flags") {
    blinkEnabled = msg.blinkEnabled;
    motion = msg.motion;
    visible = msg.visible;
    if (visible && motion) startLoop();
    else stopLoop();
    if (visible) draw();
  }
});
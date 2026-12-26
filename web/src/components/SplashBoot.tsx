import React, { useCallback, useLayoutEffect, useRef } from 'react';
import { useApp } from '../state/AppContext';
import {
  introCoverScale,
  resolveSplashPalette,
  shouldExitSplash,
  shouldForceExitSplash,
  splashElapsedMs,
  splashWatchdogMs,
  SPLASH_DURATION_MS,
  SPLASH_REDUCED_MOTION_MS,
} from '../services/splashFlow';
import { attachSplashWatchdog } from '../services/splashWatchdog';
import { setSplashImmersive } from '../utils/nativeBridge';
import { SPLASH_MORPH_FRAMES, SPLASH_MORPH_RADII } from './splashMorphAssets';
import '../styles/nawak-splash.css';

/**
 * Splash final ACC Ferry (splash-nawakai-global-final.zip, langkah 6):
 * muka full-bleed lirik kanan -> kiri -> mata kanan menyernyit -> mata
 * kiri penasaran (mata vektor HD, shadow mengikuti mata lag 70ms),
 * zoom-out stay di lockup, morph persis NawakAi_Morph.html Ferry di
 * lockup sebelum teks (berhenti bentuk sempurna, TANPA bounce),
 * wordmark per huruf "Ai" aksen palet, spinner busur kecil ala GIF.
 * Timeline/render diport dari mockup final; exit hanya bila animasi
 * selesai DAN auth resolved (zero-flicker), replace ke gerbang berikut.
 * Fullscreen S21 Ultra: immersive system bar native + root 100lvh +
 * sizing cover max(...) (bukan min(272vw,145dvh) lama).
 */

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutExpoish = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -8.5 * t));
const easeOutBack = (t: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
const smootherstep = (t: number) => {
  t = clamp01(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const easeSaccade = (t: number) => {
  t = clamp01(t);
  const c = 1.15;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

interface EyeGeom { x: number; y: number; w: number; h: number; rx: number; rot: number }
const EYE_POSES: Record<'normal' | 'squint' | 'curious', { L: EyeGeom; R: EyeGeom }> = {
  normal: { L: { x: 105, y: 57, w: 143, h: 343, rx: 71, rot: 0 }, R: { x: 381, y: 57, w: 140, h: 343, rx: 70, rot: 0 } },
  squint: { L: { x: 101, y: 53, w: 151, h: 351, rx: 75, rot: 0 }, R: { x: 376, y: 162, w: 152, h: 141, rx: 70, rot: 0 } },
  curious: { L: { x: 101, y: 97, w: 165, h: 301, rx: 82, rot: -7 }, R: { x: 396, y: 133, w: 107, h: 148, rx: 53, rot: 0 } },
};
function mixEye(a: EyeGeom, b: EyeGeom, k: number): EyeGeom {
  return {
    x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k),
    h: lerp(a.h, b.h, k), rx: lerp(a.rx, b.rx, k), rot: lerp(a.rot, b.rot, k),
  };
}
function mixPose(a: { L: EyeGeom; R: EyeGeom }, b: { L: EyeGeom; R: EyeGeom }, k: number) {
  return { L: mixEye(a.L, b.L, k), R: mixEye(a.R, b.R, k) };
}
function microBlink(elapsed: number, start: number): number {
  const t = elapsed - start;
  if (t < 0 || t > 240) return 0;
  if (t < 90) return smootherstep(t / 90);
  if (t < 120) return 1;
  return 1 - smootherstep((t - 120) / 120);
}
function burgundyEyes(elapsed: number) {
  let pose: { L: EyeGeom; R: EyeGeom };
  if (elapsed < 1250) pose = EYE_POSES.normal;
  else if (elapsed < 1900) pose = mixPose(EYE_POSES.normal, EYE_POSES.squint, smootherstep((elapsed - 1250) / 650));
  else if (elapsed < 2050) pose = EYE_POSES.squint;
  else if (elapsed < 2700) pose = mixPose(EYE_POSES.squint, EYE_POSES.curious, smootherstep((elapsed - 2050) / 650));
  else if (elapsed < 3050) pose = mixPose(EYE_POSES.curious, EYE_POSES.normal, smootherstep((elapsed - 2550) / 500));
  else pose = EYE_POSES.normal;

  let gx = 0;
  let gy = 0;
  const gazeSeg = (t0: number, t1: number, x0: number, x1: number, y0: number, y1: number) => {
    const k = easeSaccade((elapsed - t0) / (t1 - t0));
    gx = lerp(x0, x1, k);
    gy = lerp(y0, y1, k);
  };
  if (elapsed < 90) { gx = 0; gy = 0; }
  else if (elapsed < 460) gazeSeg(90, 460, 0, 6.2, 0, -0.6);
  else if (elapsed < 660) { gx = 6.2; gy = -0.6; }
  else if (elapsed < 1060) gazeSeg(660, 1060, 6.2, -6.2, -0.6, 0.5);
  else if (elapsed < 1260) { gx = -6.2; gy = 0.5; }
  else if (elapsed < 1620) gazeSeg(1260, 1620, -6.2, 1.2, 0.5, 0);
  else if (elapsed < 2100) { gx = 1.2; gy = 0; }
  else if (elapsed < 2480) gazeSeg(2100, 2480, 1.2, -1.6, 0, -0.3);
  else if (elapsed < 2550) { gx = -1.6; gy = -0.3; }
  else if (elapsed < 3000) gazeSeg(2550, 3000, -1.6, 0, -0.3, 0);
  else { gx = 0; gy = 0; }
  gx += Math.sin(elapsed / 430) * 0.14;
  gy += Math.cos(elapsed / 560) * 0.1;
  const blink = Math.max(microBlink(elapsed, 1180), microBlink(elapsed, 3120));
  return { pose, gx, gy, blink };
}
function applyEyeRect(el: SVGRectElement | null, e: EyeGeom, blink: number) {
  if (!el) return;
  const h = e.h * (1 - 0.9 * blink);
  const w = e.w * (1 + 0.035 * blink);
  const x = e.x - (w - e.w) / 2;
  const y = e.y + (e.h - h) / 2;
  const rx = Math.min(e.rx, w / 2, Math.max(h / 2, 1));
  el.setAttribute('x', x.toFixed(2));
  el.setAttribute('y', y.toFixed(2));
  el.setAttribute('width', w.toFixed(2));
  el.setAttribute('height', h.toFixed(2));
  el.setAttribute('rx', rx.toFixed(2));
  el.style.transform = `rotate(${e.rot.toFixed(3)}deg)`;
}
function applyEyeShadow(el: SVGRectElement | null, e: EyeGeom, blink: number, dx: number, dy: number) {
  if (!el) return;
  const openness = clamp01((e.h / 343) * (1 - 0.9 * blink));
  const growX = 1.3 + 0.1 * openness;
  const growY = 1.1 + 0.06 * openness;
  const w = e.w * growX * (1 + 0.02 * blink);
  const h = Math.max(e.h * (1 - 0.9 * blink) * growY, 26);
  const cx = e.x + e.w / 2 + dx;
  const cy = e.y + e.h / 2 + h * 0.035 + dy;
  el.setAttribute('x', (cx - w / 2).toFixed(2));
  el.setAttribute('y', (cy - h / 2).toFixed(2));
  el.setAttribute('width', w.toFixed(2));
  el.setAttribute('height', h.toFixed(2));
  el.setAttribute('rx', Math.min(w / 2, h / 2).toFixed(2));
  el.style.opacity = (0.34 + 0.62 * openness).toFixed(3);
  el.style.transform = `rotate(${(e.rot * 0.92).toFixed(3)}deg)`;
}

/* ===== Morph WebGL persis NawakAi_Morph.html Ferry (256 sudut x 16 ring) ===== */
const N_ANG = 256;
const N_RINGS = 16;
const MORPH_CX = 0.5;
const MORPH_CY = 0.505208;
function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
interface MorphState {
  gl: WebGLRenderingContext | null;
  /** WebGL gagal/context-lost: morph dimatikan, maskot statis tetap tampil. */
  failed?: boolean;
  textures: WebGLTexture[] | null;
  prog?: WebGLProgram;
  cosA?: Float32Array;
  sinA?: Float32Array;
  vert?: Float32Array;
  idxCount?: number;
  vbo?: WebGLBuffer | null;
  ibo?: WebGLBuffer | null;
  loc?: Record<string, number>;
  uT?: WebGLUniformLocation | null;
  uTexA?: WebGLUniformLocation | null;
  uTexB?: WebGLUniformLocation | null;
  cssW?: number;
  cssH?: number;
}
const morphStates = new WeakMap<HTMLCanvasElement, MorphState>();
function morphState(canvas: HTMLCanvasElement): MorphState {
  const existing = morphStates.get(canvas);
  if (existing) return existing;
  // WebGL bisa throw/null (GPU blocklist, context limit, WebView lama):
  // jangan pernah menggagalkan splash — fallback maskot statis.
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
  } catch {
    gl = null;
  }
  const st: MorphState = { gl, textures: null, failed: !gl };
  morphStates.set(canvas, st);
  if (!gl) return st;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    st.failed = true;
    st.gl = null;
    st.textures = null;
  });
  try {
  const prog = (vs: string, fs: string) => {
    const sh = (type: number, src: string) => {
      const o = gl.createShader(type);
      if (!o) throw new Error('createShader gagal');
      gl.shaderSource(o, src);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('shader compile gagal');
      return o;
    };
    const p = gl.createProgram();
    if (!p) throw new Error('createProgram gagal');
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('program link gagal');
    return p;
  };
  st.prog = prog(
    `attribute vec2 a_pos;attribute vec2 a_uvA;attribute vec2 a_uvB;attribute float a_rho;varying vec2 v_uvA;varying vec2 v_uvB;varying float v_rho;
     void main(){v_uvA=a_uvA;v_uvB=a_uvB;v_rho=a_rho;gl_Position=vec4(a_pos.x*2.0-1.0,1.0-a_pos.y*2.0,0.0,1.0);}`,
    `precision highp float;varying vec2 v_uvA;varying vec2 v_uvB;varying float v_rho;uniform sampler2D u_texA;uniform sampler2D u_texB;uniform float u_t;
     void main(){vec3 col=mix(texture2D(u_texA,v_uvA).rgb,texture2D(u_texB,v_uvB).rgb,u_t);
     float alpha=1.0-smoothstep(0.992,1.0,v_rho);gl_FragColor=vec4(col,alpha);}`
  );
  st.cosA = new Float32Array(N_ANG);
  st.sinA = new Float32Array(N_ANG);
  for (let k = 0; k < N_ANG; k++) {
    const a = (2 * Math.PI * k) / N_ANG;
    st.cosA[k] = Math.cos(a);
    st.sinA[k] = Math.sin(a);
  }
  st.vert = new Float32Array((1 + N_RINGS * N_ANG) * 7);
  const idx: number[] = [];
  for (let k = 0; k < N_ANG; k++) {
    const n = (k + 1) % N_ANG;
    idx.push(0, 1 + k, 1 + n);
  }
  for (let r = 0; r < N_RINGS - 1; r++) {
    const b0 = 1 + r * N_ANG;
    const b1 = 1 + (r + 1) * N_ANG;
    for (let k = 0; k < N_ANG; k++) {
      const n = (k + 1) % N_ANG;
      idx.push(b0 + k, b1 + k, b1 + n, b0 + k, b1 + n, b0 + n);
    }
  }
  st.idxCount = idx.length;
  st.vbo = gl.createBuffer();
  st.ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, st.ibo ?? null);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  st.loc = {};
  ['a_pos', 'a_uvA', 'a_uvB', 'a_rho'].forEach((n) => {
    st.loc![n] = gl.getAttribLocation(st.prog!, n);
  });
  st.uT = gl.getUniformLocation(st.prog, 'u_t');
  st.uTexA = gl.getUniformLocation(st.prog, 'u_texA');
  st.uTexB = gl.getUniformLocation(st.prog, 'u_texB');
  void Promise.all(
    SPLASH_MORPH_FRAMES.map(
      (src) =>
        new Promise<WebGLTexture | null>((res) => {
          const img = new Image();
          img.onload = () => {
            try {
              if (st.failed) return res(null);
              const tex = gl.createTexture();
              if (!tex) return res(null);
              gl.bindTexture(gl.TEXTURE_2D, tex);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
              res(tex);
            } catch {
              res(null);
            }
          };
          img.onerror = () => res(null);
          img.src = src;
        })
    )
  ).then((t) => {
    if (st.failed) return;
    st.textures = t.filter((x): x is WebGLTexture => Boolean(x));
    if (st.textures.length !== SPLASH_MORPH_FRAMES.length) st.textures = null;
  }).catch(() => { st.textures = null; });
  } catch {
    // Init WebGL gagal di tengah: matikan morph, splash jalan tanpa morph.
    st.failed = true;
    st.gl = null;
    st.textures = null;
  }
  return st;
}
/** @returns true hanya bila morph benar-benar tergambar (untuk fade maskot). */
function drawMorph(canvas: HTMLCanvasElement, pos: number): boolean {
  const st = morphState(canvas);
  const gl = st.gl;
  if (st.failed || !gl || !st.textures || !st.vert || !st.cosA || !st.sinA || !st.loc) return false;
  try {
  // Ukuran CSS canvas tetap selama morph: cache, jangan layout-read tiap frame.
  if (!st.cssW || !st.cssH) { st.cssW = canvas.clientWidth; st.cssH = canvas.clientHeight; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round((st.cssW || 1) * dpr));
  const h = Math.max(1, Math.round((st.cssH || 1) * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  }
  const i = Math.min(4, Math.floor(pos));
  const t = Math.min(1, pos - i);
  const j = i + 1;
  const r0 = SPLASH_MORPH_RADII[(i + 5) % 6];
  const r1 = SPLASH_MORPH_RADII[i];
  const r2 = SPLASH_MORPH_RADII[j];
  const r3 = SPLASH_MORPH_RADII[(i + 2) % 6];
  const vd = st.vert;
  vd[0] = MORPH_CX; vd[1] = MORPH_CY; vd[2] = MORPH_CX; vd[3] = MORPH_CY;
  vd[4] = MORPH_CX; vd[5] = MORPH_CY; vd[6] = 0;
  let ptr = 7;
  for (let ring = 1; ring <= N_RINGS; ring++) {
    const rho = Math.pow(ring / N_RINGS, 0.85);
    for (let k = 0; k < N_ANG; k++) {
      const radA = r1[k];
      const radB = r2[k];
      const rad = Math.max(0.02, catmullRom(r0[k], radA, radB, r3[k], t));
      const ca = st.cosA[k];
      const sa = st.sinA[k];
      vd[ptr++] = MORPH_CX + ca * rad * rho;
      vd[ptr++] = MORPH_CY + sa * rad * rho;
      vd[ptr++] = MORPH_CX + ca * radA * rho;
      vd[ptr++] = MORPH_CY + sa * radA * rho;
      vd[ptr++] = MORPH_CX + ca * radB * rho;
      vd[ptr++] = MORPH_CY + sa * radB * rho;
      vd[ptr++] = rho;
    }
  }
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(st.prog!);
  gl.bindBuffer(gl.ARRAY_BUFFER, st.vbo ?? null);
  gl.bufferData(gl.ARRAY_BUFFER, vd, gl.DYNAMIC_DRAW);
  const bs = 28;
  gl.enableVertexAttribArray(st.loc.a_pos);
  gl.vertexAttribPointer(st.loc.a_pos, 2, gl.FLOAT, false, bs, 0);
  gl.enableVertexAttribArray(st.loc.a_uvA);
  gl.vertexAttribPointer(st.loc.a_uvA, 2, gl.FLOAT, false, bs, 8);
  gl.enableVertexAttribArray(st.loc.a_uvB);
  gl.vertexAttribPointer(st.loc.a_uvB, 2, gl.FLOAT, false, bs, 16);
  gl.enableVertexAttribArray(st.loc.a_rho);
  gl.vertexAttribPointer(st.loc.a_rho, 1, gl.FLOAT, false, bs, 24);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, st.textures[i]);
  gl.uniform1i(st.uTexA ?? null, 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, st.textures[j]);
  gl.uniform1i(st.uTexB ?? null, 1);
  gl.uniform1f(st.uT ?? null, t);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, st.ibo ?? null);
  gl.drawElements(gl.TRIANGLES, st.idxCount!, gl.UNSIGNED_SHORT, 0);
  return true;
  } catch {
    st.failed = true;
    st.gl = null;
    st.textures = null;
    return false;
  }
}

export const SplashBoot: React.FC = () => {
  const { dismissSplash, reducedMotion, isAuthResolved, activeColorTheme } = useApp();
  const palette = resolveSplashPalette(
    activeColorTheme.id === 'material_you' ? 'burgundy_klasik' : activeColorTheme.id
  );
  const rootRef = useRef<HTMLElement | null>(null);
  const mascotRef = useRef<HTMLDivElement | null>(null);
  const morphRef = useRef<HTMLCanvasElement | null>(null);
  const bodyRef = useRef<HTMLImageElement | null>(null);
  const eyeSvgRef = useRef<SVGSVGElement | null>(null);
  const socketRef = useRef<SVGEllipseElement | null>(null);
  const shadowLRef = useRef<SVGRectElement | null>(null);
  const shadowRRef = useRef<SVGRectElement | null>(null);
  const eyeLRef = useRef<SVGRectElement | null>(null);
  const eyeRRef = useRef<SVGRectElement | null>(null);
  const wordmarkRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const loaderWrapRef = useRef<HTMLDivElement | null>(null);
  const loaderFillRef = useRef<HTMLDivElement | null>(null);
  const arcRef = useRef<SVGCircleElement | null>(null);
  const exitedRef = useRef(false);
  const authResolvedRef = useRef(isAuthResolved);
  authResolvedRef.current = isAuthResolved;
  const watchdogDismissedRef = useRef(false);
  const watchdogRef = useRef<ReturnType<typeof attachSplashWatchdog> | null>(null);
  // Jam splash di ref LUAR effect: re-run effect (dependency/auth) tidak
  // pernah me-reset timeline, animasi mata berjalan 1x monotonik.
  const startWallRef = useRef<number | null>(null);
  const lastElapsedRef = useRef(0);
  // Transform awal = rumus cover yang sama dengan render(0), dihitung dari
  // viewport + ukuran maskot CSS clamp(58px,19.5vw,92px) aspect 1129/1080,
  // supaya tidak ada loncatan scale(12) -> introScale di paint pertama.
  const initialMascotTransform = (() => {
    if (reducedMotion || typeof window === 'undefined') return undefined;
    const w = Math.min(92, Math.max(58, window.innerWidth * 0.195));
    const scale = introCoverScale(window.innerWidth, window.innerHeight, w, (w * 1080) / 1129) * 0.82;
    return `translate3d(0,0,0) scale(${scale.toFixed(4)})`;
  })();

  const triggerExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    void setSplashImmersive(false);
    rootRef.current?.classList.add('is-exiting');
    window.setTimeout(() => dismissSplash(), 260);
  }, [dismissSplash]);

  /**
   * Watchdog keras: animasi/rAF/auth macet tidak boleh mengunci splash.
   * Auth resolved -> exit normal. Auth belum resolved -> splashDone tetap
   * di-set sekarang (tanpa fade is-exiting yang meninggalkan layar kosong
   * dan exitedRef terkunci), sehingga begitu auth resolved gerbang
   * entryFlow langsung berpindah dan SplashBoot unmount; selama menunggu
   * splash tampil sebagai layar loading akhir (wordmark + spinner).
   */
  const forceExit = useCallback(() => {
    if (exitedRef.current || watchdogDismissedRef.current) return;
    if (authResolvedRef.current) {
      triggerExit();
      return;
    }
    watchdogDismissedRef.current = true;
    dismissSplash();
  }, [dismissSplash, triggerExit]);

  // useLayoutEffect: measure + render(0) sinkron SEBELUM paint pertama,
  // frame 0 langsung close-up cover (tanpa flash morph/lockup kecil).
  useLayoutEffect(() => {
    void setSplashImmersive(true);
    // Background dasar selaras palet splash (bukan hitam polos) supaya
    // cold launch tidak kedip hitam sebelum/selama splash tampil.
    const splashBaseBg = palette.bg[2];
    const bgTargets = [document.documentElement, document.body, document.getElementById('root')].filter(
      (el): el is HTMLElement => Boolean(el)
    );
    bgTargets.forEach((el) => { el.style.backgroundColor = splashBaseBg; });
    let raf = 0;
    let introScale = 11.5;
    let cx = 0;
    const measure = () => {
      const root = rootRef.current;
      const mascot = mascotRef.current;
      const wordmark = wordmarkRef.current;
      if (!root || !mascot || !wordmark) return;
      const w = mascot.offsetWidth || 74;
      const h = mascot.offsetHeight || 70.8;
      const marginL = parseFloat(window.getComputedStyle(wordmark).marginLeft) || 12;
      const wmW = wordmark.offsetWidth || 138;
      // 0.82: kedua mata utuh + ruang seimbang di 20:9, tidak terpotong.
      introScale = introCoverScale(root.clientWidth, root.clientHeight, w, h) * 0.82;
      cx = (wmW + marginL) / 2;
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    // Jam dinding, bukan performance.now/rAF: sesudah dibekukan di
    // background, elapsed mengejar waktu nyata (lihat splashElapsedMs).
    if (startWallRef.current === null) startWallRef.current = Date.now();
    const elapsedNow = () => {
      // Monotonik: jam sistem mundur / effect re-run tidak mengulang animasi.
      lastElapsedRef.current = Math.max(
        lastElapsedRef.current,
        splashElapsedMs(startWallRef.current as number, Date.now())
      );
      return lastElapsedRef.current;
    };

    // Cache spans wordmark 1x di luar loop frame (bukan querySelectorAll/frame).
    const wordmarkSpans = wordmarkRef.current
      ? Array.from(wordmarkRef.current.querySelectorAll('span')) as HTMLElement[]
      : [];
    let eyesPhaseDone = false;
    let wordmarkPhaseDone = false;
    let glowPhaseDone = false;
    let lastMorphOp = -1;
    const render = (elapsed: number) => {
      const mascot = mascotRef.current;
      if (!mascot) return;
      if (reducedMotion) {
        mascot.style.transform = 'translate3d(0,0,0) scale(1,1)';
        if (morphRef.current) { morphRef.current.style.opacity = '0'; morphRef.current.style.visibility = 'hidden'; }
        if (wordmarkRef.current) { wordmarkRef.current.style.opacity = '1'; wordmarkRef.current.style.visibility = 'visible'; }
        if (loaderWrapRef.current) { loaderWrapRef.current.style.opacity = '0'; loaderWrapRef.current.style.visibility = 'hidden'; }
        return;
      }
      const zoomK = easeInOutCubic(clamp01((elapsed - 2050) / 850));
      const sc = lerp(introScale, 1, zoomK);
      const slideK = smootherstep((elapsed - 5250) / 480);
      // wordmark-actor tetap memakan ruang flex kanan saat opacity 0,
      // jadi offset cx dibutuhkan agar maskot tepat di tengah layar.
      const tx = lerp(cx, 0, slideK);
      let ty = 0;
      let rot = 0;
      if (elapsed < 650) {
        const k = easeInOutSine(elapsed / 650);
        rot = lerp(0, 1.8, k);
        ty = lerp(0, -3, k) * (1 - zoomK);
      } else if (elapsed < 1450) {
        const k = easeInOutSine((elapsed - 650) / 800);
        rot = lerp(1.8, -1.8, k);
        ty = lerp(-3, 2, k) * (1 - zoomK);
      } else if (elapsed < 2050) {
        const k = easeInOutSine((elapsed - 1450) / 600);
        rot = lerp(-1.8, 0, k);
        ty = lerp(2, 0, k);
      }
      const settle = smootherstep((elapsed - 5450) / 500);
      ty += Math.sin((elapsed - 5450) / 620) * 1.1 * settle;
      const sx = sc * (1 + Math.sin((elapsed - 5450) / 620) * 0.004 * settle);
      const sy = sc * (1 - Math.sin((elapsed - 5450) / 620) * 0.004 * settle);
      mascot.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;

      // Fase mata hanya sampai morph menutup maskot (~3100ms); sesudah itu
      // skip semua penulisan DOM mata/socket/shadow per frame.
      if (elapsed <= 3100 || !eyesPhaseDone) {
      const eyes = burgundyEyes(elapsed);
      if (eyeSvgRef.current) {
        eyeSvgRef.current.style.transform = `translate3d(${eyes.gx.toFixed(2)}%, ${eyes.gy.toFixed(2)}%, 0)`;
      }
      socketRef.current?.setAttribute(
        'transform',
        `translate(${(-eyes.gx / 100 * 637).toFixed(2)} ${(-eyes.gy / 100 * 450).toFixed(2)})`
      );
      const lag = burgundyEyes(Math.max(0, elapsed - 70));
      const sdx = ((lag.gx - eyes.gx) / 100) * 637;
      const sdy = ((lag.gy - eyes.gy) / 100) * 450;
      applyEyeShadow(shadowLRef.current, lag.pose.L, lag.blink, sdx, sdy);
      applyEyeShadow(shadowRRef.current, lag.pose.R, lag.blink, sdx, sdy);
      applyEyeRect(eyeLRef.current, eyes.pose.L, eyes.blink);
      applyEyeRect(eyeRRef.current, eyes.pose.R, eyes.blink);
      if (elapsed > 3100) eyesPhaseDone = true;
      }

      const morphIn = smootherstep((elapsed - 2920) / 180);
      const morphOut = smootherstep((elapsed - 5250) / 220);
      let morphOp = morphIn * (1 - morphOut);
      if (morphRef.current && morphOp > 0.001) {
        // Fallback: morph gagal/belum termuat -> maskot+mata tetap tampil,
        // bukan lockup kosong selama jendela morph.
        if (!drawMorph(morphRef.current, clamp01((elapsed - 3000) / 2250) * 5)) morphOp = 0;
      }
      if (Math.abs(morphOp - lastMorphOp) > 0.0005) {
        lastMorphOp = morphOp;
        if (morphRef.current) { morphRef.current.style.opacity = morphOp.toFixed(3); morphRef.current.style.visibility = morphOp > 0.001 ? 'visible' : 'hidden'; }
        const baseOp = (1 - morphOp).toFixed(3);
        if (bodyRef.current) bodyRef.current.style.opacity = baseOp;
        if (eyeSvgRef.current) eyeSvgRef.current.style.opacity = baseOp;
      }

      // Wordmark hanya ditulis selama fasenya (5300-6100ms) + 1 tulis final
      // bila elapsed melompat melewati fase (kembali dari background).
      if ((elapsed >= 5300 && elapsed <= 6100) || (elapsed > 6100 && !wordmarkPhaseDone)) {
        const wmK = easeOutExpoish(clamp01((elapsed - 5350) / 450));
        wordmarkSpans.forEach((sp, i) => {
          const raw = clamp01((elapsed - 5350 - i * 55) / 520);
          const kk = easeOutBack(raw);
          sp.style.opacity = clamp01(raw * 1.6).toFixed(3);
          sp.style.transform = `translate3d(0,${(16 * (1 - kk)).toFixed(2)}px,0) rotate(${(2.5 * (1 - kk)).toFixed(2)}deg)`;
        });
        if (wordmarkRef.current) {
          wordmarkRef.current.style.opacity = wmK.toFixed(3);
          wordmarkRef.current.style.visibility = wmK > 0.001 ? 'visible' : 'hidden';
          wordmarkRef.current.style.transform = `translate3d(${lerp(12, 0, wmK).toFixed(2)}px,0,0) scale(${lerp(0.96, 1, wmK).toFixed(4)})`;
        }
        if (elapsed > 6100) wordmarkPhaseDone = true;
      }

      if (glowRef.current && !glowPhaseDone) {
        glowRef.current.style.opacity = lerp(0.16, 0.78, smootherstep((elapsed - 1900) / 1000)).toFixed(3);
        glowRef.current.style.transform = `translate3d(0,0,0) scale(${lerp(0.88, 1.02, smootherstep(elapsed / 3200)).toFixed(4)})`;
        if (elapsed >= 3200) glowPhaseDone = true;
      }

      const fadeK = easeOutCubic(clamp01((elapsed - 5800) / 300));
      if (loaderWrapRef.current) {
        loaderWrapRef.current.style.opacity = fadeK.toFixed(3);
        loaderWrapRef.current.style.visibility = fadeK > 0.001 ? 'visible' : 'hidden';
        loaderWrapRef.current.style.transform = `translate3d(-50%, ${lerp(6, 0, fadeK).toFixed(2)}px, 0)`;
      }
      const lt = Math.max(0, elapsed - 5800);
      const arcDeg = 64 + 24 * Math.sin((lt / 1400) * Math.PI * 2 - Math.PI / 2);
      if (arcRef.current) {
        const c = 2 * Math.PI * 21;
        arcRef.current.style.strokeDasharray = `${((arcDeg / 360) * c).toFixed(2)} ${c.toFixed(2)}`;
      }
      if (loaderFillRef.current) {
        loaderFillRef.current.style.transform = `rotate(${((lt * 360) / 1400).toFixed(2)}deg) translateZ(0)`;
      }
    };

    /** Cek exit dari elapsed jam dinding; true bila splash sudah dilepas. */
    const checkExit = (): boolean => {
      const elapsed = elapsedNow();
      if (shouldForceExitSplash(elapsed, reducedMotion)) {
        forceExit();
        // Auth belum resolved: komponen masih tampil sebagai loading,
        // frame lanjut supaya spinner tetap hidup sampai auth resolved.
        return exitedRef.current;
      }
      if (shouldExitSplash(elapsed, authResolvedRef.current, reducedMotion)) {
        triggerExit();
        return true;
      }
      return false;
    };

    const frame = () => {
      render(elapsedNow());
      if (checkExit()) return;
    raf = window.requestAnimationFrame(frame);
    };
    render(elapsedNow());
    raf = window.requestAnimationFrame(frame);

    // Kembali dari background/bfcache: timer & rAF mungkin dibekukan,
    // jadi nilai ulang elapsed jam dinding saat itu juga (measure+render
    // supaya lockup tidak melompat), di samping watchdog helper di bawah.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      measure();
      render(elapsedNow());
      checkExit();
    };
    const onPageShow = () => {
      measure();
      render(elapsedNow());
      checkExit();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onPageShow);

    // Watchdog keras independen rAF dari splashWatchdog.ts (hard 7500ms /
    // 1800ms reduced-motion, Date.now, visibilitychange+pageshow):
    // rAF berhenti total pun timer ini tetap melepas splash. Tap-skip
    // >=2500ms lewat helper yang sama, tidak dikunci authResolved.
    const watchdog = attachSplashWatchdog({
      startMs: startWallRef.current as number,
      hardTimeoutMs: splashWatchdogMs(reducedMotion),
      tapSkipAfterMs: reducedMotion ? 0 : undefined,
      onForceExit: () => {
        render(elapsedNow());
        forceExit();
      },
    });
    watchdogRef.current = watchdog;

    return () => {
      window.cancelAnimationFrame(raf);
      watchdog.cleanup();
      if (watchdogRef.current === watchdog) watchdogRef.current = null;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('resize', measure);
      bgTargets.forEach((el) => { el.style.backgroundColor = ''; });
      void setSplashImmersive(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, triggerExit, forceExit]);

  return (
    <main
      ref={rootRef}
      aria-label="NawakAi splash screen"
      data-reduced-motion={reducedMotion ? 'true' : undefined}
      data-splash-palette={palette.id}
      className="nawak-splash-root"
      style={
        {
          '--pal-bg1': palette.bg[0],
          '--pal-bg2': palette.bg[1],
          '--pal-bg3': palette.bg[2],
          '--pal-glow1': palette.glow[0],
          '--pal-glow2': palette.glow[1],
          '--pal-accent': palette.accent,
          '--pal-ring': palette.ring,
        } as React.CSSProperties
      }
      onClick={() => {
        // Tap-skip sesudah 2500ms, TIDAK dikunci authResolved: forceExit
        // melepas splashDone sekarang, gerbang entryFlow tetap menahan
        // destinasi di splash sampai auth resolved (tanpa flicker Login).
        watchdogRef.current?.fireTapSkip();
      }}
    >
      <div className="ambient-glow" ref={glowRef} aria-hidden="true" />
      <div className="logo-lockup">
        <div className="mascot-actor" ref={mascotRef} style={initialMascotTransform ? { transform: initialMascotTransform } : undefined}>
          <canvas className="morph-canvas" ref={morphRef} aria-hidden="true" />
          <img
            className="mascot-layer"
            ref={bodyRef}
            src="/splash/assets/mascot_eyeless_ultra_hd.png"
            alt="NawakAi"
            decoding="sync"
            loading="eager"
            draggable={false}
          />
          <svg className="eye-svg" ref={eyeSvgRef} viewBox="0 0 637 450" aria-hidden="true">
            <defs>
              <radialGradient id="nawak-splash-socket-clean" cx="50%" cy="48%" r="55%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity=".96" />
                <stop offset="58%" stopColor="#fdfbf8" stopOpacity=".88" />
                <stop offset="82%" stopColor="#f7f2ee" stopOpacity=".38" />
                <stop offset="100%" stopColor="#f7f2ee" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="nawak-splash-eye-shadow" cx="50%" cy="42%" r="58%">
                <stop offset="0%" stopColor="#3a2430" stopOpacity=".52" />
                <stop offset="52%" stopColor="#4a2b38" stopOpacity=".30" />
                <stop offset="78%" stopColor="#5a3542" stopOpacity=".13" />
                <stop offset="100%" stopColor="#5a3542" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse
              className="socket-clean"
              ref={socketRef}
              cx="318"
              cy="225"
              rx="292"
              ry="238"
              fill="url(#nawak-splash-socket-clean)"
            />
            <rect className="eye-shadow" ref={shadowLRef} fill="url(#nawak-splash-eye-shadow)" x="82" y="42" width="190" height="382" rx="95" />
            <rect className="eye-shadow" ref={shadowRRef} fill="url(#nawak-splash-eye-shadow)" x="358" y="42" width="186" height="382" rx="93" />
            <rect className="eye-morph" ref={eyeLRef} fill="#1B2436" x="105" y="57" width="143" height="343" rx="71" />
            <rect className="eye-morph" ref={eyeRRef} fill="#1B2436" x="381" y="57" width="140" height="343" rx="70" />
          </svg>
        </div>
        <div className="wordmark-actor" ref={wordmarkRef} aria-label="NawakAi">
          <span>N</span>
          <span>a</span>
          <span>w</span>
          <span>a</span>
          <span>k</span>
          <span className="ai">A</span>
          <span className="ai">i</span>
        </div>
      </div>
      <div className="bottom-loader-wrap" ref={loaderWrapRef} aria-hidden="true">
        <div className="loader-track">
          <div className="loader-fill" ref={loaderFillRef}>
            <svg className="loader-svg" viewBox="0 0 48 48">
              <circle className="trk" cx="24" cy="24" r="21" />
              <circle className="arc" ref={arcRef} cx="24" cy="24" r="21" transform="rotate(-90 24 24)" />
            </svg>
          </div>
        </div>
      </div>
    </main>
  );
};

export { SPLASH_DURATION_MS, SPLASH_REDUCED_MOTION_MS };
